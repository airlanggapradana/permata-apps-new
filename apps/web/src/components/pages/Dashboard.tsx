"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { TransitionPhase } from "@/components/PageTransitionOverlay";
import {
  Activity,
  ArrowRight,
  Award,
  Backpack,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  CloudCheck,
  Compass,
  Droplets,
  Gamepad2,
  Headphones,
  HeartHandshake,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Users,
  WifiOff,
  Wind,
} from "lucide-react";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { getGreeting } from "@/lib/localization";
import { useAuth } from "@/context/AuthContext";
import { getRoleDashboardLabel } from "@/lib/rbac";
import { HopeTree, TreeSprite } from "@/components/HopeTree";
import HopeTreePicker from "@/components/HopeTreePicker";
import { TREE_SPECIES, TREE_STAGES } from "@/lib/treeProgress";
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

export default function Dashboard({
  transitionPhase = "idle",
}: {
  transitionPhase?: TransitionPhase;
}) {
  const { culture, config: cultureConfig } = useCulture();
  const {
    user,
    treeStats,
    isLoading: authLoading,
    setTreeStats,
    treeGrowthFrom,
    acknowledgeTreeGrowth,
  } = useAuth();
  const [treePickerOpen, setTreePickerOpen] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const ready = transitionPhase === "exiting" || transitionPhase === "idle";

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
  if (!authLoading && !user) {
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
        <footer className="w-full bg-white border-t border-[#BDC9C6] mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#3E4947]">
            <p>© 2024 PERMATA Nusantara. Seluruh Hak Cipta Dilindungi.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-medium">
              <Link
                href="/jurnal"
                className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors"
              >
                AI Jurnal Hikmah
              </Link>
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
      </div>
    );
  }

  // Authenticated Dashboard matching desain_dashboard_user.html
  const roleLabel = getRoleDashboardLabel(user?.activeRole ?? user?.roles?.[0]);
  const passportCode = summary?.passportSummary.passportCode || "PRM-AKTIF";
  const passportCompleteness =
    summary?.passportSummary.completenessPercent ?? 0;

  const activeLevel = treeStats?.level ?? 1;
  const activeXp = treeStats?.totalXp ?? 150;
  const activePercent =
    activeLevel === TREE_STAGES.length
      ? 100
      : (treeStats?.progressPercent ?? 60);
  const remainingXp = treeStats
    ? Math.max(0, treeStats.targetXp - treeStats.totalXp)
    : 100;

  const journaledToday = summary?.dailyStatus.journaledToday ?? false;
  const breathedToday =
    breathingDoneToday || (summary?.dailyStatus.breathedToday ?? false);
  const completedDailyCount = [
    journaledToday,
    breathedToday,
    meditationChecked,
  ].filter(Boolean).length;

  const journalTimeLabel = summary?.dailyStatus.lastJournalAt
    ? new Date(summary.dailyStatus.lastJournalAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="w-full bg-canvas min-h-screen-safe">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {account && treeStats && !treeStats.species && (
          <HopeTreeWelcome
            key={account}
            account={account}
            onPick={() => setTreePickerOpen(true)}
          />
        )}
        {/* ================= TOP GREETING & CULTURAL WISDOM BANNER ================= */}
        <AnimatedCard
          index={0}
          ready={ready}
          reducedMotion={prefersReducedMotion}
        >
          <section className="bg-surface border border-line rounded-xl p-4 sm:p-6 lg:p-8 shadow-xs relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full bg-tint border border-[var(--brand-200)] text-fg-brand text-xs font-semibold inline-flex items-center gap-1.5">
                    <BadgeCheck
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{roleLabel}</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-sunken border border-line text-fg-muted text-xs font-medium">
                    ID: {passportCode}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
                  {authLoading
                    ? "Memuat ruang pribadi..."
                    : `Halo, ${user?.fullName}!`}
                </h1>

                <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
                  <span className="font-serif italic text-fg-brand">
                    {culture === "aceh"
                      ? "“Peugah hal nyang na, peubuet nyang baik”"
                      : "“Mambangkik Batang Tarandam”"}
                  </span>{" "}
                  {cultureConfig.copy.philosophy}
                </p>
              </div>

              {/* Live Quick Status Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-col gap-2.5 shrink-0">
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-sunken border border-line">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[var(--brand-500)] shrink-0"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-fg">
                      Mode Pemulihan Pribadi
                    </span>
                    <span className="text-xs text-fg-muted truncate">
                      {treeStats ? treeStats.levelName : "Lv 1: Benih Asa"}
                    </span>
                  </div>
                </div>

                <Link
                  href="/offline-survival"
                  className={`flex items-center gap-2.5 min-h-11 px-3.5 py-2.5 rounded-lg bg-sunken border border-line hover:border-line-strong transition-colors ${focusRing}`}
                >
                  <CloudCheck
                    size={18}
                    strokeWidth={1.75}
                    className="text-fg-brand shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-fg">
                      {offlineMeta
                        ? "Sinkronisasi Offline: Siaga"
                        : "Paket Offline Tersedia"}
                    </span>
                    <span className="text-xs text-fg-muted">
                      {offlineMeta
                        ? `${offlineMeta.cachedUrlsCount} aset tersimpan`
                        : "Simpan panduan tanpa internet"}
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </section>
        </AnimatedCard>

        {/* ================= MAIN CONTENT GRID (8 COLS HUB + 4 COLS SIDEBAR) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT / MAIN COLUMN (8 Columns) */}
          <div className="lg:col-span-8 space-y-10">
            {/* SECTION 1: 5 Core Feature Cards */}
            <section
              aria-labelledby="section-ruang-siaga"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={22}
                    strokeWidth={1.75}
                    className="text-fg-brand"
                    aria-hidden="true"
                  />
                  <h2
                    id="section-ruang-siaga"
                    className="text-xl font-semibold text-fg"
                  >
                    Ruang Siaga &amp; Pendampingan
                  </h2>
                </div>
                <span className="text-xs font-medium text-fg-subtle">
                  5 Modul Utama
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">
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
                    className={`group h-full p-5 rounded-lg bg-surface border border-line shadow-xs hover:border-line-strong hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between min-h-[170px] ${focusRing}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-md bg-tint flex items-center justify-center text-fg-brand">
                          <Lock
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-tint text-fg-brand text-xs font-semibold">
                          {loadingSummary
                            ? "Memuat..."
                            : `Terisi ${passportCompleteness}%`}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg group-hover:text-fg-brand transition-colors">
                          My Safety Passport
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Data Keluarga, Titik Kumpul &amp; Kebutuhan Darurat
                          Pribadi
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 flex items-center gap-1 text-fg-brand text-xs font-semibold">
                      <span>Buka Paspor</span>
                      <ArrowRight
                        size={14}
                        strokeWidth={1.75}
                        className="group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </AnimatedCard>

                {/* Card 2: Saweu Syedara / Badunsanak (// TODO: Forum page not yet built) */}
                <AnimatedCard
                  index={2}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full p-5 rounded-lg bg-surface border border-line shadow-xs flex flex-col justify-between min-h-[170px]">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-md bg-tint flex items-center justify-center text-fg-brand">
                          <Users
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-medium">
                          Segera Hadir
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          {cultureConfig.copy.communityTitle}
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Forum Terkurasi &amp; Anonim Dukungan Sebaya Nusantara
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 text-xs text-fg-subtle font-medium">
                      Dalam pengembangan
                    </div>
                  </div>
                </AnimatedCard>

                {/* Card 3: Tele-Screening & Triage */}
                <AnimatedCard
                  index={3}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/tele-screening"
                    prefetch={false}
                    className={`group h-full p-5 rounded-lg bg-surface border border-line shadow-xs hover:border-line-strong hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between min-h-[170px] ${focusRing}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-md bg-tint flex items-center justify-center text-fg-brand">
                          <Activity
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-tint text-fg-brand text-xs font-semibold">
                          {summary?.screeningStatus || "Siap Skrining"}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg group-hover:text-fg-brand transition-colors">
                          Tele-Screening &amp; Triage
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Deteksi Risiko Berbasis DASS &amp; Triase Cepat
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 flex items-center gap-1 text-fg-brand text-xs font-semibold">
                      <span>Cek Evaluasi</span>
                      <ArrowRight
                        size={14}
                        strokeWidth={1.75}
                        className="group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </AnimatedCard>

                {/* Card 4: AI Mental Support */}
                <AnimatedCard
                  index={4}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/ai-companion"
                    prefetch={false}
                    className={`group h-full p-5 rounded-lg bg-surface border border-line shadow-xs hover:border-line-strong hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between min-h-[170px] ${focusRing}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-md bg-tint flex items-center justify-center text-fg-brand">
                          <MessageCircle
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-tint text-fg-brand text-xs font-semibold">
                          Siaga 24 Jam
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg group-hover:text-fg-brand transition-colors">
                          AI Mental Support
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Pendamping Ramah Anak &amp; Deteksi Dini Krisis
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 flex items-center gap-1 text-fg-brand text-xs font-semibold">
                      <span>Mulai Bicara</span>
                      <ArrowRight
                        size={14}
                        strokeWidth={1.75}
                        className="group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </AnimatedCard>

                {/* Card 5: Offline Survival Mode */}
                <AnimatedCard
                  index={5}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <Link
                    href="/offline-survival"
                    prefetch={false}
                    className={`group h-full p-5 rounded-lg bg-surface border border-line shadow-xs hover:border-line-strong hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between min-h-[170px] ${focusRing}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-md bg-tint flex items-center justify-center text-fg-brand">
                          <WifiOff
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg text-xs font-semibold">
                          {offlineMeta ? "Tersinkronisasi" : "Akses Mandiri"}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg group-hover:text-fg-brand transition-colors">
                          Offline Survival Mode
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Panduan Darurat Fisik &amp; PFA Tanpa Sinyal Internet
                        </p>
                      </div>
                    </div>
                    <div className="pt-3 flex items-center gap-1 text-fg-brand text-xs font-semibold">
                      <span>Buka Panduan</span>
                      <ArrowRight
                        size={14}
                        strokeWidth={1.75}
                        className="group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </AnimatedCard>
              </div>
            </section>

            {/* SECTION 2: Target Harian Resiliensi */}
            <section
              aria-labelledby="section-target-harian"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Award
                    size={22}
                    strokeWidth={1.75}
                    className="text-fg-accent shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2
                      id="section-target-harian"
                      className="text-xl font-semibold text-fg"
                    >
                      Target Harian Resiliensi
                    </h2>
                    <p className="text-xs sm:text-sm text-fg-muted">
                      Selesaikan aktivitas untuk menumbuhkan Pohon Harapan hari
                      ini
                    </p>
                  </div>
                </div>
                <span className="text-xs px-3 py-1 bg-sunken border border-line rounded-full text-fg-muted font-medium">
                  {completedDailyCount} dari 3 Selesai
                </span>
              </div>

              {goalFeedback && (
                <p
                  role="status"
                  className="text-xs font-medium text-success bg-tint border border-[var(--brand-200)] rounded-md px-3.5 py-2"
                >
                  {goalFeedback}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
                {/* Target 1: Jurnal Hikmah */}
                <AnimatedCard
                  index={7}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div
                    className={`h-full p-5 rounded-lg bg-surface border border-line shadow-xs flex items-start justify-between gap-3 ${
                      journaledToday ? "border-l-4 border-l-action" : ""
                    }`}
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-fg">
                          Jurnal Hikmah
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-tint text-fg-brand text-xs font-semibold">
                          +50 XP
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted leading-relaxed">
                        Catat 1 hal yang kamu rasakan atau syukuri hari ini.
                      </p>
                      {journaledToday ? (
                        <span className="inline-flex items-center gap-1 text-success text-xs font-semibold pt-1">
                          <CheckCircle2
                            size={15}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>
                            Selesai hari ini
                            {journalTimeLabel ? ` (${journalTimeLabel})` : ""}
                          </span>
                        </span>
                      ) : (
                        <Link
                          href="/jurnal"
                          className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                        >
                          <span>Tulis Jurnal</span>
                        </Link>
                      )}
                    </div>
                    <span className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 -mt-1 rounded-lg shrink-0">
                      <input
                        type="checkbox"
                        checked={journaledToday}
                        disabled
                        aria-label="Status target Jurnal Hikmah hari ini"
                        className="w-5 h-5 accent-action rounded shrink-0"
                      />
                    </span>
                  </div>
                </AnimatedCard>

                {/* Target 2: Latihan Napas */}
                <AnimatedCard
                  index={8}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div
                    className={`h-full p-5 rounded-lg bg-surface border border-line shadow-xs flex items-start justify-between gap-3 ${
                      breathedToday ? "border-l-4 border-l-action" : ""
                    }`}
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-fg">
                          Latihan Napas
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          +15 XP
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted leading-relaxed">
                        Ikuti panduan tarik dan hembuskan napas sesuai
                        kenyamananmu.
                      </p>
                      <Link
                        href="/game-breath"
                        className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        <Wind size={15} strokeWidth={1.75} aria-hidden="true" />
                        <span>Mulai Latihan</span>
                      </Link>
                    </div>
                    <label
                      htmlFor="task-napas"
                      className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 -mt-1 rounded-lg hover:bg-sunken cursor-pointer shrink-0 transition-colors"
                    >
                      <input
                        id="task-napas"
                        type="checkbox"
                        checked={breathedToday}
                        disabled={breathedToday || recordingBreath}
                        onChange={(e) =>
                          handleToggleBreathingGoal(e.target.checked)
                        }
                        aria-label="Tandai Latihan Napas selesai hari ini"
                        className={`w-5 h-5 accent-action rounded shrink-0 cursor-pointer ${focusRing}`}
                      />
                    </label>
                  </div>
                </AnimatedCard>

                {/* Target 3: Meditasi Budaya */}
                <AnimatedCard
                  index={9}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div
                    className={`h-full p-5 rounded-lg bg-surface border border-line shadow-xs flex items-start justify-between gap-3 ${
                      meditationChecked ? "border-l-4 border-l-action" : ""
                    }`}
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-fg">
                          Meditasi Budaya
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          +40 XP
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted leading-relaxed">
                        Simulasi tenang dan refleksi kearifan lokal Nusantara.
                      </p>
                      <Link
                        href="/game-healing"
                        className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        <Headphones
                          size={15}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>Buka Aktivitas</span>
                      </Link>
                    </div>
                    <label
                      htmlFor="task-meditasi"
                      className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 -mt-1 rounded-lg hover:bg-sunken cursor-pointer shrink-0 transition-colors"
                    >
                      <input
                        id="task-meditasi"
                        type="checkbox"
                        checked={meditationChecked}
                        onChange={(e) =>
                          handleToggleMeditationGoal(e.target.checked)
                        }
                        aria-label="Tandai Meditasi Budaya selesai hari ini"
                        className={`w-5 h-5 accent-action rounded shrink-0 cursor-pointer ${focusRing}`}
                      />
                    </label>
                  </div>
                </AnimatedCard>
              </div>
            </section>

            {/* SECTION 3: Game Center Resiliensi */}
            <section
              aria-labelledby="section-game-center"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Gamepad2
                    size={22}
                    strokeWidth={1.75}
                    className="text-fg-brand shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2
                      id="section-game-center"
                      className="text-xl font-semibold text-fg"
                    >
                      Game Center Resiliensi
                    </h2>
                    <p className="text-xs sm:text-sm text-fg-muted">
                      Simulasi interaktif kesiapsiagaan bencana &amp; relaksasi
                      motorik anak
                    </p>
                  </div>
                </div>
                <Link
                  href="/#game-showcase"
                  className={`text-sm font-semibold text-fg-brand hover:underline inline-flex items-center gap-1 min-h-11 px-2 ${focusRing}`}
                >
                  <span>Lihat Semua Game</span>
                  <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {/* Game 1: Sigap Bencana */}
                <AnimatedCard
                  index={10}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-surface border border-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-tint text-fg-brand text-xs font-semibold">
                          Jelajah &amp; Belajar
                        </span>
                        <span className="text-xs text-fg-subtle">Mitigasi</span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-emphasis text-white flex items-center justify-center">
                        <ShieldAlert
                          size={22}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          Sigap Bencana
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Jelajahi rumah, pelajari tiga langkah siaga, dan
                          temukan pintu keluar. Kontrol keyboard atau sentuhan.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between gap-2">
                      <span className="text-xs text-fg-subtle">
                        Tiga langkah · +20 XP/hari
                      </span>
                      <Link
                        href="/game-quake"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-action hover:bg-action-hover text-white text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Mainkan
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Game 2: Tas Siaga Bencana */}
                <AnimatedCard
                  index={11}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-surface border border-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          Latihan &amp; Tantangan
                        </span>
                        <span className="text-xs text-fg-subtle">
                          Ketangkasan
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-tint text-fg-brand flex items-center justify-center">
                        <Backpack
                          size={22}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          Tas Siaga Bencana
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Kenali enam perlengkapan utama. Mainkan dengan
                          sentuhan atau mouse; kamera tersedia sebagai pilihan.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between gap-2">
                      <span className="text-xs text-fg-subtle">
                        ±2 menit · +20 XP/hari
                      </span>
                      <Link
                        href="/game-healing"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Mainkan
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Game 3: Adventure Budaya */}
                <AnimatedCard
                  index={12}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-surface border border-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          Naratif
                        </span>
                        <span className="text-xs text-fg-subtle">
                          Eksplorasi
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-sunken text-fg flex items-center justify-center">
                        <Compass
                          size={22}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          Adventure Budaya
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Jelajahi kisah Nusantara dan pelajari peringatan dini
                          kearifan lokal.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between gap-2">
                      <span className="text-xs text-fg-subtle">
                        Cerita Interaktif
                      </span>
                      <Link
                        href="/game-adventure"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Lanjut
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Game 4: Roleplay Psikoedukasi (Emphasis Card) */}
                <AnimatedCard
                  index={13}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-emphasis text-white p-5 shadow-sm flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-surface text-fg text-xs font-semibold">
                          Latihan Empati
                        </span>
                        <span className="text-xs text-white/85">
                          Psikoedukasi
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-action text-white flex items-center justify-center">
                        <HeartHandshake
                          size={22}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          Roleplay Psikoedukasi
                        </h3>
                        <p className="text-xs text-white/85 mt-1 leading-relaxed">
                          Simulasi percakapan emosi dan melatih empati kepada
                          teman yang takut.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-white/20 flex items-center justify-between gap-2">
                      <span className="text-xs text-white/85">
                        Jalur Pemulihan
                      </span>
                      <Link
                        href="/roleplay"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-surface hover:bg-sunken text-fg text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Buka Sesi
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Game 5: Siaga Minang */}
                <AnimatedCard
                  index={14}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-surface border border-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          Taktikal
                        </span>
                        <span className="text-xs text-fg-subtle">Motorik</span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-tint text-fg-brand flex items-center justify-center">
                        <Home size={22} strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          Siaga Minang
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Jelajahi tiga pos, kumpulkan 10 perlengkapan, dan
                          berlatih melompat. Bisa dimainkan lewat keyboard atau
                          sentuhan.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between gap-2">
                      <span className="text-xs text-fg-subtle">
                        Tiga pos · +20 XP/hari
                      </span>
                      <Link
                        href="/game-siagaminang"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Masuk
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Game 6: Breathing Calm */}
                <AnimatedCard
                  index={15}
                  ready={ready}
                  reducedMotion={prefersReducedMotion}
                  className="h-full"
                >
                  <div className="h-full rounded-lg bg-surface border border-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-line text-fg-muted text-xs font-semibold">
                          Panduan Visual
                        </span>
                        <span className="text-xs text-fg-subtle">
                          Relaksasi
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-md bg-tint text-fg-brand flex items-center justify-center">
                        <Wind size={22} strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-fg">
                          Napas Tenang
                        </h3>
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed">
                          Ikuti lingkaran napas, jeda kapan saja. Kamera
                          opsional sebagai cermin latihan.
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between gap-2">
                      <span className="text-xs text-fg-subtle">
                        30–64 detik · +15 XP/hari
                      </span>
                      <Link
                        href="/game-breath"
                        prefetch={false}
                        className={`inline-flex items-center justify-center min-h-11 px-4 rounded-md bg-sunken hover:bg-tint text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                      >
                        Bernapas
                      </Link>
                    </div>
                  </div>
                </AnimatedCard>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (Sidebar Widgets - 4 Columns) */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Widget 1: Hope Tree Progress Widget */}
            <AnimatedCard
              index={2}
              ready={ready}
              reducedMotion={prefersReducedMotion}
            >
              <div
                id="pohon-harapan"
                className="scroll-mt-28 bg-surface border border-line rounded-xl p-4 sm:p-6 lg:p-7 shadow-sm text-center space-y-5"
              >
                <div className="space-y-1">
                  <span className="text-xs text-fg-subtle uppercase tracking-[0.06em] block font-semibold">
                    Progress Resiliensi
                  </span>
                  <h2 className="text-lg font-semibold text-fg">
                    Pohon Harapan milik {user?.childName || "Anda"}
                  </h2>
                </div>

                <HopeTree
                  level={activeLevel}
                  species={treeStats?.species}
                  growthFrom={treeGrowthFrom}
                  ready={ready}
                  onGrowthComplete={acknowledgeTreeGrowth}
                />
                <button
                  type="button"
                  disabled={!treeStats}
                  onClick={() => setTreePickerOpen(true)}
                  className={`min-h-11 rounded-md border border-line-strong px-4 text-sm font-semibold text-fg-brand hover:bg-tint disabled:opacity-50 ${focusRing}`}
                >
                  {treeStats?.species ? "Ganti jenis pohon" : "Pilih Pohonmu"}
                </button>
                {treePickerOpen && (
                  <HopeTreePicker
                    currentSpecies={treeStats?.species ?? null}
                    onClose={() => setTreePickerOpen(false)}
                    onSave={setTreeStats}
                  />
                )}

                {/* Progress Bar */}
                <div className="space-y-1.5 text-left">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-fg font-semibold">Progres level</span>
                    <span className="text-fg-brand font-semibold">
                      {activeXp} XP ({activePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--brand-500)] rounded-full motion-safe:transition-all motion-safe:duration-700"
                      style={{ width: `${ready ? activePercent : 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-fg-muted text-center pt-1">
                    {activeLevel >= 5
                      ? "Level tertinggi telah tercapai."
                      : `Tersisa ${remainingXp} XP menuju ${TREE_STAGES[activeLevel]}`}
                  </p>
                </div>

                {/* Stats 2x2 Grid */}
                <p className="text-xs text-fg-muted">
                  Kontribusi Game Center: {treeStats?.gameXp ?? 0} XP
                </p>
                <div className="p-4 rounded-lg bg-sunken border border-line grid grid-cols-2 gap-3 text-left">
                  <div>
                    <span className="text-xs text-fg-muted block">
                      Jurnal Hikmah
                    </span>
                    <span className="text-base font-semibold text-fg">
                      {treeStats?.journalCount ?? 0}{" "}
                      <span className="text-xs text-fg-muted font-normal">
                        entri
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-fg-muted block">
                      Siram Pohon
                    </span>
                    <span className="text-base font-semibold text-fg">
                      {treeStats?.waterCount ?? 0}{" "}
                      <span className="text-xs text-fg-muted font-normal">
                        kali
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-fg-muted block">
                      Latihan Napas
                    </span>
                    <span className="text-base font-semibold text-fg">
                      {treeStats?.breatheCount ?? 0}{" "}
                      <span className="text-xs text-fg-muted font-normal">
                        sesi
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-fg-muted block">
                      Skrining DASS
                    </span>
                    <span className="text-base font-semibold text-fg">
                      {treeStats?.screeningCount ?? 0}{" "}
                      <span className="text-xs text-fg-muted font-normal">
                        kali
                      </span>
                    </span>
                  </div>
                </div>

                {/* Big Primary CTA Button: Siram Pohon (+20 XP) */}
                <button
                  id="btn-water-tree"
                  type="button"
                  onClick={handleWaterTree}
                  disabled={watering || Boolean(treeStats?.wateredToday)}
                  className={`w-full min-h-12 px-5 rounded-md bg-action hover:bg-action-hover disabled:bg-sunken disabled:text-neutral-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${focusRing}`}
                >
                  <Droplets size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {watering
                      ? "Menyiram Pohon..."
                      : treeStats?.wateredToday
                        ? "Pohon Telah Disiram Hari Ini"
                        : "Siram Pohon (+20 XP)"}
                  </span>
                </button>

                {waterMsg && (
                  <p
                    role="status"
                    className="text-xs font-medium text-fg-brand bg-tint border border-[var(--brand-200)] rounded-md px-3 py-2"
                  >
                    {waterMsg}
                  </p>
                )}
                {summary && (
                  <RecentTreeRewards rewards={summary.recentTreeRewards} />
                )}
              </div>
            </AnimatedCard>

            {/* Widget 2: Family Preparedness Mini Widget (Safety Passport Snapshot) */}
            <AnimatedCard
              index={5}
              ready={ready}
              reducedMotion={prefersReducedMotion}
            >
              <div className="bg-surface border border-line rounded-lg p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users
                      size={18}
                      strokeWidth={1.75}
                      className="text-fg-brand"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-semibold text-fg">
                      Kesiapsiagaan Keluarga
                    </h3>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-tint text-fg-brand font-semibold">
                    Terlindungi
                  </span>
                </div>

                <div className="space-y-2.5">
                  <Link
                    href="/safety-passport"
                    className={`p-3 rounded-md bg-sunken border border-line hover:border-line-strong flex items-center justify-between gap-2 transition-colors ${focusRing}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin
                        size={17}
                        strokeWidth={1.75}
                        className="text-fg-brand shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-fg block">
                          Titik Kumpul Utama
                        </span>
                        <span className="text-xs text-fg-muted truncate block">
                          {summary?.passportSummary.primaryMeetingPoint?.name ||
                            "Belum ditetapkan (isi di Paspor)"}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.75}
                      className="text-fg-subtle shrink-0"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    href="/safety-passport"
                    className={`p-3 rounded-md bg-sunken border border-line hover:border-line-strong flex items-center justify-between gap-2 transition-colors ${focusRing}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Phone
                        size={17}
                        strokeWidth={1.75}
                        className="text-fg-brand shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-fg block">
                          {summary?.passportSummary.primaryContact
                            ? `Kontak Utama (${summary.passportSummary.primaryContact.relationship})`
                            : "Kontak Wali Utama"}
                        </span>
                        <span className="text-xs text-fg-muted truncate block">
                          {summary?.passportSummary.primaryContact
                            ? `${summary.passportSummary.primaryContact.name} (${summary.passportSummary.primaryContact.phone})`
                            : "Belum ditambahkan"}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-sm bg-surface border border-line text-fg text-xs font-medium shrink-0">
                      {summary?.passportSummary.contactsCount
                        ? `${summary.passportSummary.contactsCount} kontak`
                        : "Isi"}
                    </span>
                  </Link>
                </div>
              </div>
            </AnimatedCard>

            {/* Widget 3: SafeConnect 119 Hotline Card (Trauma-Informed Support) */}
            <AnimatedCard
              index={8}
              ready={ready}
              reducedMotion={prefersReducedMotion}
            >
              <div className="bg-accent-50 border border-accent-200 rounded-lg p-5 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-fg">
                  <HeartHandshake
                    size={20}
                    strokeWidth={1.75}
                    className="text-fg-accent shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-fg">
                    Siaga Darurat PFA 24 Jam
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
                  Jika kamu atau temanmu merasa sangat panik, sedih mendalam,
                  atau butuh teman bicara saat ini, layanan konseling Healing119
                  siap mendengar.
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-fg-accent">
                    Layanan Kemenkes 24/7
                  </span>
                  <a
                    href="tel:119"
                    className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-md bg-action hover:bg-action-hover text-white text-xs font-semibold transition-colors ${focusRing}`}
                  >
                    <Phone size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Hubungi 119 Ext 8</span>
                  </a>
                </div>
              </div>
            </AnimatedCard>
          </aside>
        </div>
      </div>

      {/* ================= SAFECONNECT FOOTER BAR (CONSISTENT WITH REFERENCE) ================= */}
      <footer className="w-full bg-sunken border-t border-line mt-8">
        <div className="bg-emphasis text-white py-3.5 px-4 sm:px-6 lg:px-12">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-center sm:text-left">
              <ShieldCheck
                size={18}
                strokeWidth={1.75}
                aria-hidden="true"
                className="shrink-0"
              />
              <span className="text-xs sm:text-sm font-semibold">
                Layanan Darurat Psikososial SafeConnect 119
              </span>
              <span className="hidden md:inline text-white/80 text-xs">
                | Bantuan PFA Tanggap Bencana &amp; Trauma Anak
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full bg-surface text-fg text-xs font-semibold">
                Bebas Pulsa 24/7
              </span>
              <a
                href="tel:119"
                className={`inline-flex items-center min-h-11 px-2 text-xs sm:text-sm text-white underline underline-offset-4 font-semibold hover:text-white/90 ${focusRing}`}
              >
                Hubungi 119 Ext 8
              </a>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold text-fg">PERMATA</span>
              </div>
              <p className="text-xs sm:text-sm text-fg-muted max-w-lg leading-relaxed">
                Platform digital Psychological First Aid (PFA) dan pemulihan
                pascatrauma ramah anak berbasis kearifan lokal Nusantara.
              </p>
              <div className="p-4 rounded-lg bg-surface border border-line max-w-lg">
                <span className="text-xs text-fg-accent font-semibold uppercase tracking-wider block mb-1">
                  Petuah Hikmah
                </span>
                <p className="text-xs sm:text-sm text-fg font-serif italic">
                  {culture === "aceh"
                    ? "“Bungoeng jeumpa meugisa meutaloe, saboh hatee peugot gampong.”"
                    : "“Mambangkik Batang Tarandam: membangkitkan asa yang terpendam bersama komunitas.”"}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-sm font-semibold text-fg block">
                Modul &amp; Aktivitas
              </span>
              <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm text-fg-muted">
                <li>
                  <Link
                    href="/jurnal"
                    className={`inline-flex items-center min-h-10 sm:min-h-0 hover:text-fg-brand ${focusRing}`}
                  >
                    Jurnal Hikmah
                  </Link>
                </li>
                <li>
                  <Link
                    href="/safety-passport"
                    className={`inline-flex items-center min-h-10 sm:min-h-0 hover:text-fg-brand ${focusRing}`}
                  >
                    My Safety Passport
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tele-screening"
                    className={`inline-flex items-center min-h-10 sm:min-h-0 hover:text-fg-brand ${focusRing}`}
                  >
                    Tele-Screening DASS
                  </Link>
                </li>
                <li>
                  <Link
                    href="/offline-survival"
                    className={`inline-flex items-center min-h-10 sm:min-h-0 hover:text-fg-brand ${focusRing}`}
                  >
                    Offline Survival Mode
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <span className="text-sm font-semibold text-fg block">
                Privasi &amp; Keselamatan
              </span>
              <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
                Data refleksi, My Safety Passport, dan progres Pohon Harapan
                disimpan terpisah per akun pengguna.
              </p>
              <div className="flex items-center gap-2 pt-1 text-fg-muted">
                <ShieldCheck
                  size={16}
                  strokeWidth={1.75}
                  className="text-success"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium">
                  Isolasi Data Per Akun Aktif
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
