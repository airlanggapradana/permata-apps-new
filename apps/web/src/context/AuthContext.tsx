"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { TreeStats } from "@/lib/treeProgress";
import {
  canAccessRoute as checkRouteAccess,
  hasPermission as checkPermission,
  hasRole as checkRole,
  type PermataPermissionCheck,
  type RoleCode,
} from "@/lib/rbac";

export interface AuthUser {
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

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  roleCode?: RoleCode | string;
  childDisplayName?: string;
}

export interface LoginOptions {
  roleCode?: RoleCode;
  next?: string;
}

export interface LoginResult {
  ok: boolean;
  error?: string;
  code?: string;
  suggestedRole?: RoleCode;
  allowedRoles?: RoleCode[];
  redirectTo?: string;
}

export interface RegisterResult {
  ok: boolean;
  error?: string;
  code?: string;
  redirectTo?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  treeStats: TreeStats | null;
  isLoading: boolean;
  isAuthUnavailable: boolean;
  refreshAuth: () => Promise<void>;
  login: (
    email: string,
    password: string,
    options?: LoginOptions,
  ) => Promise<LoginResult>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  hasRole: (requiredRoles: readonly RoleCode[]) => boolean;
  hasPermission: (permission: PermataPermissionCheck) => boolean;
  canAccessRoute: (pathname: string) => boolean;
  treeGrowthFrom: number | null;
  acknowledgeTreeGrowth: (level: number) => void;
  setTreeStats: (stats: TreeStats) => void;
}

type TreeState = {
  owner: string | null;
  stats: TreeStats | null;
  growthFrom: number | null;
};
type TreeAction =
  | { type: "initialize"; owner: string | null; stats: TreeStats | null }
  | { type: "update"; owner: string | null; stats: TreeStats }
  | { type: "acknowledge"; level: number };

function reduceTree(state: TreeState, action: TreeAction): TreeState {
  switch (action.type) {
    case "initialize":
      return { owner: action.owner, stats: action.stats, growthFrom: null };
    case "update": {
      if (action.owner !== state.owner || !state.owner) return state;
      if ((action.stats.snapshotAt ?? 0) < (state.stats?.snapshotAt ?? 0))
        return state;
      const before = state.stats?.level ?? action.stats.level;
      const after = action.stats.level;
      return {
        ...state,
        stats: action.stats,
        growthFrom:
          after > before
            ? (state.growthFrom ?? before)
            : after < before
              ? null
              : state.growthFrom,
      };
    }
    case "acknowledge":
      return state.stats?.level === action.level
        ? { ...state, growthFrom: null }
        : state;
  }
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  treeStats: null,
  isLoading: true,
  isAuthUnavailable: false,
  refreshAuth: async () => {},
  login: async () => ({ ok: false }),
  register: async () => ({ ok: false }),
  logout: async () => {},
  hasRole: () => false,
  hasPermission: () => false,
  canAccessRoute: () => true,
  treeGrowthFrom: null,
  acknowledgeTreeGrowth: () => {},
  setTreeStats: () => {},
});

export function AuthProvider({ children, hasSessionCookie }: {
  children: React.ReactNode;
  hasSessionCookie: boolean;
}) {
  const pathname = usePathname();
  const [skipInitialCheck] = useState(
    () => !hasSessionCookie && (pathname === "/" || pathname === "/offline-survival"),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const owner = user?.childId ?? null;
  const [{ stats: treeStats, growthFrom: treeGrowthFrom }, dispatchTree] =
    useReducer(reduceTree, { owner: null, stats: null, growthFrom: null });
  const setTreeStats = useCallback(
    (stats: TreeStats) => dispatchTree({ type: "update", owner, stats }),
    [owner],
  );
  const initializeTree = useCallback(
    (stats: TreeStats | null, owner: string | null = null) =>
      dispatchTree({ type: "initialize", owner, stats }),
    [],
  );
  const acknowledgeTreeGrowth = useCallback(
    (level: number) => dispatchTree({ type: "acknowledge", level }),
    [],
  );
  const [isLoading, setIsLoading] = useState(!skipInitialCheck);
  const [isAuthUnavailable, setIsAuthUnavailable] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        setIsAuthUnavailable(res.status >= 500);
        setUser(null);
        initializeTree(null);
        return;
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: AuthUser | null;
        treeStats?: TreeStats | null;
      };
      setIsAuthUnavailable(false);
      if (data.authenticated && data.user) {
        setUser(data.user);
        initializeTree(data.treeStats ?? null, data.user.childId);
      } else {
        setUser(null);
        initializeTree(null);
      }
    } catch {
      // Safe fallback when offline or server unreachable
      setIsAuthUnavailable(true);
      setUser(null);
      initializeTree(null);
    } finally {
      setIsLoading(false);
    }
  }, [initializeTree]);

  useEffect(() => {
    if (skipInitialCheck) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void refreshAuth();
      }
    });
    return () => {
      active = false;
    };
  }, [refreshAuth, skipInitialCheck]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      options?: LoginOptions,
    ): Promise<LoginResult> => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            roleCode: options?.roleCode,
            next: options?.next,
          }),
        });
        const data = (await res.json()) as {
          success?: boolean;
          user?: AuthUser;
          treeStats?: TreeStats;
          redirectTo?: string;
          error?: string;
          code?: string;
          suggestedRole?: RoleCode;
          allowedRoles?: RoleCode[];
        };
        if (!res.ok || !data.success || !data.user) {
          return {
            ok: false,
            error: data.error || "Email atau kata sandi tidak sesuai.",
            code: data.code,
            suggestedRole: data.suggestedRole,
            allowedRoles: data.allowedRoles,
          };
        }
        setUser(data.user);
        initializeTree(data.treeStats ?? null, data.user.childId);
        setIsAuthUnavailable(false);
        return { ok: true, redirectTo: data.redirectTo };
      } catch {
        return {
          ok: false,
          error:
            "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
        };
      }
    },
    [initializeTree],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<RegisterResult> => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          success?: boolean;
          user?: AuthUser;
          treeStats?: TreeStats;
          redirectTo?: string;
          error?: string;
          code?: string;
        };
        if (!res.ok || !data.success || !data.user) {
          return {
            ok: false,
            error: data.error || "Gagal mendaftarkan akun baru.",
            code: data.code,
          };
        }
        setUser(data.user);
        initializeTree(data.treeStats ?? null, data.user.childId);
        setIsAuthUnavailable(false);
        return { ok: true, redirectTo: data.redirectTo };
      } catch {
        return {
          ok: false,
          error:
            "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
        };
      }
    },
    [initializeTree],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local auth state regardless of network failure
    }
    setUser(null);
    initializeTree(null);
    setIsAuthUnavailable(false);
  }, [initializeTree]);

  const hasRole = useCallback(
    (requiredRoles: readonly RoleCode[]) => {
      if (!user) return false;
      return checkRole(user.roles, requiredRoles);
    },
    [user],
  );

  const hasPermission = useCallback(
    (permission: PermataPermissionCheck) => {
      if (!user) return false;
      return checkPermission(user.roles, permission);
    },
    [user],
  );

  const canAccessRoute = useCallback(
    (pathname: string) => {
      if (!user) return true;
      return checkRouteAccess(user.roles, pathname, user.activeRole);
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        treeStats,
        isLoading,
        isAuthUnavailable,
        refreshAuth,
        login,
        register,
        logout,
        hasRole,
        hasPermission,
        canAccessRoute,
        treeGrowthFrom,
        acknowledgeTreeGrowth,
        setTreeStats,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
