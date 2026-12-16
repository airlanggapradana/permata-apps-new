"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import type { TransitionPhase } from "@/components/PageTransitionOverlay";
import { ArrowUpRight, ChevronDown, ChevronRight, Check, Globe, Lock, LogIn, LogOut, Search, ShieldCheck, WifiOff, X } from "lucide-react";
import "./DashboardLobby.css";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { getGreeting } from "@/lib/localization";
import { useAuth } from "@/context/AuthContext";
import { HopeTree } from "@/components/HopeTree";
import HopeTreePicker from "@/components/HopeTreePicker";
import Particles from "@/components/ui-kit/Particle/Particles";
import { TREE_STAGES } from "@/lib/treeProgress";
import type { TreeRewardEntry } from "@/lib/treeRewardHistory";
import { readOfflineMeta, OfflineSyncMeta } from "@/lib/offlineCache";
import acehBackground from "@/assets/localization/Aceh/dashboard-background.png";
import kalimantanBackground from "@/assets/localization/Kalimantan/dashboard-background.png";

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

// ---------- Transisi pergantian daerah (View Transitions API) ----------
// Reveal melingkar dari tombol daerah dengan tepi lembut. Fallback: ganti langsung bila tidak didukung / reduce motion.
type VTDocument = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => {
    ready: Promise<void>;
    finished: Promise<void>;
    skipTransition: () => void;
  };
};

interface CultureTransitionOptions {
  /** Titik pusat reveal (piksel viewport), biasanya titik tengah tombol daerah */
  origin: { x: number; y: number };
  /** Fungsi yang mengganti state (setCulture, dst). Dipanggil sinkron lewat flushSync. */
  apply: () => void;
  /** URL foto latar tujuan, untuk preload */
  photoSrc?: string;
  /** Durasi reveal (ms) */
  duration?: number;
}

// Tepi lembut ikut membesar seiring radius (dari FEATHER_MIN ke FEATHER_MAX) supaya tidak terlihat seperti garis tegas
const FEATHER_MIN = 28;
const FEATHER_MAX = 190;
// Mulai cukup cepat (tidak terasa lag), lalu mengendap perlahan di akhir
const EASING = "cubic-bezier(0.5, 0.05, 0.15, 1)";

let running = false;

function preload(src?: string, timeout = 1200): Promise<void> {
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(resolve, timeout);
    img.onload = () => {
      window.clearTimeout(timer);
      (img.decode ? img.decode() : Promise.resolve()).catch(() => undefined).then(() => resolve());
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve();
    };
    img.src = src;
  });
}

function playEntrance() {
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
  const pop: Keyframe[] = [
    { opacity: 0, transform: "translateY(22px) scale(0.94)" },
    { opacity: 1, transform: "none" },
  ];
  document
    .querySelector(".lb .lb-scene")
    ?.animate(
      [
        { transform: "scale(1.14)", filter: "saturate(1.25) brightness(1.08)" },
        { transform: "scale(1)", filter: "none" },
      ],
      { duration: 1500, easing: ease, fill: "backwards", pseudoElement: "::before" },
    );
  document
    .querySelector(".lb .lb-hero svg")
    ?.animate(pop, { duration: 900, delay: 260, easing: ease, fill: "backwards" });
  document
    .querySelector(".lb .lb-tree-card")
    ?.animate(pop, { duration: 900, delay: 380, easing: ease, fill: "backwards" });
}

async function runCultureTransition({
  origin,
  apply,
  photoSrc,
  duration = 1300,
}: CultureTransitionOptions): Promise<void> {
  if (running) return;

  const doc = document as VTDocument;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || typeof doc.startViewTransition !== "function") {
    apply();
    return;
  }

  running = true;

  try {
    await preload(photoSrc);

    const { x, y } = origin;
    const farthest = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const reach = Math.ceil(farthest + FEATHER_MAX + 12);

    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);

    const transition = doc.startViewTransition(() => {
      flushSync(apply);
      // Koreografi isi dijalankan lewat WAAPI SETELAH snapshot lama diambil. Sengaja bukan class CSS:
      // melepas class akan mengganti animation-name dan memicu ulang animasi masuk bawaan (lb-rise/lb-zoom).
      playEntrance();
    });

    await transition.ready.catch(() => undefined);

    const opts: KeyframeAnimationOptions = { duration, easing: EASING, fill: "forwards" };

    // 1) Tampilan baru mekar dari titik asal; tepi melebar seiring radius
    root.animate(
      {
        "--vt-r": ["0px", `${reach}px`],
        "--vt-f": [`${FEATHER_MIN}px`, `${FEATHER_MAX}px`],
      } as unknown as PropertyIndexedKeyframes,
      { ...opts, pseudoElement: "::view-transition-new(root)" },
    );

    // 2) Tampilan lama mundur halus: sedikit membesar, redup dan pudar warna (tanpa blur penuh layar agar tetap 60fps)
    root.animate(
      {
        transform: ["scale(1)", "scale(1.035)"],
        filter: ["brightness(1) saturate(1)", "brightness(0.86) saturate(0.82)"],
      },
      { ...opts, pseudoElement: "::view-transition-old(root)" },
    );

    await transition.finished.catch(() => undefined);
  } finally {
    root.style.removeProperty("--vt-x");
    root.style.removeProperty("--vt-y");
    running = false;
  }
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]";

const rewardDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

function RecentTreeRewards({ rewards }: { rewards: TreeRewardEntry[] }) {
  const latest = rewards[0];
  if (!latest) return null;
  return (
    <section className="lb-tree-log" aria-label="Riwayat XP terbaru">
      <p className="flex items-center justify-between gap-2 text-xs text-fg-muted">
        <span className="truncate">
          Terakhir: <strong className="font-medium text-fg">{latest.label}</strong>{" "}
          <time dateTime={latest.createdAt}>· {rewardDate.format(new Date(latest.createdAt))}</time>
        </span>
        <b className="shrink-0 font-semibold text-fg-brand tabular-nums">+{latest.xp} XP</b>
      </p>
    </section>
  );
}

type IconName =
  | "target" | "shield" | "chat" | "heart" | "grid" | "back"
  | "chev" | "phone" | "run" | "help" | "check" | "drop" | "swap" | "leaf"
  | "bag" | "pulse" | "compass" | "tree";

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
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />,
  swap: <><path d="M17 3l4 4-4 4" /><path d="M21 7H8" /><path d="M7 21l-4-4 4-4" /><path d="M3 17h13" /></>,
  leaf: <><path d="M5 19c0-8 4.5-14 15-14 0 10-6 15-14 15" /><path d="M5 19l8-8" /></>,
  bag: <><path d="M6 8h12l1 12H5z" /><path d="M9 8V6a3 3 0 016 0v2" /></>,
  pulse: <path d="M3 12h4l2-6 4 12 2-6h6" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  tree: <><path d="M12 2.5c-2.5 0-4.4 1.8-4.5 4.1C5.1 7.2 3.3 9.2 3.3 11.6c0 2.8 2.3 5 5.1 5h7.2c2.8 0 5.1-2.2 5.1-5 0-2.4-1.8-4.4-4.2-5-.1-2.3-2-4.1-4.5-4.1z" fill="currentColor" fillOpacity={0.16} /><path d="M12 16.6v4.9" /><path d="M9.5 21.5h5" /></>,
};

function LobbyIcon({ name }: { name: IconName }) {
  return (
    <svg className="lb-ic" viewBox="0 0 24 24" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

/* Tunas dekoratif di tepi atas tombol siram: tumbuh keluar saat di-hover (lihat .lb-leaves di CSS) */
function WaterLeaves() {
  return (
    <span className="lb-leaves" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <svg key={n} className={`lb-stalk lb-stalk-${n}`} viewBox="0 0 26 65" focusable="false">
          <path className="lb-stalk-stem" d="M13 65V16" />
          <path className="lb-stalk-leaf" d="M13 4C8.5 10 8.5 17 13 22C17.5 17 17.5 10 13 4Z" />
          <path className="lb-stalk-leaf" d="M13 38C5 38 1.5 30 2 23C10 23.5 13.5 30 13 38Z" />
          <path className="lb-stalk-leaf" d="M13 50C21 50 24.5 42 24 35C16 35.5 12.5 42 13 50Z" />
        </svg>
      ))}
    </span>
  );
}

type SheetKey = "target" | "siaga" | "teman" | "cek" | "more";

const WATER_LINES = [
  "Terima kasih, pohonnya senang sekali!",
  "Pelan-pelan saja. Kamu hebat hari ini.",
  "Lihat, daunnya mulai tumbuh lagi.",
];

const GUEST_ALLOWED_ROUTES = new Set([
  "/safety-passport",
  "/tele-screening",
  "/offline-survival",
]);

function isRouteLocked(href: string, isGuest: boolean): boolean {
  return isGuest && !GUEST_ALLOWED_ROUTES.has(href);
}

function SheetLink({
  href,
  title,
  note,
  locked = false,
}: {
  href: string;
  title: string;
  note?: string;
  locked?: boolean;
}) {
  // "+50 XP" tampil sebagai pil, "Selesai" berwarna hijau
  const noteKind = note === "Selesai" ? "lb-note-done" : note && /^\+\d+ XP$/.test(note) ? "lb-note-xp" : undefined;
  return (
    <Link
      href={locked ? "/login?next=/dashboard" : href}
      prefetch={false}
      className={`lb-row${locked ? " is-locked" : ""}`}
      aria-label={locked ? `${title} (Masuk untuk akses)` : undefined}
    >
      <span className="lb-row-main">
        <span className="lb-row-title">{title}</span>
        {locked ? (
          <small className="lb-lock-note">
            <Lock size={13} strokeWidth={2} aria-hidden="true" />
            Masuk untuk akses
          </small>
        ) : note ? (
          <small className={noteKind}>{note}</small>
        ) : null}
      </span>
      <ChevronRight className="lb-row-go" size={18} strokeWidth={2.2} aria-hidden="true" />
    </Link>
  );
}

/** Kepala popup: judul + (opsional) pips progres, misalnya 2/3 target harian. */
function SheetHead({ title, done = 0, total }: { title: string; done?: number; total?: number }) {
  return (
    <header className="lb-sheet-head">
      <h3>{title}</h3>
      {total ? (
        <span className="lb-pips" role="img" aria-label={`${done} dari ${total} selesai`}>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < done ? "on" : undefined} />
          ))}
          <b>
            {done}/{total}
          </b>
        </span>
      ) : null}
    </header>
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

// ---------- Pencarian: data, pencocokan, dan overlay expand ----------
interface SearchEntry {
  label: string;
  note: string;
  href: string;
  icon: IconName;
  keywords: string[];
}

const SEARCH_INDEX: SearchEntry[] = [
  { label: "Games & Latihan", note: "Semua game dan latihan", href: "/game-hub", icon: "grid", keywords: ["game", "main", "permainan", "latihan", "hub"] },
  { label: "Jurnal Harian", note: "Tulis perasaanmu hari ini", href: "/jurnal", icon: "leaf", keywords: ["jurnal", "hikmah", "catatan", "diary", "tulis", "harian"] },
  { label: "Teman Bicara (AI)", note: "Pendamping ramah anak", href: "/ai-companion", icon: "chat", keywords: ["ai", "curhat", "ngobrol", "pendamping", "chatbot", "teman"] },
  { label: "Panduan Siaga", note: "Panduan tanpa internet", href: "/offline-survival", icon: "shield", keywords: ["offline", "survival", "bencana", "siaga", "tanpa internet"] },
  { label: "Cek Diri (DASS-21)", note: "Skrining suasana hati", href: "/tele-screening", icon: "heart", keywords: ["dass", "skrining", "screening", "triage", "stres", "cemas", "depresi"] },
  { label: "Paspor Aman", note: "Kontak dan titik kumpul keluarga", href: "/safety-passport", icon: "shield", keywords: ["paspor", "passport", "kontak", "darurat", "keluarga", "titik kumpul"] },
  { label: "Mood Food", note: "Catat suasana hati", href: "/mood-food", icon: "pulse", keywords: ["mood", "makanan", "food", "suasana hati"] },
  { label: "Latihan Napas", note: "Napas Tenang · +15 XP", href: "/game-breath", icon: "leaf", keywords: ["napas", "tenang", "relaksasi", "breathing", "bernapas"] },
  { label: "Meditasi Budaya", note: "Tenangkan diri · +40 XP", href: "/game-healing", icon: "compass", keywords: ["meditasi", "budaya", "healing", "tenang"] },
  { label: "Tas Siaga Bencana", note: "Game menyiapkan tas siaga", href: "/game-healing", icon: "bag", keywords: ["tas", "bencana", "siaga", "game"] },
  { label: "Roleplay Psikoedukasi", note: "Latihan percakapan", href: "/roleplay", icon: "chat", keywords: ["roleplay", "psikoedukasi", "percakapan", "game"] },
  { label: "Siaga Minang", note: "Game siaga bencana", href: "/game-siagaminang", icon: "shield", keywords: ["minang", "siaga", "game"] },
  { label: "Sigap Bencana", note: "Simulasi gempa · +20 XP", href: "/game-quake", icon: "pulse", keywords: ["gempa", "earthquake", "sigap", "bencana", "game"] },
  { label: "Adventure Budaya", note: "Petualangan budaya daerah", href: "/game-adventure", icon: "compass", keywords: ["adventure", "petualangan", "budaya", "game"] },
];

const normalizeText = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function findSearchEntries(query: string, limit = 6): SearchEntry[] {
  const terms = normalizeText(query.trim()).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const scored: Array<{ entry: SearchEntry; score: number }> = [];
  for (const entry of SEARCH_INDEX) {
    const label = normalizeText(entry.label);
    const words = label.split(/[\s()&\-·]+/).filter(Boolean);
    const keywords = entry.keywords.map(normalizeText);
    const note = normalizeText(entry.note);

    let total = 0;
    let matchedAll = true;
    for (const term of terms) {
      let score = 0;
      if (label.startsWith(term)) score = 100;
      else if (words.some((w) => w.startsWith(term))) score = 80;
      else if (label.includes(term)) score = 60;
      else if (keywords.some((k) => k.startsWith(term))) score = 45;
      else if (keywords.some((k) => k.includes(term))) score = 30;
      else if (note.includes(term)) score = 15;
      if (score === 0) {
        matchedAll = false;
        break;
      }
      total += score;
    }
    if (matchedAll) scored.push({ entry, score: total });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.entry);
}

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return <>{text}</>;

  const lower = text.toLowerCase();
  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    for (; ;) {
      const at = lower.indexOf(term, from);
      if (at < 0) break;
      ranges.push([at, at + term.length]);
      from = at + term.length;
    }
  }
  if (ranges.length === 0) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const out: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], i) => {
    if (start > cursor) out.push(text.slice(cursor, start));
    out.push(<mark key={i}>{text.slice(start, end)}</mark>);
    cursor = end;
  });
  if (cursor < text.length) out.push(text.slice(cursor));
  return <>{out}</>;
}

type SearchBox = { left: number; top: number; width: number; height: number };

interface SearchCtx {
  /** Posisi tombol "Cari" (titik awal & akhir animasi) */
  origin: SearchBox;
  /** Posisi search bar saat terbuka (tengah layar) */
  target: SearchBox;
  /** Warna tombol saat diklik (bisa hijau jika sedang di-hover), supaya pergantian ke overlay tidak "berkedip" */
  fromBg: string;
  fromFg: string;
  /** Warna teks tombol dalam keadaan normal */
  restFg: string;
}

const SR_REST_BG = "rgb(255, 255, 255)";
const SR_EASE_OPEN = [0.32, 0.72, 0, 1] as const;
const SR_EASE_CLOSE = [0.4, 0, 0.2, 1] as const;
const SR_GAP = 10;

const EMPTY_BOX: SearchBox = { left: 0, top: 0, width: 0, height: 0 };
const EMPTY_SEARCH_CTX: SearchCtx = {
  origin: EMPTY_BOX,
  target: EMPTY_BOX,
  fromBg: SR_REST_BG,
  fromFg: "#228258",
  restFg: "#228258",
};

const toBox = (r: DOMRect): SearchBox => ({ left: r.left, top: r.top, width: r.width, height: r.height });

/** Posisi search bar terbuka: baris & tinggi sama dengan tombol, hanya melebar ke tengah halaman secara horizontal. */
function getSearchTarget(origin: SearchBox): SearchBox {
  const vw = window.innerWidth;
  const width = Math.min(560, vw - 32);
  return { left: Math.round((vw - width) / 2), top: origin.top, width, height: origin.height };
}

/** Tinggi menyesuaikan isi dengan animasi halus saat jumlah hasil berubah. */
function AutoHeight({
  children,
  reduced,
  maxHeight,
}: {
  children: React.ReactNode;
  reduced: boolean;
  maxHeight: string;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      className="lb-sr-auto"
      initial={false}
      animate={{ height }}
      transition={{ duration: reduced ? 0 : 0.34, ease: EASE_OUT }}
    >
      <div ref={innerRef} className="lb-sr-inner" style={{ maxHeight }}>
        {children}
      </div>
    </motion.div>
  );
}

interface SearchOverlayProps {
  open: boolean;
  ctx: SearchCtx;
  query: string;
  results: SearchEntry[];
  activeIndex: number;
  reduced: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onQueryChange: (value: string) => void;
  onActiveChange: (index: number) => void;
  onClose: () => void;
  onSubmit: (entry: SearchEntry) => void;
  onExited: () => void;
}

/** Pembungkus isi tombol navbar: bagian inilah yang bergeser mengikuti kursor (efek magnetik); bentuk tombol tetap diam. */
function NavBtnInner({ children }: { children: React.ReactNode }) {
  return <span className="lb-nb-in">{children}</span>;
}

// ---------- Efek magnetik: isi tombol mengikuti arah kursor ----------
interface NavPointerState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  raf: number;
  last: number;
}

const navPointerStates = new WeakMap<HTMLElement, NavPointerState>();
const MAGNET_X = 4; // px, geser maksimum horizontal
const MAGNET_Y = 3; // px, geser maksimum vertikal

/** Gerakkan offset (--mx/--my) menuju target dengan peredam halus; berhenti sendiri saat sudah sampai. */
function stepNavPointer(el: HTMLElement, st: NavPointerState, now: number) {
  const dt = Math.min(now - st.last, 48);
  st.last = now;
  const k = 1 - Math.exp(-dt / 90);
  st.x += (st.tx - st.x) * k;
  st.y += (st.ty - st.y) * k;
  el.style.setProperty("--mx", `${st.x.toFixed(2)}px`);
  el.style.setProperty("--my", `${st.y.toFixed(2)}px`);
  if (Math.abs(st.tx - st.x) > 0.05 || Math.abs(st.ty - st.y) > 0.05) {
    st.raf = requestAnimationFrame((t) => stepNavPointer(el, st, t));
  } else {
    st.raf = 0;
  }
}

/** Isi tombol bergeser sedikit ke arah kursor; saat kursor keluar, kembali ke tengah dengan halus. */
function trackNavPointer(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType === "touch") return;
  const el = (e.target as Element).closest<HTMLElement>(".lb-navbtn, .lb-sos");
  if (!el) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (e.type !== "pointermove" && e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;

  let tx = 0;
  let ty = 0;
  if (e.type !== "pointerout") {
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    tx = Math.max(-1, Math.min(1, nx)) * MAGNET_X;
    ty = Math.max(-1, Math.min(1, ny)) * MAGNET_Y;
  }

  let st = navPointerStates.get(el);
  if (!st) {
    st = { x: 0, y: 0, tx: 0, ty: 0, raf: 0, last: 0 };
    navPointerStates.set(el, st);
  }
  st.tx = tx;
  st.ty = ty;
  if (!st.raf) {
    st.last = performance.now();
    st.raf = requestAnimationFrame((t) => stepNavPointer(el, st, t));
  }
}

// ---------- Percikan saat tombol navbar diklik ----------
const SPARK_COLORS = ["#ffd24a", "#ff8a73", "#7fe0b5", "#ffffff", "#78c6a2"];

function sparkNavClick(e: React.MouseEvent<HTMLElement>) {
  const el = (e.target as Element).closest<HTMLElement>(".lb-navbtn:not(.lb-navbtn-search), .lb-sos");
  if (!el) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Klik lewat keyboard tidak punya koordinat: percikan keluar dari tengah tombol
  const r = el.getBoundingClientRect();
  const ox = e.detail === 0 ? r.left + r.width / 2 : e.clientX;
  const oy = e.detail === 0 ? r.top + r.height / 2 : e.clientY;

  const count = 10;
  for (let i = 0; i < count; i++) {
    const star = i % 3 === 0;
    const size = star ? 9 + Math.random() * 5 : 4 + Math.random() * 4;
    const p = document.createElement("i");
    p.className = star ? "lb-spark is-star" : "lb-spark";
    p.setAttribute("aria-hidden", "true");
    p.style.cssText = `left:${ox}px;top:${oy}px;width:${size}px;height:${size}px;background:${SPARK_COLORS[i % SPARK_COLORS.length]}`;
    document.body.appendChild(p);

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const dist = 26 + Math.random() * 26;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const rot = (Math.random() - 0.5) * 240;

    const anim = p.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.4)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 14}px)) rotate(${rot}deg) scale(1)`,
          opacity: 1,
          offset: 0.55,
        },
        {
          transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy * 1.15 + 28}px)) rotate(${rot * 1.3}deg) scale(0)`,
          opacity: 0,
        },
      ],
      { duration: 560 + Math.random() * 220, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "forwards" },
    );
    anim.onfinish = () => p.remove();
  }
}

// ---------- Bottom bar: indikator geser & ripple klik ----------
// Tab dimiringkan -12deg, jadi titik klik harus dikonversi ke koordinat lokal tombol agar ripple keluar tepat dari jari/kursor.
const BAR_SKEW = Math.tan((12 * Math.PI) / 180);
const barRipples = new WeakMap<HTMLElement, Animation>();

/**
 * Memindahkan garis penanda tab aktif ke sebuah tab. Saat garis baru muncul ia langsung berada di tab tujuan lalu
 * memudar masuk (tanpa meluncur dari posisi lama); setelah terlihat, perpindahan antar tab meluncur halus (transition ada di CSS).
 */
function placeTabIndicator(nav: HTMLElement, kind: "active", tab: HTMLElement | null) {
  const attr = `data-${kind}`;
  if (!tab) {
    nav.removeAttribute(attr);
    return;
  }
  const visible = nav.getAttribute(attr) === "true";
  nav.style.setProperty(`--lb-${kind}-x`, `${tab.offsetLeft}px`);
  nav.style.setProperty(`--lb-${kind}-w`, `${tab.offsetWidth}px`);
  if (!visible) {
    void nav.offsetWidth; // flush style: posisi "melompat" dulu, baru opacity dianimasikan
    nav.setAttribute(attr, "true");
  }
}

/** Ripple lembut dari titik (lx, ly) dalam koordinat lokal tombol; dipotong mengikuti bentuk miring tombol lewat overflow: hidden. */
function playBarRipple(el: HTMLElement, lx: number, ly: number) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const size = Math.ceil(Math.hypot(Math.max(lx, w - lx), Math.max(ly, h - ly)) * 2) + 4;
  el.style.setProperty("--rx", `${lx}px`);
  el.style.setProperty("--ry", `${ly}px`);
  el.style.setProperty("--rs", `${size}px`);
  barRipples.get(el)?.cancel();
  const anim = el.animate(
    [
      { transform: "scale(0)", opacity: 1 },
      { transform: "scale(0.55)", opacity: 0.7, offset: 0.4 },
      { transform: "scale(1)", opacity: 0 },
    ],
    { duration: 720, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::after" },
  );
  barRipples.set(el, anim);
}

function rippleBarPress(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const el = (e.target as Element).closest<HTMLElement>(".lb-tab, .lb-more, .lb-go");
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const r = el.getBoundingClientRect();
  const h = el.offsetHeight;
  const originY = parseFloat(getComputedStyle(el).transformOrigin.split(" ")[1]) || h / 2;
  // Balik transformasi skewX(-12deg) terhadap titik asalnya: tab (tengah) dan tombol Lainnya/Games (kanan-bawah)
  const left = r.left + BAR_SKEW * (h - originY);
  const ly = e.clientY - r.top;
  const lx = e.clientX - left + BAR_SKEW * (ly - originY);
  playBarRipple(el, lx, ly);
}

/** Aktivasi lewat keyboard (Enter/Spasi) tidak punya koordinat: ripple keluar dari tengah tombol. */
function rippleBarClick(e: React.MouseEvent<HTMLElement>) {
  if (e.detail !== 0) return;
  const el = (e.target as Element).closest<HTMLElement>(".lb-tab, .lb-more, .lb-go");
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  playBarRipple(el, el.offsetWidth / 2, el.offsetHeight / 2);
}

function SearchOverlay({
  open,
  ctx,
  query,
  results,
  activeIndex,
  reduced,
  inputRef,
  onQueryChange,
  onActiveChange,
  onClose,
  onSubmit,
  onExited,
}: SearchOverlayProps) {
  const k = reduced ? 0 : 1;
  const trimmed = query.trim();
  const target = ctx.target;
  const below = target.top + target.height + SR_GAP;

  // Keluar: menyusut kembali tepat ke posisi tombol "Cari" (origin dibaca ulang saat menutup)
  const shellVariants: Variants = {
    closed: (c: SearchCtx) => ({
      ...c.origin,
      backgroundColor: SR_REST_BG,
      transition: { duration: 0.44 * k, ease: SR_EASE_CLOSE },
    }),
  };

  useEffect(() => {
    if (!open || results.length === 0) return;
    document.getElementById(`lb-sr-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, results, activeIndex]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = results.length;
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" && n) {
      e.preventDefault();
      onActiveChange((activeIndex + 1) % n);
    } else if (e.key === "ArrowUp" && n) {
      e.preventDefault();
      onActiveChange((activeIndex - 1 + n) % n);
    } else if (e.key === "Enter" && n) {
      e.preventDefault();
      onSubmit(results[Math.min(activeIndex, n - 1)]);
    }
  };

  return (
    <>
      <AnimatePresence custom={ctx} onExitComplete={onExited}>
        {open && (
          <motion.div
            key="shell"
            className="lb-sr-shell"
            role="search"
            custom={ctx}
            variants={shellVariants}
            initial={{
              ...ctx.origin,
              backgroundColor: ctx.fromBg,
            }}
            animate={{
              ...ctx.target,
              backgroundColor: SR_REST_BG,
              transition: { duration: 0.6 * k, ease: SR_EASE_OPEN },
            }}
            exit="closed"
          >
            {/* Lapisan 1: tampilan identik tombol "Cari", memudar saat melebar */}
            <motion.span
              className="lb-sr-ghost"
              aria-hidden="true"
              initial={{ opacity: 1, color: ctx.fromFg }}
              animate={{ opacity: 0, color: ctx.restFg, transition: { duration: 0.14 * k } }}
              exit={{ opacity: 1, color: ctx.restFg, transition: { delay: 0.26 * k, duration: 0.16 * k } }}
            >
              <Search size={16} strokeWidth={2} />
              <span>Cari</span>
            </motion.span>

            {/* Lapisan 2: kolom input */}
            <motion.div
              className="lb-sr-field"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.22 * k, duration: 0.28 * k } }}
              exit={{ opacity: 0, transition: { duration: 0.12 * k } }}
            >
              <Search size={20} strokeWidth={2} aria-hidden="true" />
              <input
                ref={inputRef}
                className="lb-sr-input"
                type="text"
                role="combobox"
                aria-label="Cari fitur dashboard"
                aria-expanded={trimmed !== "" && results.length > 0}
                aria-controls="lb-sr-list"
                aria-autocomplete="list"
                aria-activedescendant={results.length > 0 ? `lb-sr-opt-${activeIndex}` : undefined}
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Cari fitur, jurnal, atau game…"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
              />
              {query ? (
                <button
                  type="button"
                  className="lb-sr-btn"
                  aria-label="Hapus pencarian"
                  onClick={() => {
                    onQueryChange("");
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                >
                  <X size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" className="lb-sr-btn is-esc" aria-label="Tutup pencarian" onClick={onClose}>
                  esc
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dropdown hasil: muncul tepat di bawah search bar saat user mengetik */}
      <AnimatePresence>
        {open && trimmed !== "" && (
          <motion.div
            key="results"
            className="lb-sr-results"
            style={{
              left: target.left,
              top: below,
              width: target.width,
              transformOrigin: "50% 0%",
            }}
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.3 * k, ease: EASE_OUT } }}
            exit={{ opacity: 0, y: -6, scale: 0.985, transition: { duration: 0.16 * k, ease: "easeIn" } }}
          >
            <AutoHeight reduced={reduced} maxHeight={`min(420px, calc(100dvh - ${below + 16}px))`}>
              {results.length > 0 ? (
                <>
                  <ul id="lb-sr-list" className="lb-sr-list" role="listbox" aria-label="Hasil pencarian">
                    {results.map((item, i) => {
                      const active = i === activeIndex;
                      return (
                        <li key={item.label} role="presentation" style={{ "--i": i } as React.CSSProperties}>
                          <Link
                            id={`lb-sr-opt-${i}`}
                            role="option"
                            aria-selected={active}
                            href={item.href}
                            prefetch={false}
                            className={`lb-sr-item${active ? " is-active" : ""}`}
                            onMouseMove={() => {
                              if (!active) onActiveChange(i);
                            }}
                            onClick={onClose}
                          >
                            {active && (
                              <motion.span
                                layoutId="lb-sr-hl"
                                className="lb-sr-hl"
                                transition={
                                  reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42, mass: 0.8 }
                                }
                              />
                            )}
                            <span className="lb-sr-ic">
                              <LobbyIcon name={item.icon} />
                            </span>
                            <span className="lb-sr-txt">
                              <b>
                                <Highlight text={item.label} query={trimmed} />
                              </b>
                              <small>{item.note}</small>
                            </span>
                            <ArrowUpRight className="lb-sr-go" size={16} strokeWidth={2} aria-hidden="true" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="lb-sr-foot" aria-hidden="true">
                    <span><kbd>↑</kbd><kbd>↓</kbd> pilih</span>
                    <span><kbd>↵</kbd> buka</span>
                    <span><kbd>esc</kbd> tutup</span>
                  </div>
                </>
              ) : (
                <div className="lb-sr-empty" role="status">
                  <Search size={20} strokeWidth={1.8} aria-hidden="true" />
                  <p>Tidak ada hasil untuk “{trimmed}”</p>
                  <small>Coba kata lain, misalnya “napas”, “jurnal”, atau “game”.</small>
                </div>
              )}
            </AutoHeight>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function Dashboard({
  transitionPhase = "idle",
}: {
  transitionPhase?: TransitionPhase;
}) {
  const { culture, setCulture, config: cultureConfig } = useCulture();
  const { user, treeStats, isLoading: authLoading, setTreeStats, treeGrowthFrom, acknowledgeTreeGrowth, logout } = useAuth();
  const isGuest = !authLoading && !user;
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
  const [sheet, setSheet] = useState<{ key: SheetKey; left: number; origin: number } | null>(null);
  const tabsRef = useRef<HTMLElement>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [cultureMenuOpen, setCultureMenuOpen] = useState(false);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  /** true sejak overlay dibuka sampai animasi tutup selesai; menyembunyikan tombol asli agar tidak dobel */
  const [searchActive, setSearchActive] = useState(false);
  const [searchCtx, setSearchCtx] = useState<SearchCtx>(EMPTY_SEARCH_CTX);
  const [searchIdx, setSearchIdx] = useState(0);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchResults = useMemo(() => findSearchEntries(searchQuery), [searchQuery]);

  const openSearch = useCallback(() => {
    const btn = searchBtnRef.current;
    if (!btn) return;
    const style = getComputedStyle(btn);
    const root = btn.closest<HTMLElement>(".lb");
    const restFg = (root && getComputedStyle(root).getPropertyValue("--lb-b600").trim()) || "#228258";
    setSheet(null);
    setCultureMenuOpen(false);
    const origin = toBox(btn.getBoundingClientRect());
    setSearchCtx({
      origin,
      target: getSearchTarget(origin),
      fromBg: style.backgroundColor,
      fromFg: style.color,
      restFg,
    });
    setSearchIdx(0);
    setSearchActive(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    const rect = searchBtnRef.current?.getBoundingClientRect();
    if (rect) setSearchCtx((c) => ({ ...c, origin: toBox(rect) }));
    setSearchOpen(false);
  }, []);

  const handleSearchExited = useCallback(() => {
    setSearchActive(false);
    setSearchQuery("");
    searchBtnRef.current?.focus({ preventScroll: true });
  }, []);

  const submitSearch = useCallback(
    (entry: SearchEntry) => {
      router.push(entry.href);
      closeSearch();
    },
    [router, closeSearch],
  );

  // Fokus ke input begitu overlay terbuka
  useEffect(() => {
    if (!searchOpen) return;
    const id = requestAnimationFrame(() => searchInputRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [searchOpen]);

  // Ctrl/Cmd + K membuka, Escape menutup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOpen) closeSearch();
        else openSearch();
      } else if (e.key === "Escape" && searchOpen) {
        closeSearch();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen, openSearch, closeSearch]);

  // Klik di luar search bar / dropdown menutup pencarian (tanpa lapisan penghalang)
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest(".lb-sr-shell, .lb-sr-results")) closeSearch();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen, closeSearch]);

  // Rotasi layar / ubah lebar: hitung ulang posisi tengah (abaikan resize tinggi dari keyboard virtual)
  useEffect(() => {
    if (!searchOpen) return;
    let lastWidth = window.innerWidth;
    const onResize = () => {
      if (Math.abs(window.innerWidth - lastWidth) < 2) return;
      lastWidth = window.innerWidth;
      const rect = searchBtnRef.current?.getBoundingClientRect();
      setSearchCtx((c) => {
        const origin = rect ? toBox(rect) : c.origin;
        return { ...c, origin, target: getSearchTarget(origin) };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [searchOpen]);
  const cultureMenuRef = useRef<HTMLDivElement>(null);

  /** Ganti daerah dengan transisi reveal melingkar dari tombol daerah. */
  const pickCulture = useCallback(
    (next: "aceh" | "kalimantan") => {
      if (next === culture) {
        setCultureMenuOpen(false);
        return;
      }
      const btn = cultureMenuRef.current?.querySelector<HTMLElement>(".lb-navbtn");
      const rect = btn?.getBoundingClientRect();
      const origin = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : { x: window.innerWidth / 2, y: 0 };

      // Tutup menu lebih dulu agar tidak ikut terekam di snapshot lama
      flushSync(() => setCultureMenuOpen(false));

      void runCultureTransition({
        origin,
        apply: () => setCulture(next),
        photoSrc: (next === "kalimantan" ? kalimantanBackground : acehBackground).src,
      });
    },
    [culture, setCulture],
  );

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
      if (e.key !== "Escape" || searchOpen) return;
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
  }, [gamesOpen, statsOpen, searchOpen]);

  // Garis penanda tab aktif meluncur mengikuti tab yang popup-nya terbuka, dan memudar saat popup ditutup.
  useEffect(() => {
    const nav = tabsRef.current;
    if (!nav) return;
    const sync = () =>
      placeTabIndicator(nav, "active", nav.querySelector<HTMLElement>('.lb-tab[aria-expanded="true"]'));
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sheet?.key]);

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

  const handlePickTree = () => {
    setTreePickerOpen(true);
  };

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

  // Lobi landscape untuk user login maupun tamu
  const displayName = user?.fullName || user?.childName || "Tamu";
  const avatarLetter = displayName.charAt(0).toUpperCase();
  const passportCompleteness = summary?.passportSummary.completenessPercent ?? 0;

  const activeLevel = treeStats?.level ?? 1;
  const isMaxLevel = activeLevel >= TREE_STAGES.length;
  const activePercent = isMaxLevel ? 100 : treeStats?.progressPercent ?? 0;
  const stageName = TREE_STAGES[activeLevel - 1] ?? `Level ${activeLevel}`;
  const nextStage = TREE_STAGES[activeLevel];
  const xpLabel = isMaxLevel
    ? "Level tertinggi"
    : treeStats
      ? `${treeStats.totalXp} / ${treeStats.targetXp} XP`
      : "Memuat...";
  const xpHint = isMaxLevel
    ? "Pohonmu sudah tumbuh penuh"
    : treeStats
      ? `${Math.max(0, treeStats.targetXp - treeStats.totalXp)} XP lagi${nextStage ? ` ke ${nextStage}` : ""}`
      : "";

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
    const width = Math.min(340, window.innerWidth * 0.92); // sama dengan lebar .lb-sheet di CSS
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    // Titik asal skala popup = tengah tombol pemicu, supaya popup "tumbuh" dari tombolnya
    const origin = Math.max(16, Math.min(width - 16, rect.left + rect.width / 2 - left));
    setSheet({ key, left, origin });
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

  const heroBgSrc = culture === "kalimantan" ? kalimantanBackground.src : acehBackground.src;

  return (
    <div
      className="lb"
      data-culture={culture}
      data-ready={ready}
      style={{ "--lb-photo": `url(${heroBgSrc})` } as React.CSSProperties}
    >
      <div className="lb-scene" aria-hidden="true">
        {!prefersReducedMotion && (
          <div className="pointer-events-none absolute inset-0 hidden sm:block">
            <Particles
              particleCount={140}
              particleSpread={10}
              speed={0.08}
              particleColors={["#ffffff", "#bfe9d2"]}
              particleBaseSize={90}
              sizeRandomness={1}
              glow={0.6}
              twinkle={0.4}
              hoverEffect="repel"
              particleHoverFactor={1}
              clickBurst={false}
              intro={false}
              opacity={0.9}
            />
          </div>
        )}
        <i style={{ left: "12%", top: "14%" }} />
        <i style={{ left: "34%", top: "8%" }} />
        <i style={{ left: "58%", top: "18%" }} />
        <i style={{ left: "80%", top: "10%" }} />
        <i style={{ left: "46%", top: "30%" }} />
      </div>

      {/* ---------- Top bar ---------- */}
      <header
        className="lb-top"
        onPointerOver={trackNavPointer}
        onPointerOut={trackNavPointer}
        onPointerMove={trackNavPointer}
        onClick={sparkNavClick}
      >
        <Link href="/" className="lb-brand" aria-label="Beranda PERMATA">
          <img src="/permata-logo.webp" alt="Logo PERMATA" width={48} height={48} />
          <span>PERMATA</span>
        </Link>
        <div className="lb-navslot" role="group" aria-label="Pengaturan cepat">
          <button
            ref={searchBtnRef}
            type="button"
            className="lb-navbtn lb-navbtn-search"
            data-open={searchActive}
            onClick={openSearch}
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            aria-keyshortcuts="Control+K Meta+K"
            aria-label="Cari fitur dashboard"
          >
            <NavBtnInner>
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              <span>Cari</span>
            </NavBtnInner>
          </button>
          <div className="lb-nav-dd" ref={cultureMenuRef}>
            <button
              type="button"
              className="lb-navbtn"
              onClick={() => setCultureMenuOpen((v) => !v)}
              aria-expanded={cultureMenuOpen}
              aria-haspopup="menu"
              aria-label={`Daerah aktif: ${culture === "aceh" ? "Aceh" : "Kalimantan"}. Klik untuk ganti`}
            >
              <NavBtnInner>
                <Globe size={16} strokeWidth={2} aria-hidden="true" />
                <span>{culture === "aceh" ? "Aceh" : "Kalimantan"}</span>
                <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
              </NavBtnInner>
            </button>
            {cultureMenuOpen && (
              <div className="lb-nav-menu" role="menu" aria-label="Pilih daerah">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={culture === "aceh"}
                  className={`lb-nav-item${culture === "aceh" ? " is-active" : ""}`}
                  onClick={() => pickCulture("aceh")}
                >
                  <span>Aceh</span>
                  {culture === "aceh" && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={culture === "kalimantan"}
                  className={`lb-nav-item${culture === "kalimantan" ? " is-active" : ""}`}
                  onClick={() => pickCulture("kalimantan")}
                >
                  <span>Kalimantan</span>
                  {culture === "kalimantan" && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                </button>
              </div>
            )}
          </div>
          {user ? (
            <button
              type="button"
              className="lb-navbtn is-logout"
              onClick={logout}
              aria-label="Keluar dari akun"
            >
              <NavBtnInner>
                <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                <span>Keluar</span>
              </NavBtnInner>
            </button>
          ) : (
            <Link
              href="/login?next=/dashboard"
              className="lb-navbtn"
              aria-label="Masuk ke akun"
            >
              <NavBtnInner>
                <LogIn size={16} strokeWidth={2} aria-hidden="true" />
                <span>Masuk</span>
              </NavBtnInner>
            </Link>
          )}
        </div>
        <a className="lb-sos" href="tel:119" aria-label="Hubungi hotline 119">
          <NavBtnInner>
            <LobbyIcon name="phone" />
            119
          </NavBtnInner>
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

        <aside className="lb-tree" id="pohon-harapan" aria-label="Pohon Harapan">
          <div className="lb-tree-card">
            <div className="lb-tree-head">
              <h2>Pohon Harapan</h2>
              <p className="lb-tree-sub">Milik {displayName}</p>
            </div>

            <div className="lb-tree-body">
              <div className="lb-tree-stage">
                <button
                  type="button"
                  className={`lb-pick${needsSpecies ? " is-hot" : ""}`}
                  onClick={handlePickTree}
                  aria-label={treeStats?.species ? "Ganti pohon" : "Pilih pohon"}
                  title={treeStats?.species ? "Ganti pohon" : "Pilih pohon"}
                >
                  <LobbyIcon name="tree" />
                </button>

                <div className="lb-tree-art">
                  <HopeTree
                    level={activeLevel}
                    species={treeStats?.species}
                    growthFrom={treeGrowthFrom}
                    ready={ready}
                    onGrowthComplete={acknowledgeTreeGrowth}
                  />
                </div>
              </div>

              <div className="lb-level">
                <div className="lb-level-row">
                  <p className="lb-level-name">
                    <b>{stageName}</b>
                    <small>Level {activeLevel}</small>
                  </p>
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
                <div className="lb-level-row is-hint">
                  <span>{xpHint}</span>
                  <span>Disiram {treeStats?.waterCount ?? 0}x</span>
                </div>
              </div>

              {summary && summary.recentTreeRewards.length > 0 && (
                <RecentTreeRewards rewards={summary.recentTreeRewards.slice(0, 2)} />
              )}
            </div>

            {user ? (
              <button
                type="button"
                id="btn-water-tree"
                className="lb-water"
                onClick={handleWaterTree}
                disabled={watering || wateredToday}
              >
                <WaterLeaves />
                <LobbyIcon name={wateredToday ? "check" : "drop"} />
                {watering ? "Menyiram..." : wateredToday ? "Sudah disiram hari ini" : "Siram pohon"}
                {!watering && !wateredToday && <small>+20 XP</small>}
              </button>
            ) : (
              <Link href="/login?next=/dashboard" className="lb-water">
                <WaterLeaves />
                <LogIn size={16} strokeWidth={2} aria-hidden="true" />
                Masuk untuk menyiram
              </Link>
            )}
          </div>
        </aside>
      </main>

      {/* ---------- Bottom bar ---------- */}
      <footer className="lb-bottom" onPointerDown={rippleBarPress} onClick={rippleBarClick}>
        <div className="lb-barbg" aria-hidden="true">
          <CultureOrnamentLayer />
        </div>
        <nav className="lb-tabs" aria-label="Menu utama" ref={tabsRef}>
          <span className="lb-tab-line" aria-hidden="true" />
          <button type="button" className="lb-tab" data-lb-trigger aria-haspopup="true" aria-expanded={sheet?.key === "target"} onClick={(e) => toggleSheet("target", e)}>
            <LobbyIcon name="target" />
            Target
            <span
              className={`lb-badge${completedDailyCount >= 3 ? " is-done" : completedDailyCount === 0 ? " is-empty" : ""}`}
              key={completedDailyCount}
            >
              {completedDailyCount}
              <i>/3</i>
            </span>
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
      <AnimatePresence>
        {sheet && (
          <motion.div
            key="lb-sheet"
            className="lb-sheet"
            data-lb-sheet
            role="dialog"
            aria-label="Daftar modul"
            style={{ left: 0, originX: `${sheet.origin}px`, originY: 1 }}
            initial={prefersReducedMotion ? false : { opacity: 0, x: sheet.left, y: 14, scale: 0.94 }}
            animate={{
              opacity: 1,
              x: sheet.left,
              y: 0,
              scale: 1,
              transition: prefersReducedMotion
                ? { duration: 0 }
                : {
                  // Pindah tab saat popup terbuka: popup meluncur ke tab baru, bukan lompat
                  x: { type: "spring", stiffness: 460, damping: 40, mass: 0.7 },
                  default: { duration: 0.34, ease: EASE_OUT },
                },
            }}
            exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: prefersReducedMotion ? 0 : 0.16, ease: "easeIn" } }}
          >
            <div className="lb-sheet-body" key={sheet.key}>
              {sheet.key === "target" && (
                <>
                  <SheetHead title="Target harian" done={completedDailyCount} total={3} />
                  <div className="lb-goal">
                    <SheetLink href="/jurnal" title="Jurnal Hikmah" note={journaledToday ? "Selesai" : "+50 XP"} locked={isGuest} />
                    <button type="button" className="lb-check" aria-pressed={journaledToday} disabled aria-label="Status Jurnal Hikmah hari ini">
                      <i>{journaledToday && <LobbyIcon name="check" />}</i>
                    </button>
                  </div>
                  <div className="lb-goal">
                    <SheetLink href="/game-breath" title="Latihan napas" note={breathedToday ? "Selesai" : "+15 XP"} locked={isGuest} />
                    <button
                      type="button"
                      className="lb-check"
                      aria-pressed={breathedToday}
                      disabled={isGuest || breathedToday || recordingBreath}
                      onClick={() => handleToggleBreathingGoal(true)}
                      aria-label="Tandai Latihan Napas selesai hari ini"
                    >
                      <i>{breathedToday && <LobbyIcon name="check" />}</i>
                    </button>
                  </div>
                  <div className="lb-goal">
                    <SheetLink href="/game-healing" title="Meditasi budaya" note={meditationChecked ? "Selesai" : "+40 XP"} locked={isGuest} />
                    <button
                      type="button"
                      className="lb-check"
                      aria-pressed={meditationChecked}
                      disabled={isGuest}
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
                  <SheetHead title="Siaga" />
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
                  <SheetHead title="Teman Bicara" />
                  <SheetLink href="/ai-companion" title="AI Mental Support" note="Pendamping ramah anak" locked={isGuest} />
                </>
              )}
              {sheet.key === "cek" && (
                <>
                  <SheetHead title="Cek Diri" />
                  <SheetLink href="/tele-screening" title="Tele-Screening & Triage" note={summary?.screeningStatus || "Siap skrining"} />
                </>
              )}
              {sheet.key === "more" && (
                <>
                  <SheetHead title="Modul lainnya" />
                  <SheetLink href="/mood-food" title="Mood & Food AI" note="Catat suasana hati" locked={isGuest} />
                  <SheetLink
                    href="/safety-passport"
                    title="Kesiapsiagaan Keluarga"
                    note={meetingPoint ? `Titik kumpul: ${meetingPoint}` : "Kontak dan titik kumpul"}
                  />
                  {isGuest ? (
                    <SheetLink href="/login?next=/dashboard" title="Riwayat XP dan statistik" locked />
                  ) : (
                    <button
                      type="button"
                      className="lb-row"
                      onClick={() => {
                        setSheet(null);
                        setStatsOpen(true);
                      }}
                    >
                      <span className="lb-row-main">
                        <span className="lb-row-title">Riwayat XP dan statistik</span>
                      </span>
                      <ChevronRight className="lb-row-go" size={18} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" className="lb-row" aria-disabled="true" onClick={comingSoon(cultureConfig.copy.communityTitle)}>
                    <span className="lb-row-main">
                      <span className="lb-row-title">{cultureConfig.copy.communityTitle}</span>
                      <small>Segera hadir</small>
                    </span>
                  </button>
                </>
              )}
            </div>
            <span className="lb-sheet-caret" style={{ left: sheet.origin }} aria-hidden="true" />
          </motion.div>
        )}
      </AnimatePresence>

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
              <Link href={isGuest ? "/login?next=/dashboard" : "/game-healing"} prefetch={false} className={`lb-tile${isGuest ? " is-locked" : ""}`} style={{ "--g": "linear-gradient(135deg,#d96c5a,#8a3b4a)" } as React.CSSProperties}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="bag" /></span>
                  <span className="lb-tile-t">Tas Siaga Bencana</span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
              <Link href={isGuest ? "/login?next=/dashboard" : "/roleplay"} prefetch={false} className={`lb-tile${isGuest ? " is-locked" : ""}`} style={{ "--g": "linear-gradient(135deg,#6a78d1,#35458f)" } as React.CSSProperties}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="chat" /></span>
                  <span className="lb-tile-t">Roleplay Psikoedukasi</span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
              <Link href={isGuest ? "/login?next=/dashboard" : "/game-siagaminang"} prefetch={false} className={`lb-tile${isGuest ? " is-locked" : ""}`} style={{ "--g": "linear-gradient(135deg,#c9922a,#7a4a1a)" } as React.CSSProperties}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="shield" /></span>
                  <span className="lb-tile-t">Siaga Minang</span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
              <div className="lb-tile is-empty"><span>Segera hadir</span></div>
            </div>
            <div className="lb-stack">
              <Link href={isGuest ? "/login?next=/dashboard" : "/game-breath"} prefetch={false} className={`lb-panel${isGuest ? " is-locked" : ""}`} style={{ "--g": "linear-gradient(160deg,#3bb89f,#16626a)" } as React.CSSProperties}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="leaf" /></span>
                  <span className="lb-tile-t">Napas Tenang</span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
              <Link href={isGuest ? "/login?next=/dashboard" : "/game-quake"} prefetch={false} className={`lb-panel is-big${isGuest ? " is-locked" : ""}`}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="pulse" /></span>
                  <span className="lb-tile-t">Sigap Bencana<small>+20 XP hari ini</small></span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
              <Link href={isGuest ? "/login?next=/dashboard" : "/game-adventure"} prefetch={false} className={`lb-panel${isGuest ? " is-locked" : ""}`} style={{ "--g": "linear-gradient(160deg,#e58c7a,#9a4a5a)" } as React.CSSProperties}>
                <span className="lb-tile-in">
                  <span className="lb-tile-art"><LobbyIcon name="compass" /></span>
                  <span className="lb-tile-t">Adventure Budaya</span>
                </span>
                {isGuest && <span className="lb-lock-badge" aria-label="Masuk untuk akses"><Lock size={13} strokeWidth={2} aria-hidden="true" /></span>}
              </Link>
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

      <SearchOverlay
        open={searchOpen}
        ctx={searchCtx}
        query={searchQuery}
        results={searchResults}
        activeIndex={Math.min(searchIdx, Math.max(searchResults.length - 1, 0))}
        reduced={prefersReducedMotion}
        inputRef={searchInputRef}
        onQueryChange={(value) => {
          setSearchQuery(value);
          setSearchIdx(0);
        }}
        onActiveChange={setSearchIdx}
        onClose={closeSearch}
        onSubmit={submitSearch}
        onExited={handleSearchExited}
      />

      {toast && <div className="lb-toast" role="status">{toast}</div>}
      <div className="lb-rotate">Putar ponsel ke posisi landscape untuk melihat lobi.</div>
    </div>
  );
}