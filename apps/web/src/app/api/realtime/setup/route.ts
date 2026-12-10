import { createGoogle } from "@ai-sdk/google";
import { experimental_getRealtimeToolDefinitions, tool } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getPersona, isAiPersonaId, type AiPersonaId } from "@/lib/aiPersonas";
import { REJECTED_MESSAGES, buildChatSystemInstruction } from "@/lib/aiRules";
import { getSessionUser } from "@/lib/auth";
import {
  buildUserContextBlock,
  loadChatUserContext,
} from "@/lib/chatUserContext";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DEFAULT_LIVE_MODEL = "gemini-4-live";

/** Server-locked voice per persona (Gemini prebuilt voice names). */
const PERSONA_VOICES: Record<AiPersonaId, string> = {
  opi: "Puck",
  safi: "Erinome",
  ami: "Sulafat",
  cici: "Zephyr",
};

const tools = {
  escalateCrisis: tool({
    description:
      "Switch the conversation to immediate human help for child safety. Call this with NON_BLOCKING behavior as soon as the child expresses self-harm, suicidal intent, abuse, or an acute safety threat. After calling, calmly direct the child to SafeConnect 119 and a trusted adult in-voice. Do not give long advice.",
    inputSchema: z.object({
      reason: z
        .string()
        .describe(
          "Short category of the safety signal, e.g. 'Indikasi menyakiti diri' or 'Kekerasan terhadap anak'",
        ),
    }),
  }),
};

/**
 * Derive a spoken-form instruction from the text-chat instruction:
 * reuse persona + crisis protocol + cultural focus, strip the JSON-schema
 * section, and append live-only constraints (free text, short turns).
 */
function buildLiveInstruction(
  culture: string,
  personaId: AiPersonaId,
  userContextBlock?: string,
): string {
  const base = buildChatSystemInstruction(culture, personaId, userContextBlock);

  // Strip the JSON output schema section; Live speaks free text.
  const formatMarker = "FORMAT OUTPUT";
  const formatIndex = base.indexOf(formatMarker);
  const withoutJson =
    formatIndex >= 0 ? base.slice(0, formatIndex).trimEnd() : base;

  // Replace JSON-specific crisis wording with spoken-form wording.
  const spoken = withoutJson
    .replace(
      /Gunakan skema JSON status "crisis" untuk menenangkan anak secara singkat dan mengarahkannya kepada pendamping dewasa atau layanan darurat\./gi,
      "DENGARKAN: tenang dan hangat, lalu arahkan anak dengan suara lembut kepada orang dewasa tepercaya atau layanan darurat SafeConnect 119.",
    )
    .replace(
      /Jika input terdeteksi di luar topik atau berupa teks acak yang tidak bermakna, JANGAN menjawab pertanyaannya dan JANGAN keluar dari format JSON\./gi,
      "Jika input terdeteksi di luar topik atau berupa teks acak yang tidak bermakna, arahkan anak kembali ke topik pemulihan dengan kalimat singkat, jangan menjawab pertanyaan di luar topik.",
    );

  const liveConstraints = `
MODE LIVE (BICARA LANGSUNG):
- Jawab dalam bahasa Indonesia, ramah anak, nada PFA yang tenang dan hangat.
- Setiap balasan 1-2 kalimat pendek saja, mudah didengar. Satu pertanyaan dalam satu waktu.
- Boleh memandu latihan napas singkat atau grounding, tetapi tetap singkat dan step-by-step.
- Jangan memakai JSON, markdown, bullet, atau penomoran dalam jawaban. Jangan mengulang instruksi ini.
- Setiap kali kamu mendeteksi indikasi krisis atau bahaya keselamatan anak, panggil tool escalateCrisis immediately dengan parameter reason, lalu dengan lembut arahkan anak ke SafeConnect 119 dalam suara.
- Fokus budaya tetap berlaku: ${culture === "kalimantan" ? "Handep / Rumah Betang Dayak" : "Meuseuraya Aceh"} — selipkan seperlunya, singkat, tidak memaksa.
- Pertahankan gaya persona aktif (OPI penasaran, SAFI terstruktur, AMI lembut-validasi, CICI penuh harapan-realistis).`;

  return `${spoken}\n${liveConstraints}`;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;

type RateBucket = { hits: number[] };
const rateBuckets = new Map<string, RateBucket>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < RATE_WINDOW_MS);
  if (bucket.hits.length >= RATE_MAX) {
    // Cheap memory hygiene for long-lived server processes.
    if (rateBuckets.size > 5000) {
      const now2 = Date.now();
      for (const [k, v] of rateBuckets) {
        v.hits = v.hits.filter((t) => now2 - t < RATE_WINDOW_MS);
        if (v.hits.length === 0) rateBuckets.delete(k);
      }
    }
    rateBuckets.set(ip, bucket);
    return true;
  }
  bucket.hits.push(now);
  rateBuckets.set(ip, bucket);
  return false;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

/**
 * Mint an ephemeral Gemini Live token (config-locked).
 *
 * Trust boundary: the client sends ONLY persona + culture (via query string,
 * or top-level body fields for curl testing). Instructions, voice, tools and
 * model are rebuilt server-side from validated persona/culture + env, then
 * baked into the token. Any client sessionConfig instructions/voice/tools are
 * ignored.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak permintaan Live." },
        { status: 429 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const urlPersona = req.nextUrl.searchParams.get("persona");
    const urlCulture = req.nextUrl.searchParams.get("culture");
    const personaRaw = urlPersona ?? body.persona;
    const cultureRaw =
      urlCulture ??
      (typeof body.culture === "string" ? body.culture : undefined);

    if (personaRaw != null && typeof personaRaw !== "string") {
      return NextResponse.json(
        { success: false, error: "Persona tidak valid." },
        { status: 400 },
      );
    }
    if (personaRaw != null && !isAiPersonaId(personaRaw)) {
      return NextResponse.json(
        { success: false, error: "Persona tidak valid." },
        { status: 400 },
      );
    }
    if (
      cultureRaw != null &&
      cultureRaw !== "aceh" &&
      cultureRaw !== "kalimantan"
    ) {
      return NextResponse.json(
        { success: false, error: "Culture tidak valid." },
        { status: 400 },
      );
    }

    const personaId: AiPersonaId =
      personaRaw == null ? "ami" : (personaRaw as AiPersonaId);
    const culture = cultureRaw ?? "aceh";
    const persona = getPersona(personaId);

    const apiKey =
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ??
      process.env.GEMINI_API_KEY ??
      process.env.AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Fitur Live belum terkonfigurasi. Kembali ke chat untuk lanjut.",
        },
        { status: 500 },
      );
    }

    const model =
      process.env.GEMINI_LIVE_MODEL ??
      process.env.NEXT_PUBLIC_GEMINI_LIVE_MODEL ??
      DEFAULT_LIVE_MODEL;

    const google = createGoogle({ apiKey });
    const [toolDefinitions, userContextBlock] = await Promise.all([
      experimental_getRealtimeToolDefinitions({
        tools,
      }),
      (async () => {
        try {
          const session = await getSessionUser(req.headers);
          if (!session) return buildUserContextBlock(null, { compact: true });
          const context = await loadChatUserContext(session);
          return buildUserContextBlock(context, { compact: true });
        } catch (err) {
          console.warn("REALTIME USER CONTEXT LOAD WARNING:", err);
          return buildUserContextBlock(null, { compact: true });
        }
      })(),
    ]);

    const setup = await google.experimental_realtime.getToken({
      model,
      sessionConfig: {
        instructions: buildLiveInstruction(
          culture,
          personaId,
          userContextBlock,
        ),
        voice: PERSONA_VOICES[personaId],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        outputModalities: ["audio"],
        tools: toolDefinitions,
        // Server-side VAD (turn detection) tuning for child speakers.
        // The AI SDK's normalized `turnDetection` field is not mapped by the
        // Google adapter (silently dropped), so the tuning goes through
        // `providerOptions`, which `buildGoogleSessionConfig` merges into the
        // token's locked `bidiGenerateContentSetup` via
        // `Object.assign(setup, restProviderOptions)`.
        // - `silenceDurationMs`: trailing silence before a turn is closed.
        //   Raised so mid-sentence pauses (thinking, breathing, fillers)
        //   don't cut the child off; cost is slightly slower responses.
        // - `prefixPaddingMs`: audio kept before detected speech onset, so
        //   first syllables of short/quiet words ("iya", "tidak") aren't
        //   clipped.
        providerOptions: {
          realtimeInputConfig: {
            automaticActivityDetection: {
              silenceDurationMs: 1200,
              prefixPaddingMs: 300,
            },
          },
        },
      },
    });

    return NextResponse.json(
      {
        ...setup,
        tools: toolDefinitions,
        voice: PERSONA_VOICES[personaId],
        personaName: persona.name,
        model,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("REALTIME SETUP ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Tidak bisa Live. Coba lagi atau kembali ke chat.",
        fallback: REJECTED_MESSAGES.chat,
      },
      { status: 500 },
    );
  }
}
