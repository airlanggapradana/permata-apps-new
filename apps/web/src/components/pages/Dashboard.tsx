"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { usePageReady } from "@/components/PageMotion";
import { ChevronDown, Droplet, Sprout } from "lucide-react";
import HopeMap from "@/components/dashboard/HopeMap";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { getGreeting } from "@/lib/localization";
import { useAuth } from "@/context/AuthContext";
import { HopeTree, TreeSprite } from "@/components/HopeTree";
import HopeTreePicker from "@/components/HopeTreePicker";
import { TREE_SPECIES, TREE_STAGES, WATER_XP } from "@/lib/treeProgress";
import type { TreeRewardEntry } from "@/lib/treeRewardHistory";
import { readOfflineMeta, OfflineSyncMeta } from "@/lib/offlineCache";

interface DashboardSummary {
  passportSummary: {
    passportCode: string;
    status: string;
    completenessPercent: number;
    contactsCount: number;
    familyCount: number;
    meetingPointsCount: number;
    emergencyNeedsCount: number;
    primaryContact: {
      name: string;
      phone: string;
      relationship: string;
      isPrimary: boolean;
    } | null;
    primaryMeetingPoint: {
      name: string;
      address: string | null;
    } | null;
  };
  dailyStatus: {
    journaledToday: boolean;
    lastJournalAt: string | null;
    breathedToday: boolean;
  };
  screeningStatus: string;
  recentTreeRewards: TreeRewardEntry[];
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]";

const rewardDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
});

function HopeTreeWelcome({
  account,
  onPick,
}: {
  account: string;
  onPick: () => void;
}) {
  const storageKey = `permata:hope-tree-welcome:${account}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // The panel can still be dismissed for the current visit.
    }
  }

  if (dismissed) return null;

  return (
    <section
      aria-labelledby="tree-welcome-title"
      className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-tint p-4 sm:px-5"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-fg-brand">
        <Sprout size={22} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 id="tree-welcome-title" className="font-semibold text-fg">
          Pilih Pohon Harapan pertamamu
        </h2>
        <p className="mt-0.5 text-sm text-fg-muted">
          Pilih jenis yang kamu suka dan lihat pohonmu tumbuh saat XP bertambah.
        </p>
      </div>
      <div className="ml-auto flex flex-wrap gap-2">
        <button
          type="button"
          onClick={dismiss}
          className={`min-h-11 rounded-lg px-3 text-sm font-semibold text-fg-brand hover:bg-surface ${focusRing}`}
        >
          Nanti
        </button>
        <button
          type="button"
          onClick={onPick}
          className={`min-h-11 rounded-lg bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover ${focusRing}`}
        >
          Pilih Pohonmu
        </button>
      </div>
    </section>
  );
}

function RecentTreeRewards({ rewards }: { rewards: TreeRewardEntry[] }) {
  return (
    <section
      aria-labelledby="tree-xp-history"
      className="space-y-2 border-t border-line pt-4 text-left"
    >
      <h3 id="tree-xp-history" className="text-sm font-semibold text-fg">
        Riwayat XP
      </h3>
      {rewards.length ? (
        <ul className="divide-y divide-line">
          {rewards.map(({ label, xp, createdAt }, index) => (
            <li
              key={`${createdAt}-${label}-${index}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
            >
              <span className="min-w-0">
                <span className="block font-medium text-fg">{label}</span>
                <time
                  dateTime={createdAt}
                  className="block text-xs text-fg-muted"
                >
                  {rewardDate.format(new Date(createdAt))}
                </time>
              </span>
              <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-xs font-semibold text-fg-brand tabular-nums">
                +{xp} XP
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs leading-relaxed text-fg-muted">
          Aktivitas yang menambah XP akan muncul di sini.
        </p>
      )}
    </section>
  );
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  visible: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.48,
      delay: Math.min(index * 0.05, 0.85),
      ease: EASE_OUT,
    },
  }),
};

/**
 * Staggered first-render entrance wrapper for dashboard cards, synchronized with
 * the page transition curtain so animations play once the view becomes visible.
 */
function AnimatedCard({
  index,
  ready,
  reducedMotion,
  className = "",
  children,
}: {
  index: number;
  ready: boolean;
  reducedMotion: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate={ready || reducedMotion ? "visible" : "hidden"}
      className={`${className} motion-reduce:opacity-100! motion-reduce:transform-none!`}
    >
      {children}
    </motion.div>
  );
}

function DashboardFooter() {
  const { canAccessRoute } = useAuth();
  return (
    <footer className="w-full bg-white border-t border-[#BDC9C6] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#3E4947]">
        <p>© 2024 PERMATA Nusantara. Seluruh Hak Cipta Dilindungi.</p>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-medium">
          {canAccessRoute("/jurnal") && (
            <Link
              href="/jurnal"
              className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors"
            >
              AI Jurnal Hikmah
            </Link>
          )}
          <Link
            href="/dashboard#pohon-harapan"
            className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors"
          >
            Pohon Harapan
          </Link>
          <a
            href="tel:119"
            className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors"
          >
            SafeConnect 119
          </a>
        </div>
        <p className="text-center md:text-right">
          Kepatuhan Perlindungan Data Pribadi Anak (UU PDP No. 27/2022)
        </p>
      </div>
    </footer>
  );
}

export default function Dashboard() {
  const { culture, config: cultureConfig } = useCulture();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const {
    user,
    canAccessRoute,
    treeStats,
    isLoading: authLoading,
    setTreeStats,
    treeGrowthFrom,
    acknowledgeTreeGrowth,
  } = useAuth();
  const [treePickerOpen, setTreePickerOpen] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const ready = usePageReady();

  const summaryRequest = useRef<AbortController | null>(null);
  const userId = user?.userId;
  const childId = user?.childId;
  const account = userId && childId ? `${userId}:${childId}` : null;
  const [summaryResponse, setSummaryResponse] = useState<{
    account: string;
    summary: DashboardSummary;
  } | null>(null);
  const summary =
    summaryResponse?.account === account ? summaryResponse?.summary : null;
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [offlineMeta, setOfflineMeta] = useState<OfflineSyncMeta | null>(null);

  const [watering, setWatering] = useState(false);
  const [waterMsg, setWaterMsg] = useState<string | null>(null);
  const [breathingDoneToday, setBreathingDoneToday] = useState(false);
  const [recordingBreath, setRecordingBreath] = useState(false);
  const [meditationChecked, setMeditationChecked] = useState(false);
  const [goalFeedback, setGoalFeedback] = useState<string | null>(null);

  const loadDashboardSummary = useCallback(
    async (showLoading = true) => {
      if (!account) return;
      summaryRequest.current?.abort();
      const controller = new AbortController();
      summaryRequest.current = controller;
      if (showLoading) setLoadingSummary(true);
      try {
        const res = await fetch("/api/dashboard", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (
          data.success &&
          !controller.signal.aborted &&
          data.profile?.userId === userId &&
          data.profile?.childId === childId
        ) {
          setSummaryResponse({
            account,
            summary: {
              passportSummary: data.passportSummary,
              dailyStatus: data.dailyStatus,
              screeningStatus: data.screeningStatus,
              recentTreeRewards: data.recentTreeRewards ?? [],
            },
          });
          if (data.treeStats) {
            setTreeStats(data.treeStats);
          }
          if (data.dailyStatus?.breathedToday) {
            setBreathingDoneToday(true);
          }
        }
      } catch {
        // Keep UI resilient if transient fetch error occurs
      } finally {
        if (!controller.signal.aborted) setLoadingSummary(false);
      }
    },
    [account, childId, setTreeStats, userId],
  );

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setOfflineMeta(readOfflineMeta());
      if (user) {
        try {
          const todayKey = new Date().toISOString().slice(0, 10);
          const storedMed = localStorage.getItem(
            `permata_goal_meditation_${user.userId}_${todayKey}`,
          );
          setMeditationChecked(storedMed === "1");
        } catch {
          setMeditationChecked(false);
        }
        void loadDashboardSummary();
      } else {
        setSummaryResponse(null);
        setBreathingDoneToday(false);
        setMeditationChecked(false);
      }
    });
    return () => {
      active = false;
      summaryRequest.current?.abort();
    };
  }, [user, loadDashboardSummary]);

  const handleWaterTree = async () => {
    if (!user || watering) return;
    setWatering(true);
    setWaterMsg(null);
    try {
      const res = await fetch("/api/journal/water", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.treeStats) {
          setTreeStats(data.treeStats);
        }
        setWaterMsg(data.message || "Pohon Harapan disiram.");
        void loadDashboardSummary(false);
      } else {
        setWaterMsg(data.error || "Gagal menyiram Pohon Harapan.");
      }
    } catch {
      setWaterMsg(
        "Penyiraman belum terkonfirmasi. Ketuk Siram Pohon untuk mencoba lagi.",
      );
    } finally {
      setWatering(false);
    }
  };

  const handleToggleBreathingGoal = async (checked: boolean) => {
    if (!user || !checked || breathingDoneToday || recordingBreath) return;
    setRecordingBreath(true);
    setGoalFeedback(null);
    try {
      const res = await fetch("/api/journal/breathe", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setBreathingDoneToday(true);
        if (data.treeStats) {
          setTreeStats(data.treeStats);
        }
        setGoalFeedback(
          data.message || "Latihan napas hari ini sudah tercatat.",
        );
        void loadDashboardSummary(false);
      } else {
        setGoalFeedback(data.error || "Latihan belum tercatat. Coba lagi, ya.");
      }
    } catch {
      setGoalFeedback("Gagal mencatat latihan napas. Coba lagi nanti.");
    } finally {
      setRecordingBreath(false);
    }
  };

  const handleToggleMeditationGoal = (checked: boolean) => {
    if (!user) return;
    setMeditationChecked(checked);
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      localStorage.setItem(
        `permata_goal_meditation_${user.userId}_${todayKey}`,
        checked ? "1" : "0",
      );
    } catch {
      // Ignore storage errors
    }
  };

  // Unauthenticated view (PERMATA Redesign Bento — Dashboard Belum Login)
  if (authLoading) {
    return (
      <main
        role="status"
        className="grid min-h-[65dvh] place-items-center text-sm text-fg-muted"
      >
        Memuat dashboard…
      </main>
    );
  }

  if (!user) {
    const defaultTree = TREE_SPECIES[0];
    const defaultStage = TREE_STAGES[0];

    return (
      <div className="flex flex-col min-h-[calc(100dvh-4.5rem)] w-full bg-[#F7FAF8] text-[#181C1C]">
        {/* Main Bento Workspace */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 8 Columns: Guest Hero + 3 Feature Bento Cards */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Hero Greeting Bento Card */}
              <AnimatedCard
                index={0}
                ready={ready}
                reducedMotion={prefersReducedMotion}
              >
                <section
                  aria-labelledby="guest-dashboard-heading"
                  className="relative overflow-hidden bg-[#D9E5E2] rounded-[24px] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <CultureOrnamentLayer
                    variant="tile"
                    className="opacity-[0.04] bg-action"
                  />

                  <div className="relative flex flex-col gap-2.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#BDC9C6] text-[#005C55] text-xs font-semibold tracking-wide uppercase">
                        <span
                          className="material-symbols-outlined text-[15px]"
                          aria-hidden="true"
                        >
                          waving_hand
                        </span>
                        <span>SELAMAT DATANG · MODE TAMU</span>
                      </span>
                    </div>

                    <h1
                      id="guest-dashboard-heading"
                      className="font-display text-[28px] sm:text-[36px] leading-[1.2] font-bold tracking-[-0.02em] text-[#181C1C] text-balance"
                    >
                      {getGreeting(culture)}
                    </h1>

                    <p className="text-sm leading-relaxed text-[#3E4947] text-pretty">
                      {cultureConfig.copy.philosophy}
                    </p>
                  </div>

                  {/* Primary Auth Actions */}
                  <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
                    <Link
                      href="/login?next=/dashboard"
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 px-6 py-3 rounded-full bg-[#005C55] text-white text-sm font-semibold transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] focus-visible:ring-offset-2"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        login
                      </span>
                      <span>Masuk Akun</span>
                    </Link>

                    <Link
                      href="/register?next=/dashboard"
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 px-6 py-3 rounded-full bg-white text-[#181C1C] border border-[#BDC9C6] text-sm font-semibold transition-colors duration-150 hover:bg-[#F1F4F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] focus-visible:ring-offset-2"
                    >
                      <span>Daftar</span>
                    </Link>
                  </div>
                </section>
              </AnimatedCard>

              {/* 3-Column Bento Feature Cards */}
              <section
                aria-label="Akses Modul Utama"
                className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 items-stretch"
              >
                {/* Card 1: My Safety Passport */}
                <AnimatedCard
                  index={1}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/safety-passport"
                    prefetch={false}
                    className="group h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-[#005C55]/60 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55]"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-11 h-11 rounded-[16px] bg-[#F1F4F3] text-[#3E4947] flex items-center justify-center shrink-0">
                          <span
                            className="material-symbols-outlined text-[20px]"
                            aria-hidden="true"
                          >
                            lock
                          </span>
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#F1F4F3] text-[#3E4947] text-xs font-semibold">
                          Perlu Masuk
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-[#181C1C] pt-1">
                        My Safety Passport
                      </h2>
                      <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                        Dilindungi Akun (Masuk untuk Akses)
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#BDC9C6] flex items-center justify-between text-[#3E4947]">
                      <span className="text-xs font-semibold">
                        Masuk untuk Membuka
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </div>
                  </Link>
                </AnimatedCard>

                {/* Card 2: Tele-Screening & Triage */}
                <AnimatedCard
                  index={2}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/tele-screening"
                    prefetch={false}
                    className="group h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-[#005C55]/60 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55]"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-11 h-11 rounded-[16px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                          <span
                            className="material-symbols-outlined text-[20px]"
                            aria-hidden="true"
                          >
                            verified_user
                          </span>
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#C5E6E1] text-[#005C55] text-xs font-semibold">
                          Bisa Dicoba
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-[#181C1C] pt-1">
                        Tele-Screening &amp; Triage
                      </h2>
                      <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                        Deteksi Risiko Berbasis DASS
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#BDC9C6] flex items-center justify-between text-[#005C55]">
                      <span className="text-xs font-semibold">
                        Mulai Skrining
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </div>
                  </Link>
                </AnimatedCard>

                {/* Card 3: Offline Survival Mode */}
                <AnimatedCard
                  index={3}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/offline-survival"
                    prefetch={false}
                    className="group h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-[#15803D]/60 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55]"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-11 h-11 rounded-[16px] bg-[#DCFCE7] text-[#14532D] flex items-center justify-center shrink-0">
                          <span
                            className="material-symbols-outlined text-[20px]"
                            aria-hidden="true"
                          >
                            wifi_off
                          </span>
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-semibold">
                          Siap Offline
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-[#181C1C] pt-1">
                        Offline Survival Mode
                      </h2>
                      <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                        Panduan Darurat Tanpa Login &amp; Internet
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#BDC9C6] flex items-center justify-between text-[#14532D]">
                      <span className="text-xs font-semibold">
                        Buka Panduan
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </div>
                  </Link>
                </AnimatedCard>
              </section>
            </div>

            {/* Right 4 Columns: Progress Resiliensi (Pohon Harapan) Card */}
            <AnimatedCard
              index={2}
              ready={ready}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-4 h-full"
            >
              <aside id="pohon-harapan" className="h-full">
                <article className="h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col justify-between items-center text-center gap-5">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#005C55] uppercase tracking-wider">
                      PROGRESS RESILIENSI
                    </span>
                    <p className="text-xs leading-relaxed text-[#3E4947] text-pretty max-w-xs">
                      Masuk untuk menyimpan progres Pohon Harapan pribadi Anda
                    </p>
                  </div>

                  {/* Hope Tree Preview Illustration */}
                  <div className="w-full max-w-xs flex flex-col items-center gap-3">
                    <div className="w-56 h-56 rounded-[24px] overflow-hidden bg-[#F1F4F3] border border-[#BDC9C6] flex items-center justify-center p-2">
                      <TreeSprite species={defaultTree.id} level={1} eager />
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F1F4F3] border border-[#BDC9C6] font-mono text-[13px] font-medium text-[#181C1C] tabular-nums">
                      {defaultTree.name} · Lv 1 · {defaultStage}
                    </span>
                  </div>

                  <Link
                    href="/login?next=/dashboard"
                    className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#005C55] text-white text-sm font-semibold transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] focus-visible:ring-offset-2"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      login
                    </span>
                    <span>Masuk untuk Buka Dashboard Penuh</span>
                  </Link>
                </article>
              </aside>
            </AnimatedCard>
          </div>

          {/* Bottom Bento Strip: Guest Access Info + SafeConnect 119 */}
          <section
            aria-label="Informasi Privasi dan Bantuan Darurat"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            <AnimatedCard
              index={4}
              ready={ready}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-8 h-full"
            >
              <div className="h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-[16px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      shield_lock
                    </span>
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-base font-semibold text-[#181C1C]">
                      Akses Awal Tanpa Akun &amp; Privasi Terjaga
                    </h2>
                    <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                      Anda dapat mencoba Tele-Screening DASS dan Offline
                      Survival Mode kapan saja tanpa login. Data pribadi
                      dilindungi sesuai UU PDP No. 27/2022.
                    </p>
                  </div>
                </div>
              </div>
            </AnimatedCard>

            <AnimatedCard
              index={5}
              ready={ready}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-4 h-full"
            >
              <div className="h-full bg-[#FFDAD6] border border-[#BA1A1A] rounded-[24px] p-6 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#BA1A1A] text-white flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      support_agent
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <span className="text-base font-semibold text-[#93000A]">
                      SafeConnect 119
                    </span>
                    <span className="text-xs text-[#93000A]">
                      Bantuan darurat 24/7
                    </span>
                  </div>
                </div>
                <a
                  href="tel:119"
                  className="shrink-0 inline-flex min-h-10 items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#BA1A1A] text-white text-xs font-semibold hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BA1A1A] focus-visible:ring-offset-2"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    call
                  </span>
                  <span>Hubungi 119</span>
                </a>
              </div>
            </AnimatedCard>
          </section>
        </main>

        {/* App Shell Footer */}
        <DashboardFooter />
      </div>
    );
  }

  const level = treeStats?.level ?? 1;
  const tree =
    TREE_SPECIES.find(({ id }) => id === treeStats?.species) ?? TREE_SPECIES[0];
  const highestLevel = level >= TREE_STAGES.length;
  const percent = highestLevel ? 100 : (treeStats?.progressPercent ?? 0);
  const journaled = Boolean(summary?.dailyStatus.journaledToday);
  const breathed =
    breathingDoneToday || Boolean(summary?.dailyStatus.breathedToday);
  const goals = [
    { href: "/jurnal", done: journaled },
    { href: "/game-breath", done: breathed },
    { href: "/game-healing", done: meditationChecked },
  ].filter(({ href }) => canAccessRoute(href));
  const completed = goals.filter(({ done }) => done).length;
  const passport = summary?.passportSummary;

  return (
    <div className="flex min-h-[calc(100dvh-8.5rem)] flex-col bg-[#F7FAF8] text-[#181C1C] md:min-h-[calc(100dvh-5rem)]">
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
        <HopeMap />
        <section
          id="pohon-harapan"
          aria-label="Progres Pohon Harapan"
          className="scroll-mt-24 rounded-[24px] border border-[#BDC9C6] bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="grid items-center gap-4 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 items-center gap-4 lg:col-span-4">
              <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[18px] border border-[#BDC9C6] bg-[#F1F4F3] [&_figcaption]:sr-only [&_figure]:w-full [&_figure>div]:rounded-none [&_figure>div]:px-0">
                <HopeTree
                  level={level}
                  species={tree.id}
                  growthFrom={treeGrowthFrom}
                  ready={ready}
                  onGrowthComplete={acknowledgeTreeGrowth}
                />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1">
                  <h1 className="text-lg leading-[26px] font-bold tracking-[-0.2px]">
                    <button
                      type="button"
                      disabled={!treeStats}
                      onClick={() => setTreePickerOpen(true)}
                      className={`flex items-center gap-1 rounded text-left hover:text-[#005C55] ${focusRing}`}
                      aria-haspopup="dialog"
                      title={
                        treeStats?.species
                          ? "Ganti jenis pohon"
                          : "Pilih Pohonmu"
                      }
                    >
                      Pohon Harapan · {tree.name}
                      <ChevronDown aria-hidden size={15} />
                    </button>
                  </h1>
                  <span className="rounded-full bg-[#C5E6E1] px-2.5 py-0.5 text-xs font-semibold text-[#365955] tabular-nums">
                    Level {level} · {TREE_STAGES[level - 1]}
                  </span>
                </div>
                <p className="text-xs leading-[18px] text-[#3E4947] wrap-anywhere">
                  Milik {user.childName || user.fullName}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs tabular-nums lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {treeStats
                    ? highestLevel
                      ? "Level tertinggi"
                      : `${treeStats.targetXp - treeStats.totalXp} XP lagi ke ${TREE_STAGES[level]}`
                    : loadingSummary
                      ? "Memuat progres…"
                      : "Progres belum tersedia"}
                </span>
                {treeStats && (
                  <span className="font-mono text-[13px] font-medium whitespace-nowrap text-[#005C55]">
                    {treeStats.totalXp}
                    {!highestLevel && ` / ${treeStats.targetXp}`} XP
                  </span>
                )}
              </div>
              <div
                role="progressbar"
                aria-label="Progres level pohon"
                aria-valuenow={treeStats ? percent : undefined}
                className="h-3 overflow-hidden rounded-full border border-[#BDC9C6] bg-[#F1F4F3]"
              >
                <div
                  className="h-full rounded-full bg-[#005C55] motion-safe:transition-[width] motion-safe:duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[#3E4947]">
                <span>
                  {treeStats &&
                    `Disiram ${treeStats.wateredToday ? 1 : 0}x hari ini`}
                </span>
                <button
                  type="button"
                  onClick={() => setDetailsOpen(!detailsOpen)}
                  aria-expanded={detailsOpen}
                  aria-controls="tree-details"
                  className={`inline-flex items-center gap-1 rounded py-1 hover:text-[#005C55] hover:underline ${focusRing}`}
                >
                  {goals.length
                    ? `Target Harian: ${summary ? completed : "–"}/${goals.length}`
                    : "Detail progres"}
                  <ChevronDown
                    size={14}
                    className={detailsOpen ? "rotate-180" : ""}
                    aria-hidden
                  />
                </button>
              </div>
            </div>

            <div className="flex lg:col-span-3 lg:justify-end">
              <button
                id="btn-water-tree"
                type="button"
                onClick={handleWaterTree}
                disabled={!treeStats || watering || treeStats.wateredToday}
                className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#BDC9C6] bg-[#F1F4F3] px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#C5E6E1] disabled:text-[#466460] lg:w-auto xl:px-6 ${focusRing}`}
              >
                <Droplet
                  size={18}
                  className="shrink-0 text-[#005C55]"
                  aria-hidden
                />
                {watering
                  ? "Menyiram…"
                  : treeStats?.wateredToday
                    ? "Sudah disiram hari ini"
                    : "Siram pohon"}
                {treeStats && !treeStats.wateredToday && !watering && (
                  <span className="rounded-full border border-[#BDC9C6] bg-white px-2 py-0.5 font-mono text-[13px] font-medium whitespace-nowrap text-[#005C55]">
                    +{WATER_XP} XP
                  </span>
                )}
              </button>
            </div>
          </div>

          {waterMsg && (
            <p
              role="status"
              className="mt-3 text-center text-sm text-[#005C55]"
            >
              {waterMsg}
            </p>
          )}
          <div
            id="tree-details"
            hidden={!detailsOpen}
            className="mt-5 space-y-4 border-t border-line pt-4"
          >
            {account && treeStats && !treeStats.species && (
              <HopeTreeWelcome
                key={account}
                account={account}
                onPick={() => setTreePickerOpen(true)}
              />
            )}
            <div className="grid gap-6 text-sm md:grid-cols-3">
              {goals.length > 0 && (
                <section>
                  <h2 className="mb-2 font-semibold">Target Harian</h2>
                  {canAccessRoute("/jurnal") && (
                    <div className="flex min-h-11 items-center justify-between">
                      <Link
                        className="text-fg-brand hover:underline"
                        href="/jurnal"
                      >
                        Jurnal Hikmah
                      </Link>
                      <input
                        type="checkbox"
                        aria-label="Status target Jurnal Hikmah hari ini"
                        checked={journaled}
                        disabled
                      />
                    </div>
                  )}
                  {canAccessRoute("/game-breath") && (
                    <div className="flex min-h-11 items-center justify-between">
                      <Link
                        className="text-fg-brand hover:underline"
                        href="/game-breath"
                      >
                        Latihan Napas
                      </Link>
                      <input
                        type="checkbox"
                        aria-label="Tandai Latihan Napas selesai hari ini"
                        checked={breathed}
                        disabled={breathed || recordingBreath}
                        onChange={(e) =>
                          void handleToggleBreathingGoal(e.target.checked)
                        }
                      />
                    </div>
                  )}
                  {canAccessRoute("/game-healing") && (
                    <div className="flex min-h-11 items-center justify-between">
                      <Link
                        className="text-fg-brand hover:underline"
                        href="/game-healing"
                      >
                        Meditasi Budaya
                      </Link>
                      <input
                        type="checkbox"
                        aria-label="Tandai Meditasi Budaya selesai hari ini"
                        checked={meditationChecked}
                        onChange={(e) =>
                          handleToggleMeditationGoal(e.target.checked)
                        }
                      />
                    </div>
                  )}
                  {goalFeedback && (
                    <p role="status" className="text-xs text-fg-brand">
                      {goalFeedback}
                    </p>
                  )}
                </section>
              )}
              <section className="space-y-2">
                <h2 className="font-semibold">Aktivitas</h2>
                {treeStats && (
                  <p className="text-fg-muted">
                    {treeStats.journalCount} jurnal · {treeStats.waterCount}{" "}
                    kali disiram · {treeStats.breatheCount} sesi napas ·{" "}
                    {treeStats.screeningCount ?? 0} skrining ·{" "}
                    {treeStats.gameXp ?? 0} XP dari game
                  </p>
                )}
                {canAccessRoute("/tele-screening") && (
                  <Link
                    href="/tele-screening"
                    className="block text-fg-brand hover:underline"
                  >
                    Tele-Screening · {summary?.screeningStatus ?? "Cek diri"}
                  </Link>
                )}
                <Link
                  href="/offline-survival"
                  className="block text-fg-brand hover:underline"
                >
                  Siaga Offline ·{" "}
                  {offlineMeta
                    ? `${offlineMeta.cachedUrlsCount} aset tersimpan`
                    : "Simpan panduan"}
                </Link>
                <p className="text-xs text-fg-muted">
                  {cultureConfig.copy.communityTitle} · Segera hadir
                </p>
              </section>
              {canAccessRoute("/safety-passport") && (
                <section className="space-y-2">
                  <h2 className="font-semibold">Kesiapsiagaan Keluarga</h2>
                  <Link
                    href="/safety-passport"
                    className="text-fg-brand hover:underline"
                  >
                    Safety Passport{" "}
                    {passport && `· ${passport.completenessPercent}%`}
                  </Link>
                  {passport && (
                    <div className="mt-2 text-fg-muted">
                      <p>
                        Titik kumpul ·{" "}
                        {passport.primaryMeetingPoint?.name ||
                          "Belum ditetapkan"}
                      </p>
                      <p>
                        Kontak ·{" "}
                        {passport.primaryContact
                          ? `${passport.primaryContact.name} (${passport.primaryContact.phone})`
                          : "Belum ditambahkan"}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
            {summary && (
              <RecentTreeRewards rewards={summary.recentTreeRewards} />
            )}
          </div>
        </section>
        {treePickerOpen && (
          <HopeTreePicker
            currentSpecies={treeStats?.species ?? null}
            onClose={() => setTreePickerOpen(false)}
            onSave={setTreeStats}
          />
        )}
      </main>
      <DashboardFooter />
    </div>
  );
}
