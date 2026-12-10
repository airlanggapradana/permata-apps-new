import { getDb } from "@/lib/db";
import {
  ensureUserChildAndPassport,
  getUserTreeStats,
  type SessionUser,
} from "@/lib/auth";
import { getRecentTreeRewards } from "@/lib/treeRewardHistory";
import {
  MOOD_FOOD_JOURNAL_PREFIX,
  TREE_SPECIES,
} from "@/lib/treeProgress";
import { BREATHING_GAME_ID } from "@/lib/games/breathing";
import { BAG_GAME_ID } from "@/lib/games/emergencyBag";
import { ROLEPLAY_GAME_ID } from "@/lib/games/roleplay";
import { MINANG_GAME_ID } from "@/lib/games/siagaMinang";
import { QUAKE_GAME_ID } from "@/lib/games/sigapBencana";
import type {
  ChatUserContact,
  ChatUserContext,
  ChatUserEmergencyNeed,
  ChatUserFamilyMember,
  ChatUserGameSummary,
  ChatUserJournalSummary,
  ChatUserMeetingPoint,
  ChatUserScreeningSummary,
} from "@/lib/chatUserContextFormat";

export * from "@/lib/chatUserContextFormat";

const GAME_LABELS: Record<string, string> = {
  [BAG_GAME_ID]: "Tas Siaga Bencana",
  [BREATHING_GAME_ID]: "Napas Tenang",
  [MINANG_GAME_ID]: "Siaga Minang",
  [QUAKE_GAME_ID]: "Sigap Bencana",
  [ROLEPLAY_GAME_ID]: "Roleplay Psikoedukasi",
};

function parseJsonMeta(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

function toIsoStringOrNull(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function safeQuery<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    console.warn("chatUserContext partial query warning:", err);
    return fallback;
  }
}

export async function loadChatUserContext(
  session: SessionUser,
): Promise<ChatUserContext> {
  const sql = getDb();
  const { passportId } = await ensureUserChildAndPassport({
    userId: session.userId,
    fullName: session.fullName,
  });

  const [
    userRows,
    childRows,
    passportRows,
    contactRows,
    familyRows,
    meetingRows,
    needRows,
    journalTodayRows,
    breatheTodayRows,
    recentJournalRows,
    screeningRows,
    moodFoodRows,
    gameRows,
    treeStats,
    recentRewards,
  ] = await Promise.all([
    safeQuery(
      sql`
        SELECT
          u."phoneNumber",
          p."nickname",
          p."bio",
          p."provinceCode",
          p."districtCode",
          p."dateOfBirth",
          p."gender"
        FROM "User" u
        LEFT JOIN "UserProfile" p ON p."userId" = u."id"
        WHERE u."id" = ${session.userId}
        LIMIT 1;
      ` as Promise<
        Array<{
          phoneNumber: string | null;
          nickname: string | null;
          bio: string | null;
          provinceCode: string | null;
          districtCode: string | null;
          dateOfBirth: string | Date | null;
          gender: string | null;
        }>
      >,
      [],
    ),
    safeQuery(
      sql`
        SELECT
          COALESCE("displayName", "nickname", "fullName") AS "displayName",
          "schoolName",
          "gradeLevel",
          "ageGroup",
          "gender",
          COALESCE("dateOfBirth", "birthDate") AS "dateOfBirth",
          "medicalNotes",
          "specialNeeds",
          "hopeTreeSpecies"
        FROM "ChildProfile"
        WHERE "id" = ${session.childId}
          AND "deletedAt" IS NULL
        LIMIT 1;
      ` as Promise<
        Array<{
          displayName: string | null;
          schoolName: string | null;
          gradeLevel: string | null;
          ageGroup: string | null;
          gender: string | null;
          dateOfBirth: string | Date | null;
          medicalNotes: string | null;
          specialNeeds: string | null;
          hopeTreeSpecies: string | null;
        }>
      >,
      [],
    ),
    safeQuery(
      sql`
        SELECT "passportCode", "status"
        FROM "SafetyPassport"
        WHERE "id" = ${passportId} AND "childId" = ${session.childId}
        LIMIT 1;
      ` as Promise<Array<{ passportCode: string | null; status: string }>>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "name", "phone", "relationship", "isPrimary"
        FROM "SafetyPassportContact"
        WHERE "passportId" = ${passportId}
        ORDER BY "isPrimary" DESC, "orderIndex" ASC, "createdAt" ASC
        LIMIT 10;
      ` as Promise<ChatUserContact[]>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "name", "relationship", "phoneNumber"
        FROM "FamilyMember"
        WHERE "passportId" = ${passportId}
        ORDER BY "createdAt" ASC
        LIMIT 15;
      ` as Promise<ChatUserFamilyMember[]>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "name", "address", "description"
        FROM "MeetingPoint"
        WHERE "passportId" = ${passportId}
        ORDER BY "orderIndex" ASC, "createdAt" ASC
        LIMIT 10;
      ` as Promise<ChatUserMeetingPoint[]>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "needType", "description"
        FROM "EmergencyNeed"
        WHERE "passportId" = ${passportId}
        ORDER BY "createdAt" ASC
        LIMIT 15;
      ` as Promise<ChatUserEmergencyNeed[]>,
      [],
    ),
    safeQuery(
      sql`
        SELECT COUNT(*)::int AS count
        FROM "RecoveryJournalEntry"
        WHERE "childId" = ${session.childId}
          AND "deletedAt" IS NULL
          AND "id" NOT LIKE ${`${MOOD_FOOD_JOURNAL_PREFIX}%`}
          AND "createdAt" >= CURRENT_DATE;
      ` as Promise<Array<{ count: number }>>,
      [],
    ),
    safeQuery(
      sql`
        SELECT COUNT(*)::int AS count
        FROM "AuditLog"
        WHERE "actorId" = ${session.userId}
          AND "resourceId" = ${session.childId}
          AND "action" = 'BREATHING_EXERCISE'
          AND "createdAt" >= (DATE_TRUNC('day', NOW() AT TIME ZONE 'Asia/Makassar') AT TIME ZONE 'Asia/Makassar');
      ` as Promise<Array<{ count: number }>>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "title", "content", "mood", "activityType", "privacy", "createdAt"
        FROM "RecoveryJournalEntry"
        WHERE "childId" = ${session.childId}
          AND "deletedAt" IS NULL
          AND "id" NOT LIKE ${`${MOOD_FOOD_JOURNAL_PREFIX}%`}
        ORDER BY "createdAt" DESC
        LIMIT 5;
      ` as Promise<
        Array<{
          title: string | null;
          content: string | null;
          mood: number | null;
          activityType: string | null;
          privacy: string;
          createdAt: string | Date;
        }>
      >,
      [],
    ),
    safeQuery(
      sql`
        SELECT "metadata", "createdAt"
        FROM "AuditLog"
        WHERE "actorId" = ${session.userId}
          AND "resourceId" = ${session.childId}
          AND "action" = 'TELESCREENING_DASS21'
        ORDER BY "createdAt" DESC
        LIMIT 1;
      ` as Promise<Array<{ metadata: unknown; createdAt: string | Date }>>,
      [],
    ),
    safeQuery(
      sql`
        SELECT "metadata", "createdAt"
        FROM "AuditLog"
        WHERE "actorId" = ${session.userId}
          AND "resourceId" = ${session.childId}
          AND "action" = 'MOOD_FOOD_ANALYSIS'
        ORDER BY "createdAt" DESC
        LIMIT 10;
      ` as Promise<Array<{ metadata: unknown; createdAt: string | Date }>>,
      [],
    ),
    safeQuery(
      sql`
        SELECT
          a."gameId",
          COUNT(*)::int AS "attemptsCount",
          COUNT(*) FILTER (WHERE a."status" = 'COMPLETED')::int AS "completedCount",
          COALESCE(SUM(r."xp"), 0)::int AS "totalXp"
        FROM "GameAttempt" a
        LEFT JOIN "GameDailyReward" r ON r."attemptId" = a."id"
        WHERE a."userId" = ${session.userId}
          AND a."childId" = ${session.childId}
        GROUP BY a."gameId"
        ORDER BY MAX(a."startedAt") DESC
        LIMIT 8;
      ` as Promise<
        Array<{
          gameId: string;
          attemptsCount: number;
          completedCount: number;
          totalXp: number;
        }>
      >,
      [],
    ),
    safeQuery(getUserTreeStats(session.userId, session.childId), null),
    safeQuery(getRecentTreeRewards(session.userId, session.childId), []),
  ]);

  const userRow = userRows[0];
  const childRow = childRows[0];
  const passportRow = passportRows[0];

  const filledPassportSections = [
    contactRows.length > 0,
    familyRows.length > 0,
    meetingRows.length > 0,
    needRows.length > 0,
  ].filter(Boolean).length;

  // Map latest screening
  let latestScreening: ChatUserScreeningSummary | null = null;
  const latestScreeningRow = screeningRows[0];
  if (latestScreeningRow) {
    const meta = parseJsonMeta(latestScreeningRow.metadata);
    const depressionLevel =
      typeof meta.depressionLevel === "string" ? meta.depressionLevel : null;
    const anxietyLevel =
      typeof meta.anxietyLevel === "string" ? meta.anxietyLevel : null;
    const stressLevel =
      typeof meta.stressLevel === "string" ? meta.stressLevel : null;
    const levels = [depressionLevel, anxietyLevel, stressLevel].filter(
      (v): v is string => Boolean(v),
    );
    let summaryLabel = "Normal (Stabil)";
    if (levels.includes("Sangat Berat") || levels.includes("Berat")) {
      summaryLabel = "Perlu Perhatian";
    } else if (levels.includes("Sedang")) {
      summaryLabel = "Sedang";
    }
    latestScreening = {
      createdAt:
        toIsoStringOrNull(latestScreeningRow.createdAt) ??
        new Date().toISOString(),
      depressionScore:
        typeof meta.depression === "number"
          ? meta.depression
          : typeof meta.depressionScore === "number"
            ? meta.depressionScore
            : null,
      depressionLevel,
      anxietyScore:
        typeof meta.anxiety === "number"
          ? meta.anxiety
          : typeof meta.anxietyScore === "number"
            ? meta.anxietyScore
            : null,
      anxietyLevel,
      stressScore:
        typeof meta.stress === "number"
          ? meta.stress
          : typeof meta.stressScore === "number"
            ? meta.stressScore
            : null,
      stressLevel,
      summaryLabel,
    };
  }

  // Map recent journals
  const recentJournals: ChatUserJournalSummary[] = recentJournalRows.map((r) => ({
    createdAt: toIsoStringOrNull(r.createdAt) ?? new Date().toISOString(),
    title: r.title,
    mood: r.mood,
    contentSnippet: r.content ?? "",
    culture: r.activityType,
    privacy: r.privacy,
  }));

  // Map Mood + Food summary
  const parsedMoodFoods = moodFoodRows.map((r) => {
    const meta = parseJsonMeta(r.metadata);
    const analysis = parseJsonMeta(meta.analysis);
    const score =
      typeof meta.gutBrainScore === "number"
        ? meta.gutBrainScore
        : typeof analysis.gutBrainScore === "number"
          ? analysis.gutBrainScore
          : null;
    return {
      createdAt: toIsoStringOrNull(r.createdAt) ?? new Date().toISOString(),
      foodName:
        (typeof meta.foodName === "string" && meta.foodName) ||
        (typeof analysis.detectedFood === "string" && analysis.detectedFood) ||
        "Santapan Posko",
      mood: typeof meta.mood === "string" ? meta.mood : "netral",
      symptoms: Array.isArray(meta.symptoms)
        ? meta.symptoms.filter((s): s is string => typeof s === "string")
        : [],
      gutBrainScore: score,
      gutBrainStatus:
        typeof analysis.gutBrainStatus === "string"
          ? analysis.gutBrainStatus
          : null,
    };
  });
  const numericScores = parsedMoodFoods
    .map((m) => m.gutBrainScore)
    .filter((s): s is number => typeof s === "number");
  const averageGutBrainScore =
    numericScores.length > 0
      ? Math.round(
          numericScores.reduce((sum, s) => sum + s, 0) / numericScores.length,
        )
      : null;

  // Map Games
  const games: ChatUserGameSummary[] = gameRows.map((g) => ({
    gameId: g.gameId,
    label: GAME_LABELS[g.gameId] ?? g.gameId,
    attemptsCount: g.attemptsCount,
    completedCount: g.completedCount,
    totalXp: g.totalXp,
  }));

  // Resolve species display name
  const speciesId = treeStats?.species ?? childRow?.hopeTreeSpecies ?? null;
  const speciesName =
    TREE_SPECIES.find((s) => s.id === speciesId)?.name ?? speciesId;

  return {
    account: {
      fullName: session.fullName,
      childName: childRow?.displayName || session.childName,
      nickname: userRow?.nickname ?? null,
      email: session.email,
      phoneNumber: userRow?.phoneNumber ?? null,
      activeRole: session.activeRole,
      activeRoleLabel: session.activeRoleLabel,
      roles: [...session.roles],
      accessScope: session.accessScope,
      preferredLanguage: session.preferredLanguage,
      bio: userRow?.bio ?? null,
      provinceCode: userRow?.provinceCode ?? null,
      districtCode: userRow?.districtCode ?? null,
      dateOfBirth: toIsoStringOrNull(userRow?.dateOfBirth),
      gender: userRow?.gender ?? null,
    },
    childProfile: {
      displayName: childRow?.displayName || session.childName,
      schoolName: childRow?.schoolName ?? null,
      gradeLevel: childRow?.gradeLevel ?? null,
      ageGroup: childRow?.ageGroup ?? null,
      gender: childRow?.gender ?? null,
      dateOfBirth: toIsoStringOrNull(childRow?.dateOfBirth),
      medicalNotes: childRow?.medicalNotes ?? null,
      specialNeeds: childRow?.specialNeeds ?? null,
      hopeTreeSpecies: speciesId,
    },
    safetyPassport: {
      passportCode: passportRow?.passportCode ?? null,
      status: passportRow?.status ?? "ACTIVE",
      completenessPercent: Math.round((filledPassportSections / 4) * 100),
      contacts: contactRows,
      familyMembers: familyRows,
      meetingPoints: meetingRows,
      emergencyNeeds: needRows,
    },
    hopeTree: {
      speciesName,
      level: treeStats?.level ?? 1,
      levelName: treeStats?.levelName ?? "Lv 1: Benih Asa",
      stageName: treeStats?.stageName ?? "Benih Tertanam",
      nextLevelName: treeStats?.nextLevelName ?? "Lv 2: Tunas Muda",
      totalXp: treeStats?.totalXp ?? 150,
      targetXp: treeStats?.targetXp ?? 250,
      progressPercent: treeStats?.progressPercent ?? 60,
      journalCount: treeStats?.journalCount ?? 0,
      waterCount: treeStats?.waterCount ?? 0,
      breatheCount: treeStats?.breatheCount ?? 0,
      screeningCount: treeStats?.screeningCount ?? 0,
      moodFoodCount: treeStats?.moodFoodCount ?? 0,
      gameXp: treeStats?.gameXp ?? 0,
      wateredToday: treeStats?.wateredToday ?? false,
      recentRewards,
    },
    dailyStatus: {
      journaledToday: (journalTodayRows[0]?.count ?? 0) > 0,
      breathedToday: (breatheTodayRows[0]?.count ?? 0) > 0,
      wateredToday: treeStats?.wateredToday ?? false,
    },
    latestScreening,
    recentJournals,
    moodFood: {
      totalAnalyses: Math.max(
        treeStats?.moodFoodCount ?? 0,
        parsedMoodFoods.length,
      ),
      averageGutBrainScore,
      latest: parsedMoodFoods[0] ?? null,
    },
    games,
  };
}
