import crypto from "crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  auth,
  ensureBetterAuthTables,
  hashPasswordSync,
  verifyPasswordSync,
} from "@/lib/betterAuth";
import {
  buildUserRbacSummary,
  hasPermission,
  hasRole,
  normalizeRoleCode,
  normalizeUserRoles,
  resolvePostLoginRedirect,
  type PermataPermissionCheck,
  type RoleCode,
} from "@/lib/rbac";
import {
  calculateTreeStats,
  isTreeSpecies,
  MOOD_FOOD_JOURNAL_PREFIX,
  TreeStats,
} from "@/lib/treeProgress";

export const SESSION_COOKIE_NAME = "permata_ba.session_token";
export const LEGACY_SESSION_COOKIE_NAME = "permata_session";

export interface SessionUser {
  userId: string;
  email: string;
  fullName: string;
  childId: string;
  childName: string;
  roles: RoleCode[];
  activeRole: RoleCode;
  activeRoleLabel: string;
  accessScope: string;
  permissions: readonly string[];
  allowedRoutes: string[];
  preferredLanguage: string;
}

export function hashPassword(password: string): string {
  return hashPasswordSync(password);
}

export function verifyPassword(password: string, storedHash: string): boolean {
  return verifyPasswordSync(password, storedHash);
}

export async function ensureRoleRowsInDb(roleCodes: readonly RoleCode[]): Promise<void> {
  const sql = getDb();
  const labels: Record<RoleCode, string> = {
    CHILD: "Child",
    PARENT_GUARDIAN: "Parent/Guardian",
    TEACHER_COUNSELOR: "Teacher/Counselor",
    VOLUNTEER: "Volunteer",
    PROFESSIONAL: "Professional",
    AUTHORIZED_OFFICER: "Authorized Officer",
    PROGRAM_MANAGER: "Program Manager",
    CONTENT_ADMIN: "Content Admin",
    SUPER_ADMIN: "Super Admin",
  };

  for (const code of roleCodes) {
    await sql`
      INSERT INTO "Role" ("id", "code", "name", "createdAt")
      VALUES (${crypto.randomUUID()}, ${code}, ${labels[code]}, NOW())
      ON CONFLICT ("code") DO NOTHING;
    `;
  }
}

export async function syncDomainUserFromBetterAuth(params: {
  userId: string;
  email: string;
  fullName: string;
  roleCodes: readonly RoleCode[];
  childDisplayName?: string;
  passwordHash?: string;
}): Promise<{
  childId: string;
  childName: string;
  passportId: string;
  roles: RoleCode[];
}> {
  const sql = getDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const fullName = params.fullName.trim() || normalizedEmail || "Pengguna PERMATA";
  const nickname =
    params.childDisplayName?.trim() || fullName.split(" ")[0] || fullName;
  const targetRoles = normalizeUserRoles(params.roleCodes);

  const existingUser = (await sql`
    SELECT "id"
    FROM "User"
    WHERE "id" = ${params.userId} OR LOWER("email") = ${normalizedEmail}
    LIMIT 1;
  `) as { id: string }[];

  if (!existingUser[0]) {
    await sql`
      INSERT INTO "User" (
        "id", "email", "passwordHash", "status", "isVerified", "isActive", "lastLoginAt", "createdAt", "updatedAt"
      )
      VALUES (
        ${params.userId},
        ${normalizedEmail},
        ${params.passwordHash ?? null},
        'ACTIVE',
        true,
        true,
        NOW(),
        NOW(),
        NOW()
      )
      ON CONFLICT ("id") DO NOTHING;
    `;
  }

  const domainUserId = existingUser[0]?.id ?? params.userId;

  const existingProfile = (await sql`
    SELECT "id"
    FROM "UserProfile"
    WHERE "userId" = ${domainUserId}
    LIMIT 1;
  `) as { id: string }[];

  if (!existingProfile[0]) {
    await sql`
      INSERT INTO "UserProfile" (
        "id", "userId", "fullName", "nickname", "preferredLanguage", "languageCode", "createdAt", "updatedAt"
      )
      VALUES (
        ${crypto.randomUUID()},
        ${domainUserId},
        ${fullName},
        ${nickname},
        'id',
        'id',
        NOW(),
        NOW()
      )
      ON CONFLICT ("userId") DO NOTHING;
    `;
  }

  await ensureRoleRowsInDb(targetRoles);

  const existingRoleRows = (await sql`
    SELECT r."code"
    FROM "UserRole" ur
    JOIN "Role" r ON r."id" = ur."roleId"
    WHERE ur."userId" = ${domainUserId};
  `) as { code: string }[];

  let roles: RoleCode[];
  if (existingRoleRows.length === 0) {
    for (const code of targetRoles) {
      const roleRow = (await sql`
        SELECT "id" FROM "Role" WHERE "code" = ${code} LIMIT 1;
      `) as { id: string }[];
      if (roleRow[0]) {
        await sql`
          INSERT INTO "UserRole" ("id", "userId", "roleId", "grantedAt")
          VALUES (${crypto.randomUUID()}, ${domainUserId}, ${roleRow[0].id}, NOW())
          ON CONFLICT DO NOTHING;
        `;
      }
    }
    roles = targetRoles;
  } else {
    roles = normalizeUserRoles(existingRoleRows.map((r) => r.code));
  }

  // Keep Better Auth user role field synchronized with domain RBAC roles
  await sql`
    UPDATE "auth_user"
    SET "role" = ${roles.join(",")}, "updatedAt" = NOW()
    WHERE "id" = ${params.userId};
  `;

  const { childId, childName, passportId } = await ensureUserChildAndPassport({
    userId: domainUserId,
    fullName,
    childDisplayName: nickname,
  });

  return { childId, childName, passportId, roles };
}

export async function ensureUserChildAndPassport(params: {
  userId: string;
  fullName: string;
  childDisplayName?: string;
}): Promise<{ childId: string; childName: string; passportId: string }> {
  const sql = getDb();

  const existingChildren = (await sql`
    SELECT "id", COALESCE("displayName", "nickname", "fullName") AS "name"
    FROM "ChildProfile"
    WHERE "createdByUserId" = ${params.userId}
      AND "deletedAt" IS NULL
    ORDER BY "createdAt" ASC
    LIMIT 1;
  `) as { id: string; name: string | null }[];

  let childId = existingChildren[0]?.id;
  let childName =
    existingChildren[0]?.name ||
    params.childDisplayName ||
    params.fullName.split(" ")[0] ||
    "Penyintas";

  if (!childId) {
    childId = crypto.randomUUID();
    const display =
      params.childDisplayName?.trim() ||
      params.fullName.trim().split(" ")[0] ||
      "Penyintas";
    childName = display;

    await sql`
      INSERT INTO "ChildProfile" (
        "id",
        "createdByUserId",
        "fullName",
        "displayName",
        "nickname",
        "preferredLanguage",
        "isActive",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${childId},
        ${params.userId},
        ${params.fullName.trim()},
        ${display},
        ${display},
        'id',
        true,
        NOW(),
        NOW()
      );
    `;
  }

  const existingPassport = (await sql`
    SELECT "id"
    FROM "SafetyPassport"
    WHERE "childId" = ${childId}
    LIMIT 1;
  `) as { id: string }[];

  let passportId = existingPassport[0]?.id;
  if (!passportId) {
    passportId = crypto.randomUUID();
    const passportCode = `PRM-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
    await sql`
      INSERT INTO "SafetyPassport" (
        "id",
        "childId",
        "passportCode",
        "status",
        "issuedAt",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${passportId},
        ${childId},
        ${passportCode},
        'ACTIVE',
        NOW(),
        NOW(),
        NOW()
      );
    `;
  }

  return { childId, childName, passportId };
}

export async function getSessionUser(requestHeaders?: Headers): Promise<SessionUser | null> {
  try {
    await ensureBetterAuthTables();
    const hdrs = requestHeaders ?? (await headers());
    const betterSession = await auth.api.getSession({
      headers: hdrs,
    });

    if (!betterSession?.user || !betterSession.session) {
      return null;
    }

    const authUser = betterSession.user as {
      id: string;
      email: string;
      name: string;
      role?: string | null;
      banned?: boolean | null;
    };
    const authSession = betterSession.session as {
      id: string;
      activeRole?: string | null;
    };

    if (authUser.banned) {
      return null;
    }

    const sql = getDb();
    const users = (await sql`
      SELECT
        u."id",
        u."email",
        u."isActive",
        u."status",
        u."deletedAt",
        p."fullName",
        p."preferredLanguage"
      FROM "User" u
      LEFT JOIN "UserProfile" p ON p."userId" = u."id"
      WHERE u."id" = ${authUser.id} OR LOWER(u."email") = ${authUser.email.toLowerCase()}
      LIMIT 1;
    `) as {
      id: string;
      email: string | null;
      isActive: boolean;
      status: string | null;
      deletedAt: string | Date | null;
      fullName: string | null;
      preferredLanguage: string | null;
    }[];

    let domainUser = users[0];

    if (domainUser) {
      if (
        !domainUser.isActive ||
        domainUser.deletedAt ||
        (domainUser.status && domainUser.status !== "ACTIVE")
      ) {
        return null;
      }
    } else {
      await syncDomainUserFromBetterAuth({
        userId: authUser.id,
        email: authUser.email,
        fullName: authUser.name,
        roleCodes: normalizeUserRoles(authUser.role),
      });
      domainUser = {
        id: authUser.id,
        email: authUser.email,
        isActive: true,
        status: "ACTIVE",
        deletedAt: null,
        fullName: authUser.name,
        preferredLanguage: "id",
      };
    }

    const roleRows = (await sql`
      SELECT r."code"
      FROM "UserRole" ur
      JOIN "Role" r ON r."id" = ur."roleId"
      WHERE ur."userId" = ${domainUser.id};
    `) as { code: string }[];

    const roles =
      roleRows.length > 0
        ? normalizeUserRoles(roleRows.map((r) => r.code))
        : normalizeUserRoles(authUser.role);

    const requestedActiveRole = normalizeRoleCode(authSession.activeRole);
    const rbac = buildUserRbacSummary(roles, requestedActiveRole);

    const fullName =
      domainUser.fullName || authUser.name || domainUser.email || "Pengguna PERMATA";
    const { childId, childName } = await ensureUserChildAndPassport({
      userId: domainUser.id,
      fullName,
    });

    return {
      userId: domainUser.id,
      email: domainUser.email || authUser.email,
      fullName,
      childId,
      childName,
      roles: rbac.roles,
      activeRole: rbac.activeRole,
      activeRoleLabel: rbac.activeRoleLabel,
      accessScope: rbac.accessScope,
      permissions: rbac.permissions,
      allowedRoutes: rbac.allowedRoutes,
      preferredLanguage: domainUser.preferredLanguage || "id",
    };
  } catch (err) {
    console.warn("getSessionUser error:", err);
    return null;
  }
}

export async function requireSessionRoles(
  allowedRoles: readonly RoleCode[],
  requestHeaders?: Headers,
): Promise<
  | { ok: true; session: SessionUser }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionUser(requestHeaders);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          requiresAuth: true,
          error: "Autentikasi diperlukan untuk mengakses sumber daya ini.",
        },
        { status: 401 },
      ),
    };
  }

  if (!hasRole(session.roles, allowedRoles)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          forbidden: true,
          error: "Peran akun Anda tidak memiliki izin RBAC untuk fitur ini.",
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, session };
}

export async function requireSessionPermission(
  permission: PermataPermissionCheck,
  requestHeaders?: Headers,
): Promise<
  | { ok: true; session: SessionUser }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionUser(requestHeaders);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          requiresAuth: true,
          error: "Autentikasi diperlukan untuk mengakses sumber daya ini.",
        },
        { status: 401 },
      ),
    };
  }

  if (!hasPermission(session.roles, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          forbidden: true,
          error: "Hak akses RBAC akun Anda tidak mencukupi untuk tindakan ini.",
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, session };
}

export async function getUserTreeStats(
  userId: string,
  childId: string,
): Promise<TreeStats> {
  const [stats] = await getDb()<{
    journalCount: number;
    journalXpCount: number;
    waterCount: number;
    breatheCount: number;
    screeningCount: number;
    screeningXpCount: number;
    moodFoodCount: number;
    wateredToday: boolean;
    gameXp: number;
    species: unknown;
    snapshotAt: number;
  }>`
    WITH journal AS (
      SELECT COUNT(*)::int AS "journalCount",
        COUNT(*) FILTER (WHERE "id" NOT LIKE ${`${MOOD_FOOD_JOURNAL_PREFIX}%`})::int AS "journalXpCount"
      FROM "RecoveryJournalEntry"
      WHERE "childId" = ${childId} AND "deletedAt" IS NULL
    ), activities AS (
      SELECT
        COUNT(*) FILTER (WHERE "action" = 'WATER_HOPE_TREE')::int AS "waterCount",
        COUNT(*) FILTER (WHERE "action" = 'BREATHING_EXERCISE')::int AS "breatheCount",
        COUNT(*) FILTER (WHERE "action" = 'TELESCREENING_DASS21')::int AS "screeningCount",
        COUNT(*) FILTER (
          WHERE "action" = 'TELESCREENING_DASS21' AND "metadata"->>'xp' IS DISTINCT FROM '0'
        )::int AS "screeningXpCount",
        COUNT(*) FILTER (WHERE "action" = 'MOOD_FOOD_ANALYSIS')::int AS "moodFoodCount",
        COUNT(*) FILTER (WHERE "action" = 'WATER_HOPE_TREE' AND "createdAt" >= CURRENT_DATE) > 0 AS "wateredToday"
      FROM "AuditLog"
      WHERE "actorId" = ${userId} AND "resourceId" = ${childId}
        AND "action" IN ('WATER_HOPE_TREE', 'BREATHING_EXERCISE', 'TELESCREENING_DASS21', 'MOOD_FOOD_ANALYSIS')
    ), game AS (
      SELECT COALESCE(SUM(r."xp"), 0)::int AS "gameXp"
      FROM "GameDailyReward" r
      JOIN "GameAttempt" a ON a."id" = r."attemptId"
      WHERE r."userId" = ${userId} AND a."childId" = ${childId}
    )
    SELECT journal.*, activities.*, game.*, EXTRACT(EPOCH FROM statement_timestamp())::double precision AS "snapshotAt", (
      SELECT to_jsonb(profile)->>'hopeTreeSpecies'
      FROM "ChildProfile" profile WHERE "id" = ${childId}
    ) AS species
    FROM journal CROSS JOIN activities CROSS JOIN game;
  `;

  return calculateTreeStats({
    ...stats,
    species: isTreeSpecies(stats.species) ? stats.species : null,
  });
}

export function sanitizeNextPath(
  raw: string | null | undefined,
  userRoles?: readonly string[] | null,
  activeRole?: string | null,
): string {
  if (userRoles && userRoles.length > 0) {
    return resolvePostLoginRedirect(userRoles, raw, activeRole);
  }
  if (!raw || typeof raw !== "string") return "/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}
