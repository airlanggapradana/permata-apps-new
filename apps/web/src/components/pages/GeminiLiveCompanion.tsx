"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { google } from "@ai-sdk/google";
import { experimental_useRealtime } from "@ai-sdk/react";

import type { AiPersona } from "@/lib/aiPersonas";
import { detectCrisisInput } from "@/lib/aiRules";

const DEFAULT_LIVE_MODEL = "gemini-4-live";

function getEnvLiveModel(): string {
  return process.env.NEXT_PUBLIC_GEMINI_LIVE_MODEL ?? DEFAULT_LIVE_MODEL;
}

function messageText(
  message: { parts?: Array<{ type?: string; text?: string }> } | undefined,
): string {
  if (!message?.parts) return "";
  return message.parts
    .filter(
      (part): part is { type: "text"; text: string } =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");
}

export default function GeminiLiveCompanion({
  persona,
  culture,
  onExit,
}: {
  persona: AiPersona;
  culture: string;
  onExit: () => void;
}) {
  const [toolCrisis, setToolCrisis] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [goAwayNote, setGoAwayNote] = useState(false);
  const [sessionAgeNote, setSessionAgeNote] = useState(false);
  const connectedAtRef = useRef<number | null>(null);
  const hasConnectedRef = useRef(false);
  const captureStartedRef = useRef(false);
  const [micDenied, setMicDenied] = useState(false);

  // Stable model + sessionConfig + token endpoint: replacing any of these
  // tears down the session (AI SDK docs §3.3).
  const model = useMemo(
    () => google.experimental_realtime(getEnvLiveModel()),
    [],
  );

  const sessionConfig = useMemo(
    () => ({
      voice: persona.liveVoice,
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      outputModalities: ["audio"] as Array<"text" | "audio">,
      // Mirror of the server-side voice & VAD tuning in
      // `app/api/realtime/setup/route.ts`: on connect the SDK also sends a
      // `session-update` carrying THIS client sessionConfig, so voice and VAD
      // tuning must be present here too — otherwise the update would re-send a
      // setup without them and reset server voice/VAD to defaults. Keep values
      // in sync with the route (voice comes from shared `aiPersonas.ts`).
      providerOptions: {
        realtimeInputConfig: {
          automaticActivityDetection: {
            silenceDurationMs: 1200,
            prefixPaddingMs: 300,
          },
        },
      },
    }),
    [persona.liveVoice],
  );

  const tokenEndpoint = useMemo(
    () =>
      `/api/realtime/setup?persona=${encodeURIComponent(persona.id)}&culture=${encodeURIComponent(culture)}`,
    [persona.id, culture],
  );

  const realtime = experimental_useRealtime({
    model,
    api: { token: tokenEndpoint },
    sessionConfig,
    onToolCall: ({ toolCall }) => {
      if (toolCall.toolName === "escalateCrisis") {
        setToolCrisis(true);
        return {
          escalated: true,
          message:
            "Perasaanmu sangat berharga dan didengar. Keselamatanmu paling utama. Segera ceritakan kondisimu kepada orang dewasa tepercaya atau hubungi SafeConnect 119 sekarang juga ya.",
        };
      }
      return { ok: true };
    },
    onEvent: (event) => {
      if (event.type === "input-transcription-completed") {
        const text =
          "transcript" in event ? String(event.transcript ?? "") : "";
        if (text && detectCrisisInput(text)) setToolCrisis(true);
      }
      if (event.type === "custom") {
        const rawType = "rawType" in event ? String(event.rawType) : "";
        if (rawType === "goAway") setGoAwayNote(true);
      }
    },
    onError: () => {
      // Keep a more specific mic-permission error if one is already shown.
      setError(
        (prev) => prev ?? "Tidak bisa Live. Coba lagi atau kembali ke chat.",
      );
    },
  });

  useEffect(() => {
    if (hasConnectedRef.current) return;
    hasConnectedRef.current = true;
    void realtime.connect().catch(() => {
      setError("Tidak bisa Live. Coba lagi atau kembali ke chat.");
    });
    return () => {
      hasConnectedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start mic capture once connected. Google Live is turn-based (not
  // continuous), so `connect()` alone never opens the microphone: the SDK
  // requires an explicit `resumeAudioCapture()` call, which triggers
  // `navigator.mediaDevices.getUserMedia()` (permission prompt) and streams
  // PCM mic audio to Gemini. VAD/interruption stay server-side.
  const { resumeAudioCapture, resumePlayback } = realtime;
  useEffect(() => {
    if (realtime.status !== "connected" || captureStartedRef.current) return;
    captureStartedRef.current = true;
    // Prime playback (AudioContext autoplay policy); resume from a real
    // click in `handleMicRetry` if this early resume stays suspended.
    void resumePlayback().catch(() => {});
    resumeAudioCapture()
      .then(() => {
        setMicDenied(false);
      })
      .catch((err: unknown) => {
        captureStartedRef.current = false;
        const name = err instanceof Error ? err.name : "";
        if (
          name === "NotAllowedError" ||
          name === "SecurityError" ||
          name === "NotFoundError" ||
          name === "OverconstrainedError" ||
          name === "NotReadableError"
        ) {
          setMicDenied(true);
          setError(
            "Mikrofon belum aktif (izin ditolak atau tidak ada mikrofon). Izinkan mikrofon di browser lalu coba lagi, atau kembali ke chat.",
          );
        } else {
          setError("Tidak bisa Live. Coba lagi atau kembali ke chat.");
        }
      });
  }, [realtime.status, resumeAudioCapture, resumePlayback]);

  const handleMicRetry = () => {
    captureStartedRef.current = false;
    // Runs inside the click gesture so AudioContext.resume() can unblock.
    void resumePlayback().catch(() => {});
    resumeAudioCapture()
      .then(() => {
        captureStartedRef.current = true;
        setMicDenied(false);
        setError(null);
      })
      .catch((err: unknown) => {
        captureStartedRef.current = false;
        const name = err instanceof Error ? err.name : "";
        if (
          name === "NotAllowedError" ||
          name === "SecurityError" ||
          name === "NotFoundError" ||
          name === "OverconstrainedError" ||
          name === "NotReadableError"
        ) {
          setMicDenied(true);
          setError(
            "Mikrofon belum aktif (izin ditolak atau tidak ada mikrofon). Izinkan mikrofon di browser lalu coba lagi, atau kembali ke chat.",
          );
        } else {
          setError("Tidak bisa Live. Coba lagi atau kembali ke chat.");
        }
      });
  };

  // Track session age for the ~10 min WebSocket reset / 15 min hard cap.
  useEffect(() => {
    if (realtime.status === "connected" && connectedAtRef.current == null) {
      connectedAtRef.current = Date.now();
    }
    if (realtime.status !== "connected" || connectedAtRef.current == null) {
      return;
    }
    const elapsed = Date.now() - connectedAtRef.current;
    if (elapsed > 9 * 60 * 1000) setSessionAgeNote(true);
  }, [realtime.status, realtime.messages]);

  const latestUser = [...realtime.messages]
    .reverse()
    .find((m) => m.role === "user");
  const latestAssistant = [...realtime.messages]
    .reverse()
    .find((m) => m.role === "assistant");

  const latestUserText = messageText(latestUser);
  const assistantCaption = messageText(latestAssistant);

  // Client regex monitor on latest user transcript (zero model cost).
  // Kept running silently even though the user caption is not displayed:
  // Gemini input STT auto-detects language and is unreliable for
  // Indonesian/Acehnese-Dayak code-switched child speech (the model still
  // understands the raw audio) — so we never surface it, but crisis
  // detection still needs it.
  const regexCrisis =
    latestUserText !== "" && detectCrisisInput(latestUserText) != null;
  const crisis = toolCrisis || regexCrisis;

  const isConnected = realtime.status === "connected";
  const isConnecting = realtime.status === "connecting";
  const isError = realtime.status === "error";

  const handleExit = () => {
    realtime.stopAudioCapture();
    realtime.disconnect();
    onExit();
  };

  return (
    <div className="flex-1 min-h-0 p-3.5 sm:p-6 md:p-8 flex flex-col gap-4 bg-canvas overflow-y-auto">
      {/* Status row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isConnected
                ? "bg-action animate-pulse"
                : isConnecting
                  ? "bg-amber-500 animate-pulse"
                  : "bg-[#c1c8c2]"
            }`}
            aria-hidden
          />
          <span className="font-headline-sm text-sm sm:text-headline-sm text-fg-brand font-bold truncate">
            Live · {persona.name}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-tint text-fg-brand font-label-sm text-xs font-semibold shrink-0">
            Suara
          </span>
        </div>
        <span className="font-label-sm text-xs text-[#414844] shrink-0">
          {isConnected
            ? "Terhubung"
            : isConnecting
              ? "Menyambungkan…"
              : isError
                ? "Terputus"
                : "Siap"}
        </span>
      </div>

      {/* Mic-wave indicator */}
      <div className="flex flex-col items-center justify-center gap-3 py-2 sm:py-4">
        <div
          className={`w-24 h-24 sm:w-32 sm:h-32 rounded-full flex items-center justify-center border-2 transition-colors ${
            realtime.isPlaying || realtime.isCapturing
              ? "bg-tint border-action animate-pulse"
              : "bg-white border-line"
          }`}
          aria-hidden
        >
          <span
            className={`material-symbols-outlined text-[44px] sm:text-[56px] ${
              realtime.isPlaying || realtime.isCapturing
                ? "text-fg-brand"
                : "text-[#717973]"
            }`}
          >
            mic
          </span>
        </div>
        <p className="text-xs text-[#414844] text-center max-w-xs">
          {realtime.isPlaying
            ? `${persona.name} sedang bicara…`
            : realtime.isCapturing
              ? "Aku mendengarkan kamu…"
              : micDenied
                ? "Mikrofon belum aktif. Izinkan akses mikrofon lalu coba lagi."
                : isConnecting
                  ? "Menyiapkan suara…"
                  : "Bicara dengan natural, dengarkan suara temanmu."}
        </p>
        {micDenied && (
          <button
            type="button"
            onClick={handleMicRetry}
            className="min-h-11 px-4 py-2 rounded-xl bg-action text-white font-label-md font-semibold hover:bg-action-hover shadow-sm transition-transform active:scale-95 text-sm inline-flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">mic</span>
            <span>Coba Nyalakan Mikrofon</span>
          </button>
        )}
      </div>

      {/* Live caption — assistant output only. The user's own transcript is
          intentionally not shown: Gemini input STT frequently mistranscribes
          Indonesian/dialect child speech (wrong language), while the model
          itself listens to the raw audio and understands fine. The assistant
          caption is the model's own text, so it stays accurate. */}
      <div className="flex flex-col gap-2">
        <div className="p-3 rounded-xl bg-tint/60 border border-line min-h-[5rem]">
          <span className="font-headline-sm text-xs font-bold text-fg-brand block mb-1">
            {persona.name}
          </span>
          <p className="text-sm text-[#191c1e] leading-relaxed">
            {assistantCaption || "…"}
          </p>
        </div>
      </div>

      {/* Crisis card (regex + tool) */}
      {crisis && (
        <div className="p-4 rounded-xl bg-[#ffdad6] text-[#93000a] flex flex-col gap-2.5 border border-red-200">
          <div className="flex items-center gap-2 font-bold text-sm">
            <span className="material-symbols-outlined text-[20px] shrink-0">
              emergency
            </span>
            <span>Kamu Tidak Sendirian — Bantuan Siaga Menemanimu</span>
          </div>
          <p className="text-sm leading-relaxed">
            Perasaanmu sangat berharga dan didengar. Keselamatanmu adalah yang
            paling utama. Tolong segera ceritakan kondisimu kepada orang dewasa
            yang kamu percaya atau hubungi layanan darurat SafeConnect 119
            sekarang juga ya.
          </p>
          <a
            href="tel:119"
            className="min-h-11 px-4 py-2 rounded-xl bg-[#ba1a1a] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[16px]">call</span>
            <span>Panggil SafeConnect 119</span>
          </a>
        </div>
      )}

      {/* Error state */}
      {(error || isError) && (
        <div className="p-3.5 rounded-xl bg-amber-50 text-amber-950 flex flex-col gap-2 border border-amber-300">
          <p className="text-sm leading-relaxed">
            {error ?? "Tidak bisa Live. Coba lagi atau kembali ke chat."}
          </p>
        </div>
      )}

      {/* Soft session note */}
      {(goAwayNote || sessionAgeNote) && (
        <p className="text-xs text-[#414844] text-center">
          Sesi Live akan berakhir sebentar lagi. Silakan kembali ke chat jika
          terputus.
        </p>
      )}

      {/* Primary action */}
      <div className="mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={handleExit}
          className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-action text-white font-label-md font-semibold hover:bg-action-hover shadow-sm transition-transform active:scale-95 text-sm inline-flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">
            keyboard_return
          </span>
          <span>Kembali ke Chat</span>
        </button>
        <p className="text-[11px] text-[#414844] text-center">
          Berhenti Live untuk kembali ke percakapan teks. Kamu bisa masuk Live
          lagi kapan saja.
        </p>
      </div>
    </div>
  );
}
