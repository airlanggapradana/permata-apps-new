"use client";

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";
import { ac, BETTER_AUTH_ROLES } from "@/lib/rbac";

export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [
    adminClient({
      ac,
      roles: BETTER_AUTH_ROLES,
    } as Parameters<typeof adminClient>[0]),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
