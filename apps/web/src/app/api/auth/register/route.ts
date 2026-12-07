import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  auth,
  ensureBetterAuthTables,
  hashPasswordAsync,
} from "@/lib/betterAuth";
import {
  getUserTreeStats,
  LEGACY_SESSION_COOKIE_NAME,
  syncDomainUserFromBetterAuth,
} from "@/lib/auth";
import {
  buildUserRbacSummary,
  getRoleLabel,
  isSelfRegistrableRole,
  normalizeRoleCode,
  type RoleCode,
} from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const childDisplayName =
      typeof body.childDisplayName === "string"
        ? body.childDisplayName.trim()
        : "";

    let roleCode: RoleCode = "CHILD";
    if (typeof body.roleCode === "string" && body.roleCode.trim().length > 0) {
      const normalized = normalizeRoleCode(body.roleCode);
      if (!normalized) {
        return NextResponse.json(
          { success: false, error: "Peran pengguna yang dipilih tidak valid." },
          { status: 400 },
        );
      }
      if (!isSelfRegistrableRole(normalized)) {
        return NextResponse.json(
          {
            success: false,
            code: "RBAC_ROLE_RESTRICTED",
            error: `Peran ${getRoleLabel(normalized)} hanya dapat ditetapkan oleh Super Admin PERMATA. Silakan pilih peran pendaftaran mandiri.`,
          },
          { status: 403 },
        );
      }
      roleCode = normalized;
    }

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Nama lengkap minimal 2 karakter." },
        { status: 400 },
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Format alamat email tidak valid." },
        { status: 400 },
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          success: false,
          error: "Kata sandi harus terdiri dari 8 sampai 128 karakter.",
        },
        { status: 400 },
      );
    }

    await ensureBetterAuthTables();
    const sql = getDb();

    const [existingDomain, existingAuth] = await Promise.all([
      sql`SELECT "id" FROM "User" WHERE LOWER("email") = ${email} LIMIT 1;` as Promise<
        { id: string }[]
      >,
      sql`SELECT "id" FROM "auth_user" WHERE LOWER("email") = ${email} LIMIT 1;` as Promise<
        { id: string }[]
      >,
    ]);

    if (existingDomain.length > 0 || existingAuth.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Email sudah terdaftar. Silakan masuk menggunakan akun Anda atau gunakan email lain.",
        },
        { status: 409 },
      );
    }

    // Create Better Auth user, credential account, and active HttpOnly session
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: fullName,
      },
      headers: req.headers,
    });

    const userId = signUpResult.user.id;
    const nickname = childDisplayName || fullName.split(" ")[0] || fullName;
    const passwordHash = await hashPasswordAsync(password);

    const synced = await syncDomainUserFromBetterAuth({
      userId,
      email,
      fullName,
      roleCodes: [roleCode],
      childDisplayName: nickname,
      passwordHash,
    });

    if (signUpResult.token) {
      await sql`
        UPDATE "auth_session"
        SET "activeRole" = ${roleCode}, "updatedAt" = NOW()
        WHERE "token" = ${signUpResult.token};
      `;
    }

    await sql`
      INSERT INTO "AuditLog" (
        "id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt"
      )
      VALUES (
        ${crypto.randomUUID()},
        ${userId},
        ${userId},
        'USER_REGISTER',
        'User',
        ${userId},
        ${JSON.stringify({
          provider: "better-auth",
          roleCode,
        })}::jsonb,
        NOW()
      );
    `;

    const treeStats = await getUserTreeStats(userId, synced.childId);
    const rbac = buildUserRbacSummary(synced.roles, roleCode);

    const res = NextResponse.json(
      {
        success: true,
        redirectTo: "/tele-screening",
        user: {
          userId,
          email,
          fullName,
          childId: synced.childId,
          childName: synced.childName,
          roles: rbac.roles,
          activeRole: rbac.activeRole,
          activeRoleLabel: rbac.activeRoleLabel,
          accessScope: rbac.accessScope,
          permissions: rbac.permissions,
          allowedRoutes: rbac.allowedRoutes,
          preferredLanguage: "id",
        },
        treeStats,
      },
      { status: 201 },
    );

    res.cookies.set(LEGACY_SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return res;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Gagal mendaftarkan akun. Periksa koneksi database Anda.",
      },
      { status: 500 },
    );
  }
}
