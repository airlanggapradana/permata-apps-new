import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  auth,
  ensureBetterAuthTables,
  syncLegacyUserToBetterAuth,
  verifyPasswordAsync,
} from "@/lib/betterAuth";
import {
  getUserTreeStats,
  LEGACY_SESSION_COOKIE_NAME,
  syncDomainUserFromBetterAuth,
} from "@/lib/auth";
import {
  buildUserRbacSummary,
  normalizeUserRoles,
  resolvePostLoginRedirect,
  validateLoginRoleAccess,
} from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const requestedRole =
      typeof body.roleCode === "string" ? body.roleCode.trim().toUpperCase() : undefined;
    const requestedNext =
      typeof body.next === "string" ? body.next : undefined;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email dan kata sandi wajib diisi." },
        { status: 400 },
      );
    }

    await ensureBetterAuthTables();
    // Migrate pre-Better-Auth users lazily on first login if their credentials match
    await syncLegacyUserToBetterAuth(email, password);

    const sql = getDb();
    const authUserRows = (await sql`
      SELECT
        au."id",
        au."name",
        au."email",
        au."role",
        au."banned",
        aa."password" AS "accountPassword",
        u."id" AS "domainUserId",
        u."status" AS "domainStatus",
        u."isActive" AS "domainIsActive",
        u."deletedAt" AS "domainDeletedAt",
        p."fullName" AS "profileFullName",
        p."preferredLanguage" AS "preferredLanguage"
      FROM "auth_user" au
      LEFT JOIN "auth_account" aa
        ON aa."userId" = au."id" AND aa."providerId" = 'credential'
      LEFT JOIN "User" u
        ON u."id" = au."id" OR LOWER(u."email") = LOWER(au."email")
      LEFT JOIN "UserProfile" p
        ON p."userId" = u."id"
      WHERE LOWER(au."email") = ${email}
      LIMIT 1;
    `) as {
      id: string;
      name: string;
      email: string;
      role: string | null;
      banned: boolean | null;
      accountPassword: string | null;
      domainUserId: string | null;
      domainStatus: string | null;
      domainIsActive: boolean | null;
      domainDeletedAt: string | Date | null;
      profileFullName: string | null;
      preferredLanguage: string | null;
    }[];

    const record = authUserRows[0];
    const passwordValid = await verifyPasswordAsync(
      password,
      record?.accountPassword || "",
    );

    if (!record || !passwordValid) {
      return NextResponse.json(
        { success: false, error: "Email atau kata sandi salah." },
        { status: 401 },
      );
    }

    if (
      record.banned ||
      record.domainIsActive === false ||
      record.domainDeletedAt ||
      (record.domainStatus && record.domainStatus !== "ACTIVE")
    ) {
      return NextResponse.json(
        { success: false, error: "Akun ini sedang tidak aktif." },
        { status: 403 },
      );
    }

    const domainUserId = record.domainUserId || record.id;
    const roleRows = (await sql`
      SELECT r."code"
      FROM "UserRole" ur
      JOIN "Role" r ON r."id" = ur."roleId"
      WHERE ur."userId" = ${domainUserId};
    `) as { code: string }[];

    const userRoles =
      roleRows.length > 0
        ? normalizeUserRoles(roleRows.map((r) => r.code))
        : normalizeUserRoles(record.role);

    // Enforce RBAC role matching BEFORE issuing a Better Auth session
    const roleCheck = validateLoginRoleAccess(userRoles, requestedRole);
    if (!roleCheck.allowed) {
      await sql`
        INSERT INTO "AuditLog" (
          "id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt"
        )
        VALUES (
          ${crypto.randomUUID()},
          ${domainUserId},
          ${domainUserId},
          'USER_LOGIN_ROLE_DENIED',
          'User',
          ${domainUserId},
          ${JSON.stringify({
            requestedRole: requestedRole ?? null,
            actualRoles: roleCheck.userRoles,
          })}::jsonb,
          NOW()
        );
      `.catch(() => {});

      return NextResponse.json(
        {
          success: false,
          code: "RBAC_ROLE_MISMATCH",
          error: roleCheck.error,
          suggestedRole: roleCheck.suggestedRole,
          allowedRoles: roleCheck.userRoles,
        },
        { status: 403 },
      );
    }

    // Create Better Auth session & set HttpOnly cookie via nextCookies plugin
    const signInResult = await auth.api.signInEmail({
      body: {
        email: record.email,
        password,
      },
      headers: req.headers,
    });

    if (signInResult?.token) {
      await sql`
        UPDATE "auth_session"
        SET "activeRole" = ${roleCheck.activeRole}, "updatedAt" = NOW()
        WHERE "token" = ${signInResult.token};
      `;
    }

    const fullName =
      record.profileFullName || record.name || record.email || "Pengguna PERMATA";

    const synced = await syncDomainUserFromBetterAuth({
      userId: record.id,
      email: record.email,
      fullName,
      roleCodes: roleCheck.userRoles,
    });

    await sql`
      UPDATE "User"
      SET "lastLoginAt" = NOW(), "updatedAt" = NOW()
      WHERE "id" = ${domainUserId};
    `;

    await sql`
      INSERT INTO "AuditLog" (
        "id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt"
      )
      VALUES (
        ${crypto.randomUUID()},
        ${domainUserId},
        ${domainUserId},
        'USER_LOGIN',
        'User',
        ${domainUserId},
        ${JSON.stringify({
          provider: "better-auth",
          activeRole: roleCheck.activeRole,
          roles: synced.roles,
        })}::jsonb,
        NOW()
      );
    `;

    const treeStats = await getUserTreeStats(domainUserId, synced.childId);
    const rbac = buildUserRbacSummary(synced.roles, roleCheck.activeRole);
    const redirectTo = resolvePostLoginRedirect(
      synced.roles,
      requestedNext,
      roleCheck.activeRole,
    );

    const res = NextResponse.json({
      success: true,
      redirectTo,
      user: {
        userId: domainUserId,
        email: record.email,
        fullName,
        childId: synced.childId,
        childName: synced.childName,
        roles: rbac.roles,
        activeRole: rbac.activeRole,
        activeRoleLabel: rbac.activeRoleLabel,
        accessScope: rbac.accessScope,
        permissions: rbac.permissions,
        allowedRoutes: rbac.allowedRoutes,
        preferredLanguage: record.preferredLanguage || "id",
      },
      treeStats,
    });

    // Clear any legacy pre-Better-Auth cookie
    res.cookies.set(LEGACY_SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return res;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Gagal memproses login. Periksa koneksi database Anda.",
      },
      { status: 500 },
    );
  }
}
