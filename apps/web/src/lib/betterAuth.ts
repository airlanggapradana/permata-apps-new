import crypto from "crypto";
import { promisify } from "util";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { getDb, getPgPool } from "@/lib/db";
import {
  ac,
  BETTER_AUTH_ROLES,
  normalizeUserRoles,
  type RoleCode,
} from "@/lib/rbac";

const scryptAsync = promisify(crypto.scrypt);

export function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export function verifyPasswordSync(password: string, storedHash: string): boolean {
  if (!storedHash) {
    crypto.scryptSync(password || "dummy", "dummy-salt", 64);
    return false;
  }

  let salt = "";
  let originalHex = "";

  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) {
      crypto.scryptSync(password || "dummy", "dummy-salt", 64);
      return false;
    }
    [, salt, originalHex] = parts;
  } else if (storedHash.includes(":")) {
    const parts = storedHash.split(":");
    if (parts.length !== 2) {
      crypto.scryptSync(password || "dummy", "dummy-salt", 64);
      return false;
    }
    [salt, originalHex] = parts;
  } else {
    crypto.scryptSync(password || "dummy", "dummy-salt", 64);
    return false;
  }

  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  } catch {
    return false;
  }
}

export async function verifyPasswordAsync(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash) {
    await scryptAsync(password || "dummy", "dummy-salt", 64);
    return false;
  }

  let salt = "";
  let originalHex = "";

  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) {
      await scryptAsync(password || "dummy", "dummy-salt", 64);
      return false;
    }
    [, salt, originalHex] = parts;
  } else if (storedHash.includes(":")) {
    const parts = storedHash.split(":");
    if (parts.length !== 2) {
      await scryptAsync(password || "dummy", "dummy-salt", 64);
      return false;
    }
    [salt, originalHex] = parts;
  } else {
    await scryptAsync(password || "dummy", "dummy-salt", 64);
    return false;
  }

  try {
    const derivedBuf = (await scryptAsync(password, salt, 64)) as Buffer;
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  } catch {
    return false;
  }
}

function getBetterAuthSecret(): string {
  const configured =
    process.env.BETTER_AUTH_SECRET ||
    process.env.AUTH_SESSION_SECRET ||
    process.env.ACCESS_TOKEN_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }
  const seed =
    configured ||
    process.env.DATABASE_URL ||
    "permata-local-development-fallback";
  return crypto
    .createHash("sha256")
    .update(`permata-better-auth-secret:${seed}`)
    .digest("hex");
}

function getBetterAuthBaseUrl(): string {
  if (process.env.BETTER_AUTH_URL) {
    return process.env.BETTER_AUTH_URL.replace(/\/+$/, "");
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//, "")}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`;
  }
  return "http://localhost:3000";
}

function getTrustedOrigins(): string[] {
  const origins = new Set<string>([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    getBetterAuthBaseUrl(),
  ]);

  const extras = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.WEB_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];

  for (const item of extras) {
    if (item && /^https?:\/\//.test(item)) {
      origins.add(item.replace(/\/+$/, ""));
    }
  }

  return Array.from(origins);
}

export const auth = betterAuth({
  database: getPgPool(),
  secret: getBetterAuthSecret(),
  baseURL: getBetterAuthBaseUrl(),
  basePath: "/api/auth",
  trustedOrigins: getTrustedOrigins(),
  user: {
    modelName: "auth_user",
  },
  session: {
    modelName: "auth_session",
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    additionalFields: {
      activeRole: {
        type: "string",
        required: false,
      },
    },
  },
  account: {
    modelName: "auth_account",
  },
  verification: {
    modelName: "auth_verification",
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    password: {
      hash: hashPasswordAsync,
      verify: ({ password, hash }) => verifyPasswordAsync(password, hash),
    },
  },
  advanced: {
    cookiePrefix: "permata_ba",
    useSecureCookies: process.env.NODE_ENV === "production",
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  plugins: [
    admin({
      ac,
      roles: BETTER_AUTH_ROLES,
      defaultRole: "CHILD",
      adminRoles: ["SUPER_ADMIN"],
    }),
    nextCookies(),
  ],
});

export type BetterAuthSession = typeof auth.$Infer.Session;

let ensureTablesPromise: Promise<void> | null = null;

/**
 * Ensures Better Auth tables exist even in local environments where Prisma migrations
 * have not yet been executed manually. Runs once per process lifetime.
 */
export async function ensureBetterAuthTables(): Promise<void> {
  if (!ensureTablesPromise) {
    ensureTablesPromise = (async () => {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "auth_user" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "emailVerified" BOOLEAN NOT NULL DEFAULT false,
          "image" TEXT,
          "role" TEXT DEFAULT 'CHILD',
          "banned" BOOLEAN DEFAULT false,
          "banReason" TEXT,
          "banExpires" TIMESTAMP(3),
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "auth_user_pkey" PRIMARY KEY ("id")
        );

        CREATE TABLE IF NOT EXISTS "auth_session" (
          "id" TEXT NOT NULL,
          "expiresAt" TIMESTAMP(3) NOT NULL,
          "token" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "ipAddress" TEXT,
          "userAgent" TEXT,
          "userId" TEXT NOT NULL,
          "impersonatedBy" TEXT,
          "activeRole" TEXT,
          CONSTRAINT "auth_session_pkey" PRIMARY KEY ("id")
        );

        CREATE TABLE IF NOT EXISTS "auth_account" (
          "id" TEXT NOT NULL,
          "accountId" TEXT NOT NULL,
          "providerId" TEXT NOT NULL,
          "userId" TEXT NOT NULL,
          "accessToken" TEXT,
          "refreshToken" TEXT,
          "idToken" TEXT,
          "accessTokenExpiresAt" TIMESTAMP(3),
          "refreshTokenExpiresAt" TIMESTAMP(3),
          "scope" TEXT,
          "password" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "auth_account_pkey" PRIMARY KEY ("id")
        );

        CREATE TABLE IF NOT EXISTS "auth_verification" (
          "id" TEXT NOT NULL,
          "identifier" TEXT NOT NULL,
          "value" TEXT NOT NULL,
          "expiresAt" TIMESTAMP(3) NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "auth_verification_pkey" PRIMARY KEY ("id")
        );

        ALTER TABLE "auth_session" ADD COLUMN IF NOT EXISTS "activeRole" TEXT;
        ALTER TABLE "auth_session" ADD COLUMN IF NOT EXISTS "impersonatedBy" TEXT;
        ALTER TABLE "auth_user" ADD COLUMN IF NOT EXISTS "role" TEXT DEFAULT 'CHILD';
        ALTER TABLE "auth_user" ADD COLUMN IF NOT EXISTS "banned" BOOLEAN DEFAULT false;
        ALTER TABLE "auth_user" ADD COLUMN IF NOT EXISTS "banReason" TEXT;
        ALTER TABLE "auth_user" ADD COLUMN IF NOT EXISTS "banExpires" TIMESTAMP(3);

        CREATE UNIQUE INDEX IF NOT EXISTS "auth_user_email_key" ON "auth_user"("email");
        CREATE UNIQUE INDEX IF NOT EXISTS "auth_session_token_key" ON "auth_session"("token");
        CREATE INDEX IF NOT EXISTS "auth_session_userId_idx" ON "auth_session"("userId");
        CREATE INDEX IF NOT EXISTS "auth_account_userId_idx" ON "auth_account"("userId");
        CREATE INDEX IF NOT EXISTS "auth_verification_identifier_idx" ON "auth_verification"("identifier");
      `);
    })().catch((err) => {
      ensureTablesPromise = null;
      throw err;
    });
  }
  return ensureTablesPromise;
}

/**
 * Lazily migrates a pre-Better-Auth user from the legacy PERMATA "User" table
 * into "auth_user" + "auth_account" on first login when their password matches.
 */
export async function syncLegacyUserToBetterAuth(
  email: string,
  plainPassword: string,
): Promise<{ migrated: boolean; roles: RoleCode[] }> {
  await ensureBetterAuthTables();
  const sql = getDb();

  const existingAuthUser = (await sql`
    SELECT "id", "role"
    FROM "auth_user"
    WHERE LOWER("email") = ${email}
    LIMIT 1;
  `) as { id: string; role: string | null }[];

  if (existingAuthUser[0]) {
    const domainRoles = (await sql`
      SELECT r."code"
      FROM "UserRole" ur
      JOIN "Role" r ON r."id" = ur."roleId"
      WHERE ur."userId" = ${existingAuthUser[0].id};
    `) as { code: string }[];
    const roles =
      domainRoles.length > 0
        ? normalizeUserRoles(domainRoles.map((r) => r.code))
        : normalizeUserRoles(existingAuthUser[0].role);
    return { migrated: false, roles };
  }

  const legacyRows = (await sql`
    SELECT
      u."id",
      u."email",
      u."passwordHash",
      u."isVerified",
      u."isActive",
      u."status",
      u."deletedAt",
      p."fullName"
    FROM "User" u
    LEFT JOIN "UserProfile" p ON p."userId" = u."id"
    WHERE LOWER(u."email") = ${email}
    LIMIT 1;
  `) as {
    id: string;
    email: string | null;
    passwordHash: string | null;
    isVerified: boolean;
    isActive: boolean;
    status: string | null;
    deletedAt: string | Date | null;
    fullName: string | null;
  }[];

  const legacy = legacyRows[0];
  if (
    !legacy ||
    !legacy.passwordHash ||
    !legacy.isActive ||
    legacy.deletedAt ||
    (legacy.status && legacy.status !== "ACTIVE")
  ) {
    return { migrated: false, roles: [] };
  }

  const passwordValid = await verifyPasswordAsync(
    plainPassword,
    legacy.passwordHash,
  );
  if (!passwordValid) {
    return { migrated: false, roles: [] };
  }

  const roleRows = (await sql`
    SELECT r."code"
    FROM "UserRole" ur
    JOIN "Role" r ON r."id" = ur."roleId"
    WHERE ur."userId" = ${legacy.id};
  `) as { code: string }[];

  const roles = normalizeUserRoles(roleRows.map((r) => r.code));
  const roleString = roles.join(",");
  const fullName = legacy.fullName || legacy.email || "Pengguna PERMATA";

  await sql`
    INSERT INTO "auth_user" (
      "id", "name", "email", "emailVerified", "role", "banned", "createdAt", "updatedAt"
    )
    VALUES (
      ${legacy.id},
      ${fullName},
      ${(legacy.email || email).toLowerCase()},
      ${legacy.isVerified},
      ${roleString},
      false,
      NOW(),
      NOW()
    )
    ON CONFLICT ("email") DO UPDATE
      SET "name" = EXCLUDED."name",
          "role" = EXCLUDED."role",
          "updatedAt" = NOW();
  `;

  const existingAccount = (await sql`
    SELECT "id"
    FROM "auth_account"
    WHERE "userId" = ${legacy.id} AND "providerId" = 'credential'
    LIMIT 1;
  `) as { id: string }[];

  if (!existingAccount[0]) {
    await sql`
      INSERT INTO "auth_account" (
        "id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt"
      )
      VALUES (
        ${crypto.randomUUID()},
        ${legacy.id},
        'credential',
        ${legacy.id},
        ${legacy.passwordHash},
        NOW(),
        NOW()
      );
    `;
  }

  return { migrated: true, roles };
}
