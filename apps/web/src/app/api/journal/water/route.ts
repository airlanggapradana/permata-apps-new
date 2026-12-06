import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPgPool } from "@/lib/db";
import { getSessionUser, getUserTreeStats } from "@/lib/auth";
import { isSameOriginRequest } from "@/lib/requestOrigin";
import { WATER_XP } from "@/lib/treeProgress";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          requiresAuth: true,
          error:
            "Silakan masuk ke akun Anda untuk menyiram Pohon Harapan pribadi.",
        },
        { status: 401 },
      );
    }

    const { userId, childId } = session;
    const client = await getPgPool().connect();
    let awardedXp = 0;
    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
        [JSON.stringify(["water", userId, childId])],
      );
      const result = await client.query(
        `INSERT INTO "AuditLog" ("id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt")
         SELECT $1, $2, $2, 'WATER_HOPE_TREE', 'HopeTree', $3, $4::jsonb, NOW()
         WHERE NOT EXISTS (
           SELECT 1 FROM "AuditLog"
           WHERE "actorId" = $2 AND "resourceId" = $3
             AND "action" = 'WATER_HOPE_TREE' AND "createdAt" >= CURRENT_DATE
         )`,
        [randomUUID(), userId, childId, JSON.stringify({ xp: WATER_XP })],
      );
      await client.query("COMMIT");
      if (result.rowCount) awardedXp = WATER_XP;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const treeStats = await getUserTreeStats(userId, childId);
    return NextResponse.json({
      success: true,
      awardedXp,
      alreadyWatered: awardedXp === 0,
      message: awardedXp
        ? `Pohon Harapan disiram. +${awardedXp} XP untuk Pohon Harapan.`
        : "Pohon Harapan sudah disiram hari ini.",
      treeStats,
      treeXp: treeStats.totalXp,
      waterCount: treeStats.waterCount,
    });
  } catch (error) {
    console.error("POST /api/journal/water error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Penyiraman belum terkonfirmasi. Coba siram lagi.",
      },
      { status: 500 },
    );
  }
}
