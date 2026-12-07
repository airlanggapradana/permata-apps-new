import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { auth, ensureBetterAuthTables } from "@/lib/betterAuth";
import { getSessionUser, LEGACY_SESSION_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureBetterAuthTables();
    const session = await getSessionUser(req.headers);
    if (session) {
      const sql = getDb();
      await sql`
        INSERT INTO "AuditLog" (
          "id", "actorId", "userId", "action", "resourceType", "resourceId", "metadata", "createdAt"
        )
        VALUES (
          ${crypto.randomUUID()},
          ${session.userId},
          ${session.userId},
          'USER_LOGOUT',
          'User',
          ${session.userId},
          ${JSON.stringify({
            provider: "better-auth",
            activeRole: session.activeRole,
          })}::jsonb,
          NOW()
        );
      `;
    }

    await auth.api.signOut({
      headers: req.headers,
    });
  } catch (err) {
    console.warn("POST /api/auth/logout warning:", err);
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(LEGACY_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
