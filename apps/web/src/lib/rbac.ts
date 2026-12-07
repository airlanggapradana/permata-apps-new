import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

export const ROLE_CODES = [
  "CHILD",
  "PARENT_GUARDIAN",
  "TEACHER_COUNSELOR",
  "VOLUNTEER",
  "PROFESSIONAL",
  "AUTHORIZED_OFFICER",
  "PROGRAM_MANAGER",
  "CONTENT_ADMIN",
  "SUPER_ADMIN",
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

export type RoleKey =
  | "anak"
  | "orangtua"
  | "guru"
  | "relawan"
  | "profesional"
  | "pejabat"
  | "program"
  | "konten"
  | "superadmin";

export const SELF_REGISTER_ROLE_CODES: readonly RoleCode[] = [
  "CHILD",
  "PARENT_GUARDIAN",
  "TEACHER_COUNSELOR",
  "VOLUNTEER",
];

export const PERMATA_STATEMENTS = {
  ...defaultStatements,
  dashboard: ["view", "view_community"],
  journal: ["read_own", "write_own", "read_care_circle"],
  safetyPassport: ["read_own", "write_own", "read_assigned", "verify_reunification"],
  screening: ["take", "review_referral"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate", "manage"],
  triage: ["respond", "escalate"],
  content: ["read", "manage"],
  program: ["manage"],
  audit: ["read"],
  system: ["configure"],
} as const;

export type PermataStatement = typeof PERMATA_STATEMENTS;
export type PermataResource = keyof PermataStatement;
export type PermataPermissionCheck = {
  [K in PermataResource]?: PermataStatement[K][number][];
};

export const ac = createAccessControl(PERMATA_STATEMENTS);

export const CHILD_ROLE = ac.newRole({
  dashboard: ["view"],
  journal: ["read_own", "write_own"],
  safetyPassport: ["read_own", "write_own"],
  screening: ["take"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate"],
  content: ["read"],
});

export const PARENT_GUARDIAN_ROLE = ac.newRole({
  dashboard: ["view"],
  journal: ["read_own", "write_own", "read_care_circle"],
  safetyPassport: ["read_own", "write_own", "read_assigned"],
  screening: ["take"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate", "manage"],
  content: ["read"],
});

export const TEACHER_COUNSELOR_ROLE = ac.newRole({
  dashboard: ["view"],
  journal: ["read_own", "write_own", "read_care_circle"],
  safetyPassport: ["read_own", "write_own", "read_assigned"],
  screening: ["take", "review_referral"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate", "manage"],
  triage: ["escalate"],
  content: ["read"],
});

export const VOLUNTEER_ROLE = ac.newRole({
  dashboard: ["view"],
  journal: ["read_own", "write_own"],
  safetyPassport: ["read_own", "write_own", "read_assigned"],
  screening: ["take"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate"],
  triage: ["respond", "escalate"],
  content: ["read"],
});

export const PROFESSIONAL_ROLE = ac.newRole({
  dashboard: ["view"],
  journal: ["read_own", "write_own", "read_care_circle"],
  safetyPassport: ["read_own", "write_own", "read_assigned"],
  screening: ["take", "review_referral"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate", "manage"],
  triage: ["respond", "escalate"],
  content: ["read"],
});

export const AUTHORIZED_OFFICER_ROLE = ac.newRole({
  dashboard: ["view", "view_community"],
  safetyPassport: ["read_own", "write_own", "read_assigned", "verify_reunification"],
  triage: ["respond", "escalate"],
  content: ["read"],
});

export const PROGRAM_MANAGER_ROLE = ac.newRole({
  dashboard: ["view", "view_community"],
  safetyPassport: ["read_own", "write_own"],
  careCircle: ["manage"],
  program: ["manage"],
  content: ["read"],
});

export const CONTENT_ADMIN_ROLE = ac.newRole({
  dashboard: ["view"],
  safetyPassport: ["read_own", "write_own"],
  games: ["play"],
  content: ["read", "manage"],
});

export const SUPER_ADMIN_ROLE = ac.newRole({
  ...adminAc.statements,
  dashboard: ["view", "view_community"],
  journal: ["read_own", "write_own", "read_care_circle"],
  safetyPassport: ["read_own", "write_own", "read_assigned", "verify_reunification"],
  screening: ["take", "review_referral"],
  aiCompanion: ["use"],
  moodFood: ["use"],
  games: ["play"],
  careCircle: ["participate", "manage"],
  triage: ["respond", "escalate"],
  content: ["read", "manage"],
  program: ["manage"],
  audit: ["read"],
  system: ["configure"],
});

export const BETTER_AUTH_ROLES = {
  CHILD: CHILD_ROLE,
  PARENT_GUARDIAN: PARENT_GUARDIAN_ROLE,
  TEACHER_COUNSELOR: TEACHER_COUNSELOR_ROLE,
  VOLUNTEER: VOLUNTEER_ROLE,
  PROFESSIONAL: PROFESSIONAL_ROLE,
  AUTHORIZED_OFFICER: AUTHORIZED_OFFICER_ROLE,
  PROGRAM_MANAGER: PROGRAM_MANAGER_ROLE,
  CONTENT_ADMIN: CONTENT_ADMIN_ROLE,
  SUPER_ADMIN: SUPER_ADMIN_ROLE,
} as const;

export interface RoleDefinition {
  key: RoleKey;
  code: RoleCode;
  label: string;
  dashboardLabel: string;
  title: string;
  desc: string;
  placeholder: string;
  pwdHelper: string;
  selfRegistrable: boolean;
  accessScope: string;
  permissionSummary: readonly string[];
  allowedRoutes: readonly string[];
  defaultRedirect: string;
}

const ALL_GAME_ROUTES = [
  "/roleplay",
  "/game-adventure",
  "/game-breath",
  "/game-healing",
  "/game-siagaminang",
  "/game-quake",
] as const;

const PERSONAL_WELLBEING_ROUTES = [
  "/dashboard",
  "/jurnal",
  "/journal",
  "/ai-companion",
  "/mood-food",
  "/tele-screening",
  "/safety-passport",
  "/offline-survival",
  ...ALL_GAME_ROUTES,
] as const;

export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  {
    key: "anak",
    code: "CHILD",
    label: "Anak / Siswa",
    dashboardLabel: "Anak & Remaja Siaga Resiliensi",
    title: "Masuk Ruang Belajar Mandiri & Jurnal Hikmah",
    desc: "Halo Sahabat! Masukkan email akunmu, atau tanyakan kepada Guru Posko jika lupa kata sandi kamu.",
    placeholder: "nama@contoh.com",
    pwdHelper: "Gunakan kata sandi yang kamu buat saat mendaftar di posko.",
    selfRegistrable: true,
    accessScope: "Hanya data pribadi sendiri, Pohon Harapan, dan modul edukasi yang diizinkan.",
    permissionSummary: [
      "Dashboard & Pohon Harapan",
      "Jurnal Hikmah Pribadi",
      "Safety Passport Pribadi",
      "Tele-Screening DASS-21",
      "Sahabat AI & Mood-Food",
      "6 Modul Game Resiliensi",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
  {
    key: "orangtua",
    code: "PARENT_GUARDIAN",
    label: "Orang Tua / Wali",
    dashboardLabel: "Orang Tua & Wali Keluarga",
    title: "Portal Pemantauan Kesiapsiagaan & Persetujuan Orang Tua",
    desc: "Akses perkembangan jurnal resiliensi ananda dan catatan tindak lanjut dari fasilitator psikososial.",
    placeholder: "email@wali.id",
    pwdHelper: "Masukkan kata sandi akun wali yang Anda buat saat mendaftar.",
    selfRegistrable: true,
    accessScope: "Data keluarga sendiri serta anak dengan relasi wali terverifikasi.",
    permissionSummary: [
      "Dashboard Keluarga",
      "Safety Passport & Kontak Darurat",
      "Pemantauan Care Circle Anak",
      "Jurnal & Tele-Screening",
      "Sahabat AI & Modul Edukasi",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
  {
    key: "guru",
    code: "TEACHER_COUNSELOR",
    label: "Guru / Konselor",
    dashboardLabel: "Guru & Konselor Sekolah",
    title: "Dasbor Guru & Manajemen Kelas Care Circle Posko",
    desc: "Pantau kesehatan emosional kelas darurat, input absensi, dan rujuk kasus anak dengan tanda kecemasan tinggi.",
    placeholder: "nama@sekolah.sch.id",
    pwdHelper: "Gunakan kata sandi akun portal pendidikan Anda.",
    selfRegistrable: true,
    accessScope: "Anak yang ditugaskan atau terhubung dalam organisasi sekolah.",
    permissionSummary: [
      "Dashboard & Kelas Care Circle",
      "Tinjauan Rujukan DASS-21",
      "Eskalasi Triase Psikososial",
      "Safety Passport & Edukasi",
      "Jurnal & Simulasi Kelas",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
  {
    key: "relawan",
    code: "VOLUNTEER",
    label: "Relawan",
    dashboardLabel: "Relawan Pendamping Lapangan",
    title: "Konsol Relawan PFA & Triase SafeConnect 119",
    desc: "Akses penugasan lapangan, log kasus trauma kritis, dan komunikasi koordinasi posko gabungan BNPB/Kemensos.",
    placeholder: "nama@relawan.id",
    pwdHelper: "Wajib menggunakan kata sandi akun petugas tanggap darurat Anda.",
    selfRegistrable: true,
    accessScope: "Data minimum sesuai tugas lapangan dan masa penugasan aktif.",
    permissionSummary: [
      "Dashboard Posko & PFA",
      "Respon & Eskalasi Triase",
      "Safety Passport Penugasan",
      "Jurnal & Tele-Screening",
      "Siaga Offline & Simulasi",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
  {
    key: "profesional",
    code: "PROFESSIONAL",
    label: "Tenaga Profesional",
    dashboardLabel: "Tenaga Profesional PFA & Psikolog",
    title: "Ruang Kerja Psikolog & Tenaga Kesehatan Jiwa",
    desc: "Tinjau hasil skrining DASS-21, tindak lanjuti rujukan, dan dampingi anak dengan kebutuhan pemulihan lanjutan.",
    placeholder: "nama@praktik.id",
    pwdHelper: "Gunakan kata sandi akun profesional terverifikasi Anda.",
    selfRegistrable: false,
    accessScope: "Hanya anak yang dirujuk atau berada dalam penugasan klinis aktif.",
    permissionSummary: [
      "Dashboard Klinis & Rujukan",
      "Evaluasi Skrining DASS-21",
      "Respon & Eskalasi Triase",
      "Pemantauan Care Circle",
      "Jurnal & Safety Passport",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
  {
    key: "pejabat",
    code: "AUTHORIZED_OFFICER",
    label: "Pejabat Berwenang",
    dashboardLabel: "Pejabat Berwenang & Pengawasan Wilayah",
    title: "Portal Pejabat Berwenang & Pengawasan Wilayah",
    desc: "Pantau ringkasan kesiapsiagaan wilayah dan tinjau laporan agregat tanpa membuka identitas anak.",
    placeholder: "nama@instansi.go.id",
    pwdHelper: "Gunakan kata sandi akun instansi Anda.",
    selfRegistrable: false,
    accessScope: "Data SafeConnect & agregat wilayah sesuai operasi; catatan pribadi anak dibatasi.",
    permissionSummary: [
      "Dashboard Agregat Wilayah",
      "Verifikasi Reunifikasi SafeConnect",
      "Koordinasi Triase Darurat",
      "Safety Passport & Siaga Offline",
    ],
    allowedRoutes: ["/dashboard", "/safety-passport", "/offline-survival"],
    defaultRedirect: "/dashboard",
  },
  {
    key: "program",
    code: "PROGRAM_MANAGER",
    label: "Pengelola Program",
    dashboardLabel: "Pengelola Program Pendampingan",
    title: "Konsol Pengelola Program Pendampingan",
    desc: "Kelola jadwal pendampingan, sebaran fasilitator, dan capaian program di tiap posko.",
    placeholder: "nama@program.id",
    pwdHelper: "Gunakan kata sandi akun pengelola program Anda.",
    selfRegistrable: false,
    accessScope: "Data agregat organisasi dan wilayah; tanpa akses langsung ke jurnal pribadi anak.",
    permissionSummary: [
      "Dashboard Komunitas & Agregat",
      "Manajemen Program & Posko",
      "Koordinasi Care Circle",
      "Safety Passport & Siaga Offline",
    ],
    allowedRoutes: ["/dashboard", "/safety-passport", "/offline-survival"],
    defaultRedirect: "/dashboard",
  },
  {
    key: "konten",
    code: "CONTENT_ADMIN",
    label: "Admin Konten",
    dashboardLabel: "Admin Konten Edukasi & Budaya",
    title: "Studio Konten Edukasi & Kearifan Lokal",
    desc: "Susun materi edukasi, cerita budaya, dan panduan kesiapsiagaan yang tampil di aplikasi.",
    placeholder: "nama@konten.id",
    pwdHelper: "Gunakan kata sandi akun admin konten Anda.",
    selfRegistrable: false,
    accessScope: "Konten edukasi, skenario, & simulasi; tidak otomatis mengakses catatan pribadi anak.",
    permissionSummary: [
      "Dashboard & Studio Konten",
      "Kelola Materi & Skenario Budaya",
      "Pratinjau 6 Modul Game Edukasi",
      "Safety Passport & Siaga Offline",
    ],
    allowedRoutes: [
      "/dashboard",
      "/safety-passport",
      "/offline-survival",
      ...ALL_GAME_ROUTES,
    ],
    defaultRedirect: "/dashboard",
  },
  {
    key: "superadmin",
    code: "SUPER_ADMIN",
    label: "Super Admin",
    dashboardLabel: "Super Admin PERMATA",
    title: "Konsol Super Admin PERMATA",
    desc: "Kelola akun, hak akses, dan konfigurasi sistem. Seluruh aktivitas tercatat dalam jejak audit.",
    placeholder: "admin@permata.id",
    pwdHelper: "Gunakan kata sandi akun super admin Anda.",
    selfRegistrable: false,
    accessScope: "Akses administratif penuh, manajemen peran RBAC, dan jejak audit ketat.",
    permissionSummary: [
      "Kontrol Penuh Seluruh Modul",
      "Manajemen Akun & Peran RBAC",
      "Jejak Audit & Keamanan Sistem",
      "Dashboard Komunitas & Konten",
      "Verifikasi SafeConnect & Triase",
    ],
    allowedRoutes: PERSONAL_WELLBEING_ROUTES,
    defaultRedirect: "/dashboard",
  },
];

const ROLE_DEF_MAP = new Map<RoleCode, RoleDefinition>(
  ROLE_DEFINITIONS.map((role) => [role.code, role]),
);

const PUBLIC_ROUTES = new Set(["/", "/login", "/register", "/offline-survival"]);

export function normalizeRoleCode(value: unknown): RoleCode | null {
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  return ROLE_DEF_MAP.has(upper as RoleCode) ? (upper as RoleCode) : null;
}

export function isSelfRegistrableRole(code: RoleCode): boolean {
  return SELF_REGISTER_ROLE_CODES.includes(code);
}

export function getRoleDefinition(code: RoleCode): RoleDefinition {
  return ROLE_DEF_MAP.get(code) ?? ROLE_DEFINITIONS[0];
}

export function getRoleLabel(code: string | null | undefined): string {
  const normalized = normalizeRoleCode(code);
  return normalized ? getRoleDefinition(normalized).label : "Pengguna PERMATA";
}

export function getRoleDashboardLabel(code: string | null | undefined): string {
  const normalized = normalizeRoleCode(code);
  return normalized
    ? getRoleDefinition(normalized).dashboardLabel
    : "Pengguna Siaga Resiliensi";
}

export function normalizeUserRoles(roles: readonly string[] | string | null | undefined): RoleCode[] {
  if (!roles) return ["CHILD"];
  const rawList: readonly string[] =
    typeof roles === "string"
      ? roles
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : roles;

  const unique: RoleCode[] = [];
  for (const item of rawList) {
    const normalized = normalizeRoleCode(item);
    if (normalized && !unique.includes(normalized)) {
      unique.push(normalized);
    }
  }
  return unique.length > 0 ? unique : ["CHILD"];
}

export function hasRole(
  userRoles: readonly string[] | null | undefined,
  requiredRoles: readonly RoleCode[],
): boolean {
  const normalized = normalizeUserRoles(userRoles);
  return requiredRoles.some((role) => normalized.includes(role));
}

export function hasPermission(
  userRoles: readonly string[] | null | undefined,
  permission: PermataPermissionCheck,
): boolean {
  const normalized = normalizeUserRoles(userRoles);
  return normalized.some((roleCode) => {
    const rolePolicy = BETTER_AUTH_ROLES[roleCode];
    return rolePolicy.authorize(permission as never).success;
  });
}

export interface RoleLoginValidationResult {
  allowed: boolean;
  activeRole: RoleCode;
  userRoles: RoleCode[];
  suggestedRole?: RoleCode;
  error?: string;
}

/**
 * Enforces RBAC role selection at login time.
 * If a role is selected on the login page, the authenticated account must hold that role.
 */
export function validateLoginRoleAccess(
  userRolesInput: readonly string[] | null | undefined,
  requestedRoleInput?: string | null,
): RoleLoginValidationResult {
  const userRoles = normalizeUserRoles(userRolesInput);
  const primaryRole = userRoles[0];

  if (!requestedRoleInput) {
    return {
      allowed: true,
      activeRole: primaryRole,
      userRoles,
    };
  }

  const requestedRole = normalizeRoleCode(requestedRoleInput);
  if (!requestedRole) {
    return {
      allowed: false,
      activeRole: primaryRole,
      userRoles,
      suggestedRole: primaryRole,
      error: "Peran yang dipilih tidak dikenali oleh sistem RBAC.",
    };
  }

  if (userRoles.includes(requestedRole)) {
    return {
      allowed: true,
      activeRole: requestedRole,
      userRoles,
    };
  }

  const requestedLabel = getRoleLabel(requestedRole);
  const ownedLabels = userRoles.map((r) => getRoleLabel(r)).join(", ");

  return {
    allowed: false,
    activeRole: primaryRole,
    userRoles,
    suggestedRole: primaryRole,
    error: `Akses peran ditolak (RBAC): Akun Anda terdaftar sebagai ${ownedLabels}, bukan ${requestedLabel}. Silakan pilih peran yang sesuai.`,
  };
}

export function getAllowedRoutesForRoles(
  userRoles: readonly string[] | null | undefined,
  activeRole?: string | null,
): string[] {
  const normalizedActive = normalizeRoleCode(activeRole);
  if (normalizedActive) {
    return [...getRoleDefinition(normalizedActive).allowedRoutes];
  }
  const normalized = normalizeUserRoles(userRoles);
  const routeSet = new Set<string>();
  for (const roleCode of normalized) {
    for (const route of getRoleDefinition(roleCode).allowedRoutes) {
      routeSet.add(route);
    }
  }
  return Array.from(routeSet);
}

export function normalizePathname(rawPath: string): string {
  const clean = rawPath.split("?")[0].split("#")[0];
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean || "/";
}

export function canAccessRoute(
  userRoles: readonly string[] | null | undefined,
  pathname: string,
  activeRole?: string | null,
): boolean {
  const clean = normalizePathname(pathname);
  if (PUBLIC_ROUTES.has(clean)) return true;
  const allowed = getAllowedRoutesForRoles(userRoles, activeRole);
  return allowed.includes(clean);
}

export function resolvePostLoginRedirect(
  userRoles: readonly string[] | null | undefined,
  requestedNext: string | null | undefined,
  activeRole?: string | null,
): string {
  const normalizedRoles = normalizeUserRoles(userRoles);
  const resolvedActive = normalizeRoleCode(activeRole) ?? normalizedRoles[0];
  const fallback = getRoleDefinition(resolvedActive).defaultRedirect;

  if (!requestedNext || typeof requestedNext !== "string") {
    return fallback;
  }

  const trimmed = requestedNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  const clean = normalizePathname(trimmed);
  if (clean === "/login" || clean === "/register") {
    return fallback;
  }

  if (!canAccessRoute(normalizedRoles, clean, resolvedActive)) {
    return fallback;
  }

  return trimmed;
}

export interface UserRbacSummary {
  activeRole: RoleCode;
  activeRoleLabel: string;
  roles: RoleCode[];
  accessScope: string;
  permissions: readonly string[];
  allowedRoutes: string[];
}

export function buildUserRbacSummary(
  userRoles: readonly string[] | null | undefined,
  activeRole?: string | null,
): UserRbacSummary {
  const roles = normalizeUserRoles(userRoles);
  const normalizedActive = normalizeRoleCode(activeRole);
  const effectiveRole =
    normalizedActive && roles.includes(normalizedActive)
      ? normalizedActive
      : roles[0];
  const def = getRoleDefinition(effectiveRole);
  return {
    activeRole: effectiveRole,
    activeRoleLabel: def.label,
    roles,
    accessScope: def.accessScope,
    permissions: def.permissionSummary,
    allowedRoutes: [...def.allowedRoutes],
  };
}
