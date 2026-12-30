import { NextRequest, NextResponse } from "next/server";
import { activityRecordId } from "@/lib/activitySubmission";
import { getDb, getPgPool } from "@/lib/db";
import { getSessionUser, getUserTreeStats } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { isSameOriginRequest } from "@/lib/requestOrigin";
import { SCREENING_XP } from "@/lib/treeProgress";
import { dassQuestions } from "@/data/dassQuestions";
import {
  calculateFullDASS,
  interpretDASS,
  sanitizeDassIdentity,
} from "@/utils/dassScoring";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ success: false }, { status: 403 });
    }

    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { success: false, requiresAuth: true },
        { status: 401 },
      );
    }

    if (!hasPermission(session.roles, { screening: ["take"] })) {
      return NextResponse.json(
        {
          success: false,
          forbidden: true,
          error: "Peran aktif Anda tidak memiliki izin RBAC untuk mengisi Tele-Screening DASS-21.",
        },
        { status: 403 },
      );
    }

    const body = await req.json().catch(() => null);
    const answers: unknown = body?.answers;
    if (
      !Array.isArray(answers) ||
      answers.length !== dassQuestions.length ||
      !answers.every(
        (answer) => Number.isInteger(answer) && answer >= 0 && answer <= 3,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Jawab semua 21 pertanyaan sebelum menyimpan hasil.",
        },
        { status: 400 },
      );
    }

    const { userId, childId } = session;
    const id = activityRecordId(
      "screening",
      userId,
      childId,
      req.headers.get("Idempotency-Key"),
    );
    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID pengiriman tidak valid." },
        { status: 400 },
      );
    }

    const fullScores = calculateFullDASS(answers);
    const scores = fullScores.final;
    const { depressionLevel, anxietyLevel, stressLevel } =
      interpretDASS(scores);
    const identity = sanitizeDassIdentity(body?.identity);
    const culture = body.culture === "kalimantan" ? "kalimantan" : "aceh";
    let xpAwarded = 0;
    let creditedXp = 0;
    const client = await getPgPool().connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
        [JSON.stringify(["screening", userId, childId])],
      );
      const { rows } = await client.query<{
        alreadyRewarded: boolean;
        priorXp: string | null;
      }>(
        `SELECT EXISTS (
           SELECT 1 FROM "AuditLog"
           WHERE "actorId" = $1 AND "resourceId" = $2
             AND "action" = 'TELESCREENING_DASS21'
             AND "metadata"->>'xp' IS DISTINCT FROM '0'
         ) AS "alreadyRewarded", (
           SELECT "metadata"->>'xp' FROM "AuditLog"
           WHERE "actorId" = $1 AND "resourceId" = $2
             AND "action" = 'TELESCREENING_DASS21' AND id = $3
         ) AS "priorXp"`,
        [userId, childId, id],
      );
      const xp = rows[0].alreadyRewarded ? 0 : SCREENING_XP;
      const metadata = {
        ...scores,
        rawScores: fullScores.raw,
        multiplier: fullScores.multiplier,
        depressionLevel,
        anxietyLevel,
        stressLevel,
        culture,
        answers,
        ...(identity ? { identity } : {}),
        xp,
      };
      const result = await client.query(
        `INSERT INTO "AuditLog" ("id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt")
         VALUES ($1, $2, $2, 'TELESCREENING_DASS21', 'AssessmentSubmission', $3, $4::jsonb, NOW())
         ON CONFLICT ("id") DO NOTHING`,
        [id, userId, childId, JSON.stringify(metadata)],
      );
      await client.query("COMMIT");
      if (result.rowCount) xpAwarded = xp;
      creditedXp = result.rowCount ? xp : Number(rows[0].priorXp ?? 0);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const treeStats = await getUserTreeStats(userId, childId);
    return NextResponse.json({
      success: true,
      xpAwarded,
      creditedXp,
      treeStats,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Hasil belum dapat dikonfirmasi. Coba simpan lagi.",
      },
      { status: 500 },
    );
  }
}

// GET: Retrieve latest screening results for authenticated user
export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          requiresAuth: true,
          error: "Silakan masuk ke akun Anda untuk melihat riwayat skrining.",
        },
        { status: 401 },
      );
    }

    if (
      !hasPermission(session.roles, { screening: ["take"] }) &&
      !hasPermission(session.roles, { screening: ["review_referral"] })
    ) {
      return NextResponse.json(
        {
          success: false,
          forbidden: true,
          error: "Peran aktif Anda tidak memiliki izin RBAC untuk melihat riwayat skrining.",
        },
        { status: 403 },
      );
    }

    const sql = getDb();

    const logs = (await sql`
      SELECT "id", "metadata", "createdAt"
      FROM "AuditLog"
      WHERE "action" = 'TELESCREENING_DASS21'
        AND "actorId" = ${session.userId}
        AND "resourceId" = ${session.childId}
      ORDER BY "createdAt" DESC
      LIMIT 1;
    `) as { id: string; metadata: unknown; createdAt: string | Date }[];

    if (!logs.length) {
      return NextResponse.json(
        {
          success: true,
          hasScreening: false,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const latest = logs[0];
    const metadata =
      typeof latest.metadata === "string"
        ? JSON.parse(latest.metadata)
        : (latest.metadata as Record<string, unknown>);

    return NextResponse.json(
      {
        success: true,
        hasScreening: true,
        screening: {
          id: latest.id,
          createdAt: latest.createdAt,
          ...metadata,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("GET /api/screening error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Gagal mengambil riwayat skrining",
      },
      { status: 500 },
    );
  }
}
