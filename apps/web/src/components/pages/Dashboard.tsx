"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { TransitionPhase } from "@/components/PageTransitionOverlay";
import { ChevronDown, Check, Globe, Lock, LogIn, LogOut, Search, ShieldCheck, WifiOff } from "lucide-react";
import "./DashboardLobby.css";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { getGreeting } from "@/lib/localization";
import { useAuth } from "@/context/AuthContext";
import { HopeTree } from "@/components/HopeTree";
import HopeTreePicker from "@/components/HopeTreePicker";
import { TREE_STAGES } from "@/lib/treeProgress";
import type { TreeRewardEntry } from "@/lib/treeRewardHistory";
import { readOfflineMeta, OfflineSyncMeta } from "@/lib/offlineCache";
import acehBackground from "@/assets/localization/Aceh/background.png";
import kalimantanBackground from "@/assets/localization/Kalimantan/background.jpg";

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

const rewardDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

function RecentTreeRewards({ rewards }: { rewards: TreeRewardEntry[] }) {
  return (
    <section aria-labelledby="tree-xp-history" className="space-y-2 border-t border-line pt-4 text-left">
      <h3 id="tree-xp-history" className="text-sm font-semibold text-fg">Riwayat XP</h3>
      {rewards.length ? (
        <ul className="divide-y divide-line">
          {rewards.map(({ label, xp, createdAt }, index) => (
            <li key={`${createdAt}-${label}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="block font-medium text-fg">{label}</span>
                <time dateTime={createdAt} className="block text-xs text-fg-muted">{rewardDate.format(new Date(createdAt))}</time>
              </span>
              <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-xs font-semibold text-fg-brand tabular-nums">+{xp} XP</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs leading-relaxed text-fg-muted">Aktivitas yang menambah XP akan muncul di sini.</p>
      )}
    </section>
  );
}

type IconName =
  | "target" | "shield" | "chat" | "heart" | "grid" | "back"
  | "chev" | "phone" | "run" | "help" | "check";

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></>,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z" />,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  chev: <path d="M9 5l7 7-7 7" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />,
  run: <><circle cx="12" cy="12" r="9" /><path d="M10 8l6 4-6 4z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17h.01" /></>,
  check: <path d="M5 12l5 5 9-10" />,
};

function LobbyIcon({ name }: { name: IconName }) {
  return (
    <svg className="lb-ic" viewBox="0 0 24 24" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

type SheetKey = "target" | "siaga" | "teman" | "cek" | "more";

const WATER_LINES = [
  "Terima kasih, pohonnya senang sekali!",
  "Pelan-pelan saja. Kamu hebat hari ini.",
  "Lihat, daunnya mulai tumbuh lagi.",
];

function SheetLink({
  href,
  title,
  note,
}: {
  href: string;
  title: string;
  note?: string;
}) {
  return (
    <Link href={href} prefetch={false} className="lb-row">
      <span>{title}</span>
      {note ? <small>{note}</small> : null}
    </Link>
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
  const { culture, setCulture, config: cultureConfig } = useCulture();
  const { user, treeStats, isLoading: authLoading, setTreeStats, treeGrowthFrom, acknowledgeTreeGrowth, logout } = useAuth();
  const [treePickerOpen, setTreePickerOpen] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const ready = transitionPhase === "exiting" || transitionPhase === "idle";

  const summaryRequest = useRef<AbortController | null>(null);
  const userId = user?.userId;
  const childId = user?.childId;
  const account = userId && childId ? `${userId}:${childId}` : null;
  const [summaryResponse, setSummaryResponse] = useState<{ account: string; summary: DashboardSummary } | null>(null);
  const summary = summaryResponse?.account === account ? summaryResponse?.summary : null;
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [offlineMeta, setOfflineMeta] = useState<OfflineSyncMeta | null>(null);

  const [watering, setWatering] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [breathingDoneToday, setBreathingDoneToday] = useState(false);
  const [recordingBreath, setRecordingBreath] = useState(false);
  const [meditationChecked, setMeditationChecked] = useState(false);
  const [goalFeedback, setGoalFeedback] = useState<string | null>(null);

  // Lobby UI state
  const [sheet, setSheet] = useState<{ key: SheetKey; left: number } | null>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [treeShut, setTreeShut] = useState(false);
  const [cultureMenuOpen, setCultureMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const cultureMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cultureMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (cultureMenuRef.current && !cultureMenuRef.current.contains(event.target as Node)) {
        setCultureMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCultureMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [cultureMenuOpen]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backRef = useRef<HTMLButtonElement | null>(null);
  const goRef = useRef<HTMLButtonElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  // Tutup popup saat klik di luar, dan Escape menutup lapisan paling atas.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest("[data-lb-sheet],[data-lb-trigger]")) setSheet(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (statsOpen) setStatsOpen(false);
      else if (gamesOpen) {
        setGamesOpen(false);
        goRef.current?.focus();
      } else setSheet(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [gamesOpen, statsOpen]);

  const loadDashboardSummary = useCallback(async (showLoading = true) => {
    if (!account) return;
    summaryRequest.current?.abort();
    const controller = new AbortController();
    summaryRequest.current = controller;
    if (showLoading) setLoadingSummary(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store", signal: controller.signal });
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
  }, [account, childId, setTreeStats, userId]);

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
    try {
      const res = await fetch("/api/journal/water", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.treeStats) {
          setTreeStats(data.treeStats);
        }
        setSay(`“${WATER_LINES[Math.floor(Math.random() * WATER_LINES.length)]}”`);
        void loadDashboardSummary(false);
      } else {
        setSay(data.error || "Gagal menyiram Pohon Harapan.");
      }
    } catch {
      setSay("Penyiraman belum terkonfirmasi. Ketuk Siram Pohon untuk mencoba lagi.");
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
        setGoalFeedback(data.message || "Latihan napas hari ini sudah tercatat.");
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

  // Unauthenticated view (styled to match LandingPage)
  if (!authLoading && !user) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10 text-slate-800">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            <AnimatedCard index={0} ready={ready} reducedMotion={prefersReducedMotion}>
              <header className="relative overflow-hidden rounded-3xl border border-brand-200/80 bg-gradient-to-br from-brand-50 via-white to-brand-50/60 p-6 sm:p-8 shadow-[0_18px_40px_-24px_rgba(15,45,33,0.35)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900">
                      {getGreeting(culture)}
                    </h1>
                    <p className="mt-2 text-base text-slate-600">
                      {cultureConfig.copy.philosophy}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      href="/login?next=/dashboard"
                      className={`lb-gl ${focusRing}`}
                    >
                      <span className="lb-gl-in px-5 min-h-11 gap-2 text-sm">
                        <LogIn size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>Masuk Akun</span>
                      </span>
                    </Link>
                    <Link
                      href="/register?next=/dashboard"
                      className={`inline-flex items-center justify-center min-h-11 px-5 rounded-full bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50/50 text-slate-800 text-sm font-semibold transition-colors duration-200 ${focusRing}`}
                    >
                      Daftar
                    </Link>
                  </div>
                </div>
              </header>
            </AnimatedCard>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <AnimatedCard index={1} ready={ready} reducedMotion={prefersReducedMotion} className="h-full">
                <Link
                  href="/safety-passport"
                  prefetch={false}
                  className={`group relative h-full block overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_18px_36px_-16px_rgba(15,45,33,0.3)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${focusRing}`}
                >
                  <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                    <Lock size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-slate-900">
                    My Safety Passport
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Dilindungi Akun (Masuk untuk Akses)
                  </p>
                </Link>
              </AnimatedCard>
              <AnimatedCard index={2} ready={ready} reducedMotion={prefersReducedMotion} className="h-full">
                <Link
                  href="/tele-screening"
                  prefetch={false}
                  className={`group relative h-full block overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_18px_36px_-16px_rgba(15,45,33,0.3)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${focusRing}`}
                >
                  <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                    <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-slate-900">
                    Tele-Screening &amp; Triage
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Deteksi Risiko Berbasis DASS-21
                  </p>
                </Link>
              </AnimatedCard>
              <AnimatedCard index={3} ready={ready} reducedMotion={prefersReducedMotion} className="h-full">
                <Link
                  href="/offline-survival"
                  prefetch={false}
                  className={`group relative h-full block overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_18px_36px_-16px_rgba(15,45,33,0.3)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${focusRing}`}
                >
                  <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                    <WifiOff size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-slate-900">
                    Offline Survival Mode
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Panduan Darurat Tanpa Login &amp; Internet
                  </p>
                </Link>
              </AnimatedCard>
            </div>
          </div>

          <AnimatedCard
            index={2}
            ready={ready}
            reducedMotion={prefersReducedMotion}
            className="lg:col-span-4"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_18px_40px_-24px_rgba(15,45,33,0.35)] flex flex-col items-center text-center">
              <h2 className="text-xs font-semibold tracking-[0.06em] text-brand-700 uppercase mb-2">
                Progress Resiliensi
              </h2>
              <p className="text-xs text-slate-600 mb-6">
                Masuk untuk menyimpan progres Pohon Harapan pribadi Anda
              </p>
              <HopeTree level={1} />
              <Link
                href="/login?next=/dashboard"
                className={`lb-gl mt-6 w-full ${focusRing}`}
              >
                <span className="lb-gl-in w-full justify-center min-h-11 px-4 gap-2 text-sm">
                  <LogIn size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>Masuk untuk Buka Dashboard Penuh</span>
                </span>
              </Link>
            </div>
          </AnimatedCard>
        </div>
      </div>
    );
  }

  // Authenticated view: lobi landscape (desain PERMATA – Preview Lobi)
  const displayName = user?.fullName || user?.childName || "teman";
  const avatarLetter = displayName.charAt(0).toUpperCase();
  const passportCompleteness = summary?.passportSummary.completenessPercent ?? 0;

  const activeLevel = treeStats?.level ?? 1;
  const isMaxLevel = activeLevel >= TREE_STAGES.length;
  const activePercent = isMaxLevel ? 100 : treeStats?.progressPercent ?? 0;
  const levelLabel = `Lv ${activeLevel} · ${TREE_STAGES[activeLevel - 1] ?? ""}`.trim();
  const xpLabel = isMaxLevel
    ? "Level tertinggi"
    : treeStats
      ? `${treeStats.totalXp} / ${treeStats.targetXp} XP`
      : "Memuat...";

  const journaledToday = summary?.dailyStatus.journaledToday ?? false;
  const breathedToday =
    breathingDoneToday || (summary?.dailyStatus.breathedToday ?? false);
  const completedDailyCount = [journaledToday, breathedToday, meditationChecked].filter(Boolean).length;
  const wateredToday = Boolean(treeStats?.wateredToday);
  const needsSpecies = Boolean(treeStats && !treeStats.species);

  const defaultSay = needsSpecies
    ? `Halo, ${displayName}! Yuk pilih Pohon Harapan pertamamu.`
    : wateredToday
      ? `Halo, ${displayName}! Pohon harapanmu sudah disiram hari ini. Hebat!`
      : `Halo, ${displayName}! Pohon harapanmu menunggu disiram hari ini.`;
  const sayText = say ?? defaultSay;

  const meetingPoint = summary?.passportSummary.primaryMeetingPoint?.name;

  const toggleSheet = (key: SheetKey, e: React.MouseEvent<HTMLButtonElement>) => {
    if (sheet?.key === key) {
      setSheet(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth * 0.9);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setSheet({ key, left });
  };

  const openGames = () => {
    setSheet(null);
    setGamesOpen(true);
    requestAnimationFrame(() => backRef.current?.focus());
  };
  const closeGames = () => {
    setGamesOpen(false);
    goRef.current?.focus();
  };

  const comingSoon = (label: string) => () => showToast(`${label}: segera hadir`);

  const quickLinks = [
    { label: "Games & Latihan", href: "/game-hub" },
    { label: "Jurnal Harian", href: "/jurnal" },
    { label: "Teman Bicara (AI)", href: "/ai-companion" },
    { label: "Panduan Siaga", href: "/offline-survival" },
    { label: "Cek Diri (DASS-21)", href: "/tele-screening" },
    { label: "Paspor Aman", href: "/safety-passport" },
    { label: "Mood Food", href: "/mood-food" },
  ];
  const filteredQuickLinks = searchQuery.trim()
    ? quickLinks.filter((item) =>
      item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
    : [];

  const heroBgSrc = culture === "kalimantan" ? kalimantanBackground.src : acehBackground.src;

  return (
    <div
      className="lb"
      data-culture={culture}
      data-ready={ready}
      style={{ "--lb-photo": `url(${heroBgSrc})` } as React.CSSProperties}
    >
      <div className="lb-scene" aria-hidden="true">
        <i style={{ left: "12%", top: "14%" }} />
        <i style={{ left: "34%", top: "8%" }} />
        <i style={{ left: "58%", top: "18%" }} />
        <i style={{ left: "80%", top: "10%" }} />
        <i style={{ left: "46%", top: "30%" }} />
        {culture === "kalimantan" ? (
          <svg viewBox="0 0 400 120">
            <path
              fill="var(--lb-deep)"
              d="M14 82 L60 44 L106 82 L140 52 L195 28 L250 52 L286 82 L338 44 L386 82 H354 V120 H46 V82 Z"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 400 120">
            <path
              fill="var(--lb-deep)"
              d="M10 76 Q58 76 70 18 Q82 62 126 62 H274 Q318 62 330 18 Q342 76 390 76 L370 82 H30Z M60 82 H340 V120 H60Z"
            />
          </svg>
        )}
      </div>

      {/* ---------- Top bar ---------- */}
      <header className="lb-top">
        <Link href="/" className="lb-brand" aria-label="Beranda PERMATA">
          <img src="/permata-logo.webp" alt="Logo PERMATA" width={48} height={48} />
          <span>PERMATA</span>
        </Link>
        <div className="lb-search" role="search">
          <Search size={16} strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari fitur, jurnal, atau game..."
            aria-label="Cari fitur dashboard"
          />
          {filteredQuickLinks.length > 0 && (
            <div className="lb-search-results" role="listbox">
              {filteredQuickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="lb-search-item"
                  onClick={() => setSearchQuery("")}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="lb-navslot" role="group" aria-label="Pengaturan cepat">
          <div className="lb-nav-dd" ref={cultureMenuRef}>
            <button
              type="button"
              className="lb-navbtn"
              onClick={() => setCultureMenuOpen((v) => !v)}
              aria-expanded={cultureMenuOpen}
              aria-haspopup="menu"
              aria-label={`Daerah aktif: ${culture === "aceh" ? "Aceh" : "Kalimantan"}. Klik untuk ganti`}
            >
              <Globe size={16} strokeWidth={2} aria-hidden="true" />
              <span>{culture === "aceh" ? "Aceh" : "Kalimantan"}</span>
              <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
            </button>
            {cultureMenuOpen && (
              <div className="lb-nav-menu" role="menu" aria-label="Pilih daerah">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={culture === "aceh"}
                  className={`lb-nav-item${culture === "aceh" ? " is-active" : ""}`}
                  onClick={() => {
                    setCulture("aceh");
                    setCultureMenuOpen(false);
                  }}
                >
                  <span>Aceh</span>
                  {culture === "aceh" && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={culture === "kalimantan"}
                  className={`lb-nav-item${culture === "kalimantan" ? " is-active" : ""}`}
                  onClick={() => {
                    setCulture("kalimantan");
                    setCultureMenuOpen(false);
                  }}
                >
                  <span>Kalimantan</span>
                  {culture === "kalimantan" && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                </button>
              </div>
            )}
          </div>
          {user && (
            <button
              type="button"
              className="lb-navbtn is-logout"
              onClick={logout}
              aria-label="Keluar dari akun"
            >
              <LogOut size={16} strokeWidth={2} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          )}
        </div>
        <a className="lb-sos" href="tel:119" aria-label="Hubungi hotline 119">
          <LobbyIcon name="phone" />
          119
        </a>
      </header>

      {/* ---------- Middle ---------- */}
      <main className="lb-mid">
        <section className="lb-hero" aria-label="Karakter hero">
          {culture === "kalimantan" ? (
            <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <defs>
                <linearGradient id="lb-hg-kal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#a7e9c8" />
                  <stop offset="1" stopColor="#2d9c6b" />
                </linearGradient>
              </defs>
              <path d="M58 112 Q24 200 34 292 H166 Q176 200 142 112Z" fill="#d97b54" opacity=".88" />
              <rect x="64" y="108" width="72" height="120" rx="30" fill="url(#lb-hg-kal)" />
              <rect x="70" y="226" width="26" height="66" rx="10" fill="#12291e" />
              <rect x="104" y="226" width="26" height="66" rx="10" fill="#12291e" />
              <circle cx="100" cy="72" r="38" fill="#ffd9b8" />
              <path d="M62 56 Q100 38 138 56 L134 68 Q100 54 66 68 Z" fill="#e8b044" />
              <path d="M96 38 L100 16 L104 38 Z" fill="#f7e3a1" />
              <path d="M78 145 H122 L114 176 H86 Z" fill="#fff4dc" opacity=".9" />
            </svg>
          ) : (
            <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <defs>
                <linearGradient id="lb-hg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#9be6d2" />
                  <stop offset="1" stopColor="#2fa58e" />
                </linearGradient>
              </defs>
              <path d="M60 110 Q20 200 30 292 H170 Q180 200 140 110Z" fill="#e58c7a" opacity=".85" />
              <rect x="64" y="108" width="72" height="120" rx="30" fill="url(#lb-hg)" />
              <rect x="70" y="226" width="26" height="66" rx="10" fill="#16424c" />
              <rect x="104" y="226" width="26" height="66" rx="10" fill="#16424c" />
              <circle cx="100" cy="72" r="38" fill="#ffd9b8" />
              <path d="M60 70 Q62 28 100 28 Q140 28 140 70 Q120 48 100 48 Q80 48 60 70Z" fill="#f2c14e" />
              <path d="M80 150 L100 128 L120 150 L100 172Z" fill="#fff4dc" opacity=".9" />
            </svg>
          )}
        </section>

        <p className="lb-say" aria-live="polite">{sayText}</p>

        <aside className={`lb-tree${treeShut ? " is-shut" : ""}`} id="pohon-harapan" aria-label="Pohon Harapan">
          <button
            type="button"
            className="lb-fold"
            aria-expanded={!treeShut}
            aria-label={treeShut ? "Buka panel Pohon Harapan" : "Lipat panel Pohon Harapan"}
            onClick={() => setTreeShut((v) => !v)}
          >
            <LobbyIcon name="chev" />
          </button>
          <div className="lb-tree-card">
            <div className="lb-tree-head">
              <div>
                <h2>Pohon Harapan</h2>
                <p className="lb-tree-sub">Milik {displayName}</p>
              </div>
              <button
                type="button"
                className={`lb-pick${needsSpecies ? " is-hot" : ""}`}
                disabled={!treeStats}
                onClick={() => setTreePickerOpen(true)}
              >
                {treeStats?.species ? "Ganti jenis" : "Pilih Pohonmu"}
              </button>
            </div>
            <div className="lb-tree-art">
              <HopeTree
                level={activeLevel}
                species={treeStats?.species}
                growthFrom={treeGrowthFrom}
                ready={ready}
                onGrowthComplete={acknowledgeTreeGrowth}
              />
            </div>
            <div className="lb-meta">
              <span>{levelLabel}</span>
              <span>{xpLabel}</span>
            </div>
            <div
              className="lb-xpbar"
              role="progressbar"
              aria-label="Progres level pohon"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={activePercent}
            >
              <span style={{ width: `${ready ? activePercent : 0}%` }} />
            </div>
            <div className="lb-tree-stats">
              <span>Disiram <b>{treeStats?.waterCount ?? 0}x</b></span>
              <span>Tahap <b>{TREE_STAGES[Math.max(0, Math.min(TREE_STAGES.length - 1, activeLevel - 1))] ?? `Lv ${activeLevel}`}</b></span>
            </div>
            {summary && summary.recentTreeRewards.length > 0 && (
              <div className="lb-tree-rewards">
                <RecentTreeRewards rewards={summary.recentTreeRewards.slice(0, 2)} />
              </div>
            )}
            <button
              type="button"
              id="btn-water-tree"
              className="lb-water"
              onClick={handleWaterTree}
              disabled={watering || wateredToday}
            >
              {watering
                ? "Menyiram Pohon..."
                : wateredToday
                  ? "Sudah Disiram Hari Ini"
                  : "Siram Pohon · +20 XP"}
            </button>
          </div>
        </aside>
      </main>

      {/* ---------- Bottom bar ---------- */}
      <footer className="lb-bottom">
        <div className="lb-barbg" aria-hidden="true">
          <CultureOrnamentLayer />
        </div>
        <nav className="lb-tabs" aria-label="Menu utama">
          <button type="button" className="lb-tab" data-lb-trigger aria-haspopup="true" aria-expanded={sheet?.key === "target"} onClick={(e) => toggleSheet("target", e)}>
            <LobbyIcon name="target" />
            Target
            <span className="lb-badge">{completedDailyCount}/3</span>
          </button>
          <button type="button" className="lb-tab" data-lb-trigger aria-haspopup="true" aria-expanded={sheet?.key === "siaga"} onClick={(e) => toggleSheet("siaga", e)}>
            <LobbyIcon name="shield" />
            Siaga
          </button>
          <button type="button" className="lb-tab" data-lb-trigger aria-haspopup="true" aria-expanded={sheet?.key === "teman"} onClick={(e) => toggleSheet("teman", e)}>
            <LobbyIcon name="chat" />
            Teman Bicara
          </button>
          <button type="button" className="lb-tab" data-lb-trigger aria-haspopup="true" aria-expanded={sheet?.key === "cek"} onClick={(e) => toggleSheet("cek", e)}>
            <LobbyIcon name="heart" />
            Cek Diri
          </button>
        </nav>
        <div className="lb-go-group">
          <button
            type="button"
            className="lb-more"
            data-lb-trigger
            aria-haspopup="true"
            aria-expanded={sheet?.key === "more"}
            onClick={(e) => toggleSheet("more", e)}
          >
            <LobbyIcon name="grid" />
            Lainnya
          </button>
          <button type="button" className="lb-go" ref={goRef} onClick={openGames}>
            <span className="lb-go-txt">
              <b>GAMES</b>
            </span>
          </button>
        </div>
      </footer>

      {/* ---------- Popup sheet ---------- */}
      {sheet && (
        <div className="lb-sheet" data-lb-sheet role="dialog" aria-label="Daftar modul" style={{ left: sheet.left }}>
          {sheet.key === "target" && (
            <>
              <h3>Target harian</h3>
              <div className="lb-goal">
                <SheetLink href="/jurnal" title="Jurnal Hikmah" note={journaledToday ? "Selesai" : "+50 XP"} />
                <button type="button" className="lb-check" aria-pressed={journaledToday} disabled aria-label="Status Jurnal Hikmah hari ini">
                  <i>{journaledToday && <LobbyIcon name="check" />}</i>
                </button>
              </div>
              <div className="lb-goal">
                <SheetLink href="/game-breath" title="Latihan napas" note={breathedToday ? "Selesai" : "+15 XP"} />
                <button
                  type="button"
                  className="lb-check"
                  aria-pressed={breathedToday}
                  disabled={breathedToday || recordingBreath}
                  onClick={() => handleToggleBreathingGoal(true)}
                  aria-label="Tandai Latihan Napas selesai hari ini"
                >
                  <i>{breathedToday && <LobbyIcon name="check" />}</i>
                </button>
              </div>
              <div className="lb-goal">
                <SheetLink href="/game-healing" title="Meditasi budaya" note={meditationChecked ? "Selesai" : "+40 XP"} />
                <button
                  type="button"
                  className="lb-check"
                  aria-pressed={meditationChecked}
                  onClick={() => handleToggleMeditationGoal(!meditationChecked)}
                  aria-label="Tandai Meditasi Budaya selesai hari ini"
                >
                  <i>{meditationChecked && <LobbyIcon name="check" />}</i>
                </button>
              </div>
              {goalFeedback && <p className="lb-note" role="status">{goalFeedback}</p>}
            </>
          )}
          {sheet.key === "siaga" && (
            <>
              <h3>Siaga</h3>
              <SheetLink
                href="/safety-passport"
                title="My Safety Passport"
                note={loadingSummary ? "Memuat..." : `Terisi ${passportCompleteness}%`}
              />
              <SheetLink
                href="/offline-survival"
                title="Offline Survival Mode"
                note={offlineMeta ? `${offlineMeta.cachedUrlsCount} aset tersimpan` : "Panduan tanpa internet"}
              />
            </>
          )}
          {sheet.key === "teman" && (
            <>
              <h3>Teman Bicara</h3>
              <SheetLink href="/ai-companion" title="AI Mental Support" note="Pendamping ramah anak" />
            </>
          )}
          {sheet.key === "cek" && (
            <>
              <h3>Cek Diri</h3>
              <SheetLink href="/tele-screening" title="Tele-Screening & Triage" note={summary?.screeningStatus || "Siap skrining"} />
            </>
          )}
          {sheet.key === "more" && (
            <>
              <h3>Modul lainnya</h3>
              <SheetLink href="/mood-food" title="Mood & Food AI" note="Catat suasana hati" />
              <SheetLink
                href="/safety-passport"
                title="Kesiapsiagaan Keluarga"
                note={meetingPoint ? `Titik kumpul: ${meetingPoint}` : "Kontak dan titik kumpul"}
              />
              <button
                type="button"
                className="lb-row"
                onClick={() => {
                  setSheet(null);
                  setStatsOpen(true);
                }}
              >
                <span>Riwayat XP dan statistik</span>
              </button>
              <button type="button" className="lb-row" aria-disabled="true" onClick={comingSoon(cultureConfig.copy.communityTitle)}>
                <span>{cultureConfig.copy.communityTitle}</span>
                <small>Segera hadir</small>
              </button>
            </>
          )}
        </div>
      )}

      {/* ---------- Games screen ---------- */}
      {gamesOpen && (
        <section className="lb-games" aria-label="Pilih game">
          <div className="lb-gtop">
            <button type="button" className="lb-back" ref={backRef} onClick={closeGames}>
              <LobbyIcon name="back" />
              Kembali
            </button>
            <h2>Pilih game</h2>
          </div>
          <div className="lb-gbody">
            <div className="lb-grid">
              <Link href="/game-healing" prefetch={false} className="lb-tile" style={{ "--g": "linear-gradient(135deg,#d96c5a,#8a3b4a)" } as React.CSSProperties}><span>Tas Siaga Bencana</span></Link>
              <Link href="/roleplay" prefetch={false} className="lb-tile" style={{ "--g": "linear-gradient(135deg,#6a78d1,#35458f)" } as React.CSSProperties}><span>Roleplay Psikoedukasi</span></Link>
              <Link href="/game-siagaminang" prefetch={false} className="lb-tile" style={{ "--g": "linear-gradient(135deg,#c9922a,#7a4a1a)" } as React.CSSProperties}><span>Siaga Minang</span></Link>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
            </div>
            <div className="lb-stack">
              <Link href="/game-breath" prefetch={false} className="lb-panel" style={{ "--g": "linear-gradient(160deg,#3bb89f,#16626a)" } as React.CSSProperties}><span>Napas Tenang</span></Link>
              <Link href="/game-quake" prefetch={false} className="lb-panel is-big"><span>Sigap Bencana<small>+20 XP hari ini</small></span></Link>
              <Link href="/game-adventure" prefetch={false} className="lb-panel" style={{ "--g": "linear-gradient(160deg,#e58c7a,#9a4a5a)" } as React.CSSProperties}><span>Adventure Budaya</span></Link>
            </div>
            <div className="lb-mini">
              <button type="button" onClick={comingSoon("Latihan mandiri")}>
                <LobbyIcon name="run" />
                Latihan mandiri
              </button>
              <button type="button" onClick={comingSoon("Cara bermain")}>
                <LobbyIcon name="help" />
                Cara bermain
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ---------- Riwayat XP & statistik ---------- */}
      {statsOpen && (
        <div className="lb-modal" onClick={() => setStatsOpen(false)}>
          <div className="lb-modal-card" role="dialog" aria-modal="true" aria-label="Riwayat XP dan statistik" onClick={(e) => e.stopPropagation()}>
            <h2>Riwayat XP &amp; statistik</h2>
            <div className="lb-stats">
              <div><b>{treeStats?.journalCount ?? 0}</b>Jurnal Hikmah (entri)</div>
              <div><b>{treeStats?.waterCount ?? 0}</b>Siram Pohon (kali)</div>
              <div><b>{treeStats?.breatheCount ?? 0}</b>Latihan Napas (sesi)</div>
              <div><b>{treeStats?.screeningCount ?? 0}</b>Skrining DASS (kali)</div>
            </div>
            <p className="lb-note" style={{ padding: 0 }}>
              Kontribusi Game Center: {treeStats?.gameXp ?? 0} XP
            </p>
            {summary && <RecentTreeRewards rewards={summary.recentTreeRewards} />}
            <button type="button" className="lb-close" onClick={() => setStatsOpen(false)}>Tutup</button>
          </div>
        </div>
      )}

      {treePickerOpen && (
        <HopeTreePicker
          currentSpecies={treeStats?.species ?? null}
          onClose={() => setTreePickerOpen(false)}
          onSave={setTreeStats}
        />
      )}

      {toast && <div className="lb-toast" role="status">{toast}</div>}
      <div className="lb-rotate">Putar ponsel ke posisi landscape untuk melihat lobi.</div>
    </div>
  );
}