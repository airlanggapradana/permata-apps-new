"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { CompanionChatProvider } from "@/context/CompanionChatContext";
import Navbar from "./Navbar";
import OfflineRuntime from "./OfflineRuntime";
import PageTransitionOverlay, { PageReadyContext } from "./PageTransitionOverlay";

// Only application screens use the branded transition. Public pages show
// the server-rendered content immediately, even before hydration.
function ModuleTransition({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 920;
    const timer = window.setTimeout(() => setReady(true), delay);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <PageReadyContext.Provider value={ready}>
      <PageTransitionOverlay exiting={ready} />
      {children}
    </PageReadyContext.Provider>
  );
}

export default function ThemedContent({ children }: { children: React.ReactNode }) {
  const displayedPath = usePathname();
  const { user, isLoading: authLoading, canAccessRoute } = useAuth();
  const isPublic = displayedPath === "/" || displayedPath === "/offline-survival";

  // Offline navigation must request the cached document, not a Flight payload.
  function navigateOffline(event: React.MouseEvent<HTMLDivElement>) {
    if (navigator.onLine || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest("a");
    if (!link || link.target || link.hasAttribute("download") ||
        link.origin !== location.origin || link.pathname === location.pathname) return;
    event.preventDefault();
    location.assign(link.href);
  }

  const renderPage = () => {
    if (
      !authLoading &&
      user &&
      displayedPath !== "/login" &&
      displayedPath !== "/register" &&
      !canAccessRoute(displayedPath)
    ) {
      return (
        <main className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-canvas text-fg">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-sm space-y-4 text-center">
            <div className="mx-auto size-12 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
              <ShieldAlert size={24} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-fg">
                Akses Modul Terbatas (RBAC)
              </h1>
              <p className="text-sm text-fg-muted leading-relaxed">
                Akun Anda sedang masuk sebagai{" "}
                <strong className="text-fg">{user.activeRoleLabel}</strong>.
                Peran ini tidak memiliki izin akses untuk halaman{" "}
                <code className="px-1.5 py-0.5 rounded bg-sunken text-xs font-mono">
                  {displayedPath}
                </code>
                .
              </p>
              <p className="text-xs text-fg-subtle leading-relaxed pt-1">
                {user.accessScope}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Link
                href="/dashboard"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl bg-action hover:bg-action-hover text-white text-sm font-semibold transition-colors"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Kembali ke Dashboard</span>
              </Link>
              <Link
                href="/login"
                className="flex-1 inline-flex items-center justify-center min-h-11 px-4 rounded-xl border border-line hover:bg-sunken text-fg text-sm font-semibold transition-colors"
              >
                Info Peran &amp; Akun
              </Link>
            </div>
          </div>
        </main>
      );
    }

    return children;
  };

  const isAuthRoute =
    displayedPath === "/login" || displayedPath === "/register";
  const hasMobileBottomNav = displayedPath === "/dashboard";
  const withChat = displayedPath === "/dashboard" || displayedPath === "/ai-companion";
  const page = isPublic ? renderPage() : (
    <ModuleTransition key={displayedPath}>{renderPage()}</ModuleTransition>
  );

  return (
    <div
      onClickCapture={navigateOffline}
      className={`min-h-screen-safe overflow-x-clip bg-canvas text-fg font-sans selection:bg-action selection:text-white ${
        hasMobileBottomNav
          ? "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0"
          : ""
      }`}
    >
      {/* Halaman login & register punya header merek sendiri (layout split-screen). */}
      {!isAuthRoute && <Navbar currentPath={displayedPath} />}
      <OfflineRuntime currentPath={displayedPath} />
      {withChat ? (
        <CompanionChatProvider key={user ? `${user.userId}:${user.childId}` : "guest"}>
          {page}
        </CompanionChatProvider>
      ) : page}
    </div>
  );
}
