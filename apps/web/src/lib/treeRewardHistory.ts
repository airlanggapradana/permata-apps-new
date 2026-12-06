import { getDb } from "@/lib/db";
import { BREATHING_GAME_ID, BREATHING_XP } from "@/lib/games/breathing";
import { BAG_GAME_ID } from "@/lib/games/emergencyBag";
import { ROLEPLAY_GAME_ID } from "@/lib/games/roleplay";
import { MINANG_GAME_ID } from "@/lib/games/siagaMinang";
import { QUAKE_GAME_ID } from "@/lib/games/sigapBencana";
import {
  JOURNAL_XP,
  MOOD_FOOD_JOURNAL_PREFIX,
  MOOD_FOOD_XP,
  SCREENING_XP,
  WATER_XP,
} from "@/lib/treeProgress";

export type TreeRewardEntry = {
  label: string;
  xp: number;
  createdAt: string;
};

const activityLabels = {
  JOURNAL: "Jurnal Hikmah",
  MOOD_FOOD_JOURNAL: "Catatan Mood Food",
  MOOD_FOOD_ANALYSIS: "Mood Food",
  WATER_HOPE_TREE: "Siram Pohon",
  BREATHING_EXERCISE: "Latihan Napas",
  TELESCREENING_DASS21: "Tele-Screening",
  GAME: "Game Center",
};

const gameLabels = new Map([
  [BAG_GAME_ID, "Tas Siaga Bencana"],
  [BREATHING_GAME_ID, "Napas Tenang"],
  [MINANG_GAME_ID, "Siaga Minang"],
  [QUAKE_GAME_ID, "Sigap Bencana"],
  [ROLEPLAY_GAME_ID, "Roleplay Psikoedukasi"],
]);

export async function getRecentTreeRewards(
  userId: string,
  childId: string,
): Promise<TreeRewardEntry[]> {
  const rewards = await getDb()<{
    activity: keyof typeof activityLabels;
    gameId: string | null;
    xp: number;
    createdAt: Date | string;
  }>`
    SELECT activity, "gameId", xp, "createdAt"
    FROM (
      SELECT
        CASE WHEN "activityType" = 'MOOD_FOOD' THEN 'MOOD_FOOD_JOURNAL' ELSE 'JOURNAL' END AS activity,
        NULL::text AS "gameId", ${JOURNAL_XP}::int AS xp, "createdAt", "id"
      FROM "RecoveryJournalEntry"
      WHERE "childId" = ${childId} AND "deletedAt" IS NULL
        AND "id" NOT LIKE ${`${MOOD_FOOD_JOURNAL_PREFIX}%`}

      UNION ALL

      SELECT
        "action" AS activity, NULL::text AS "gameId",
        CASE "action"
          WHEN 'WATER_HOPE_TREE' THEN ${WATER_XP}::int
          WHEN 'BREATHING_EXERCISE' THEN ${BREATHING_XP}::int
          WHEN 'MOOD_FOOD_ANALYSIS' THEN ${MOOD_FOOD_XP}::int
          WHEN 'TELESCREENING_DASS21' THEN ${SCREENING_XP}::int
        END AS xp,
        "createdAt", "id"
      FROM "AuditLog"
      WHERE "actorId" = ${userId} AND "resourceId" = ${childId}
        AND (
          "action" IN ('WATER_HOPE_TREE', 'BREATHING_EXERCISE', 'MOOD_FOOD_ANALYSIS')
          OR ("action" = 'TELESCREENING_DASS21' AND "metadata"->>'xp' IS DISTINCT FROM '0')
        )

      UNION ALL

      SELECT 'GAME' AS activity, reward."gameId", reward.xp, reward."createdAt", reward."id"
      FROM "GameDailyReward" reward
      JOIN "GameAttempt" attempt ON attempt."id" = reward."attemptId"
      WHERE reward."userId" = ${userId} AND attempt."userId" = ${userId}
        AND attempt."childId" = ${childId} AND reward.xp > 0
    ) rewards
    ORDER BY "createdAt" DESC, activity, "id" DESC
    LIMIT 3;
  `;

  return rewards.map(({ activity, gameId, xp, createdAt }) => ({
    label:
      (gameId ? gameLabels.get(gameId) : undefined) ?? activityLabels[activity],
    xp,
    createdAt: new Date(createdAt).toISOString(),
  }));
}
