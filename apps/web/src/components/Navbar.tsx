"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Home,
  LayoutGrid,
  LogOut,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { useCulture } from "@/context/CultureContext";
import { useAuth } from "@/context/AuthContext";

/*
 * Navbar tunggal untuk seluruh halaman.
 * Tautan memakai "/#id" agar tujuannya tetap valid dari halaman mana pun;
 * ThemedContent meneruskan hash tersebut ke scroll setelah halaman berganti.
 *
 * Di landing page navbar berupa kapsul melayang di atas hero (bukan bilah putih
 * yang menabrak foto latar). Selama masih di atas hero kapsul berkaca gelap
 * dengan teks putih; setelah hero lewat, atau saat menu seluler terbuka, kapsul
 * berganti ke kaca terang dengan teks gelap. Halaman lain memakai bilah biasa.
 */
const NAV_LINKS = [
  { href: "/#programs", label: "Modul" },
  { href: "/#calculator", label: "Pohon Harapan" },
  { href: "/safety-passport", label: "Safety Passport" },
  { href: "/offline-survival", label: "Siaga Offline" },
];

const LANDING_SECTIONS = [
  { id: "home", label: "Beranda" },
  { id: "about", label: "Tentang" },
  { id: "statistik-bencana", label: "Statistik" },
  { id: "fase-bencana", label: "Fase" },
  { id: "programs", label: "Modul" },
  { id: "calculator", label: "Hope Tree" },
  { id: "game-showcase", label: "Game" },
] as const;

const LOCATIONS = [
  { key: "aceh", label: "Aceh", note: "Meuseuraya" },
  { key: "kalimantan", label: "Kalimantan", note: "Gotong Royong Dayak" },
] as const;

const MOBILE_BOTTOM_NAV = [
  { href: "/", label: "Beranda", icon: Home, match: (p: string) => p === "/" },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutGrid,
    match: (p: string) => p === "/dashboard",
  },
  {
    href: "/jurnal",
    label: "Jurnal",
    icon: BookOpen,
    match: (p: string) => p === "/jurnal" || p === "/journal",
  },
  {
    href: "/ai-companion",
    label: "Sahabat AI",
    icon: MessageCircle,
    match: (p: string) => p === "/ai-companion",
  },
  {
    href: "/offline-survival",
    label: "Siaga",
    icon: ShieldAlert,
    match: (p: string) => p === "/offline-survival",
  },
] as const;

const MOBILE_EXTRA_LINKS = [
  { href: "/tele-screening", label: "Tele-Screening DASS-21" },
  { href: "/roleplay", label: "Roleplay Psikoedukasi" },
];

type Tone = "light" | "dark";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";
const focusRingOnDark =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const ease = "ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
// Easing dengan sedikit overshoot supaya centang dan ikon terasa "pop"
const spring =
  "ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none";

function PinIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function ChevronIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`w-3.5 h-3.5 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function LocationOption({
  loc,
  active,
  open,
  index,
  onPick,
}: {
  loc: (typeof LOCATIONS)[number];
  active: boolean;
  open: boolean;
  index: number;
  onPick: () => void;
}) {
  // Opsi muncul bergantian saat daftar dibuka; saat menutup langsung hilang tanpa jeda.
  // Jeda dipasang di pembungkus agar efek hover pada tombol tidak ikut tertunda.
  const stagger = (ms: number) => ({
    transitionDelay: open ? `${ms}ms` : "0ms",
  });

  return (
    <div
      style={stagger(80 + index * 70)}
      className={`transition-[opacity,transform] duration-400 ${ease} ${open ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
    >
      <button
        type="button"
        onClick={onPick}
        aria-pressed={active}
        className={`group w-full flex items-center gap-3 text-left rounded-xl px-3 min-h-14 transition-[background-color,transform] duration-200 active:scale-[0.98] motion-reduce:active:scale-100 ${focusRing} ${active ? "bg-brand-50" : "hover:bg-slate-50"
          }`}
      >
        <span
          className={`flex w-9 h-9 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-300 ${spring} group-hover:scale-110 group-active:scale-95 motion-reduce:group-hover:scale-100 ${active
            ? "bg-brand-800 text-white"
            : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
            }`}
        >
          <PinIcon />
        </span>
        <span className="flex flex-col min-w-0 flex-1">
          <span className="text-sm font-semibold text-slate-900">
            {loc.label}
          </span>
          <span className="text-xs text-slate-600 truncate">{loc.note}</span>
        </span>
        {/* Centang muncul (pop) setelah barisnya tampil, hanya pada lokasi aktif */}
        <svg
          style={stagger(260 + index * 70)}
          className={`w-4 h-4 shrink-0 text-brand-800 transition-[opacity,transform] duration-300 ${spring} ${active && open ? "opacity-100 scale-100" : "opacity-0 scale-50"
            }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m5 12 5 5L20 7" />
        </svg>
      </button>
    </div>
  );
}

/*
 * Pengganti tombol pilihan lokasi (Aceh / Kalimantan). Fungsinya tetap mengganti budaya lewat
 * useCulture, tapi dibungkus satu tombol. Teks tombol menampilkan lokasi yang sedang aktif.
 * inline=true dipakai di menu seluler (daftar mengembang di tempat).
 */
function LocationMenu({
  inline = false,
  tone = "light",
  onSelect,
}: {
  inline?: boolean;
  tone?: Tone;
  onSelect?: () => void;
}) {
  const { culture, setCulture } = useCulture();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const pick = (key: (typeof LOCATIONS)[number]["key"]) => {
    setCulture(key);
    setOpen(false);
    onSelect?.();
  };

  const options = LOCATIONS.map((loc, i) => (
    <LocationOption
      key={loc.key}
      loc={loc}
      index={i}
      open={open}
      active={culture === loc.key}
      onPick={() => pick(loc.key)}
    />
  ));

  // Teks tombol = lokasi aktif. Cadangan "Lokasi" bila culture belum terdaftar di LOCATIONS.
  const current = LOCATIONS.find((loc) => loc.key === culture);
  const labels = [...LOCATIONS, { key: "", label: "Lokasi" }];
  const activeKey = current ? current.key : "";

  const triggerTone =
    tone === "dark"
      ? open
        ? "border-white/60 bg-white/20 text-white"
        : "border-white/30 bg-white/10 text-white hover:border-white/50 hover:bg-white/20"
      : open
        ? "border-brand-800 bg-brand-50 text-brand-900"
        : "border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50";

  return (
    <div ref={rootRef} className={inline ? "w-full" : "relative"}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={inline ? "location-inline" : "location-panel"}
        aria-label={`Pilih lokasi, saat ini ${current ? current.label : "belum dipilih"}`}
        className={`inline-flex items-center justify-center gap-1.5 xl:gap-2 min-h-11 px-3 xl:px-4 rounded-full border text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors duration-200 ${tone === "dark" ? focusRingOnDark : focusRing} ${inline ? "w-full" : ""
          } ${triggerTone}`}
      >
        <PinIcon />
        {/* Semua nama ditumpuk di satu sel grid: lebar tombol tetap (mengikuti nama terpanjang)
            sehingga navbar tidak bergeser, dan teksnya berganti dengan fade + blur tanpa geser. */}
        <span className="grid" aria-hidden="true">
          {labels.map((l) => (
            <span
              key={l.key}
              className={`col-start-1 row-start-1 text-center transition-[opacity,filter] duration-300 ${ease} ${activeKey === l.key ? "opacity-100 blur-0" : "opacity-0 blur-[3px]"
                }`}
            >
              {l.label}
            </span>
          ))}
        </span>
        <ChevronIcon
          className={`transition-transform duration-300 ${ease} ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      {inline ? (
        <div
          id="location-inline"
          inert={!open}
          className={`grid transition-[grid-template-rows] duration-300 ${ease} ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col gap-1 pt-2">{options}</div>
          </div>
        </div>
      ) : (
        <div
          id="location-panel"
          inert={!open}
          className={`absolute right-0 top-full mt-3 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 transition-[opacity,transform,visibility] duration-250 ${ease} ${open
            ? "visible opacity-100 translate-y-0 scale-100"
            : "invisible opacity-0 -translate-y-1 scale-95"
            }`}
        >
          {options}
        </div>
      )}
    </div>
  );
}

export default function Navbar({
  currentPath = "/",
}: {
  currentPath?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(true);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("home");
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const landingNavRef = useRef<HTMLElement>(null);
  const landingItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const progressRef = useRef<HTMLSpanElement>(null);
  const { culture, setCulture } = useCulture();
  const { user, isLoading: authLoading, logout } = useAuth();

  const isLanding = currentPath === "/";
  const isDashboard = currentPath === "/dashboard";
  const showBottomNav = isDashboard && !keyboardOpen;
  // Gelap hanya saat kapsul masih menumpang di atas foto hero dan menu seluler tertutup.
  const tone: Tone = isLanding && overHero && !menuOpen ? "dark" : "light";
  const dark = tone === "dark";
  const ring = dark ? focusRingOnDark : focusRing;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // Lacak section aktif di halaman landing untuk garis aksen navbar yang bergeser halus.
  useEffect(() => {
    if (!isLanding) return;
    let raf = 0;
    const updateActive = () => {
      raf = 0;
      const threshold = window.innerHeight * 0.45;
      let current: string = LANDING_SECTIONS[0].id;
      for (const sec of LANDING_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          current = sec.id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive);
    };
    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [isLanding]);

  useEffect(() => {
    if (!isLanding) return;
    const measure = () => {
      const el = landingItemRefs.current[activeSection];
      if (!el) return;
      setIndicator({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isLanding, activeSection]);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    setActiveSection(id);
    closeMenu();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Sembunyikan bottom nav saat keyboard virtual terbuka di perangkat seluler (aman-SSR).
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const updateKeyboard = () => {
      const active = document.activeElement;
      const isTextField =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);
      const heightDiff = window.innerHeight - vv.height;
      setKeyboardOpen(isTextField && heightDiff > 140);
    };
    vv.addEventListener("resize", updateKeyboard);
    window.addEventListener("focusin", updateKeyboard);
    window.addEventListener("focusout", updateKeyboard);
    return () => {
      vv.removeEventListener("resize", updateKeyboard);
      window.removeEventListener("focusin", updateKeyboard);
      window.removeEventListener("focusout", updateKeyboard);
    };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [currentPath]);

  // Header menyusut saat scroll + garis progres baca di tepi bawah.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 8);
      // Hero setinggi satu layar; ganti ke kapsul terang sebelum hero benar-benar habis.
      setOverHero(y < window.innerHeight - 96);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0
          })`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const ctaClass = `group inline-flex items-center justify-center gap-1.5 xl:gap-2 min-h-11 text-[13px] xl:text-sm font-semibold px-3.5 xl:px-5 rounded-full whitespace-nowrap transition-colors duration-200 ${ring} ${dark
    ? "bg-white text-brand-900 hover:bg-brand-50"
    : "bg-brand-900 hover:bg-brand-950 text-white"
    }`;

  const ctaArrow = (
    <svg
      className={`w-4 h-4 transition-transform duration-300 ${ease} group-hover:translate-x-0.5`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );

  const secondaryBtn = dark
    ? "border-white/30 bg-white/10 hover:bg-white/20 text-white"
    : "border-slate-300 bg-white hover:bg-slate-50 text-slate-800";

  // Landing: kapsul melayang. Halaman lain: bilah menempel di atas seperti sebelumnya.
  const headerClass = isLanding
    ? "fixed inset-x-0 top-0 z-50 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pointer-events-none"
    : `sticky top-0 z-50 pt-[env(safe-area-inset-top,0px)] border-b backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-300 ${scrolled
      ? "bg-white/85 border-slate-200/80 shadow-sm shadow-slate-900/5"
      : "bg-white/95 border-slate-200"
    }`;

  const shellClass = isLanding
    ? `pointer-events-auto relative max-w-7xl mx-auto rounded-[2rem] border backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 ${dark
      ? "bg-slate-950/35 border-white/15 shadow-lg shadow-black/20"
      : "bg-white/90 border-slate-200/80 shadow-lg shadow-slate-900/10"
    }`
    : "";

  const rowClass = isLanding
    ? "h-15 sm:h-16 pl-3 pr-2 sm:pl-4 sm:pr-2.5 xl:pl-5 xl:pr-3 flex items-center justify-between gap-2 xl:gap-4"
    : `max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 transition-[height] duration-300 ${ease} ${scrolled ? "h-15 sm:h-16" : "h-16 sm:h-20"
    }`;

  const navLinkTone = (isActive: boolean) =>
    dark
      ? `text-white/90 hover:text-white after:bg-white ${isActive ? "text-white after:scale-x-100" : ""}`
      : `hover:text-brand-800 after:bg-brand-700 ${isActive ? "text-brand-800 after:scale-x-100" : ""}`;

  const nextCulture = culture === "aceh" ? "kalimantan" : "aceh";
  const currentCultureLabel = culture === "kalimantan" ? "Kalimantan" : "Aceh";

  return (
    <>
    <header className={headerClass}>
      <div className={shellClass}>
        <div className={rowClass}>
          <Link
            href="/"
            onClick={closeMenu}
            className={`group flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 min-h-11 rounded-sm ${ring}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/permata-logo.webp"
              alt="Logo PERMATA"
              width={40}
              height={40}
              className={`w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0 transition-[transform,filter] duration-500 ${ease} group-hover:scale-105 group-hover:-rotate-3 ${dark ? "brightness-0 invert" : ""
                }`}
            />
            <div className="flex flex-col min-w-0">
              <span
                className={`text-base sm:text-lg xl:text-xl font-extrabold tracking-tight leading-none transition-colors duration-300 ${dark ? "text-white" : "text-slate-900"
                  }`}
              >
                PERMATA
              </span>
              <span
                className={`hidden min-[380px]:block lg:hidden xl:block text-[11px] font-medium mt-0.5 sm:mt-1 truncate transition-colors duration-300 ${dark ? "text-white/75" : "text-slate-600"
                  }`}
              >
                Resiliensi Jiwa &amp; PFA Anak
              </span>
            </div>
          </Link>

          <nav
            ref={landingNavRef}
            aria-label="Navigasi utama"
            className={`hidden lg:flex relative items-center ${isLanding ? "gap-2.5 xl:gap-6 text-[13px] xl:text-sm" : "gap-5 xl:gap-8 text-sm"} font-semibold whitespace-nowrap transition-colors duration-300 ${dark ? "text-white/90" : "text-slate-700"
              }`}
          >
            {isLanding ? (
              <>
                {LANDING_SECTIONS.map((sec) => {
                  const isActive = activeSection === sec.id;
                  return (
                    <a
                      key={sec.id}
                      ref={(el) => {
                        landingItemRefs.current[sec.id] = el;
                      }}
                      href={`#${sec.id}`}
                      onClick={(e) => scrollToSection(e, sec.id)}
                      aria-current={isActive ? "location" : undefined}
                      className={`relative py-2 rounded-sm transition-colors duration-200 ${ring} ${dark
                        ? isActive
                          ? "text-white"
                          : "text-white/80 hover:text-white"
                        : isActive
                          ? "text-brand-800"
                          : "hover:text-brand-800"
                        }`}
                    >
                      {sec.label}
                    </a>
                  );
                })}
                <span
                  aria-hidden="true"
                  style={{
                    width: indicator.width,
                    transform: `translateX(${indicator.left}px)`,
                  }}
                  className={`pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full transition-[transform,width,opacity,background-color] duration-300 ease-out motion-reduce:transition-none ${indicator.ready ? "opacity-100" : "opacity-0"
                    } ${dark ? "bg-white" : "bg-brand-700"}`}
                />
              </>
            ) : (
              NAV_LINKS.map((link) => {
                const isActive = currentPath === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative py-2 rounded-sm transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:transition-none ${ring} ${navLinkTone(isActive)}`}
                  >
                    {link.label}
                  </Link>
                );
              })
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
            <LocationMenu tone={tone} />
            {!authLoading && user ? (
              <div
                className={`flex items-center gap-2 pl-2 border-l ${dark ? "border-white/25" : "border-slate-200"
                  }`}
              >
                <Link
                  href="/dashboard"
                  aria-current={currentPath === "/dashboard" ? "page" : undefined}
                  className={`inline-flex items-center gap-2 min-h-11 text-sm font-semibold pl-2 pr-3.5 xl:pr-4 rounded-full transition-colors duration-200 shadow-sm whitespace-nowrap ${ring} ${dark
                    ? "bg-white text-brand-900 hover:bg-brand-50"
                    : "bg-brand-900 hover:bg-brand-950 text-white"
                    }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${dark ? "bg-brand-100 text-brand-800" : "bg-brand-700 text-white"
                      }`}
                  >
                    <User size={15} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="max-w-[110px] xl:max-w-[160px] truncate">{user.childName}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className={`inline-flex items-center gap-1.5 min-h-11 px-3 xl:px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${ring} ${dark
                    ? "border-white/30 bg-white/10 hover:bg-white/20 text-white"
                    : "border-slate-300 bg-white hover:bg-slate-50 text-slate-600 hover:text-red-600"
                    }`}
                >
                  <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  aria-current={currentPath === "/login" ? "page" : undefined}
                  className={`inline-flex items-center min-h-11 px-3 xl:px-4 rounded-full border text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors ${ring} ${secondaryBtn}`}
                >
                  Masuk
                </Link>
                <Link
                  href="/dashboard"
                  aria-current={currentPath === "/dashboard" ? "page" : undefined}
                  className={ctaClass}
                >
                  Dashboard
                  {ctaArrow}
                </Link>
              </>
            )}
          </div>

          <div className="lg:hidden flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCulture(nextCulture)}
              aria-label={`Lokasi budaya aktif: ${currentCultureLabel}. Ketuk untuk beralih ke ${nextCulture === "kalimantan" ? "Kalimantan" : "Aceh"}`}
              className={`inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-2.5 sm:px-3.5 rounded-full border text-xs font-semibold transition-colors ${ring} ${dark
                ? "border-white/30 bg-white/10 text-white hover:bg-white/20"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                }`}
            >
              <PinIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[74px] sm:max-w-none truncate">
                {currentCultureLabel}
              </span>
            </button>

            <button
              type="button"
              className={`inline-flex items-center justify-center gap-1.5 min-w-11 h-11 px-2.5 sm:px-3.5 rounded-full border transition-colors ${ring} ${dark
                ? "border-white/30 text-white hover:bg-white/15"
                : "border-slate-300 text-slate-800 hover:bg-slate-100"
                }`}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="relative block w-5 h-4 shrink-0" aria-hidden="true">
                <span
                  className={`absolute left-0 w-full h-0.5 rounded-full bg-current transition-all duration-300 ${ease} ${menuOpen ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
                    }`}
                />
                <span
                  className={`absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 rounded-full bg-current transition-opacity duration-200 ${menuOpen ? "opacity-0" : "opacity-100"
                    }`}
                />
                <span
                  className={`absolute left-0 w-full h-0.5 rounded-full bg-current transition-all duration-300 ${ease} ${menuOpen ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"
                    }`}
                />
              </span>
              <span className="hidden min-[420px]:inline text-xs font-semibold">
                {menuOpen ? "Tutup" : "Menu"}
              </span>
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          inert={!menuOpen}
          className={`lg:hidden grid transition-[grid-template-rows] duration-300 ${ease} ${menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
        >
          <div className="overflow-hidden">
            <div
              className={`border-t border-slate-200 px-4 sm:px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-2 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain ${isLanding ? "rounded-b-[2rem] bg-white/95" : "bg-white"
                }`}
            >
              {/* Akses Darurat & Keselamatan Cepat */}
              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-200">
                <Link
                  href="/offline-survival"
                  onClick={closeMenu}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl bg-tint border border-[var(--brand-200)] text-fg-brand text-xs font-semibold transition-colors ${focusRing}`}
                >
                  <ShieldAlert size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Siaga Offline</span>
                </Link>
                <Link
                  href="/safety-passport"
                  onClick={closeMenu}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl bg-sunken border border-slate-200 text-slate-900 text-xs font-semibold transition-colors ${focusRing}`}
                >
                  <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Safety Passport</span>
                </Link>
              </div>

              <nav
                aria-label="Navigasi utama (seluler)"
                className="flex flex-col"
              >
                {isLanding
                  ? LANDING_SECTIONS.map((sec, i) => {
                    const isActive = activeSection === sec.id;
                    return (
                      <a
                        key={sec.id}
                        href={`#${sec.id}`}
                        onClick={(e) => scrollToSection(e, sec.id)}
                        aria-current={isActive ? "location" : undefined}
                        style={{ transitionDelay: menuOpen ? `${40 + i * 35}ms` : "0ms" }}
                        className={`flex items-center min-h-12 text-base font-medium rounded-lg px-2 transition-all duration-300 ${ease} ${focusRing} ${menuOpen
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 -translate-y-2"
                          } ${isActive ? "text-brand-800 bg-brand-50 font-semibold" : "text-slate-800 hover:bg-slate-50 hover:text-brand-700"}`}
                      >
                        {sec.label}
                      </a>
                    );
                  })
                  : [...NAV_LINKS, ...MOBILE_EXTRA_LINKS].map((link, i) => {
                    const isActive = currentPath === link.href;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeMenu}
                        aria-current={isActive ? "page" : undefined}
                        style={{ transitionDelay: menuOpen ? `${40 + i * 35}ms` : "0ms" }}
                        className={`flex items-center min-h-12 text-base font-medium rounded-lg px-2 transition-all duration-300 ${ease} ${focusRing} ${menuOpen
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 -translate-y-2"
                          } ${isActive ? "text-brand-800 bg-brand-50 font-semibold" : "text-slate-800 hover:bg-slate-50 hover:text-brand-700"}`}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
              </nav>
              <div
                style={{ transitionDelay: menuOpen ? "220ms" : "0ms" }}
                className={`flex flex-col gap-3 pt-3 mt-1 border-t border-slate-200 transition-all duration-300 ${ease} ${menuOpen
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-2"
                  }`}
              >
                <LocationMenu inline onSelect={closeMenu} />
                {!authLoading && user ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/dashboard"
                      onClick={closeMenu}
                      aria-current={currentPath === "/dashboard" ? "page" : undefined}
                      className={`flex-1 inline-flex items-center justify-center gap-2 min-h-11 bg-brand-900 hover:bg-brand-950 text-white text-sm font-semibold px-4 rounded-full transition-colors duration-200 ${focusRing}`}
                    >
                      Dashboard ({user.childName})
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        logout();
                      }}
                      className={`inline-flex items-center justify-center min-h-11 px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium ${focusRing}`}
                    >
                      Keluar
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/login"
                      onClick={closeMenu}
                      aria-current={currentPath === "/login" ? "page" : undefined}
                      className={`flex-1 inline-flex items-center justify-center min-h-11 px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold ${focusRing}`}
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/dashboard"
                      onClick={closeMenu}
                      aria-current={currentPath === "/dashboard" ? "page" : undefined}
                      className={`flex-1 ${ctaClass}`}
                    >
                      Dashboard
                      {ctaArrow}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {!isLanding && (
          <span
            ref={progressRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-brand-700 to-brand-900"
          />
        )}
      </div>
    </header>

    {showBottomNav && (
      <nav
        aria-label="Navigasi bawah seluler"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <ul className="grid grid-cols-5 items-stretch max-w-lg mx-auto">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.match(currentPath);
            return (
              <li key={item.href} className="min-w-0">
                <Link
                  href={item.href}
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-14 px-0.5 min-[360px]:px-1 py-1.5 text-[10px] min-[360px]:text-[11px] tracking-tight min-[360px]:tracking-normal leading-tight transition-colors ${focusRing} ${
                    active
                      ? "text-fg-brand font-semibold"
                      : "text-fg-muted hover:text-fg font-medium"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-action"
                    />
                  )}
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-full">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    )}
    </>
  );
}