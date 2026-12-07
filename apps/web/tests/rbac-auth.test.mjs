import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import { promisify } from "node:util";
import ts from "typescript";
import * as betterAuthAccess from "better-auth/plugins/access";
import * as betterAuthAdminAccess from "better-auth/plugins/admin/access";

const compileTs = (relativePath) =>
  ts.transpileModule(
    readFileSync(new URL(relativePath, import.meta.url), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    },
  ).outputText;

function loadRbacModule() {
  const exports = {};
  const moduleObj = { exports };
  vm.runInNewContext(compileTs("../src/lib/rbac.ts"), {
    exports,
    module: moduleObj,
    require: (name) => {
      if (name === "better-auth/plugins/access") return betterAuthAccess;
      if (name === "better-auth/plugins/admin/access")
        return betterAuthAdminAccess;
      throw new Error(`Unexpected import in rbac.ts: ${name}`);
    },
  });
  return moduleObj.exports;
}

const rbac = loadRbacModule();

test("all 9 PERMATA roles exist in ROLE_CODES, ROLE_DEFINITIONS, and BETTER_AUTH_ROLES", () => {
  const expected = [
    "CHILD",
    "PARENT_GUARDIAN",
    "TEACHER_COUNSELOR",
    "VOLUNTEER",
    "PROFESSIONAL",
    "AUTHORIZED_OFFICER",
    "PROGRAM_MANAGER",
    "CONTENT_ADMIN",
    "SUPER_ADMIN",
  ];

  assert.deepEqual([...rbac.ROLE_CODES], expected);
  assert.equal(rbac.ROLE_DEFINITIONS.length, 9);

  for (const code of expected) {
    assert.ok(rbac.BETTER_AUTH_ROLES[code], `Missing Better Auth role: ${code}`);
    const def = rbac.getRoleDefinition(code);
    assert.equal(def.code, code);
    assert.ok(def.label.length > 0);
    assert.ok(def.accessScope.length > 0);
    assert.ok(def.permissionSummary.length > 0);
    assert.ok(def.allowedRoutes.includes("/dashboard"));
  }
});

test("only the 4 community/user roles are self-registrable; 5 privileged roles require admin assignment", () => {
  for (const code of [
    "CHILD",
    "PARENT_GUARDIAN",
    "TEACHER_COUNSELOR",
    "VOLUNTEER",
  ]) {
    assert.equal(rbac.isSelfRegistrableRole(code), true, code);
  }
  for (const code of [
    "PROFESSIONAL",
    "AUTHORIZED_OFFICER",
    "PROGRAM_MANAGER",
    "CONTENT_ADMIN",
    "SUPER_ADMIN",
  ]) {
    assert.equal(rbac.isSelfRegistrableRole(code), false, code);
  }
});

test("validateLoginRoleAccess enforces exact RBAC role matching for single and multi-role users", () => {
  for (const code of rbac.ROLE_CODES) {
    const ok = rbac.validateLoginRoleAccess([code], code);
    assert.equal(ok.allowed, true, `Role ${code} should be allowed`);
    assert.equal(ok.activeRole, code);
  }

  const denied = rbac.validateLoginRoleAccess(["CHILD"], "SUPER_ADMIN");
  assert.equal(denied.allowed, false);
  assert.equal(denied.suggestedRole, "CHILD");
  assert.match(denied.error, /RBAC/i);

  const multiOk = rbac.validateLoginRoleAccess(
    ["TEACHER_COUNSELOR", "VOLUNTEER"],
    "VOLUNTEER",
  );
  assert.equal(multiOk.allowed, true);
  assert.equal(multiOk.activeRole, "VOLUNTEER");

  const multiDenied = rbac.validateLoginRoleAccess(
    ["TEACHER_COUNSELOR", "VOLUNTEER"],
    "CONTENT_ADMIN",
  );
  assert.equal(multiDenied.allowed, false);
  assert.equal(multiDenied.suggestedRole, "TEACHER_COUNSELOR");

  const unknownRole = rbac.validateLoginRoleAccess(["CHILD"], "UNKNOWN_ROLE");
  assert.equal(unknownRole.allowed, false);
  assert.equal(unknownRole.suggestedRole, "CHILD");
});

test("Better Auth access control permissions accurately distinguish all 9 roles", () => {
  // CHILD
  assert.equal(rbac.hasPermission(["CHILD"], { journal: ["read_own", "write_own"] }), true);
  assert.equal(rbac.hasPermission(["CHILD"], { games: ["play"] }), true);
  assert.equal(rbac.hasPermission(["CHILD"], { audit: ["read"] }), false);
  assert.equal(rbac.hasPermission(["CHILD"], { content: ["manage"] }), false);
  assert.equal(rbac.hasPermission(["CHILD"], { triage: ["respond"] }), false);

  // TEACHER_COUNSELOR
  assert.equal(rbac.hasPermission(["TEACHER_COUNSELOR"], { screening: ["review_referral"] }), true);
  assert.equal(rbac.hasPermission(["TEACHER_COUNSELOR"], { triage: ["escalate"] }), true);
  assert.equal(rbac.hasPermission(["TEACHER_COUNSELOR"], { system: ["configure"] }), false);

  // PROFESSIONAL
  assert.equal(rbac.hasPermission(["PROFESSIONAL"], { screening: ["review_referral"] }), true);
  assert.equal(rbac.hasPermission(["PROFESSIONAL"], { triage: ["respond"] }), true);
  assert.equal(rbac.hasPermission(["PROFESSIONAL"], { audit: ["read"] }), false);

  // AUTHORIZED_OFFICER
  assert.equal(rbac.hasPermission(["AUTHORIZED_OFFICER"], { safetyPassport: ["verify_reunification"] }), true);
  assert.equal(rbac.hasPermission(["AUTHORIZED_OFFICER"], { dashboard: ["view_community"] }), true);
  assert.equal(rbac.hasPermission(["AUTHORIZED_OFFICER"], { journal: ["read_own"] }), false);

  // PROGRAM_MANAGER
  assert.equal(rbac.hasPermission(["PROGRAM_MANAGER"], { program: ["manage"] }), true);
  assert.equal(rbac.hasPermission(["PROGRAM_MANAGER"], { dashboard: ["view_community"] }), true);
  assert.equal(rbac.hasPermission(["PROGRAM_MANAGER"], { journal: ["read_own"] }), false);

  // CONTENT_ADMIN
  assert.equal(rbac.hasPermission(["CONTENT_ADMIN"], { content: ["manage"] }), true);
  assert.equal(rbac.hasPermission(["CONTENT_ADMIN"], { games: ["play"] }), true);
  assert.equal(rbac.hasPermission(["CONTENT_ADMIN"], { journal: ["read_own"] }), false);
  assert.equal(rbac.hasPermission(["CONTENT_ADMIN"], { screening: ["take"] }), false);

  // SUPER_ADMIN
  assert.equal(rbac.hasPermission(["SUPER_ADMIN"], { audit: ["read"] }), true);
  assert.equal(rbac.hasPermission(["SUPER_ADMIN"], { system: ["configure"] }), true);
  assert.equal(rbac.hasPermission(["SUPER_ADMIN"], { user: ["list"] }), true);
  assert.equal(rbac.hasPermission(["SUPER_ADMIN"], { journal: ["read_own"] }), true);
});

test("route access and post-login redirects enforce RBAC boundaries and prevent open redirects", () => {
  assert.equal(rbac.canAccessRoute(["CHILD"], "/jurnal", "CHILD"), true);
  assert.equal(rbac.canAccessRoute(["CONTENT_ADMIN"], "/jurnal", "CONTENT_ADMIN"), false);
  assert.equal(rbac.canAccessRoute(["CONTENT_ADMIN"], "/game-quake", "CONTENT_ADMIN"), true);
  assert.equal(rbac.canAccessRoute(["AUTHORIZED_OFFICER"], "/safety-passport", "AUTHORIZED_OFFICER"), true);
  assert.equal(rbac.canAccessRoute(["AUTHORIZED_OFFICER"], "/jurnal", "AUTHORIZED_OFFICER"), false);
  assert.equal(rbac.canAccessRoute(["PROGRAM_MANAGER"], "/offline-survival", "PROGRAM_MANAGER"), true);

  assert.equal(rbac.resolvePostLoginRedirect(["CHILD"], "/jurnal", "CHILD"), "/jurnal");
  assert.equal(rbac.resolvePostLoginRedirect(["CONTENT_ADMIN"], "/jurnal", "CONTENT_ADMIN"), "/dashboard");
  assert.equal(rbac.resolvePostLoginRedirect(["CHILD"], "//evil.example", "CHILD"), "/dashboard");
  assert.equal(rbac.resolvePostLoginRedirect(["CHILD"], "/login", "CHILD"), "/dashboard");
});

test("POST /api/auth/login rejects RBAC role mismatch with 403 before issuing a Better Auth session", async () => {
  let signInCalled = 0;
  const scryptAsync = promisify(crypto.scrypt);
  const salt = "0123456789abcdef0123456789abcdef";
  const derived = (await scryptAsync("SecretPass123", salt, 64)).toString("hex");
  const storedHash = `scrypt:${salt}:${derived}`;

  const exports = {};
  const moduleObj = { exports };
  vm.runInNewContext(compileTs("../src/app/api/auth/login/route.ts"), {
    exports,
    module: moduleObj,
    console,
    process,
    require: (name) => {
      if (name === "crypto") return crypto;
      if (name === "next/server") {
        return {
          NextResponse: {
            json: (body, init) => {
              const res = Response.json(body, init);
              res.cookies = { set: () => {} };
              return res;
            },
          },
        };
      }
      if (name === "@/lib/rbac") return rbac;
      if (name === "@/lib/db") {
        return {
          getDb: () => async (strings) => {
            const query = strings.join(" ");
            if (query.includes('FROM "auth_user"')) {
              return [
                {
                  id: "user-child-1",
                  name: "Aisyah",
                  email: "aisyah@example.com",
                  role: "CHILD",
                  banned: false,
                  accountPassword: storedHash,
                  domainUserId: "user-child-1",
                  domainStatus: "ACTIVE",
                  domainIsActive: true,
                  domainDeletedAt: null,
                  profileFullName: "Aisyah",
                  preferredLanguage: "id",
                },
              ];
            }
            if (query.includes('FROM "UserRole"')) {
              return [{ code: "CHILD" }];
            }
            return [];
          },
        };
      }
      if (name === "@/lib/betterAuth") {
        return {
          ensureBetterAuthTables: async () => {},
          syncLegacyUserToBetterAuth: async () => ({ migrated: false, roles: ["CHILD"] }),
          verifyPasswordAsync: async (pw) => pw === "SecretPass123",
          auth: {
            api: {
              signInEmail: async () => {
                signInCalled++;
                return { token: "session-token", user: { id: "user-child-1" } };
              },
            },
          },
        };
      }
      if (name === "@/lib/auth") {
        return {
          LEGACY_SESSION_COOKIE_NAME: "permata_session",
          getUserTreeStats: async () => ({ level: 1, totalXp: 0, targetXp: 100, progressPercent: 0 }),
          syncDomainUserFromBetterAuth: async () => ({
            childId: "child-1",
            childName: "Aisyah",
            passportId: "pass-1",
            roles: ["CHILD"],
          }),
        };
      }
      throw new Error(`Unexpected import in login route: ${name}`);
    },
  });

  const reqMismatch = {
    headers: new Headers(),
    json: async () => ({
      email: "aisyah@example.com",
      password: "SecretPass123",
      roleCode: "SUPER_ADMIN",
    }),
  };

  const mismatchRes = await moduleObj.exports.POST(reqMismatch);
  assert.equal(mismatchRes.status, 403);
  const mismatchBody = await mismatchRes.json();
  assert.equal(mismatchBody.success, false);
  assert.equal(mismatchBody.code, "RBAC_ROLE_MISMATCH");
  assert.equal(mismatchBody.suggestedRole, "CHILD");
  assert.equal(signInCalled, 0, "Better Auth session must NOT be created when RBAC denies role");

  const reqMatch = {
    headers: new Headers(),
    json: async () => ({
      email: "aisyah@example.com",
      password: "SecretPass123",
      roleCode: "CHILD",
    }),
  };

  const matchRes = await moduleObj.exports.POST(reqMatch);
  assert.equal(matchRes.status, 200);
  const matchBody = await matchRes.json();
  assert.equal(matchBody.success, true);
  assert.equal(matchBody.user.activeRole, "CHILD");
  assert.equal(signInCalled, 1, "Better Auth signInEmail must be called when RBAC approves role");
});
