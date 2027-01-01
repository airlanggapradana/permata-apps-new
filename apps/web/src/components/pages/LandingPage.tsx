"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useCulture } from "@/context/CultureContext";
import { getCultureConfig } from "@/lib/localization";
import dynamic from "next/dynamic";
import type { StaticImageData } from "next/image";
import acehSmall from "@/assets/localization/Aceh/hero-750.webp";
import acehMedium from "@/assets/localization/Aceh/hero-1200.webp";
import acehLarge from "@/assets/localization/Aceh/hero-1920.webp";
import kalimantanSmall from "@/assets/localization/Kalimantan/hero-750.webp";
import kalimantanLarge from "@/assets/localization/Kalimantan/hero-1024.webp";
import hutanPinus from "@/assets/image/HutanPinus.avif";
import { TREE_SPECIES, TREE_STAGES, type TreeSpecies } from "@/lib/treeProgress";

const Particles = dynamic(() => import("@/components/ui-kit/Particle/Particles"), { ssr: false });
const HopeTree = dynamic(() => import("@/components/HopeTree"));

/* ═══ Ikon ═══════════════════════════════════════════════════════════ */

type IconName =
  | "book"
  | "shield"
  | "heart"
  | "gamepad"
  | "arrow"
  | "check"
  | "signal"
  | "sprout"
  | "leaf"
  | "landmark"
  | "backpack"
  | "pin"
  | "wind"
  | "users"
  | "star"
  | "home"
  | "compass"
  | "idcard"
  | "smile"
  | "zap"
  | "alert"
  | "droplets"
  | "waves"
  | "flame"
  | "mountain"
  | "sun"
  | "activity"
  | "plus";

const ICONS: Record<IconName, React.ReactNode> = {
  book: (
    <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  ),
  shield: (
    <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  ),
  heart: (
    <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  ),
  gamepad: (
    <>
      <path d="M6.5 6.5C8.5 6.8 15.5 6.8 17.5 6.5C19.5 6.2 21.2 10.5 21.5 15.2C21.7 17.8 20.1 19.2 18.4 18.6C17.1 18.1 16.1 16.2 15.2 15.4C13.5 14.8 10.5 14.8 8.8 15.4C7.9 16.2 6.9 18.1 5.6 18.6C3.9 19.2 2.3 17.8 2.5 15.2C2.8 10.5 4.5 6.2 6.5 6.5Z" />
      <circle cx="7.5" cy="9.8" r="1.3" />
      <circle cx="12" cy="9.5" r="1.1" />
      <path d="M9.5 12.2v2M8.5 13.2h2" />
      <circle cx="14.5" cy="13.2" r="1.3" />
      <path d="M16.8 8.3h.01M18.3 9.8h.01M16.8 11.3h.01M15.3 9.8h.01" />
    </>
  ),
  arrow: <path d="M14 5l7 7m0 0l-7 7m7-7H3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 13l4 4L19 7" />,
  signal: <path d="M4 20v-3m5 3v-6m5 6V9m5 11V4" />,
  sprout: (
    <>
      <path d="M7 20h10" />
      <path d="M10 20c5.5-2.5.8-6.4 3-10" />
      <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
      <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
    </>
  ),
  leaf: (
    <>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </>
  ),
  landmark: <path d="M3 22h18M6 18v-7m4 7v-7m4 7v-7m4 7v-7M12 2l8 5H4l8-5z" />,
  backpack: (
    <>
      <path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5" />
      <path d="M8 10h8" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  wind: (
    <>
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </>
  ),
  users: (
    <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  ),
  star: (
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  ),
  home: (
    <>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />
    </>
  ),
  idcard: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6.17 15a3 3 0 0 1 5.66 0M16 10h2M16 14h2" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </>
  ),
  zap: (
    <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
  ),
  alert: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  droplets: (
    <>
      <path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" />
      <path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" />
    </>
  ),
  waves: (
    <>
      <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
    </>
  ),
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  mountain: <path d="m8 3 4 8 5-5 5 15H2L8 3z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </>
  ),
  activity: (
    <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
  ),
};

function Icon({
  name,
  className = "w-5 h-5",
  strokeWidth = 2,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

/* ═══ Tombol & tautan ═══════════════════════════════════════════════════════════ */

/* Tombol dengan lingkaran panah yang melebar saat hover (gaya CSS: .pm-ab di SPLASH_CSS) */
function ArrowLink({
  href,
  children,
  variant = "dark",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`pm-ab ${variant === "light" ? "pm-ab-light" : ""} font-semibold ${className} ${focusRing}`}
    >
      <span className="pm-ab-in">
        <span className="pm-ab-fill" aria-hidden="true">
          <span className="pm-ab-arrow" />
        </span>
        <span className="pm-ab-text">{children}</span>
      </span>
    </Link>
  );
}

/* Tombol pil biasa dengan glow tipis berputar (gaya CSS: .pm-gl di SPLASH_CSS) */
function GlowLink({
  href,
  children,
  variant = "dark",
  size = "md",
  arrow = true,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "dark" | "light" | "ghost";
  size?: "md" | "lg";
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`pm-gl ${variant === "light" ? "pm-gl-light" : variant === "ghost" ? "pm-gl-ghost" : ""} font-semibold ${className} ${focusRing}`}
    >
      <span className="pm-gl-in">
        <span className={`pm-gl-face ${size === "lg" ? "pm-gl-lg" : ""}`}>
          {children}
          {arrow && <Icon name="arrow" className="pm-gl-ico w-4 h-4" />}
        </span>
      </span>
    </Link>
  );
}

/* Tautan footer: garis bawah menyapu + panah muncul saat hover */
function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 py-1 rounded-sm text-slate-600 hover:text-brand-800 transition-colors duration-200 ${focusRing}`}
    >
      <span className="relative">
        {children}
        <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-brand-700 transition-transform duration-300 group-hover:scale-x-100 motion-reduce:transition-none" />
      </span>
      <Icon
        name="arrow"
        strokeWidth={2.5}
        className="w-3.5 h-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none"
      />
    </Link>
  );
}

/* ═══ Helper animasi ═══════════════════════════════════════════════════════════ */

// Delay animasi masuk per elemen, dibaca CSS lewat var(--d) / var(--i)
const idx = (n: number) => ({ "--i": n }) as React.CSSProperties;
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/* ═══ Hooks ═══════════════════════════════════════════════════════════ */

/* Angka naik/turun halus menuju target; kembali ke 0 saat tidak aktif */
/* HP: isi pendukung dilipat dulu. Mulai layar sm selalu tampil penuh. */
function Collapse({ label, clamp, children }: { label: string; clamp?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = React.useId();
  const closed = clamp ? "max-sm:[&>p]:line-clamp-3" : "hidden sm:block";
  return (
    <div>
      <div id={id} className={open ? "" : closed}>{children}</div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}
        className={`sm:hidden inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-brand-800 underline underline-offset-4 ${focusRing}`}>
        {open ? "Tutup" : label}
      </button>
    </div>
  );
}

/* Footer di HP: hanya judul yang tampil, isinya dibuka dengan diketuk. */
function FooterFold({ title, anchor, className = "", children }: { title: string; anchor?: string; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = React.useId();
  // Link ke #anchor ikut membuka isinya
  useEffect(() => {
    if (!anchor) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest(`a[href$="#${anchor}"]`)) setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [anchor]);
  return (
    <>
      <h2 className={`font-semibold text-slate-900 ${className}`}>
        <span className="hidden sm:inline">{title}</span>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}
          className={`sm:hidden flex w-full min-h-11 items-center justify-between rounded-sm text-left ${focusRing}`}>
          {title}
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </h2>
      <div id={id} className={open ? "" : "hidden sm:block"}>{children}</div>
    </>
  );
}

function useCountUp(target: number, active: boolean, ms = 800) {
  const [v, setV] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    const to = active ? target : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cur.current = to;
      const id = requestAnimationFrame(() => setV(to));
      return () => cancelAnimationFrame(id);
    }
    const from = cur.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      cur.current = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      setV(cur.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, ms]);
  return v;
}

/* Animasi masuk cukup sekali. undefined = JavaScript belum siap (konten tetap terlihat),
   false = masih di bawah layar (disembunyikan), true = sudah pernah terlihat. */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(([entry]) => {
      // Mulai begitu tepinya masuk layar, supaya isi sudah bergerak selagi halaman meluncur
      if (entry.isIntersecting) {
        setInView(true);
        io.disconnect();
      } else if (entry.boundingClientRect.top > 0) {
        setInView(false);
      }
    });

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, inView] as const;
}

/* Menghaluskan vektor angka menuju target (ease-out). Tween yang terputus dilanjutkan dari posisi saat itu,
   jadi pindah lokasi / hover di tengah animasi tetap mulus. Nilai awal = target agar SSR dan klien identik. */
function useSmooth(target: number[], ms = 700) {
  const [v, setV] = useState<number[]>(target);
  const cur = useRef<number[]>(target);
  const key = target.join("|");
  useEffect(() => {
    const to = key.split("|").map(Number);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cur.current = to;
      const id = requestAnimationFrame(() => setV(to));
      return () => cancelAnimationFrame(id);
    }
    const from = cur.current.slice();
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      cur.current = to.map((x, i) => (from[i] ?? 0) + (x - (from[i] ?? 0)) * e);
      setV(cur.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return v;
}

/* Mouse-track untuk kartu beraura: mengisi --mx/--my (0-1) pada elemen stage dengan easing,
   langsung ke style (tanpa re-render React). Nonaktif di layar sentuh dan saat prefers-reduced-motion. */
function useAuraPointer(
  ref: React.RefObject<HTMLElement | null>,
  stageSelector: string,
) {
  useEffect(() => {
    const el = ref.current;
    const stage = el?.querySelector<HTMLElement>(stageSelector);
    if (!el || !stage) return;
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    let raf = 0;
    let tx = 0.5,
      ty = 0.5; // target
    let cx = 0.5,
      cy = 0.5; // posisi tampil (dihaluskan)

    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      stage.style.setProperty("--mx", cx.toFixed(4));
      stage.style.setProperty("--my", cy.toFixed(4));
      raf =
        Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001
          ? requestAnimationFrame(loop)
          : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      kick();
    };
    const onLeave = () => {
      tx = 0.5;
      ty = 0.5;
      kick();
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, stageSelector]);
}

/* Full-page scroll (desktop): satu gesture = satu section. Section yang lebih tinggi dari layar
   digulir native dulu sampai mentok. HP/tablet dan prefers-reduced-motion tetap scroll biasa. */
function useFullPageScroll() {
  useEffect(() => {
    const mq = window.matchMedia(
      "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let raf = 0;
    let lastWheel = 0;
    let locked = false;
    let doneAt = 0; // kapan perpindahan terakhir selesai
    let lastSize = 0; // besar delta roda sebelumnya

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const animate = (to: number) => {
      const from = window.scrollY;
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.max(0, Math.min(1, (t - t0) / 750));
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo({ top: from + (to - from) * e, behavior: "instant" as ScrollBehavior });
        raf = p < 1 ? requestAnimationFrame(tick) : 0;
        if (!raf) doneAt = t;
      };
      raf = requestAnimationFrame(tick);
    };

    // true = event sudah ditangani (scroll native harus dicegah)
    const move = (delta: number) => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      // Tiap section = rentang posisi scroll [start, end]
      const ranges = Array.from(
        document.querySelectorAll<HTMLElement>("#home, .pm-page, .pm-end"),
      ).map((el, i) => {
        const r = el.getBoundingClientRect();
        const start = i === 0 ? 0 : Math.min(max, r.top + y);
        const end = Math.max(start, Math.min(max, r.bottom + y - vh));
        return { start, end };
      });
      const down = delta > 0;
      const inside = ranges.find((r) =>
        down ? y >= r.start - 4 && y < r.end - 4 : y > r.start + 4 && y <= r.end + 4,
      );
      if (inside) {
        const edge = down ? inside.end : inside.start;
        if (Math.abs(delta) < Math.abs(edge - y)) return false;
        window.scrollTo({ top: edge, behavior: "instant" as ScrollBehavior });
        locked = true;
        doneAt = performance.now();
        return true;
      }
      const to = down
        ? ranges.find((r) => r.start > y + 4)?.start
        : [...ranges].reverse().find((r) => r.end < y - 4)?.end;
      if (to === undefined) return false;
      locked = true;
      animate(to);
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (!mq.matches || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (document.querySelector(".pm-loc")) return e.preventDefault();
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const size = Math.abs(e.deltaY * unit);
      const prevSize = lastSize;
      lastSize = size;
      // Telan momentum trackpad (delta mengecil). Buka kunci kalau roda sempat diam,
      // delta tidak mengecil (roda mouse diputar terus), atau sudah 1,5 detik berlalu.
      if (locked) {
        const since = now - doneAt;
        const newInput = since > 200 && size >= 50 && size >= prevSize;
        if (raf || (gap < 180 && !newInput && since < 1500)) return e.preventDefault();
      }
      locked = false;
      if (move(e.deltaY * unit)) e.preventDefault();
    };

    const onKey = (e: KeyboardEvent) => {
      if (!mq.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      // Jangan bajak tombol milik kontrol. Di link/tombol biasa hanya Spasi yang dibiarkan.
      const target = e.target as HTMLElement;
      if (target.closest("input, select, textarea, [contenteditable=true], [role=radiogroup], [role=listbox], [role=menu], [role=tablist], [role=slider], [role=dialog]")) return;
      if (e.key === " " && target.closest("button, a, summary, [role=button]")) return;
      const dir =
        e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey) ? 1
          : e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey) ? -1
            : 0;
      if (!dir) return;
      if (raf) return e.preventDefault();
      const step = e.key.startsWith("Arrow") ? 60 : window.innerHeight * 0.85;
      if (move(dir * step)) e.preventDefault();
    };

    // Batalkan animasi hanya kalau klik itu memang menggulir: batang pohon, link anchor,
    // tombol ke atas, atau scrollbar bawaan.
    const onPress = (e: Event) => {
      const onScrollbar = e instanceof PointerEvent && e.clientX >= document.documentElement.clientWidth;
      const scroller = (e.target as Element).closest('.pm-tree, a[href*="#"], [aria-label="Kembali ke atas"]');
      if (onScrollbar || scroller) stop();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    window.addEventListener("click", onPress, true); // klik lewat keyboard
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("click", onPress, true);
    };
  }, []);
}

/* Desktop: kecilkan isi section (maks. sampai 75%) agar muat di bawah navbar saat layar pendek / di-zoom.
   Kalau tetap tidak muat, section digulir biasa. */
function useFitSections() {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".pm-page > *"));
    let raf = 0;
    const fit = () => {
      raf = 0;
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const avail = window.innerHeight - 120; // 104px navbar + 16px bawah
      // Tulis semua, baca semua, tulis semua: cukup satu reflow untuk semua section
      items.forEach((el) => (el.style.zoom = ""));
      if (!desktop) return;
      const heights = items.map((el) => el.getBoundingClientRect().height);
      items.forEach((el, i) => {
        if (heights[i] > avail) el.style.zoom = String(Math.max(0.75, avail / heights[i]));
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    const ro = new ResizeObserver(schedule); // konten dinamis: font, pohon, ganti lokasi
    items.forEach((el) => ro.observe(el));
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);
}

/* ═══ Data konten ═══════════════════════════════════════════════════════════ */

const ABOUT_POINTS = [
  "Panduan darurat yang bisa disimpan offline",
  "Materi untuk anak dan pendamping",
];

/* Statistik bencana 2025 per lokasi (BNPB, 1 Januari–31 Desember 2025; data sementara, masih diverifikasi).
   Tambah lokasi baru: tambahkan satu entri di DISASTER_LOCATIONS dan isi DISASTER_DATA dengan kunci yang sama.
   Isi nilai `null` = data belum tersedia (section menampilkan keterangan, bukan angka). */
type DisasterTypeKey =
  | "banjir"
  | "cuaca"
  | "karhutla"
  | "longsor"
  | "kekeringan"
  | "geologi"
  | "gelombang";

type DisasterDataset = {
  total: number; // jumlah kejadian
  meninggal: number;
  hilang: number;
  luka: number;
  terdampak: number; // menderita & mengungsi
  rusak: number; // unit bangunan rusak
  rumahPct: number | null; // persen rumah warga dari bangunan rusak (null = tidak diketahui)
  types: Record<DisasterTypeKey, number>; // jumlah kejadian per jenis
  sourceUrl: string;
};

const DISASTER_TYPE_META: { key: DisasterTypeKey; icon: IconName; label: string }[] = [
  { key: "banjir", icon: "droplets", label: "Banjir" },
  { key: "cuaca", icon: "wind", label: "Cuaca ekstrem" },
  { key: "karhutla", icon: "flame", label: "Kebakaran hutan & lahan" },
  { key: "longsor", icon: "mountain", label: "Tanah longsor" },
  { key: "kekeringan", icon: "sun", label: "Kekeringan" },
  { key: "geologi", icon: "activity", label: "Gempa bumi, erupsi & tsunami" },
  { key: "gelombang", icon: "waves", label: "Gelombang pasang & abrasi" },
];

const DISASTER_LOCATIONS: { key: string; label: string; scope: string }[] = [
  { key: "indonesia", label: "Semua lokasi", scope: "Seluruh provinsi di Indonesia" },
  { key: "aceh", label: "Aceh", scope: "Provinsi Aceh" },
  {
    key: "kalimantan",
    label: "Kalimantan",
    scope: "Kalimantan Barat, Tengah, Selatan, Timur, dan Utara",
  },
];

const DISASTER_DATA: Record<string, DisasterDataset | null> = {
  indonesia: {
    total: 3233,
    meninggal: 1623,
    hilang: 220,
    luka: 5713,
    terdampak: 10092416,
    rusak: 220560,
    rumahPct: 98.2,
    types: {
      banjir: 1652,
      cuaca: 714,
      karhutla: 546,
      longsor: 233,
      kekeringan: 36,
      geologi: 31,
      gelombang: 21,
    },
    sourceUrl:
      "https://gis.bnpb.go.id/arcgis/apps/sites/#/public/pages/bencana-besar-tahun-2025",
  },
  aceh: {
    total: 256,
    meninggal: 575,
    hilang: 30,
    luka: 5436,
    terdampak: 3562413,
    rusak: 198211,
    rumahPct: null,
    types: {
      banjir: 66,
      cuaca: 39,
      karhutla: 100,
      longsor: 15,
      kekeringan: 0,
      geologi: 4,
      gelombang: 1,
    },
    sourceUrl: "https://dibi.bnpb.go.id/",
  },
  kalimantan: {
    total: 1084,
    meninggal: 103,
    hilang: 6,
    luka: 37,
    terdampak: 1955598,
    rusak: 1982,
    rumahPct: null,
    types: {
      banjir: 319,
      cuaca: 57,
      karhutla: 465,
      longsor: 69,
      kekeringan: 2,
      geologi: 20,
      gelombang: 5,
    },
    sourceUrl: "https://dibi.bnpb.go.id/",
  },
};

const buildDisasterStats = (
  d: DisasterDataset,
): {
  icon: IconName;
  value: number;
  kind: "plain" | "juta";
  label: string;
  note: string;
}[] => [
    {
      icon: "alert",
      value: d.total,
      kind: "plain",
      label: "Kejadian bencana",
      note: "Tercatat sepanjang 1 Januari–31 Desember 2025",
    },
    {
      icon: "heart",
      value: d.meninggal,
      kind: "plain",
      label: "Korban meninggal dunia",
      note: `Ditambah ${d.hilang.toLocaleString("id-ID")} orang hilang dan ${d.luka.toLocaleString("id-ID")} luka-luka`,
    },
    {
      icon: "users",
      value: d.terdampak,
      kind: d.terdampak >= 1_000_000 ? "juta" : "plain",
      label: "Terdampak & mengungsi",
      note:
        d.terdampak >= 1_000_000
          ? `Tepatnya ${d.terdampak.toLocaleString("id-ID")} orang`
          : "Orang yang menderita dan mengungsi",
    },
    {
      icon: "home",
      value: d.rusak,
      kind: "plain",
      label: "Bangunan rusak",
      note:
        d.rumahPct !== null
          ? `${d.rumahPct.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% di antaranya rumah warga`
          : "Rumah dan fasilitas umum",
    },
  ];

const sharePct = (n: number, total: number) =>
  ((n / Math.max(1, total)) * 100).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const AUDIENCES: { materialIcon: string; title: string; desc: string }[] = [
  {
    materialIcon: "sentiment_satisfied",
    title: "Untuk anak",
    desc: "Belajar kesiapsiagaan lewat simulasi game yang seru, latihan olah napas penenang, dan teman curhat AI tanpa rasa takut.",
  },
  {
    materialIcon: "home",
    title: "Untuk orang tua",
    desc: "Membuat Paspor Keselamatan keluarga seperti titik kumpul & kontak darurat serta memantau kestabilan emosi anak di rumah/tenda.",
  },
  {
    materialIcon: "account_balance",
    title: "Untuk guru & sekolah",
    desc: "Materi psikoedukasi terstruktur dan simulasi evakuasi mandiri di kelas guna membangun sekolah tanggap bencana.",
  },
  {
    materialIcon: "groups",
    title: "Untuk relawan & posko",
    desc: "Panduan PFA lapangan, triase cepat kondisi psikologis anak, dan panduan menu dapur darurat penstabil suasana hati.",
  },
];

const PHASES: {
  icon: IconName;
  tag: string;
  badge?: string;
  title: string;
  desc: React.ReactNode;
  points: { label: string; text: string }[];
}[] = [
    {
      icon: "shield",
      tag: "Fase 1 • Pra-bencana",
      title: "Pencegahan & kesiapsiagaan",
      desc: "Membangun kesiapan mental anak dan keluarga sebelum marabahaya terjadi. Menanamkan kebiasaan mitigasi secara rekreatif tanpa rasa panik.",
      points: [
        {
          label: "Game Mitigasi Interaktif",
          text: "Simulasi gempa & tas siaga bencana.",
        },
        {
          label: "Safety Passport",
          text: "Pendataan kontak darurat & titik kumpul keluarga.",
        },
        {
          label: "Emotional Readiness",
          text: "Pemetaan kesiapan emosi awal anak.",
        },
      ],
    },
    {
      icon: "zap",
      tag: "Fase 2 • Saat bencana",
      title: "Tanggap darurat & SafeConnect",
      desc: "Memberikan pertolongan pertama psikologis (PFA) saat anak mengalami histeria, cemas akut, atau kebingungan di posko pengungsian.",
      points: [
        {
          label: "Offline Survival Mode (PWA)",
          text: "Berjalan tanpa internet & tanpa login.",
        },
        {
          label: "Teknik Grounding Cepat",
          text: "Panduan olah napas penenang detak jantung.",
        },
        {
          label: "Akses Cepat Hotline 119",
          text: "Jalur rujukan medis darurat terpadu.",
        },
      ],
    },
    {
      icon: "sprout",
      tag: "Fase 3 • Pasca-bencana",
      title: "Pemulihan & pertumbuhan jiwa",
      desc: (
        <>
          Mendampingi proses <em>Post-Traumatic Growth</em> agar anak tidak
          terjebak dalam rasa trauma yang berkepanjangan dan mampu bangkit
          berdaya.
        </>
      ),
      points: [
        {
          label: "Hope Tree (Pohon Harapan)",
          text: "Pantau resiliensi harian tanpa sistem penalti.",
        },
        {
          label: "AI Jurnal Hikmah",
          text: "Menemukan makna positif dari kearifan lokal Nusantara.",
        },
        {
          label: "Care Circle",
          text: "Lingkaran dukungan kolaboratif orang tua dan guru.",
        },
      ],
    },
  ];

const MODULES: {
  icon: IconName;
  iconBoxClass: string;
  title: string;
  tag: string;
  desc: string;
  note: string;
  href: string;
  cta: string;
}[] = [
    {
      icon: "signal",
      iconBoxClass: "bg-brand-50 text-brand-700 ring-1 ring-brand-200/70",
      title: "Offline Survival Mode",
      tag: "Akses mandiri tanpa sinyal & login",
      desc: "Saat gempa melumpuhkan pemancar seluler, modul ini tetap terbuka di browser HP. Berisi panduan pertolongan pertama fisik, teknik peredam histeria anak, nomor darurat, dan ekspor Paspor Keselamatan offline.",
      note: "Tersedia di PWA",
      href: "/offline-survival",
      cta: "Buka panduan offline",
    },
    {
      icon: "idcard",
      iconBoxClass: "bg-brand-50 text-brand-700 ring-1 ring-brand-200/70",
      title: "Safety Passport",
      tag: "Kartu keselamatan darurat anak",
      desc: "Memudahkan orang tua mencatat identitas anak, kontak darurat wali, titik kumpul evakuasi terdekat, serta kebutuhan obat-obatan khusus yang dapat diakses cepat jika terpisah saat bencana.",
      note: "Perlu akun",
      href: "/safety-passport",
      cta: "Kelola paspor",
    },
    {
      icon: "book",
      iconBoxClass: "bg-brand-50 text-brand-700 ring-1 ring-brand-200/70",
      title: "AI Jurnal Hikmah",
      tag: "Refleksi berakar budaya Nusantara",
      desc: "Ruang pribadi yang aman bagi anak untuk menuliskan perasaan takut dan sedih, lalu diarahkan menemukan makna ketabahan lewat filosofi lokal seperti Meuseuraya dan Handep Dayak.",
      note: "Refleksi harian",
      href: "/jurnal",
      cta: "Tulis refleksi",
    },
    {
      icon: "shield",
      iconBoxClass: "bg-brand-50 text-brand-700 ring-1 ring-brand-200/70",
      title: "Tele-Screening & Triase",
      tag: "Instrumen terstandar DASS-21",
      desc: "Mendeteksi tingkat stres, kecemasan, dan indikasi depresi anak melalui 21 pertanyaan psikologis yang disederhanakan, disertai rekomendasi apakah cukup pendampingan keluarga atau butuh rujukan profesional.",
      note: "Bukan diagnosis klinis",
      href: "/tele-screening",
      cta: "Mulai skrining",
    },
    {
      icon: "heart",
      iconBoxClass: "bg-brand-50 text-brand-700 ring-1 ring-brand-200/70",
      title: "Sahabat AI Pendamping",
      tag: "Didukung Google Gemini",
      desc: "Teman bercerita untuk membantu anak mengenali perasaannya. Jawaban AI bisa keliru. Ajak orang dewasa tepercaya mendampingi anak.",
      note: "Gunakan bersama pendamping",
      href: "/ai-companion",
      cta: "Mulai percakapan",
    },
  ];

const GAMES: {
  icon: IconName;
  title: string;
  tag: string;
  desc: React.ReactNode;
  meta: string;
  href: string;
}[] = [
    {
      icon: "home",
      title: "Sigap Bencana",
      tag: "Simulasi evakuasi rumah 2D (Phaser 3)",
      desc: (
        <>
          Jelajahi simulasi rumah saat gempa tiba. Latih refleks{" "}
          <em>Drop, Cover, and Hold On</em>, matikan kompor, dan temukan pintu
          keluar dengan selamat.
        </>
      ),
      meta: "Hadiah: 20 XP/hari",
      href: "/game-quake",
    },
    {
      icon: "backpack",
      title: "Tas Siaga Bencana",
      tag: "Mengenal perlengkapan survival",
      desc: "Latihan seru memasukkan 6 barang wajib (air, senter, peluit, P3K, dokumen, makanan) ke dalam tas siaga sebelum hitungan 60 detik berakhir.",
      meta: "Hadiah: 20 XP/hari",
      href: "/game-healing",
    },
    {
      icon: "wind",
      title: "Napas Tenang",
      tag: "Relaksasi penurun panik",
      desc: "Latihan pernapasan terpandu visual bunga mekar-kuncup. Membantu anak yang ketakutan atau histeris kembali tenang dalam hitungan menit.",
      meta: "Hadiah: 15 XP/hari",
      href: "/game-breath",
    },
    {
      icon: "landmark",
      title: "Siaga Minang",
      tag: "Petualangan mitigasi Ranah Minang",
      desc: "Petualangan klasik melintasi 3 pos mitigasi gempa & tsunami. Belajar filosofi rumah panggung tahan gempa dan 10 perlengkapan keselamatan.",
      meta: "Hadiah: 20 XP/hari",
      href: "/game-siagaminang",
    },
    {
      icon: "users",
      title: "Roleplay Psikoedukasi",
      tag: "Latihan pengambilan keputusan",
      desc: "Skenario interaktif bermain peran untuk membantu anak mengenali emosi temannya yang sedang berduka serta belajar cara saling menopang di pengungsian.",
      meta: "Kecerdasan sosial",
      href: "/roleplay",
    },
  ];

const FOOTER_MODULES = [
  { label: "AI Jurnal Hikmah", href: "/jurnal" },
  { label: "Skrining DASS-21", href: "/tele-screening" },
  { label: "Safety Passport", href: "/safety-passport" },
  { label: "Game Center", href: "#game-showcase" },
  { label: "Hope Tree", href: "#calculator" },
];

const FOOTER_SERVICES = [
  { label: "Pendamping AI", href: "/ai-companion" },
  { label: "Panduan Keselamatan Offline", href: "/offline-survival" },
  { label: "Hotline 119", href: "tel:119" },
  { label: "Tentang PERMATA", href: "#about" },
  { label: "Perlindungan data anak", href: "#privacy" },
  { label: "Batas penggunaan", href: "#terms" },
];

const HERO_STATS: { icon: IconName; value: string; label: string }[] = [
  { icon: "star", value: "DASS-21", label: "Skrining terstandar" },
  { icon: "shield", value: "Sahabat AI", label: "Teman bercerita" },
  { icon: "signal", value: "Offline", label: "Siap di pengungsian" },
];

// Partikel melayang (nilai tetap, bukan acak, agar SSR dan klien identik)
const PARTICLES = [
  {
    left: "6%",
    top: "78%",
    size: 4,
    dur: 13,
    del: 0,
    dx: 28,
    o: 0.6,
    tint: "bg-white",
  },
  {
    left: "17%",
    top: "62%",
    size: 3,
    dur: 15,
    del: 2200,
    dx: -20,
    o: 0.5,
    tint: "bg-brand-200",
  },
  {
    left: "28%",
    top: "85%",
    size: 5,
    dur: 12,
    del: 4100,
    dx: 18,
    o: 0.55,
    tint: "bg-white",
  },
  {
    left: "41%",
    top: "70%",
    size: 3,
    dur: 16,
    del: 900,
    dx: -26,
    o: 0.45,
    tint: "bg-brand-200",
  },
  {
    left: "55%",
    top: "88%",
    size: 4,
    dur: 14,
    del: 5200,
    dx: 22,
    o: 0.5,
    tint: "bg-white",
  },
  {
    left: "66%",
    top: "66%",
    size: 3,
    dur: 17,
    del: 3000,
    dx: -18,
    o: 0.5,
    tint: "bg-brand-200",
  },
  {
    left: "76%",
    top: "80%",
    size: 5,
    dur: 12.5,
    del: 6200,
    dx: 30,
    o: 0.6,
    tint: "bg-white",
  },
  {
    left: "88%",
    top: "60%",
    size: 4,
    dur: 15,
    del: 1500,
    dx: -24,
    o: 0.5,
    tint: "bg-brand-200",
  },
  {
    left: "94%",
    top: "84%",
    size: 3,
    dur: 13.5,
    del: 7400,
    dx: -16,
    o: 0.45,
    tint: "bg-white",
  },
];

const HERO_TITLE_WORDS = [
  "Pulihkan",
  "Senyum",
  "&",
  "Resiliensi",
  "Jiwa",
  "Anak",
  "Pascabencana",
];

const TREE_SECTIONS = [
  { id: "about", label: "Tentang" }, // hero (#home) sengaja tidak dihitung: batang mulai dari sini
  { id: "statistik-bencana", label: "Statistik bencana" },
  { id: "fase-bencana", label: "Fase bencana" },
  { id: "programs", label: "Modul" },
  { id: "calculator", label: "Simulasi Hope Tree" },
  { id: "game-showcase", label: "Game" },
];

/* ═══ CSS halaman ═══════════════════════════════════════════════════════════ */

const SPLASH_CSS = `
/* Scrollbar "Pohon Harapan" (komponen HopeScrollbar).
   >= 1024px : batang vertikal di tepi kanan; scrollbar native disembunyikan.
   <  1024px : batang horizontal di bawah layar (HP & tablet); scrollbar bawaan perangkat tetap ada.
   JS hanya mengisi --p (kemajuan 0-1); posisi tiap daun memakai --f (0-1). */
html { scrollbar-gutter: stable; }

.pm-tree { --p: 0; --pm-track: color-mix(in srgb, var(--brand-600) 28%, transparent); --pm-track-ring: rgba(255,255,255,.28);
  --pm-leaf-off: color-mix(in srgb, var(--brand-700) 60%, transparent); --pm-leaf-on: var(--brand-600);
  position: fixed; z-index: 60; right: .5rem; top: 50%; width: 3.25rem; height: min(56svh, 34rem); min-height: 16rem;
  transform: translateY(-50%); opacity: 0; pointer-events: none; transition: opacity 700ms ease 200ms; }
.pm-tree[data-show="true"][data-past="true"] { opacity: 1; }
.pm-tree:not([data-past="true"]) * { pointer-events: none !important; }
.pm-tree::before { display: none; }

.pm-stem { position: absolute; left: 50%; top: 0; bottom: 0; width: 4px; margin-left: -2px; border-radius: 999px;
  background: var(--pm-track); box-shadow: 0 0 0 1px var(--pm-track-ring); }
.pm-fill { position: absolute; left: 50%; top: 0; width: 4px; height: calc(var(--p) * 100%); margin-left: -2px; border-radius: 999px;
  background: linear-gradient(180deg, var(--brand-600), var(--brand-400)); box-shadow: 0 0 10px color-mix(in srgb, var(--brand-400) 65%, transparent); }
.pm-hit  { position: absolute; top: -12px; bottom: -12px; left: 50%; width: 1.75rem; margin-left: -.875rem;
  pointer-events: auto; cursor: grab; touch-action: none; }
.pm-hit:active { cursor: grabbing; }

.pm-tip { position: absolute; left: 50%; top: calc(var(--p) * 100%); width: 1.625rem; height: 1.625rem; margin: -.8125rem 0 0 -.8125rem;
  display: flex; align-items: center; justify-content: center; border-radius: 999px; pointer-events: none;
  background: #fff; color: var(--brand-600); border: 2px solid var(--brand-600); box-shadow: 0 2px 10px rgba(0,0,0,.25);
  transition: transform 450ms cubic-bezier(.34,1.56,.64,1), background-color 300ms; }
.pm-tip[data-bloom="true"] { transform: scale(1.45); background: var(--brand-400); color: var(--brand-900); }

.pm-node { position: absolute; left: 0; right: 0; top: calc(var(--f) * 100%); height: 0; pointer-events: none; }
.pm-leafbtn { position: absolute; top: 0; width: 1.5rem; height: 1.5rem; margin-top: -.75rem; padding: 0; border: 0; background: none;
  color: var(--pm-leaf-off); pointer-events: auto; cursor: pointer; }
.pm-r { left: 50%; margin-left: 2px; }
.pm-l { right: 50%; margin-right: 2px; }
.pm-leaf { display: flex; align-items: center; width: 100%; height: 100%; opacity: .7; transform: scale(.5); transform-origin: 12% 88%;
  transition: transform 600ms cubic-bezier(.34,1.56,.64,1), opacity 300ms; }
.pm-leaf svg { width: 1.375rem; height: 1.375rem; }
.pm-l .pm-leaf { justify-content: flex-end; transform-origin: 88% 88%; }
.pm-l .pm-leaf svg { transform: scaleX(-1); }
.pm-leafbtn[data-on="true"] { color: var(--pm-leaf-on); }
.pm-leafbtn[data-on="true"] .pm-leaf { opacity: 1; transform: scale(1); }
.pm-leafbtn[data-on="true"] svg { fill: color-mix(in srgb, var(--brand-400) 35%, transparent); filter: drop-shadow(0 0 4px color-mix(in srgb, var(--brand-400) 55%, transparent)); }
.pm-leafbtn:hover .pm-leaf { transform: scale(1.18); }
.pm-leafbtn:focus-visible { outline: 2px solid var(--brand-600); outline-offset: 2px; border-radius: 6px; }

.pm-label { position: absolute; top: 0; right: calc(100% + .625rem); transform: translate(6px, -50%); opacity: 0; white-space: nowrap;
  font-size: .875rem; font-weight: 500; line-height: 1; color: #fff; background: color-mix(in srgb, var(--brand-800) 92%, transparent);
  padding: .45rem .75rem; border-radius: 999px; box-shadow: 0 4px 14px rgba(0,0,0,.25); pointer-events: none;
  transition: opacity 200ms, transform 200ms; }
.pm-node:hover .pm-label, .pm-node:focus-within .pm-label { opacity: 1; transform: translate(0, -50%); }

@media (min-width: 1024px) {
  html { scrollbar-width: none; }
  html::-webkit-scrollbar { display: none; }
}

/* HP & tablet: batang horizontal di bawah layar, di dalam kapsul gelap agar terbaca di atas konten apa pun */
@media (max-width: 1023px) {
  .pm-tree { --pm-track: rgba(255,255,255,.28); --pm-track-ring: transparent; --pm-leaf-off: rgba(255,255,255,.55); --pm-leaf-on: var(--brand-300);
    left: 50%; right: auto; top: auto; bottom: calc(env(safe-area-inset-bottom, 0px) + .75rem);
    width: min(78vw, 24rem); height: 3.25rem; min-height: 0; transform: translateX(-50%); }
  .pm-tree::before { display: block; content: ""; position: absolute; inset: 0 -1.25rem; z-index: -1; border-radius: 999px; pointer-events: none;
    background: color-mix(in srgb, var(--brand-800) 80%, transparent); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    box-shadow: 0 6px 20px rgba(0,0,0,.28), 0 0 0 1px rgba(255,255,255,.12); }

  .pm-stem { left: 0; right: 0; top: 50%; bottom: auto; width: auto; height: 4px; margin: -2px 0 0; }
  .pm-fill { left: 0; top: 50%; width: calc(var(--p) * 100%); height: 4px; margin: -2px 0 0; background: linear-gradient(90deg, var(--brand-600), var(--brand-400)); }
  .pm-hit  { left: -12px; right: -12px; top: 50%; bottom: auto; width: auto; height: 2.5rem; margin: -1.25rem 0 0; }
  .pm-tip  { top: 50%; left: calc(var(--p) * 100%); }

  .pm-node { top: 0; bottom: 0; left: calc(var(--f) * 100%); right: auto; width: 0; height: auto; }
  .pm-leafbtn { margin-top: 0; }
  .pm-r { left: 0; right: auto; top: auto; bottom: 50%; margin: 0 0 2px -2px; }
  .pm-l { left: 0; right: auto; top: 50%; bottom: auto; margin: 2px 0 0 -2px; }
  .pm-r .pm-leaf { justify-content: flex-start; align-items: flex-end; transform-origin: 12% 88%; }
  .pm-l .pm-leaf { justify-content: flex-start; align-items: flex-start; transform-origin: 12% 12%; }
  .pm-l .pm-leaf svg { transform: scaleY(-1); }
  .pm-label { display: none; }
}

/* Mobile (< 768px): sembunyikan HopeScrollbar bawah agar tidak bertabrakan dengan Mobile Bottom Nav */
@media (max-width: 767px) {
  .pm-tree { display: none; }
}

@keyframes pm-rise   { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
@keyframes pm-zoom   { from { transform: scale(1.12); } to { transform: scale(1); } }
@keyframes pm-fade   { from { opacity: 0; } to { opacity: 1; } }

/* Teks utama dapat dibaca sejak respons HTML pertama. */
#home[data-hero="init"] :is(.pm-enter, .pm-fade) { animation: none; opacity: 1; }
/* Sebelum JavaScript siap (reload): tampilkan isi apa adanya, jangan kotak kosong */
.pm-flow:not([data-show]) :is(.pm-flow-head > *, .pm-step, .pm-mod, .pm-game-in, .pm-sim-in, .pm-sim-card, .pm-pop, .pm-badge, .pm-seg-fill) {
  opacity: 1 !important; transform: none !important; filter: none !important; transition: none !important;
}
@media (scripting: none) {
  .pm-flow :is(.pm-flow-head > *, .pm-step, .pm-mod, .pm-game-in, .pm-sim-in, .pm-sim-card, .pm-pop) {
    opacity: 1 !important; transform: none !important; filter: none !important;
  }
}
.pm-enter   { opacity: 0; }
.pm-enter[data-play="true"] { animation: pm-rise 900ms cubic-bezier(.22,1,.36,1) forwards; animation-delay: var(--d, 0ms); }

.pm-hero-bg { transform: scale(1.12); }
.pm-hero-bg[data-play="true"] {
  animation: pm-zoom 2000ms cubic-bezier(.22,1,.36,1) forwards;
}

.pm-fade  { opacity: 0; }
.pm-fade[data-play="true"] { animation: pm-fade 1200ms ease-out forwards; animation-delay: var(--d, 0ms); }

@keyframes pm-particle {
  0%, 100% { transform: translate(0, 0); opacity: 0; }
  20%, 80% { opacity: var(--o, .45); }
  50% { transform: translate(var(--dx, 12px), -28px); }
}
.pm-particle { opacity: 0; box-shadow: 0 0 10px 2px rgba(255,255,255,.2); }
.pm-particle[data-play="true"] { animation: pm-particle var(--dur, 10s) ease-in-out var(--d, 0ms) infinite; }

/* Konten hero mengecil mengikuti tinggi layar agar selalu muat dalam satu layar.
   Kelas Tailwind di elemen tetap jadi nilai cadangan bila svh tidak didukung. */
.pm-hero-content { padding-top: calc(clamp(1rem, 5svh, 6rem) + 4.5rem + env(safe-area-inset-top, 0px)); padding-bottom: clamp(3rem, 9svh, 7rem); }
.pm-hero-title   { font-size: clamp(1.75rem, min(7vw, 7.5svh), 3.75rem); }
.pm-hero-text    { font-size: clamp(.9rem, 2.2svh, 1.125rem); margin-top: clamp(.75rem, 2.6svh, 1.5rem); }
.pm-hero-actions { margin-top: clamp(1.5rem, 6svh, 3rem); }
.pm-hero-stats   { margin-top: clamp(2rem, 9svh, 5rem); padding-top: clamp(1rem, 4svh, 2rem); }
/* Jarak antar section seragam: dengan padding atas-bawah yang sama (--pm-gap), dan tinggi minimal penuh layar laptop (>= 1024px). */
.pm-page { --pm-gap: clamp(3.5rem, 9svh, 6rem); box-sizing: border-box; display: flex; align-items: center; padding-top: var(--pm-gap) !important; padding-bottom: var(--pm-gap) !important; }
@media (min-width: 1024px) {
  .pm-page { min-height: 100svh; }
}
.pm-page > * { width: 100%; }
.pm-cta { padding-block: 2rem; }
@media (min-width: 1024px) {
  .pm-page { padding-top: 6.5rem !important; padding-bottom: 1rem !important; } /* ruang navbar melayang */
}
@media (min-width: 1024px) {
  .pm-end { min-height: 100svh; display: flex; flex-direction: column; }
  /* padding atas memberi ruang untuk navbar melayang */
  .pm-cta { flex: 1; display: flex; align-items: center; padding: 6rem 0 1.5rem; }
  .pm-cta > * { width: 100%; }
  .pm-end .pm-hz { padding: 2rem 3.5rem; }
  .pm-end .pm-foot .pb-12 { padding-bottom: 2rem; }
}
@media (min-width: 1024px) and (max-width: 1359px) {
  .pm-cta { padding-inline: 2.5rem; }
}
/* Batang Pohon Harapan (>= 1024px) menempel di tepi kanan layar. Pada 1024-1359px margin wadah (max-w-7xl) lebih sempit dari batang,
   jadi section dan footer diberi ruang kiri-kanan agar konten dan tombol tidak tertimpa. */
@media (min-width: 1024px) and (max-width: 1359px) {
  .pm-page, .pm-foot { padding-left: 2.5rem; padding-right: 2.5rem; }
}
@media (max-height: 700px) {
  .pm-hero-actions a { padding-top: .5rem; padding-bottom: .5rem; }
}

/* ── Alur 3 langkah: masuk/keluar (dua arah, mengikuti viewport) + idle (hanya saat terlihat) ── */
.pm-flow-head > * { opacity: 0; transform: translateY(18px);
  transition: opacity 450ms ease, transform 450ms ease, background-color 300ms, color 300ms; }
.pm-flow[data-show="true"] .pm-flow-head > * { opacity: 1; transform: none;
  transition: opacity 400ms cubic-bezier(.22,1,.36,1), transform 400ms cubic-bezier(.22,1,.36,1), background-color 300ms, color 300ms; }
.pm-flow[data-show="true"] .pm-flow-head > :nth-child(2) { transition-delay: 50ms; }
.pm-flow[data-show="true"] .pm-flow-head > :nth-child(3) { transition-delay: 100ms; }

.pm-step { opacity: 0; transform: translateY(28px) scale(.96); filter: blur(6px);
  transition: opacity 450ms ease, transform 450ms ease, filter 450ms ease; }
.pm-flow[data-show="true"] .pm-step { opacity: 1; transform: none; filter: none;
  transition: opacity 450ms cubic-bezier(.22,1,.36,1) calc(var(--d,0ms) * .5), transform 450ms cubic-bezier(.22,1,.36,1) calc(var(--d,0ms) * .5), filter 450ms cubic-bezier(.22,1,.36,1) calc(var(--d,0ms) * .5); }

.pm-badge { transform: scale(0); transition: transform 450ms ease; }
.pm-flow[data-show="true"] .pm-badge { transform: scale(1); transition: transform 350ms cubic-bezier(.34,1.56,.64,1) calc(var(--d,0ms) * .5 + 100ms); }

.pm-seg { position: absolute; overflow: hidden; border-radius: 999px; background: #e2e8f0; pointer-events: none; left: 15px; width: 2px; top: 2.25rem; bottom: -1.75rem; }
.pm-seg-fill { position: absolute; inset: 0; background: linear-gradient(180deg, var(--brand-600), var(--brand-400)); transform: scaleY(0); transform-origin: top; transition: transform 170ms ease; }
.pm-flow[data-show="true"] .pm-seg-fill { transform: scaleY(1); transition: transform 450ms cubic-bezier(.65,0,.35,1) calc(var(--d,0ms) * .5 + 250ms); }

/* Titik cahaya yang berjalan di konektor antar fase (animasi idle). Muncul setelah garis terisi. */
.pm-seg-dot { position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: linear-gradient(180deg, transparent, rgba(255,255,255,.9), transparent) 0 -50% / 100% 30% no-repeat;
  transition: opacity 600ms ease calc(var(--d,0ms) * .5 + 800ms); }
.pm-flow[data-show="true"] .pm-seg-dot { opacity: 1; }

@media (min-width: 768px) {
  .pm-seg { left: 2.25rem; right: -1.25rem; top: -1px; bottom: auto; width: auto; height: 2px; }
  .pm-seg-fill { background: linear-gradient(90deg, var(--brand-600), var(--brand-400)); transform: scaleX(0); transform-origin: left; }
  .pm-flow[data-show="true"] .pm-seg-fill { transform: scaleX(1); }
  .pm-seg-dot { background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent) -50% 0 / 30% 100% no-repeat; }
}

/* Animasi idle section selain hero (Tentang, Fase bencana, Modul, Simulator, Game).
   Gerak pelan dan berulang; hanya jalan saat section tampil (play-state di bawah) dan mati saat prefers-reduced-motion.
   Memakai properti translate/rotate/scale yang terpisah dari transform, supaya tidak bentrok dengan hover dan efek 3D.
   Jeda awal diacak lewat --d / --i milik tiap item, jadi kartu tidak bergerak serempak. */
@keyframes pm-halo        { 0% { transform: scale(1); opacity: .45; } 65%, 100% { transform: scale(1.55); opacity: 0; } }
@keyframes pm-ico-bob     { 0%, 100% { translate: 0 0; } 50% { translate: 0 -2px; } }
@keyframes pm-ghost-soft  { 0%, 100% { opacity: .55; translate: 0 0; } 50% { opacity: 1; translate: 0 3px; } }
@keyframes pm-travel-x    { from { background-position: -50% 0; } 60%, to { background-position: 150% 0; } }
@keyframes pm-travel-y    { from { background-position: 0 -50%; } 60%, to { background-position: 0 150%; } }
@keyframes pm-g-sway      { 0%, 100% { rotate: -4deg; } 50% { rotate: 4deg; } }
@keyframes pm-g-drift     { 0%, 100% { translate: -1.5px 0; } 50% { translate: 1.5px 0; } }
@keyframes pm-g-tremor    { 0%, 62%, 100% { translate: 0 0; } 66% { translate: -1px 0; } 70% { translate: 1px 0; } 74% { translate: -1px 0; } 78% { translate: 1px 0; } 82% { translate: 0 0; } }
@keyframes pm-g-seek      { 0%, 100% { rotate: -12deg; } 50% { rotate: 12deg; } }
@keyframes pm-g-breathe   { 0%, 100% { scale: 1; } 50% { scale: 1.08; } }

/* Ikon di dalam kotak: melayang tipis */
.pm-ico { animation: pm-ico-bob 5s ease-in-out infinite; animation-delay: calc(var(--d, 0ms) * -2); }

/* Tentang PERMATA: palet Stitch (default Aceh) & adaptasi budaya Kalimantan + pola geometris sudut halus */
#about {
  --about-bg: #F7FAF8;
  --about-surface: #FFFFFF;
  --about-fg: #181C1C;
  --about-muted: #3E4947;
  --about-border: #BDC9C6;
  --about-primary: #005C55;
  --about-badge-bg: #C5E6E1;
  --about-card-shadow: 0 1px 2px rgba(24, 28, 28, 0.05);
  --about-card-shadow-hover: 0 14px 28px -14px rgba(0, 92, 85, 0.22);
}
[data-culture="kalimantan"] #about {
  --about-bg: var(--canvas);
  --about-surface: #FFFFFF;
  --about-fg: #1F1A17;
  --about-muted: #4A423C;
  --about-border: #D9CBB5;
  --about-primary: var(--brand-600);
  --about-badge-bg: var(--brand-100);
  --about-card-shadow: 0 1px 2px rgba(31, 26, 23, 0.05);
  --about-card-shadow-hover: 0 14px 28px -14px rgba(166, 43, 31, 0.22);
}
#about::before,
#about::after {
  content: "";
  position: absolute;
  width: 50%;
  height: 24rem;
  pointer-events: none;
  opacity: 0.8;
  background-image: url("/images/about-pattern.webp");
  background-size: 420px auto;
  background-repeat: repeat;
  mix-blend-mode: multiply;
  z-index: 0;
}
#about::before {
  top: 0;
  right: 0;
  -webkit-mask-image: radial-gradient(ellipse at top right, black 25%, transparent 72%);
  mask-image: radial-gradient(ellipse at top right, black 25%, transparent 72%);
}
#about::after {
  bottom: 0;
  left: 0;
  -webkit-mask-image: radial-gradient(ellipse at bottom left, black 25%, transparent 72%);
  mask-image: radial-gradient(ellipse at bottom left, black 25%, transparent 72%);
}

/* Fase bencana: cincin di lencana nomor, titik cahaya di konektor, angka latar bernapas */
.pm-badge::after { content: ""; position: absolute; inset: 0; border-radius: 999px; pointer-events: none; opacity: 0;
  border: 2px solid color-mix(in srgb, var(--brand-600) 50%, transparent); animation: pm-halo 4.2s ease-out infinite; animation-delay: calc(var(--d, 0ms) * -3); }
.pm-seg-dot { animation: pm-travel-y 4.6s ease-in-out infinite; animation-delay: calc(var(--d, 0ms) * -2); }
@media (min-width: 768px) { .pm-seg-dot { animation-name: pm-travel-x; } }
.pm-ghost { animation: pm-ghost-soft 8s ease-in-out infinite; animation-delay: calc(var(--d, 0ms) * -3); }



/* Game siaga bencana: gerak ikon mengikuti maknanya */
.pm-gico { animation: pm-ico-bob 5s ease-in-out infinite; animation-delay: calc(var(--i, 0) * -1.1s); }
[data-g="backpack"] .pm-gico { transform-origin: 50% 12%; animation-name: pm-g-sway; animation-duration: 4.6s; }
[data-g="wind"] .pm-gico     { animation-name: pm-g-drift; animation-duration: 4s; }
[data-g="landmark"] .pm-gico { animation-name: pm-g-tremor; animation-duration: 6s; }
[data-g="users"] .pm-gico    { animation-name: pm-g-breathe; animation-duration: 5s; }

/* Idle hanya jalan saat section tampil */

/* Idle hanya jalan saat section tampil */
.pm-flow :is(.pm-ico, .pm-gico, .pm-ghost, .pm-seg-dot, .pm-hz-l),
.pm-flow :is(.pm-tile, .pm-badge)::after { animation-play-state: paused; }
.pm-flow[data-show="true"] :is(.pm-ico, .pm-gico, .pm-ghost, .pm-seg-dot, .pm-hz-l),
.pm-flow[data-show="true"] :is(.pm-tile, .pm-badge)::after { animation-play-state: running; }

/* Hero: keluar saat scroll naik dan masuk saat scroll turun. */
@keyframes pm-out      { from { opacity: 1; transform: none; filter: none; } to { opacity: 0; transform: translateY(-26px); filter: blur(4px); } }
@keyframes pm-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes pm-bg-in    { from { transform: scale(1.14); opacity: .35; } to { transform: scale(1); opacity: 1; } }
@keyframes pm-bg-out   { from { transform: scale(1.03); opacity: 1; } to { transform: scale(1.14); opacity: .35; } }
#home[data-hero="out"] .pm-enter[data-play="true"] { animation: pm-out 700ms cubic-bezier(.4,0,1,1) calc(var(--d,0ms) * .04) forwards; }
#home[data-hero="out"] .pm-fade[data-play="true"]  { animation: pm-fade-out 600ms ease-in forwards; }
#home[data-hero="out"] .pm-hero-bg[data-play="true"] { animation: pm-bg-out 900ms ease-in forwards; }
#home[data-hero="back"] .pm-enter[data-play="true"] { animation: pm-rise 900ms cubic-bezier(.22,1,.36,1) forwards; animation-delay: calc(var(--d,0ms) * .25); }
#home[data-hero="back"] .pm-fade[data-play="true"] { animation: pm-fade 1200ms ease-out forwards; animation-delay: calc(var(--d,0ms) * .25); }
#home[data-hero="back"] .pm-hero-bg[data-play="true"] {
  animation: pm-bg-in 1200ms cubic-bezier(.22,1,.36,1) forwards; }

/* Ganti lokasi: layar hitam memudar masuk, isinya muncul pelan bergantian, lalu keduanya memudar keluar.
   Hanya opacity/transform, jadi berjalan di compositor dan tidak patah-patah. */
@keyframes pm-loc-in  { from { opacity: 0; } to { opacity: 1; } }
@keyframes pm-loc-out { to { opacity: 0; } }
@keyframes pm-loc-item-in { from { opacity: 0; transform: translateY(10px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes pm-loc-breathe { 0%, 100% { scale: 1; opacity: .65; } 50% { scale: 1.12; opacity: 1; } }
.pm-loc { position: fixed; inset: 0; z-index: 100; will-change: opacity; touch-action: none; overscroll-behavior: contain; display: flex; align-items: center; justify-content: center; color: #fff;
  background: #000; }
.pm-loc[data-phase="cover"]  { animation: pm-loc-in var(--pm-loc-in, 500ms) cubic-bezier(.4,0,.2,1) both; }
.pm-loc[data-phase="reveal"] { animation: pm-loc-out var(--pm-loc-out, 700ms) cubic-bezier(.4,0,.2,1) forwards; pointer-events: none; }
.pm-loc-stack { display: flex; flex-direction: column; align-items: center; gap: .85rem; padding: 1.5rem; text-align: center; }
.pm-loc-logo { position: relative; display: flex; align-items: center; justify-content: center; width: 7rem; height: 7rem; }
.pm-loc-logo img { position: relative; width: 4.5rem; height: 4.5rem; object-fit: contain; filter: brightness(0) invert(1); }
.pm-loc-ring { position: absolute; inset: 0; border-radius: 999px; border: 1px solid rgba(255,255,255,.35); background: rgba(255,255,255,.04);
  animation: pm-loc-breathe 3.4s ease-in-out infinite; }
.pm-loc-brand { font-size: clamp(1.5rem, 4vw, 2rem); font-weight: 800; letter-spacing: .18em; padding-left: .18em; line-height: 1; }
.pm-loc-place { display: inline-flex; align-items: center; gap: .4rem; font-size: 1rem; font-weight: 500; color: rgba(255,255,255,.78); }
.pm-loc[data-phase="cover"] .pm-loc-item { animation: pm-loc-item-in 600ms cubic-bezier(.22,1,.36,1) both; animation-delay: calc(var(--i, 0) * 100ms + 250ms); }
/* Saat layar terbuka, isinya memudar lebih dulu (sedikit terangkat) supaya tidak tertinggal di atas hero */
@keyframes pm-loc-item-out { to { opacity: 0; transform: translateY(-8px); } }
.pm-loc[data-phase="reveal"] .pm-loc-item { animation: pm-loc-item-out 300ms cubic-bezier(.4,0,1,1) both; animation-delay: calc(var(--i, 0) * 40ms); }

/* Simulator Hope Tree: masuk/keluar, hitung naik, idle (hanya saat terlihat) */
.pm-sim-in { opacity: 0; transform: translateY(20px); transition: opacity 450ms ease, transform 450ms ease; }
.pm-flow[data-show="true"] .pm-sim-in { opacity: 1; transform: none;
  transition: opacity 450ms cubic-bezier(.22,1,.36,1) calc(var(--i,0) * 70ms), transform 450ms cubic-bezier(.22,1,.36,1) calc(var(--i,0) * 70ms); }
.pm-sim-card { opacity: 0; transform: translateX(28px) scale(.97); transition: opacity 450ms ease, transform 450ms ease; }
.pm-flow[data-show="true"] .pm-sim-card { opacity: 1; transform: none;
  transition: opacity 500ms cubic-bezier(.22,1,.36,1) 120ms, transform 500ms cubic-bezier(.34,1.2,.64,1) 120ms; }



.pm-swap-text { animation: pm-swap-text 350ms ease-out both; }
@keyframes pm-swap-text { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

/* Game siaga bencana: masuk/keluar bertahap + idle bertema per ikon */
.pm-game-in { opacity: 0; transform: translateY(26px) scale(.96); transition: opacity 450ms ease, transform 450ms ease; }
.pm-flow[data-show="true"] .pm-game-in { opacity: 1; transform: none;
  transition: opacity 450ms cubic-bezier(.22,1,.36,1) calc(var(--i,0) * 80ms + 100ms), transform 450ms cubic-bezier(.34,1.3,.64,1) calc(var(--i,0) * 80ms + 100ms); }



/* Modul pendampingan: tiap kartu dipantau sendiri (penting di HP yang menumpuk vertikal) */
.pm-mod { opacity: 0; transform: translateY(32px) scale(.95); transition: opacity 450ms ease, transform 450ms ease; }
.pm-flow[data-show="true"] .pm-mod { opacity: 1; transform: none;
  transition: opacity 420ms cubic-bezier(.22,1,.36,1) calc(var(--d,0ms) * .5), transform 420ms cubic-bezier(.34,1.3,.64,1) calc(var(--d,0ms) * .5); }

/* Alat praktis: kartu ringkas (judul + penjelasan singkat), klik untuk detail.
   < 1024px: akordeon (panel dibuka lewat grid-template-rows 0fr -> 1fr).
   >= 1024px: tiap sel (.pm-tool-cell) absolut dengan posisi dari --tl/--tt/--tw/--th yang dianimasikan (lihat toolRect di TSX).
   --dly (per sel) mengatur urutan berangkat; isi kartu mengikutinya. Tiga bentuk: ringkas, terbuka (lebar di atas), mini (data-mini).
   Supaya mulus: ukuran ikon/padding/font TIDAK dianimasikan di desktop (menghindari teks reflow tiap frame), panel detail berlebar tetap
   dan hanya "terbuka" oleh clip yang melebar, dan konten fade/naik berurutan setelah kartu hampir sampai. */
.pm-tools { --pm-move: cubic-bezier(.55,0,.1,1); --pm-out: cubic-bezier(.16,1,.3,1); }
.pm-tool-head { gap: .75rem; padding: .75rem; }
.pm-tool-icon { width: 2.5rem; height: 2.5rem; }
.pm-tool-title { font-size: 1rem; }
.pm-tool-tag { max-height: 3rem; }
.pm-tool-panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 480ms cubic-bezier(.22,1,.36,1); }
.pm-tool[data-open="true"] .pm-tool-panel { grid-template-rows: 1fr; }
.pm-tool-clip { min-height: 0; overflow: hidden; }
.pm-tool-body { padding: .25rem 1rem 1rem 1rem; opacity: 0; transform: translateY(-8px); transition: opacity 160ms ease, transform 160ms ease; }
@media (min-width: 480px) {
  .pm-tool-body { padding: .25rem .75rem .75rem 4rem; }
}
.pm-tool[data-open="true"] .pm-tool-body { opacity: 1; transform: none; transition: opacity 360ms ease 120ms, transform 480ms cubic-bezier(.22,1,.36,1) 80ms; }
@media (min-width: 1024px) {
  .pm-tool-cell { position: absolute; z-index: var(--z, 1); left: var(--tl); top: var(--tt); width: var(--tw); height: var(--th);
    transition: left 760ms var(--pm-move) var(--dly, 0ms), top 760ms var(--pm-move) var(--dly, 0ms), width 760ms var(--pm-move) var(--dly, 0ms), height 760ms var(--pm-move) var(--dly, 0ms); }
  .pm-tool { height: 100%; transition: box-shadow 600ms ease; }
  .pm-tool-head { height: 100%; padding: .875rem; gap: .625rem; }
  .pm-tool-icon { width: 2.25rem; height: 2.25rem; transition: transform 600ms var(--pm-out), scale 600ms var(--pm-out); }
  .pm-tool-text { padding-right: 2.25rem; transition: padding 400ms var(--pm-out) var(--dly, 0ms); }
  .pm-tool-title { font-size: .9375rem; }
  .pm-tool-tag { transition: max-height 500ms var(--pm-out) var(--dly, 0ms), opacity 260ms ease calc(var(--dly, 0ms) + 260ms), margin 500ms var(--pm-out) var(--dly, 0ms); }
  .pm-tool-plus { position: absolute; right: 1rem; top: 1rem; transition: opacity 300ms ease var(--dly, 0ms), transform 600ms var(--pm-out), rotate 600ms var(--pm-out), background-color 500ms, color 500ms, border-color 500ms; }
  /* Mini: baris kartu kecil di bawah kartu yang dibuka. Penjelasan & penanda memudar lebih dulu, lalu ruangnya menutup. */
  .pm-tool[data-mini="true"] .pm-tool-text { padding-right: 0; }
  .pm-tool[data-mini="true"] .pm-tool-tag { max-height: 0; opacity: 0; margin-top: 0; transition: max-height 500ms var(--pm-out) var(--dly, 0ms), opacity 160ms ease, margin 500ms var(--pm-out) var(--dly, 0ms); }
  .pm-tool[data-mini="true"] .pm-tool-plus { opacity: 0; pointer-events: none; transition: opacity 160ms ease, transform 600ms var(--pm-out), rotate 600ms var(--pm-out); }
  /* Terbuka: panel detail di kanan header (tidak menutupi tombol +). Lebar responsif agar tidak terpotong di 1024px. */
  .pm-tool-panel { display: block; position: absolute; top: 0; bottom: 0; left: clamp(16.5rem, 25vw, 23rem); right: 3.5rem; transition: none; }
  .pm-tool-clip { height: 100%; overflow: hidden; }
  .pm-tool-body { width: 100%; max-width: 40rem; height: 100%; padding: 1.25rem 1rem 1.25rem 1.5rem; border-left: 1px solid #f1f5f9; display: flex; flex-direction: column; justify-content: center; opacity: 0; transform: none; transition: opacity 120ms ease; }
  .pm-tool[data-open="true"] .pm-tool-body { opacity: 1; transform: none; transition: opacity 500ms ease calc(var(--dly, 0ms) + 400ms); }
  .pm-tool-body > * { opacity: 0; transform: translateY(10px); transition: opacity 120ms ease, transform 120ms ease; }
  .pm-tool[data-open="true"] .pm-tool-body > * { opacity: 1; transform: none;
    transition: opacity 520ms ease calc(var(--dly, 0ms) + var(--bd, 0ms)), transform 720ms var(--pm-out) calc(var(--dly, 0ms) + var(--bd, 0ms)); }
  .pm-tool-body > :nth-child(1) { --bd: 440ms; }
  .pm-tool-body > :nth-child(2) { --bd: 520ms; }
}
@media (prefers-reduced-motion: reduce) { .pm-tool-cell, .pm-tool, .pm-tool-icon, .pm-tool-text, .pm-tool-tag, .pm-tool-plus, .pm-tool-panel, .pm-tool-body, .pm-tool-body > * { transition: none !important; } }



/* Tombol landing: tampilan biasa + glow tipis yang berputar di tepi.
   Glow ada di .pm-gl-in (bukan di <a>) supaya link meregang kartu (after:absolute) tetap memakai kartu sebagai acuan.
   Sudut berputar lewat @property --pm-ang; browser lama tanpa @property hanya menampilkan glow diam. */
@property --pm-ang { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes pm-spin { to { --pm-ang: 360deg; } }
.pm-gl { --gl-c: var(--brand-500); --gl-bg: var(--color-brand-900, #0f2d21); --gl-bg-h: var(--color-brand-950, #0a1f16); --gl-fg: #fff;
  display: inline-flex; vertical-align: middle; border-radius: 999px; text-decoration: none; }
.pm-gl-light { --gl-c: var(--brand-300); --gl-bg: #fff; --gl-bg-h: var(--color-brand-50, #ecf7f1); --gl-fg: var(--color-brand-900, #0f2d21); }
.pm-gl-in { position: relative; isolation: isolate; display: flex; flex: 1; border-radius: 999px; }
.pm-gl-in::before, .pm-gl-in::after { content: ""; position: absolute; z-index: -1; border-radius: inherit; pointer-events: none;
  background: conic-gradient(from var(--pm-ang), transparent 0 55%, var(--gl-c) 86%, transparent 100%);
  animation: pm-spin 3.8s linear infinite; }
.pm-gl-in::before { inset: -3px; filter: blur(7px); opacity: .45; }
.pm-gl-in::after  { inset: -1.5px; opacity: .9; }
.pm-gl-face { display: flex; flex: 1; align-items: center; justify-content: center; gap: .5rem; border-radius: 999px; padding: .75rem 1.5rem;
  background: var(--gl-bg); color: var(--gl-fg); transition: background-color 250ms ease; }
.pm-gl-lg { padding: 1rem 2rem; }
.pm-gl:hover .pm-gl-face, .pm-gl:focus-visible .pm-gl-face { background: var(--gl-bg-h); }
.pm-gl-ico { transition: transform 250ms ease; }
.pm-gl:hover .pm-gl-ico { transform: translateX(2px); }

/* Varian ghost: awalnya tombol outline (sekunder), saat hover/fokus berubah jadi tombol putih dengan glow & pola ornamen (primer) */

.pm-gl-ghost { --gl-c: var(--brand-300); --gl-bg: transparent; --gl-bg-h: #fff; --gl-fg: #fff; }

.pm-gl-ghost:hover, .pm-gl-ghost:focus-visible { --gl-fg: var(--color-brand-900, #0f2d21); }

.pm-gl-ghost .pm-gl-face { box-shadow: inset 0 0 0 1px rgba(255,255,255,.5);

  transition: background-color 300ms ease-out, color 300ms ease-out, box-shadow 300ms ease-out; }

.pm-gl-ghost:hover .pm-gl-face, .pm-gl-ghost:focus-visible .pm-gl-face { box-shadow: inset 0 0 0 1px rgba(255,255,255,0); }

.pm-gl-ghost .pm-gl-in::before, .pm-gl-ghost .pm-gl-in::after { opacity: 0; transition: opacity 300ms ease-out; }

.pm-gl-ghost:hover .pm-gl-in::before, .pm-gl-ghost:focus-visible .pm-gl-in::before { opacity: .45; }

.pm-gl-ghost:hover .pm-gl-in::after,  .pm-gl-ghost:focus-visible .pm-gl-in::after  { opacity: .9; }

.pm-gl-ghost .pm-gl-face::before { opacity: 0; }

.pm-gl-ghost:hover .pm-gl-face::before, .pm-gl-ghost:focus-visible .pm-gl-face::before { opacity: calc(.12 * var(--orn-a, 0)); }

@media (prefers-reduced-motion: reduce) {

  .pm-gl-ghost .pm-gl-face, .pm-gl-ghost .pm-gl-in::before, .pm-gl-ghost .pm-gl-in::after { transition: none; }

  .pm-gl-ghost:hover .pm-gl-in::before, .pm-gl-ghost:hover .pm-gl-in::after,

  .pm-gl-ghost:focus-visible .pm-gl-in::before, .pm-gl-ghost:focus-visible .pm-gl-in::after { opacity: 0; }

}

/* Tombol panah (gaya Uiverse "Learn More"): lingkaran berisi panah melebar memenuhi tombol saat hover.
   Posisi relatif ada di .pm-ab-in (bukan .pm-ab) agar link meregang kartu (after:absolute) tetap memakai kartu sebagai acuan. */
.pm-ab { --ab-fill: var(--color-brand-900, #0f2d21); --ab-text: var(--color-brand-900, #0f2d21); --ab-text-hover: #fff; --ab-arrow: #fff;
  display: inline-flex; max-width: 100%; vertical-align: middle; border-radius: 999px; text-decoration: none; }
.pm-ab-light { --ab-fill: #fff; --ab-text: #fff; --ab-text-hover: var(--color-brand-900, #0f2d21); --ab-arrow: var(--color-brand-900, #0f2d21); }
.pm-ab-in { position: relative; display: flex; flex: 1; max-width: 100%; align-items: center; justify-content: center; min-height: 3rem; padding: 0 1.25rem 0 3.5rem;
  color: var(--ab-text); white-space: nowrap; transition: color 450ms cubic-bezier(.65,0,.076,1); }
@media (max-width: 400px) {
  .pm-ab-in { white-space: normal; text-align: left; padding: .5rem 1rem .5rem 3.5rem; line-height: 1.3; }
}
.pm-ab-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 3rem; border-radius: 999px; background: var(--ab-fill);
  transition: width 450ms cubic-bezier(.65,0,.076,1); }
.pm-ab-arrow { position: absolute; top: 0; bottom: 0; left: .625rem; margin: auto 0; width: 1.125rem; height: .125rem; background: none;
  transition: transform 450ms cubic-bezier(.65,0,.076,1), background-color 450ms cubic-bezier(.65,0,.076,1); }
.pm-ab-arrow::before { content: ""; position: absolute; top: -.29rem; right: .0625rem; width: .625rem; height: .625rem;
  border-top: .125rem solid var(--ab-arrow); border-right: .125rem solid var(--ab-arrow); transform: rotate(45deg); }
.pm-ab-text { position: relative; z-index: 1; }
.pm-ab:hover .pm-ab-fill, .pm-ab:focus-visible .pm-ab-fill { width: 100%; }
.pm-ab:hover .pm-ab-arrow, .pm-ab:focus-visible .pm-ab-arrow { background: var(--ab-arrow); transform: translateX(1rem); }
.pm-ab:hover .pm-ab-in, .pm-ab:focus-visible .pm-ab-in { color: var(--ab-text-hover); }


/* Kartu CTA: latar aura "Horizon" (pola beda dari Smokeveil). Statis, tanpa JS.
   Dua cahaya elips di sudut berlawanan (kiri-bawah dan kanan-atas) + kipas cahaya konik dari kanan-bawah, lalu grain.
   Dasar tetap bg-brand-900 dan kartu isolate, supaya screen berpadu dengan dasar hijau gelap, bukan dengan halaman putih. */
.pm-hz-stage { position: absolute; inset: 0; pointer-events: none; }
.pm-hz-l { position: absolute; inset: -10%; pointer-events: none; will-change: transform; }
.pm-hz-1 { background: radial-gradient(55% 90% at 12% 105%, color-mix(in srgb, var(--brand-400) 40%, transparent) 0%, color-mix(in srgb, var(--brand-600) 22%, transparent) 45%, transparent 80%);
  mix-blend-mode: screen; filter: blur(40px);
  transform: translate3d(calc((var(--mx, .5) - .5) * 120px), calc((var(--my, .5) - .5) * 30px), 0); }
.pm-hz-2 { background: radial-gradient(38% 70% at 94% -8%, color-mix(in srgb, var(--brand-400) 34%, transparent) 0%, color-mix(in srgb, var(--brand-600) 16%, transparent) 50%, transparent 82%);
  mix-blend-mode: screen; filter: blur(44px);
  transform: translate3d(calc((var(--mx, .5) - .5) * -90px), calc((var(--my, .5) - .5) * -36px), 0); }
.pm-hz-3 { background: conic-gradient(from 215deg at 80% 125%, transparent 0deg, color-mix(in srgb, var(--brand-300) 28%, transparent) 22deg, transparent 48deg);
  mix-blend-mode: screen; filter: blur(50px);
  transform: translate3d(calc((var(--mx, .5) - .5) * -60px), calc((var(--my, .5) - .5) * 24px), 0); }
.pm-hz-spot { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: screen; opacity: 0; transition: opacity 400ms ease;
  background: radial-gradient(circle 260px at calc(var(--mx, .5) * 100%) calc(var(--my, .5) * 100%), color-mix(in srgb, var(--brand-300) 14%, transparent), transparent 70%); }
.pm-hz:hover .pm-hz-spot { opacity: 1; }
.pm-hz-grain { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: overlay; opacity: .85; }

/* Animasi kartu CTA. In/out: data-show dari useInView (pm-flow) + pm-sim-in / pm-pop.
   Idle: loop pelan lewat properti translate/scale/rotate terpisah (tidak bentrok dengan transform paralaks mouse),
   dan hanya jalan saat section tampil (play-state di bawah). */
.pm-pop { opacity: 0; transform: translateY(28px) scale(.965); transition: opacity 450ms ease, transform 450ms ease; }
.pm-flow[data-show="true"] .pm-pop { opacity: 1; transform: none;
  transition: opacity 700ms cubic-bezier(.22,1,.36,1), transform 800ms cubic-bezier(.22,1,.36,1); }

@keyframes pm-drift-h1 { 0%, 100% { translate: 0 0; scale: 1; } 50% { translate: 5% -3%; scale: 1.1; } }
@keyframes pm-drift-h2 { 0%, 100% { translate: 0 0; scale: 1; } 50% { translate: -4% 3%; scale: 1.12; } }
@keyframes pm-fan { 0%, 100% { rotate: -3deg; } 50% { rotate: 4deg; } }

.pm-hz-1 { animation: pm-drift-h1 17s ease-in-out infinite; }
.pm-hz-2 { animation: pm-drift-h2 21s ease-in-out infinite; }
.pm-hz-3 { transform-origin: 80% 125%; animation: pm-fan 13s ease-in-out infinite; }

/* Idle hanya jalan saat section tampil */

/* Ornamen budaya (Aceh: bungong jeumpa, Kalimantan: pilin & manik Dayak) sebagai tekstur tipis di permukaan kecil.
   SVG dipakai sebagai mask, warnanya mengikuti currentColor / variabel tombol, jadi satu file cukup untuk semua varian.
   --orn-tile dan --orn-a diisi dari LandingPage sesuai tema daerah; --orn-a = 0 (tema tanpa ornamen) membuat semua lapisan ini tak terlihat. */

/* Kotak ikon (Tentang & Fase bencana): satu kuntum di tengah kotak, bagian tengahnya dikosongkan agar ikon tetap bersih */
.pm-tile { isolation: isolate; }
.pm-tile::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none;
  background: currentColor; opacity: calc(.22 * var(--orn-a, 0) * var(--orn-tile-k, 1)); transition: opacity 300ms ease;
  -webkit-mask-image: var(--orn-tile, none), radial-gradient(circle, transparent var(--orn-hole-in, 7px), #000 var(--orn-hole-out, 13px));
          mask-image: var(--orn-tile, none), radial-gradient(circle, transparent var(--orn-hole-in, 7px), #000 var(--orn-hole-out, 13px));
  -webkit-mask-size: var(--orn-tile-size, 240px 240px), 100% 100%;
          mask-size: var(--orn-tile-size, 240px 240px), 100% 100%;
  -webkit-mask-position: var(--orn-tile-pos, -9px -9px), center;
          mask-position: var(--orn-tile-pos, -9px -9px), center;
  -webkit-mask-repeat: repeat, no-repeat;
          mask-repeat: repeat, no-repeat;
  -webkit-mask-composite: source-in;
          mask-composite: intersect;
}
.group:hover .pm-tile::before { opacity: calc(.3 * var(--orn-a, 0) * var(--orn-tile-k, 1)); }

/* Tombol utama: pil glow (.pm-gl-face), pil footer (.pm-orn), dan lingkaran panah (.pm-ab-fill) */
.pm-gl-face, .pm-orn { position: relative; isolation: isolate; overflow: hidden; }
.pm-ab-fill { isolation: isolate; overflow: hidden; }
.pm-gl-face::before, .pm-orn::before, .pm-ab-fill::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none;
  background: currentColor; opacity: calc(.12 * var(--orn-a, 0)); transition: opacity 300ms ease;
  -webkit-mask: var(--orn-tile, none) 0 0 / 160px 160px repeat;
          mask: var(--orn-tile, none) 0 0 / 160px 160px repeat;
}
/* Lingkaran panah: warna fill-nya sama dengan warna teks tombol, jadi pola memakai warna panah agar kelihatan */
.pm-ab-fill::before { background: var(--ab-arrow); }
/* Tombol pil (.pm-gl-face, .pm-orn) memakai --orn-pill bila tema menyediakannya (mis. pita manik Kalimantan); selain itu tetap --orn-tile */
.pm-gl-face::before, .pm-orn::before {
  -webkit-mask: var(--orn-pill, var(--orn-tile, none)) 0 0 / var(--orn-pill-size, 160px 160px) var(--orn-pill-repeat, repeat);
          mask: var(--orn-pill, var(--orn-tile, none)) 0 0 / var(--orn-pill-size, 160px 160px) var(--orn-pill-repeat, repeat);
}

@media (prefers-reduced-motion: reduce) {
  .pm-enter   { animation: none !important; opacity: 1; }
  #home[data-hero] .pm-enter, #home[data-hero] .pm-fade, #home[data-hero] .pm-hero-bg { animation: none !important; opacity: 1; }
  .pm-hero-bg { animation: none !important; transform: none; }
  .pm-loc, .pm-loc-item, .pm-loc-ring { animation: none !important; }
  .pm-fade { animation: none !important; opacity: 1; }
  .pm-tip, .pm-leaf, .pm-label { transition: none; }
  .pm-particle { animation: none !important; opacity: 0; }
  .pm-step, .pm-flow-head > * { opacity: 1 !important; transform: none !important; filter: none !important; transition: none !important; }
  .pm-badge, .pm-seg-fill { transform: none !important; transition: none !important; }
  .pm-badge::after, .pm-seg-dot, .pm-tile, .pm-ico, .pm-ghost { animation: none !important; }
  .pm-mod { opacity: 1 !important; transform: none !important; transition: none !important; }
  .pm-game-in { opacity: 1 !important; transform: none !important; transition: none !important; }
  .pm-gico { animation: none !important; }
  .pm-sim-in, .pm-sim-card { opacity: 1 !important; transform: none !important; transition: none !important; }
  .pm-swap-text { animation: none !important; }
  .pm-hz-l { transform: none !important; }
  .pm-hz-spot { display: none; }
  .pm-pop { opacity: 1 !important; transform: none !important; transition: none !important; }
  .pm-hz-l { animation: none !important; }
  .pm-ab-in, .pm-ab-fill, .pm-ab-arrow { transition: none !important; }
  .pm-gl-in::before, .pm-gl-in::after { animation: none !important; opacity: 0; }
  .pm-gl-face, .pm-gl-ico { transition: none !important; }
  .pm-gl:hover .pm-gl-ico { transform: none; }
  .pm-tile::before, .pm-gl-face::before, .pm-orn::before, .pm-ab-fill::before { transition: none !important; }
}
`;

/* ═══ HopeScrollbar ═══════════════════════════════════════════════════════════ */

/* ── Scrollbar "Pohon Harapan" ──────────────────────────────────────────
   Batang (vertikal di desktop, horizontal di bawah layar pada HP & tablet) tumbuh mengikuti scroll; tiap bagian halaman punya daun yang
   mekar saat dilewati. Bisa diseret, dan daunnya bisa diklik untuk loncat ke bagian itu.
   Posisi daun dibagi rata; kemajuan di antara dua daun mengikuti jarak scroll nyata. */
function HopeScrollbar({ visible }: { visible: boolean }) {
  const n = TREE_SECTIONS.length;
  const trackRef = useRef<HTMLElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const anchors = useRef<number[]>([]); // posisi scroll tiap bagian + akhir halaman (n + 1 nilai)
  const dragging = useRef(false);
  const reachedRef = useRef(1);
  const [reached, setReached] = useState(1); // jumlah daun yang sudah mekar

  useEffect(() => {
    let raf = 0;

    const measure = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const A: number[] = [];
      TREE_SECTIONS.forEach((sec, i) => {
        const el = document.getElementById(sec.id);
        const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
        const clamped = Math.min(Math.max(top, 0), maxScroll);
        A.push(i === 0 ? clamped : Math.max(clamped, A[i - 1] + 1));
      });
      A.push(Math.max(maxScroll, A[n - 1] + 1));
      anchors.current = A;
    };

    const update = () => {
      raf = 0;
      const A = anchors.current;
      if (A.length < n + 1) return;
      const y = window.scrollY;
      let k = 0;
      while (k < n - 1 && y >= A[k + 1]) k++;
      const local = Math.min(1, Math.max(0, (y - A[k]) / (A[k + 1] - A[k])));
      const p = Math.min(1, (k + local) / n);

      trackRef.current?.style.setProperty("--p", String(p));
      // Batang baru muncul setelah hero terlewati (progres tetap 0 selama di hero)
      if (trackRef.current) trackRef.current.dataset.past = String(y >= A[0] * 0.6);
      if (tipRef.current) tipRef.current.dataset.bloom = String(p > 0.995);
      const r = Math.min(n, Math.floor(p * n + 1e-6) + 1);
      if (r !== reachedRef.current) {
        reachedRef.current = r;
        setReached(r);
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      update();
    };

    remeasure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    const ro = new ResizeObserver(remeasure); // tinggi halaman berubah (font, gambar, hero pas layar)
    ro.observe(document.body);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", remeasure);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [n]);

  const scrollToPointer = (clientX: number, clientY: number) => {
    const track = trackRef.current;
    const A = anchors.current;
    if (!track || A.length < n + 1) return;
    const rect = track.getBoundingClientRect();
    // >= 1024px batang vertikal, di bawahnya horizontal
    const vertical = window.matchMedia("(min-width: 1024px)").matches;
    const raw = vertical
      ? (clientY - rect.top) / rect.height
      : (clientX - rect.left) / rect.width;
    const p = Math.min(1, Math.max(0, raw));
    const pos = p * n;
    const k = Math.min(n - 1, Math.floor(pos));
    const y = A[k] + (pos - k) * (A[k + 1] - A[k]);
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  };

  return (
    <nav
      ref={trackRef}
      className="pm-tree"
      data-show={visible}
      aria-label="Navigasi bagian halaman"
    >
      <div className="pm-stem" aria-hidden="true" />
      <div className="pm-fill" aria-hidden="true" />
      <div
        className="pm-hit"
        aria-hidden="true"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrollToPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) scrollToPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      />

      {TREE_SECTIONS.map((sec, i) => (
        <div
          key={sec.id}
          className="pm-node"
          style={{ "--f": i / n } as React.CSSProperties}
        >
          <button
            type="button"
            className={`pm-leafbtn ${i % 2 ? "pm-l" : "pm-r"}`}
            data-on={i < reached}
            aria-label={`Ke bagian ${sec.label}`}
            onClick={() =>
              window.scrollTo({
                top: anchors.current[i] ?? 0,
                behavior: "smooth",
              })
            }
          >
            <span className="pm-leaf">
              <Icon name="leaf" className="w-6 h-6" strokeWidth={1.8} />
            </span>
          </button>
          <span className="pm-label" aria-hidden="true">
            {sec.label}
          </span>
        </div>
      ))}

      <div ref={tipRef} className="pm-tip" aria-hidden="true">
        <Icon name="sprout" className="w-3.5 h-3.5" strokeWidth={2.2} />
      </div>
    </nav>
  );
}

/* ═══ Statistik bencana (donat) ═══════════════════════════════════════════════════════════ */

/* Angka statistik yang naik halus saat section tampil. Nilai akhir disediakan untuk pembaca layar. */
function StatNumber({
  value,
  kind,
  active,
}: {
  value: number;
  kind: "plain" | "juta";
  active: boolean;
}) {
  const v = useCountUp(value, active, 1200);
  const fmt = (n: number) =>
    kind === "juta"
      ? `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} juta`
      : n.toLocaleString("id-ID");
  return (
    <>
      <span aria-hidden="true">{fmt(v)}</span>
      <span className="sr-only">{fmt(value)}</span>
    </>
  );
}

type PieKey = DisasterTypeKey | "lain";

const PIE_META: { key: PieKey; icon: IconName; label: string; short: string; color: string }[] = [
  { key: "banjir", icon: "droplets", label: "Banjir", short: "Banjir", color: "var(--brand-700)" },
  { key: "cuaca", icon: "wind", label: "Cuaca ekstrem", short: "Cuaca ekstrem", color: "var(--brand-500)" },
  { key: "karhutla", icon: "flame", label: "Kebakaran hutan & lahan", short: "Karhutla", color: "#f59e0b" },
  { key: "longsor", icon: "mountain", label: "Tanah longsor", short: "Tanah longsor", color: "#475569" },
  { key: "kekeringan", icon: "sun", label: "Kekeringan", short: "Kekeringan", color: "#fcd34d" },
  { key: "geologi", icon: "activity", label: "Gempa bumi, erupsi & tsunami", short: "Geologi", color: "#94a3b8" },
  { key: "gelombang", icon: "waves", label: "Gelombang pasang & abrasi", short: "Gelombang pasang", color: "var(--brand-300)" },
  { key: "lain", icon: "compass", label: "Jenis bencana lain", short: "Jenis lain", color: "#cbd5e1" },
];

const DONUT = { c: 130, r0: 76, r1: 118, pop: 9 };

function donutArc(r0: number, r1: number, a0: number, a1: number) {
  const { c } = DONUT;
  const pt = (r: number, a: number) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${pt(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)} Z`;
}

/* Diagram donat kejadian per jenis bencana.
   - Masuk: irisan menyapu searah jarum jam (satu nilai "reveal" menskalakan seluruh sudut).
   - Ganti lokasi: ukuran tiap irisan bergeser mulus ke proporsi baru.
   - Interaktif: hover/fokus/ketuk irisan atau baris legenda menonjolkan irisan dan mengisi pusat donat;
     klik/ketuk/Enter mengunci pilihan. Hover mouse saja yang memakai pointerType "mouse", sentuhan memakai ketuk. */
function DisasterDonut({ data, show }: { data: DisasterDataset; show: boolean }) {
  const [allLegend, setAllLegend] = useState(false);
  const known = DISASTER_TYPE_META.reduce((s, t) => s + data.types[t.key], 0);
  const remainder = Math.max(0, data.total - known);
  const counts = [...DISASTER_TYPE_META.map((t) => data.types[t.key]), remainder];
  const sumAll = Math.max(1, counts.reduce((a, b) => a + b, 0));

  const [hover, setHover] = useState<number | null>(null);
  const [lock, setLock] = useState<number | null>(null);
  const picked = hover ?? lock;
  const focus = picked !== null && counts[picked] > 0 ? picked : null;

  const [reveal] = useSmooth([show ? 1 : 0], 1300);
  const frac = useSmooth(counts.map((c) => c / sumAll), 800);
  const emph = useSmooth(counts.map((_, i) => (i === focus ? 1 : 0)), 240);
  const totalShown = useCountUp(sumAll, show, 1300);

  const fsum = frac.reduce((a, b) => a + b, 0) || 1;
  const sweep = Math.min(0.9999, Math.max(0, reveal)) * Math.PI * 2;
  const maxE = Math.max(0, ...emph);
  const slices = PIE_META.map((m, i) => {
    const preceding = frac.slice(0, i).reduce((sum, value) => sum + value, 0);
    const a0 = -Math.PI / 2 + (preceding / fsum) * sweep;
    const a1 = a0 + (frac[i] / fsum) * sweep;
    return { ...m, i, a0, a1, e: emph[i] ?? 0 };
  });

  const enter = (i: number) => (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") setHover(i);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") setHover(null);
  };
  const toggle = (i: number) => setLock((l) => (l === i ? null : i));
  const fmt = (n: number) => n.toLocaleString("id-ID");
  const f = focus !== null ? PIE_META[focus] : null;

  return (
    <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <div className="relative mx-auto aspect-square w-full max-w-[14.5rem] sm:max-w-[17rem]">
        <svg
          viewBox="0 0 260 260"
          className="h-full w-full overflow-visible"
          role="group"
          aria-label="Diagram lingkaran kejadian per jenis bencana"
        >
          <circle
            cx={DONUT.c}
            cy={DONUT.c}
            r={(DONUT.r0 + DONUT.r1) / 2}
            fill="none"
            strokeWidth={DONUT.r1 - DONUT.r0}
            style={{ stroke: "#f1f5f9" }}
          />
          {slices.map((s) => {
            if (counts[s.i] === 0 || s.a1 - s.a0 < 0.0005) return null;
            return (
              <path
                key={s.key}
                d={donutArc(DONUT.r0, DONUT.r1 + DONUT.pop * s.e, s.a0, s.a1)}
                tabIndex={0}
                role="button"
                aria-pressed={lock === s.i}
                aria-label={`${s.label}: ${fmt(counts[s.i])} kejadian, ${sharePct(counts[s.i], sumAll)}%`}
                className="cursor-pointer outline-none"
                style={{
                  fill: s.color,
                  stroke: "#fff",
                  strokeWidth: 2,
                  strokeLinejoin: "round",
                  opacity: 1 - 0.62 * maxE * (1 - s.e),
                }}
                onPointerEnter={enter(s.i)}
                onPointerLeave={leave}
                onFocus={() => setHover(s.i)}
                onBlur={() => setHover(null)}
                onClick={() => toggle(s.i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(s.i);
                  }
                }}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div key={f ? f.key : "total"} className="pm-swap-text max-w-[8.5rem] text-center">
            {f ? (
              <>
                <Icon name={f.icon} className="mx-auto h-5 w-5 text-brand-700" />
                <p className="mt-1 text-xs font-medium text-slate-600">{f.short}</p>
                <p className="text-2xl font-semibold tabular-nums text-brand-900">
                  {fmt(counts[focus as number])}
                </p>
                <p className="text-xs text-slate-500">
                  {sharePct(counts[focus as number], sumAll)}% dari total
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">Total kejadian</p>
                <p className="text-3xl font-semibold tabular-nums text-brand-900">
                  {fmt(totalShown)}
                </p>
                <p className="text-xs text-slate-500">sepanjang 2025</p>
              </>
            )}
          </div>
        </div>
      </div>

      <ul className="space-y-1">
        {PIE_META.map((m, i) => {
          if (m.key === "lain" && remainder === 0) return null;
          const active = focus === i;
          return (
            <li key={m.key} className={!allLegend && i >= 3 ? "hidden sm:list-item" : undefined}>
              <button
                type="button"
                aria-pressed={lock === i}
                onPointerEnter={enter(i)}
                onPointerLeave={leave}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => toggle(i)}
                className={`flex w-full min-h-11 items-center gap-2.5 sm:gap-3 rounded-xl border px-2.5 sm:px-3 py-2 text-left text-xs sm:text-sm transition-colors duration-200 ${focusRing} ${active ? "border-brand-300 bg-brand-50" : "border-transparent hover:bg-slate-50"
                  } ${counts[i] === 0 ? "opacity-50" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ background: m.color, transform: `scale(${1 + 0.4 * (emph[i] ?? 0)})` }}
                />
                <span className="min-w-0 flex-1 font-medium text-slate-900 leading-snug">{m.label}</span>
                <span className="shrink-0 tabular-nums text-slate-500">
                  <strong className="font-semibold text-slate-900">{fmt(counts[i])}</strong>{" "}
                  ({sharePct(counts[i], sumAll)}%)
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" aria-expanded={allLegend} onClick={() => setAllLegend((v) => !v)}
        className={`sm:hidden inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-brand-800 underline underline-offset-4 ${focusRing}`}>
        {allLegend ? "Tampilkan lebih sedikit" : "Lihat semua jenis bencana"}
      </button>
    </div>
  );
}

/* ═══ Kartu alat (Modul) ═══════════════════════════════════════════════════════════ */

function ModuleItem({
  d,
  className = "",
  style,
  children,
}: {
  d: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [ref, show] = useInView<HTMLLIElement>();
  return (
    <li ref={ref} data-show={show} className={`pm-flow ${className}`} style={{ ...delay(d), ...style }}>
      <div className="pm-mod h-full">{children}</div>
    </li>
  );
}

/* Alat praktis, desktop (>= lg): tiap kartu diposisikan absolut lewat variabel CSS (--tl/--tt/--tw/--th) yang dihitung di sini,
   lalu left/top/width/height-nya dianimasikan (lihat .pm-tool-cell di SPLASH_CSS). Posisi memakai calc() berbasis lebar wadah (100%),
   jadi tanpa pengukuran JS dan tetap responsif.
   - Semua tertutup: grid 3x2 kartu ringkas.
   - Ada yang dibuka: kartu itu menjadi kartu lebar di atas (tinggi TOOL_OPEN_H), sisanya (urutan tetap) menjadi satu baris kartu mini di bawahnya.
   Wadah <ul> memesan tinggi TOOL_OPEN_H + gap + TOOL_MINI_H supaya tinggi section tidak berubah. Atur angka di sini (satuan rem). */
const TOOL_COLS = 3;
const TOOL_TILE_H = 7.5;
const TOOL_OPEN_H = 12;
const TOOL_MINI_H = 5.75; // cukup untuk judul 3 baris di lebar ~1024px
const TOOL_GAP = 1;
// Tinggi pesanan wadah = TOOL_OPEN_H + TOOL_GAP + TOOL_MINI_H = 18.75rem (sinkron dengan lg:h-[18.75rem] pada <ul>)

function toolRect(i: number, open: number | null, last: number | null, total: number): React.CSSProperties {
  // Koreografi: saat membuka, kartu mini berangkat lebih dulu (agak berurutan) lalu kartu lebar menyusul membesar;
  // saat menutup, kartu yang ditutup menyusut lebih dulu lalu yang lain naik ke grid. Mencegah kartu saling tabrak.
  const v = (l: string, t: string, w: string, h: string, dly: number, z: number) =>
    ({ "--tl": l, "--tt": t, "--tw": w, "--th": h, "--dly": `${dly}ms`, "--z": z }) as React.CSSProperties;
  if (open === null) {
    const c = i % TOOL_COLS;
    const r = Math.floor(i / TOOL_COLS);
    const w = `((100% - ${(TOOL_COLS - 1) * TOOL_GAP}rem) / ${TOOL_COLS})`;
    const lead = i === last;
    return v(
      `calc(${w} * ${c} + ${c * TOOL_GAP}rem)`,
      `${r * (TOOL_TILE_H + TOOL_GAP)}rem`,
      `calc${w}`,
      `${TOOL_TILE_H}rem`,
      lead ? 0 : 120 + i * 25,
      lead ? 3 : 1,
    );
  }
  if (i === open) return v("0px", "0rem", "100%", `${TOOL_OPEN_H}rem`, 110, 3);
  const n = total - 1;
  const k = i < open ? i : i - 1;
  const w = `((100% - ${(n - 1) * TOOL_GAP}rem) / ${n})`;
  return v(
    `calc(${w} * ${k} + ${k * TOOL_GAP}rem)`,
    `${TOOL_OPEN_H + TOOL_GAP}rem`,
    `calc${w}`,
    `${TOOL_MINI_H}rem`,
    k * 28,
    1,
  );
}

/* Kartu alat ringkas = ikon + judul + penjelasan singkat. Klik untuk detail (deskripsi lengkap + catatan).
   < lg: akordeon. >= lg: tiga bentuk (ringkas / lebar terbuka / mini) yang bertukar mulus. Gaya & animasi: .pm-tool* di SPLASH_CSS. */
function ToolCard({
  m,
  open,
  mini,
  onToggle,
}: {
  m: (typeof MODULES)[number];
  open: boolean;
  mini: boolean;
  onToggle: () => void;
}) {
  const uid = React.useId();
  const panelId = `${uid}-panel`;
  const titleId = `${uid}-title`;
  const panelRef = useRef<HTMLDivElement>(null);

  // Panel tertutup tidak boleh bisa difokus (Tab) maupun dibaca pembaca layar
  useEffect(() => {
    const el = panelRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) el.inert = !open;
  }, [open]);

  return (
    <div
      data-open={open}
      data-mini={mini}
      className="pm-tool group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_8px_24px_-14px_rgba(15,45,33,0.28)] ring-1 ring-slate-900/5 hover:shadow-[0_14px_32px_-16px_rgba(15,45,33,0.34)] data-[open=true]:shadow-[0_24px_52px_-18px_rgba(15,45,33,0.4)] data-[open=true]:ring-2 data-[open=true]:ring-brand-300 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-brand-600"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="pm-tool-head relative flex w-full cursor-pointer items-center text-left focus:outline-none"
      >
        <span
          aria-hidden="true"
          className={`pm-tool-icon flex shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-data-[open=true]:scale-110 ${m.iconBoxClass}`}
        >
          <Icon name={m.icon} className="h-5 w-5" strokeWidth={1.9} />
        </span>

        <span className="pm-tool-text min-w-0 flex-1">
          <span
            id={titleId}
            className="pm-tool-title block font-semibold leading-snug tracking-tight text-slate-900"
          >
            {m.title}
          </span>
          <span className="pm-tool-tag mt-0.5 line-clamp-2 block text-sm leading-snug text-slate-500">
            {m.tag}
          </span>
        </span>

        {/* Penanda buka/tutup: + berputar jadi × */}
        <span
          aria-hidden="true"
          className="pm-tool-plus flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-[transform,background-color,color,border-color] duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:border-brand-300 group-hover:text-brand-700 group-data-[open=true]:rotate-45 group-data-[open=true]:border-brand-600 group-data-[open=true]:bg-brand-600 group-data-[open=true]:text-white"
        >
          <Icon name="plus" className="h-4 w-4" strokeWidth={2.2} />
        </span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-labelledby={titleId}
        className="pm-tool-panel"
      >
        <div className="pm-tool-clip">
          <div className="pm-tool-body">
            <p className="text-sm leading-relaxed text-slate-600 lg:text-[0.9375rem]">{m.desc}</p>
            <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <Icon
                name="check"
                className="h-4 w-4 shrink-0 text-brand-600"
                strokeWidth={2.5}
              />
              {m.note}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ Transisi ganti lokasi ═══════════════════════════════════════════════════════════ */

// Urutan transisi ganti lokasi (ms): layar transisi menutup -> tema diganti di baliknya -> layar terbuka.
// Ubah angka di sini untuk mengatur kecepatan; durasi animasi di CSS ikut lewat variabel --pm-loc-in dan --pm-loc-out.
type SwapPhase = "idle" | "cover" | "reveal";
const SWAP_COVER_IN_MS = 500; // layar memudar masuk sampai hitam penuh
const SWAP_COVER_MIN_MS = 1400; // lama minimum layar tampil, dihitung sejak mulai menutup
const SWAP_REVEAL_MS = 700; // layar memudar keluar
const SWAP_VARS = {
  "--pm-loc-in": `${SWAP_COVER_IN_MS}ms`,
  "--pm-loc-out": `${SWAP_REVEAL_MS}ms`,
} as React.CSSProperties;

// Layar transisi ganti lokasi: logo, tulisan PERMATA, lalu nama lokasi. Dirender lewat portal agar menutup seluruh layar.
function LocationTransition({
  phase,
  label,
}: {
  phase: "cover" | "reveal";
  label: string;
}) {
  return createPortal(
    <div
      className="pm-loc"
      data-phase={phase}
      role="status"
      aria-live="polite"
      style={SWAP_VARS}
    >
      <div className="pm-loc-stack">
        <div className="pm-loc-item pm-loc-logo" style={idx(0)}>
          <span className="pm-loc-ring" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/permata.png" alt="" width={72} height={72} />
        </div>
        <p className="pm-loc-item pm-loc-brand" style={idx(1)}>
          PERMATA
        </p>
        <p className="pm-loc-item pm-loc-place" style={idx(2)}>
          <Icon name="pin" className="w-4 h-4" />
          <span>{label}</span>
        </p>
      </div>
    </div>,
    document.body,
  );
}

/* ═══ Halaman ═══════════════════════════════════════════════════════════ */

// Gambar hero per tema daerah. Kunci harus sama dengan nilai `culture` di CultureContext.
// Daerah yang belum terdaftar otomatis memakai tema Aceh.
// `label` = nama lokasi yang tampil di layar transisi saat ganti lokasi.
function heroAssets(...images: StaticImageData[]) {
  const { src, width, height } = images[images.length - 1];
  const srcSet = images.map((image) => image.src + " " + image.width + "w").join(", ");
  return { src, width, height, srcSet, sizes: "100vw" };
}

const HERO_THEMES: Record<string, {
  image: ReturnType<typeof heroAssets>;
  alt: string;
  label: string;
}> = {
  aceh: {
    image: heroAssets(acehSmall, acehMedium, acehLarge),
    alt: "Anak-anak Aceh merangkul di zona rekonstruksi pascabencana",
    label: "Aceh",
  },
  kalimantan: {
    image: heroAssets(kalimantanSmall, kalimantanLarge),
    alt: "Hutan hujan tropis Kalimantan berkabut dan asri",
    label: "Kalimantan",
  },
};

// Daerah yang belum terdaftar di HERO_THEMES memakai nama dari nilai `culture`.
const locationLabel = (key: string) =>
  HERO_THEMES[key]?.label ?? key.charAt(0).toUpperCase() + key.slice(1);

export default function LandingPage() {
  const { culture } = useCulture();
  useFullPageScroll();
  useFitSections();
  const cultureKey = String(culture);

  // Ganti lokasi: layar transisi menutup -> tema diganti di baliknya -> layar terbuka.
  const [shownCulture, setShownCulture] = useState(cultureKey);
  const [swapPhase, setSwapPhase] = useState<SwapPhase>("idle");
  const [heroReset, setHeroReset] = useState(false); // true selama layar menutup penuh: hero di baliknya di-reset
  const [heroPhase, setHeroPhase] = useState<"init" | "out" | "back">("init");
  const shownRef = useRef(cultureKey);
  const phaseRef = useRef<SwapPhase>("idle");
  const isFirstMountRef = useRef(true);
  const heroTheme = HERO_THEMES[shownCulture] ?? HERO_THEMES.aceh;
  // Ornamen dekoratif per tema daerah. Kunci sama dengan HERO_THEMES / `culture`.
  // Daerah yang belum terdaftar otomatis tanpa ornamen; tambahkan entri di sini bila motifnya sudah ada.
  // tile      = pola kotak berulang (kotak ikon + lingkaran panah + tombol bila `pill` kosong).
  // tileSize  = ukuran satu tile di kotak ikon (default 240px). tilePos = posisi tile di kotak ikon (default "-9px -9px").
  // pill      = pola khusus tombol pil (opsional); pillSize/pillRepeat mengatur skala & pengulangannya.
  const orn = getCultureConfig(shownCulture).ornaments;

  useEffect(() => {
    // Pada initial render / refresh halaman, sinkronkan shownRef tanpa memicu animasi transisi ganti lokasi
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      shownRef.current = cultureKey;
      setShownCulture(cultureKey);
      return;
    }
    const timers: number[] = [];
    let cancelled = false;
    const later = (fn: () => void, ms: number) =>
      void timers.push(window.setTimeout(fn, ms));
    const go = (p: SwapPhase) => {
      phaseRef.current = p;
      setSwapPhase(p);
    };
    const toTop = () =>
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); // abaikan scroll-behavior: smooth
    const reveal = () => {
      go("reveal");
      setHeroReset(false); // hero masuk lagi bersamaan dengan layar yang terbuka
      later(() => go("idle"), SWAP_REVEAL_MS);
    };
    const cleanup = () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };

    // Kembali ke lokasi yang sedang tampil (A -> B -> A sebelum sempat diganti): buka layar lagi
    if (cultureKey === shownRef.current) {
      if (phaseRef.current !== "idle") reveal();
      return cleanup;
    }

    const swap = () => {
      shownRef.current = cultureKey;
      setShownCulture(cultureKey);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      swap();
      return cleanup;
    }

    // Layar terbuka setelah durasi minimum lewat DAN gambar tema baru sudah siap (dimuat + di-decode)
    let imgReady = false;
    let minDone = false;
    const tryReveal = () => {
      if (cancelled || !imgReady || !minDone) return;
      if (window.scrollY > 0) toTop(); // halaman sempat bergeser selagi tertutup
      reveal();
    };
    const img = new Image();
    const theme = HERO_THEMES[cultureKey] ?? HERO_THEMES.aceh;
    img.sizes = theme.image.sizes;
    img.srcset = theme.image.srcSet;
    img.src = theme.image.src;
    const ready = () => {
      imgReady = true;
      tryReveal();
    };
    img.decode().then(ready, ready);

    const cover = () => {
      go("cover");
      later(() => {
        // Layar sudah menutup penuh: ganti tema, reset hero, kembali ke atas
        swap();
        setHeroReset(true);
        setHeroPhase("init"); // masuk dengan jeda penuh, sama seperti pertama kali tampil
        toTop();
      }, SWAP_COVER_IN_MS + 100);
      later(() => {
        minDone = true;
        tryReveal();
      }, SWAP_COVER_MIN_MS);
    };
    // Layar masih terbuka: tunggu selesai dulu agar tidak terpotong mendadak
    if (phaseRef.current === "reveal") later(cover, SWAP_REVEAL_MS);
    else cover();
    return cleanup;
  }, [cultureKey]);
  const [aboutRef, aboutShow] = useInView<HTMLDivElement>();
  const [statRef, statShow] = useInView<HTMLDivElement>();
  const [statLoc, setStatLoc] = useState<string>("indonesia");
  const statLocIdx = Math.max(
    0,
    DISASTER_LOCATIONS.findIndex((l) => l.key === statLoc),
  );
  const statLocation = DISASTER_LOCATIONS[statLocIdx];
  const statData = DISASTER_DATA[statLocation.key] ?? null;
  const [flowRef, flowShow] = useInView<HTMLDivElement>();
  const [modHeadRef, modHeadShow] = useInView<HTMLDivElement>();

  // Alat praktis: satu kartu terbuka pada satu waktu (null = semua ringkas). Escape menutup; di desktop klik di luar grid juga menutup.
  const [openTool, setOpenTool] = useState<number | null>(null);
  const [lastTool, setLastTool] = useState<number | null>(null); // kartu yang terakhir di-toggle (untuk urutan animasi saat menutup)
  const toolsRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (openTool === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenTool(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      if (!toolsRef.current?.contains(e.target as Node)) setOpenTool(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [openTool]);
  const [ctaInRef, ctaShow] = useInView<HTMLDivElement>();
  const [footRef, footShow] = useInView<HTMLElement>();

  const heroRef = useRef<HTMLElement>(null);
  const play = !heroReset;

  // Hero keluar saat hampir tidak terlihat (di-reset di luar layar), lalu masuk lagi
  // dari awal setiap kali kembali terlihat, baik dari scroll naik maupun turun/anchor.
  // Dua ambang (hysteresis) mencegah status bolak-balik di sekitar batas.
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    let initialized = false;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!initialized) {
          initialized = true; // callback pertama hanya melaporkan kondisi awal
          return;
        }
        const ratio = entry.intersectionRatio;
        if (ratio < 0.15) {
          setHeroPhase("out");
        } else if (ratio >= 0.35) {
          setHeroPhase((current) => (current === "out" ? "back" : current));
        }
      },
      { threshold: [0, 0.15, 0.35] },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Hero setinggi minimal satu layar: tinggi viewport dikurangi apa pun yang ada di atas hero (mis. navbar).
  // Memakai minHeight agar konten tidak terpotong di layar HP pendek (320px/360px).
  useEffect(() => {
    const fit = () => {
      const el = heroRef.current;
      if (!el) return;
      const top = Math.round(el.getBoundingClientRect().top + window.scrollY);
      el.style.minHeight = `calc(100vh - ${top}px)`; // fallback browser lama
      el.style.minHeight = `calc(100svh - ${top}px)`; // diabaikan jika svh tidak didukung
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // Simulator Hope Tree: pilihan spesies pohon & pratinjau level
  const [simSpecies, setSimSpecies] = useState<TreeSpecies>("sakura");
  const [simLevel, setSimLevel] = useState<number>(3);

  const [simRef, simShow] = useInView<HTMLDivElement>();
  const [gameRef, gameShow] = useInView<HTMLDivElement>();


  // Mouse-track kartu aura (CTA): isi --mx/--my (0-1) di stage, lihat useAuraPointer
  const ctaRef = useRef<HTMLDivElement>(null);
  useAuraPointer(ctaRef, ".pm-hz-stage");

  const [showEffects, setShowEffects] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px) and (prefers-reduced-motion: no-preference)");
    const update = () => setShowEffects(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <div
      className="w-full bg-white text-slate-800 selection:bg-brand-500 selection:text-white"
      style={
        {
          "--orn-tile": orn ? `url("${orn.tile}")` : "none",
          "--orn-a": orn ? 1 : 0,
          "--orn-tile-size": orn?.tileSize,
          "--orn-tile-pos": orn?.tilePos,
          "--orn-hole-in": orn?.tileHole?.split(" ")[0],
          "--orn-hole-out": orn?.tileHole?.split(" ")[1],
          "--orn-tile-k": orn?.tileBoost,
          "--orn-pill": orn?.pill ? `url("${orn.pill}")` : undefined,
          "--orn-pill-size": orn?.pillSize,
          "--orn-pill-repeat": orn?.pillRepeat,
        } as React.CSSProperties
      }
    >
      <style>{SPLASH_CSS}</style>
      <HopeScrollbar visible />
      <main>

        {/* BEGIN: Hero */}
        <section
          id="home"
          ref={heroRef}
          data-hero={heroPhase}
          className="pm-hero relative min-h-[100svh] flex items-center justify-center overflow-hidden bg-slate-900"
        >
          {/* Background Image */}
          {/* eslint-disable-next-line @next/next/no-img-element -- Pre-encoded WebP variants on Vercel Services. */}
          <img
            className="pm-hero-bg absolute inset-0 h-full w-full object-cover object-center"
            data-play={play}
            alt={heroTheme.alt}
            fetchPriority="high"
            {...heroTheme.image}
          />
          {/* Scrim / Overlay Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/60 to-slate-900/75" />

          {/* Partikel melayang pelan (kunang-kunang) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
          >
            {PARTICLES.map((pt, i) => (
              <span
                key={i}
                className={`pm-particle absolute rounded-full ${pt.tint}`}
                data-play={play}
                style={
                  {
                    left: pt.left,
                    top: pt.top,
                    width: pt.size,
                    height: pt.size,
                    "--dur": `${pt.dur}s`,
                    "--d": `${1800 + pt.del}ms`,
                    "--dx": `${pt.dx}px`,
                    "--o": pt.o,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <div className="pm-hero-content relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center text-white">
            <h1 className="pm-hero-title text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-balance">
              {HERO_TITLE_WORDS.map((w, i) => (
                <React.Fragment key={`${w}-${i}`}>
                  <span
                    className="pm-enter inline-block"
                    data-play={play}
                    style={delay(550 + i * 70)}
                  >
                    {w}
                  </span>{" "}
                </React.Fragment>
              ))}
            </h1>

            <p
              className="pm-enter pm-hero-text mt-4 max-w-none mx-auto text-base sm:text-lg text-white/80 leading-relaxed"
              data-play={play}
              style={delay(1000)}
            >
              Dukungan psikososial pascabencana dan edukasi kesiapsiagaan untuk anak
              dan keluarga, dengan kearifan lokal Aceh dan Kalimantan.
            </p>

            <div
              className="pm-enter pm-hero-actions mx-auto flex w-full max-w-xs flex-col justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap"
              data-play={play}
              style={delay(1150)}
            >
              {[
                { href: "/offline-survival", label: "Panduan Keselamatan Offline" },
                { href: "/tele-screening", label: "Tele-Screening & Triase" },
                { href: "/ai-companion", label: "Sahabat AI Pendamping" },
              ].map((b) => (
                <GlowLink
                  key={b.href}
                  href={b.href}
                  variant="ghost"
                  arrow={false}
                  className="text-sm sm:text-base transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                  {b.label}
                </GlowLink>
              ))}
            </div>

            <ul
              className="pm-fade pm-hero-stats mt-12 pt-8 border-t border-white/20 grid grid-cols-3 gap-2 sm:gap-6"
              data-play={play}
              style={delay(1250)}
            >
              {HERO_STATS.map((st, i) => (
                <li
                  key={st.label}
                  className="pm-enter min-w-0"
                  data-play={play}
                  style={delay(1300 + i * 90)}
                >
                  <p className="flex items-center justify-center gap-1 sm:gap-1.5 text-sm sm:text-lg font-semibold">
                    <Icon name={st.icon} className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate">{st.value}</span>
                  </p>
                  <p className="text-[11px] sm:text-sm text-white/75 leading-snug mt-0.5">{st.label}</p>
                </li>
              ))}
            </ul>
          </div>

        </section>
        {/* END: Hero */}

        {/* Semua section setelah hero: naik menimpa hero seperti halaman baru */}
        <div>
          {/* BEGIN: Tentang */}
          <section
            className="pm-page relative overflow-hidden bg-[var(--about-bg)] border-b border-[var(--about-border)]/40"
            id="about"
            aria-labelledby="ekosistem-heading"
          >
            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
              <div
                ref={aboutRef}
                data-show={aboutShow}
                className="pm-flow grid grid-cols-1 lg:grid-cols-12 items-center gap-8"
              >
                <div className="pm-flow-head lg:col-span-5 flex flex-col gap-6">
                  <div className="flex flex-col gap-4">
                    <h2
                      id="ekosistem-heading"
                      className="font-display text-[28px] leading-[36px] tracking-[-0.5px] sm:text-[36px] sm:leading-[44px] sm:tracking-[-0.75px] font-bold text-[var(--about-fg)] text-balance"
                    >
                      Aplikasi Ekosistem Resiliensi Anak
                    </h2>
                    <Collapse label="Baca selengkapnya" clamp>
                      <p className="text-[14px] leading-[22px] text-[var(--about-muted)] text-pretty">
                        Di daerah rawan bencana, trauma pada anak kerap terlambat
                        ditangani karena keterbatasan psikolog dan minimnya sinyal
                        internet.{" "}
                        <strong className="font-semibold text-[var(--about-fg)]">
                          PERMATA
                        </strong>{" "}
                        hadir sebagai jembatan yang menghubungkan anak, keluarga, guru,
                        dan relawan melalui panduan psikososial yang mudah dipahami,
                        ramah anak, dan tetap berfungsi walau jaringan telekomunikasi
                        terputus.
                      </p>
                    </Collapse>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ABOUT_POINTS.map((p) => (
                      <li key={p} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="w-8 h-8 rounded-full bg-[var(--about-badge-bg)] text-[var(--about-primary)] flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[16px] leading-none select-none">
                            check
                          </span>
                        </span>
                        <span className="text-[13px] leading-[20px] sm:text-[12px] sm:leading-[18px] text-[var(--about-fg)] text-pretty">
                          {p}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                  {AUDIENCES.map((a, i) => (
                    <li
                      key={a.title}
                      className="pm-step"
                      style={delay(200 + i * 150)}
                    >
                      <article className="group relative h-full rounded-[24px] border border-[var(--about-border)] bg-[var(--about-surface)] p-5 sm:p-6 shadow-[var(--about-card-shadow)] flex flex-col gap-4 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[var(--about-primary)] hover:shadow-[var(--about-card-shadow-hover)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                        <span
                          aria-hidden="true"
                          className="w-11 h-11 rounded-full bg-[var(--about-badge-bg)] text-[var(--about-primary)] flex items-center justify-center shrink-0 transition-colors duration-300 group-hover:bg-[var(--about-primary)] group-hover:text-white motion-reduce:transition-none"
                        >
                          <span className="material-symbols-outlined pm-ico text-[20px] leading-none select-none">
                            {a.materialIcon}
                          </span>
                        </span>
                        <div className="flex flex-col gap-1 min-w-0">
                          <h3 className="font-display text-[18px] leading-[26px] tracking-[-0.2px] font-bold text-[var(--about-fg)]">
                            {a.title}
                          </h3>
                          <p className="text-[13px] leading-[20px] sm:text-[12px] sm:leading-[18px] text-[var(--about-muted)] text-pretty">
                            {a.desc}
                          </p>
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          {/* END: Tentang */}

          {/* BEGIN: Statistik bencana */}
          <section
            className="pm-page overflow-x-clip bg-white border-b border-slate-100"
            id="statistik-bencana"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div
                ref={statRef}
                data-show={statShow}
                className="pm-flow grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
              >
                <div className="lg:col-span-5 space-y-6">
                  <div className="pm-flow-head space-y-5">
                    <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-tight">
                      Statistik kejadian bencana{" "}
                      {statLocation.key === "indonesia" ? "Indonesia" : statLocation.label}{" "}
                      2025
                    </h2>

                    <fieldset>
                      <legend className="mb-1.5 block text-sm font-medium text-slate-900">
                        Lokasi
                      </legend>
                      <div
                        className="relative grid rounded-xl border border-slate-200 bg-slate-50 p-1"
                        style={{
                          gridTemplateColumns: `repeat(${DISASTER_LOCATIONS.length}, minmax(0, 1fr))`,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-1 left-1 rounded-lg bg-brand-900 shadow-sm transition-transform duration-300 ease-[cubic-bezier(.34,1.3,.64,1)] motion-reduce:transition-none"
                          style={{
                            width: `calc((100% - 0.5rem) / ${DISASTER_LOCATIONS.length})`,
                            transform: `translateX(${statLocIdx * 100}%)`,
                          }}
                        />
                        {DISASTER_LOCATIONS.map((l) => (
                          <label key={l.key} className="relative z-10 cursor-pointer">
                            <input
                              type="radio"
                              name="statistik-lokasi"
                              value={l.key}
                              checked={statLoc === l.key}
                              onChange={() => setStatLoc(l.key)}
                              className="peer sr-only"
                            />
                            <span
                              className={`flex min-h-11 items-center justify-center rounded-lg px-1.5 sm:px-2 py-2 text-center text-xs sm:text-sm leading-tight font-semibold transition-colors duration-300 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600 ${statLoc === l.key
                                ? "text-white"
                                : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                              {l.label}
                            </span>
                          </label>
                        ))}
                      </div>
                      <p className="mt-2 text-sm text-slate-500" aria-live="polite">
                        {statLocation.scope}
                      </p>
                    </fieldset>
                  </div>

                  {statData && (
                    <ul className="grid grid-cols-2 gap-3 sm:gap-4">
                      {buildDisasterStats(statData).map((s, i) => (
                        <li
                          key={s.label}
                          className="pm-step"
                          style={delay(200 + i * 150)}
                        >
                          <div className="group relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_18px_36px_-16px_rgba(15,45,33,0.3)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                            <span className="pm-tile relative mb-3 sm:mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                              <Icon name={s.icon} className="pm-ico w-5 h-5" />
                            </span>
                            <p className="relative text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-brand-900">
                              <StatNumber
                                value={s.value}
                                kind={s.kind}
                                active={!!statShow}
                              />
                            </p>
                            <h3 className="relative mt-1 text-sm sm:text-base font-semibold text-slate-900">
                              {s.label}
                            </h3>
                            <p className="relative mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {s.note}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {statData && (
                    <p className="pm-sim-in text-sm text-slate-500" style={idx(5)}>
                      Sumber:{" "}
                      <a
                        href={statData.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`rounded-sm font-medium text-brand-700 underline underline-offset-2 transition-colors duration-200 hover:text-brand-800 ${focusRing}`}
                      >
                        BNPB
                      </a>
                      , periode 1 Januari–31 Desember 2025. Data sementara dan masih
                      diverifikasi.
                    </p>
                  )}
                </div>

                <div className="pm-sim-card lg:col-span-7">
                  {statData ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,45,33,0.35)] sm:p-8">
                      <div className="border-b border-slate-100 pb-5">
                        <h3 className="text-lg font-semibold text-slate-900">
                          Kejadian per jenis bencana
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Dari total {statData.total.toLocaleString("id-ID")} kejadian
                          sepanjang 2025. Arahkan kursor atau ketuk irisan untuk
                          melihat rincian.
                        </p>
                      </div>

                      <DisasterDonut data={statData} show={!!statShow} />

                      <p className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600 leading-relaxed">
                        {(() => {
                          const hydro = DISASTER_TYPE_META.reduce(
                            (s, t) => (t.key === "geologi" ? s : s + statData.types[t.key]),
                            0,
                          );
                          const partial = hydro + statData.types.geologi < statData.total;
                          return (
                            <>
                              {partial ? "Setidaknya " : ""}
                              <strong className="font-semibold text-slate-900">
                                {sharePct(hydro, statData.total)}%
                              </strong>{" "}
                              kejadian adalah bencana hidrometeorologi, yaitu bencana yang
                              dipicu cuaca dan air seperti banjir, cuaca ekstrem, tanah
                              longsor, karhutla, kekeringan, dan gelombang pasang.
                            </>
                          );
                        })()}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
                      <span className="pm-tile relative mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700">
                        <Icon name="pin" className="w-5 h-5" />
                      </span>
                      <h3 className="text-lg font-semibold text-slate-900">
                        Data {statLocation.label} belum tersedia
                      </h3>
                      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600 leading-relaxed">
                        Rekap BNPB 2025 untuk wilayah ini belum ditambahkan. Pilih
                        “Semua lokasi” untuk melihat statistik nasional.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
          {/* END: Statistik bencana */}

          {/* BEGIN: Fase bencana */}
          <section className="pm-page bg-white" id="fase-bencana">
            <div
              ref={flowRef}
              data-show={flowShow}
              className="pm-flow max-w-7xl mx-auto px-4 sm:px-6"
            >
              <div className="pm-flow-head max-w-3xl space-y-4 mb-14">
                <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-tight">
                  Mendampingi di setiap tahap bencana
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Penanganan bencana tidak dimulai saat sirine berbunyi, dan tidak
                  selesai ketika air surut. PERMATA membagi perlindungan ke dalam
                  tiga fase utama.
                </p>
              </div>

              <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 md:pt-4">
                {PHASES.map((p, i) => (
                  <li
                    key={p.title}
                    className="pm-step relative pl-12 md:pl-0 md:pt-8"
                    style={delay(200 + i * 350)}
                  >
                    {i < PHASES.length - 1 && (
                      <span className="pm-seg" aria-hidden="true">
                        <span className="pm-seg-fill" />
                        <span className="pm-seg-dot" />
                      </span>
                    )}
                    <span className="pm-badge absolute left-0 top-0 md:-top-4 inline-flex w-8 h-8 items-center justify-center rounded-full bg-brand-700 text-white text-sm font-semibold ring-4 ring-white">
                      {i + 1}
                    </span>
                    <div
                      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_18px_36px_-16px_rgba(15,45,33,0.3)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${p.badge ? "border-brand-300" : "border-slate-200"}`}
                    >
                      <span
                        aria-hidden="true"
                        className="pm-ghost pointer-events-none absolute right-4 top-2 select-none text-6xl font-bold leading-none text-brand-100/70"
                      >
                        0{i + 1}
                      </span>
                      <span className="pm-tile relative mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white">
                        <Icon name={p.icon} className="pm-ico w-5 h-5" />
                      </span>
                      <p className="relative flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-brand-700">
                        {p.tag}
                        {p.badge && (
                          <span className="rounded-full bg-brand-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                            {p.badge}
                          </span>
                        )}
                      </p>
                      <h3 className="relative mt-1 text-lg font-semibold text-slate-900">
                        {p.title}
                      </h3>
                      <p className="relative mt-2 mb-6 flex-1 text-sm text-slate-600 leading-relaxed">
                        {p.desc}
                      </p>
                      <Collapse label="Lihat fitur fase ini">
                        <ul className="relative space-y-3 border-t border-slate-100 pt-5">
                          {p.points.map((pt) => (
                            <li
                              key={pt.label}
                              className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed"
                            >
                              <Icon
                                name="check"
                                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                                strokeWidth={2.5}
                              />
                              <span>
                                <strong className="font-semibold text-slate-900">
                                  {pt.label}:
                                </strong>{" "}
                                {pt.text}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </Collapse>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          {/* END: Fase bencana */}

          {/* BEGIN: Modul */}
          <section
            className="pm-page bg-white border-t border-slate-100"
            id="programs"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div
                ref={modHeadRef}
                data-show={modHeadShow}
                className="pm-flow max-w-3xl mb-6 sm:mb-8 lg:mb-10"
              >
                <div className="pm-flow-head">
                  <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
                    Alat praktis untuk keseharian dan situasi kritis
                  </h2>
                  <p className="mt-3 text-base text-slate-600 leading-relaxed">
                    Dirancang dengan tampilan sederhana yang mudah dipahami
                    anak-anak, tetapi memiliki fondasi psikologis dan keamanan data
                    yang kuat untuk para profesional.
                  </p>
                </div>
              </div>

              {/* Mobile/tablet: daftar ringkas 1 kolom (akordeon). Desktop: kartu diposisikan absolut (toolRect); wadah memesan tinggi
                kartu terbuka + baris mini (TOOL_RESERVED_H = 18.75rem) supaya tinggi section tetap. */}
              <ul
                ref={toolsRef}
                className="pm-tools flex flex-col gap-2 lg:relative lg:block lg:h-[18.75rem]"
              >
                {MODULES.map((m, i) => (
                  <ModuleItem
                    key={m.title}
                    d={i * 120}
                    className="pm-tool-cell min-h-0 min-w-0"
                    style={toolRect(i, openTool, lastTool, MODULES.length)}
                  >
                    <ToolCard
                      m={m}
                      open={openTool === i}
                      mini={openTool !== null && openTool !== i}
                      onToggle={() => {
                        setLastTool(i);
                        setOpenTool((cur) => (cur === i ? null : i));
                      }}
                    />
                  </ModuleItem>
                ))}
              </ul>
            </div>
          </section>
          {/* END: Modul */}

          {/* BEGIN: Simulator Hope Tree */}
          <section
            className="pm-page overflow-x-clip bg-white border-t border-slate-100"
            id="calculator"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div
                ref={simRef}
                data-show={simShow}
                className="pm-flow relative overflow-hidden rounded-2xl border border-brand-100 bg-brand-950 bg-cover bg-center p-4 sm:p-8 lg:p-12"
                style={{ backgroundImage: `url(${hutanPinus.src})` }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-950/70 via-brand-950/45 to-brand-950/25"
                />
                {/* Partikel WebGL (React Bits) di atas hutan; disembunyikan di mobile (< sm) untuk hemat baterai & GPU */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hidden sm:block"
                  style={{
                    opacity: simShow ? 1 : 0,
                    transition: "opacity 900ms ease",
                  }}
                >
                  {simShow && showEffects && <Particles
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
                  />}
                </div>
                <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6 space-y-6">
                    <div className="pm-sim-in" style={idx(0)}>
                      <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                        Pilih pohon harapanmu
                      </h2>
                      <p className="mt-3 text-base text-white/80 leading-relaxed">
                        Setiap anak dapat memilih jenis pohon yang ingin dirawat
                        bersama melalui aktivitas harian, latihan napas, dan
                        refleksi.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="hope-tree-species"
                        className="mb-2 block text-sm font-medium text-white"
                      >
                        Pilih jenis pohon
                      </label>
                      <select
                        id="hope-tree-species"
                        value={simSpecies}
                        onChange={(e) => setSimSpecies(e.target.value as TreeSpecies)}
                        className={`w-full [color-scheme:dark] rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-base text-white backdrop-blur-sm transition-shadow hover:border-white/60 ${focusRing}`}
                      >
                        {TREE_SPECIES.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.name} — {sp.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="pm-sim-card lg:col-span-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,45,33,0.35)] sm:p-8">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-full max-w-72 min-h-64">
                          {simShow && <HopeTree level={simLevel} species={simSpecies} />}
                        </div>
                      </div>

                      <div className="mt-6 border-t border-slate-100 pt-5">
                        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
                          Pratinjau level pertumbuhan
                        </p>
                        <div
                          className="grid grid-cols-5 gap-1.5 sm:gap-2"
                          role="radiogroup"
                          aria-label="Pilih level pohon"
                        >
                          {TREE_STAGES.map((stage, i) => {
                            const lv = i + 1;
                            const active = simLevel === lv;
                            return (
                              <button
                                key={stage}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setSimLevel(lv)}
                                className={`min-h-11 rounded-xl border px-1 py-2 text-center sm:px-2 transition-all duration-200 ${focusRing} ${active
                                  ? "border-brand-700 bg-brand-50 text-brand-900 shadow-sm"
                                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                                  }`}
                              >
                                <span className="block text-xs font-semibold">
                                  Lv {lv}
                                </span>
                                <span className="mt-0.5 hidden truncate text-[11px] text-slate-500 min-[480px]:block">
                                  {stage}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <p className="mt-5 text-sm text-slate-500">
                        Berdasarkan prinsip PFA: tanpa sistem penalti, pemulihan
                        bertahap tanpa paksaan emosional.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          {/* END: Simulator Hope Tree */}

          {/* BEGIN: Game */}
          <section className="pm-page bg-white" id="game-showcase">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div
                ref={gameRef}
                data-show={gameShow}
                className="pm-flow grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
              >
                <div className="space-y-5 lg:col-span-4">
                  <div className="pm-sim-in" style={idx(0)}>
                    <h2 className="text-3xl font-semibold leading-tight tracking-tight text-balance text-slate-900 sm:text-4xl lg:text-3xl xl:text-4xl">
                      Belajar siap siaga bencana lewat permainan interaktif
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600">
                      Menggunakan pendekatan <em>serious gaming</em> ramah anak.
                      Anak belajar mengenali bahaya gempa, rute evakuasi, dan
                      menstabilkan pernapasan tanpa merasa ditakut-takuti.
                    </p>
                  </div>
                  <p
                    className="pm-sim-in flex items-center gap-2 border-t border-slate-200 pt-4 text-sm font-medium text-brand-800"
                    style={idx(1)}
                  >
                    <Icon name="gamepad" className="pm-ico h-4 w-4" />
                    {GAMES.length} modul edukasi
                  </p>
                </div>

                {/* Semua permainan tampil sekaligus dalam satu daftar ringkas; satu baris = satu permainan */}
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_40px_-26px_rgba(15,45,33,0.35)] lg:col-span-8">
                  {GAMES.map((g, i) => (
                    <li
                      key={g.href}
                      data-g={g.icon}
                      className="pm-game-in"
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      <Link
                        href={g.href}
                        className="group flex items-center gap-4 px-4 py-3.5 transition-colors duration-200 hover:bg-brand-50/70 focus-visible:bg-brand-50/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:gap-5 sm:px-6 sm:py-4"
                      >
                        <span className="pm-tile relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white sm:h-12 sm:w-12">
                          <Icon name={g.icon} className="pm-gico h-5 w-5 sm:h-6 sm:w-6" />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="text-base font-semibold text-slate-900">
                              {g.title}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-sm text-slate-500">
                            {g.tag}
                          </span>
                          <span className="mt-1 hidden text-sm leading-relaxed text-slate-600 sm:line-clamp-3">
                            {g.desc}
                          </span>
                        </span>

                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-colors duration-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white"
                        >
                          <Icon
                            name="arrow"
                            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          {/* END: Game */}



        </div>
      </main>

      {/* CTA + footer: satu layar */}
      <div className="pm-end">
        {/* BEGIN: CTA */}
        <section className="pm-cta bg-white">
          <div
            ref={ctaInRef}
            data-show={ctaShow}
            className="pm-flow max-w-7xl mx-auto px-4 sm:px-6"
          >
            <div
              ref={ctaRef}
              className="pm-hz pm-pop bg-brand-900 relative isolate overflow-hidden rounded-2xl p-5 sm:p-10 lg:p-14 text-white"
            >
              {/* Latar aura Horizon: dekoratif, di bawah konten */}
              <div className="pm-hz-stage" aria-hidden="true">
                <div className="pm-hz-l pm-hz-1" />
                <div className="pm-hz-l pm-hz-2" />
                <div className="pm-hz-l pm-hz-3" />
                <div className="pm-hz-spot" />
                <div className="pm-hz-grain">
                  <svg
                    width="100%"
                    height="100%"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <filter id="pm-grain-2">
                      <feTurbulence
                        type="fractalNoise"
                        baseFrequency="0.7"
                        numOctaves="4"
                        stitchTiles="stitch"
                      />
                      <feColorMatrix
                        type="matrix"
                        values="0.181 0.608 0.061 0 0.075 0.181 0.608 0.061 0 0.075 0.181 0.608 0.061 0 0.075 0 0 0 1 0"
                      />
                    </filter>
                    <rect width="100%" height="100%" filter="url(#pm-grain-2)" />
                  </svg>
                </div>
              </div>
              <div className="relative z-[1] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <h2
                    className="pm-sim-in text-3xl sm:text-4xl font-semibold tracking-tight leading-tight"
                    style={idx(2)}
                  >
                    Wujudkan generasi anak tangguh bencana di Nusantara
                  </h2>
                  <p
                    className="pm-sim-in text-base text-brand-100 max-w-xl leading-relaxed"
                    style={idx(3)}
                  >
                    Akses gratis untuk keluarga, guru, posko darurat, dan relawan
                    kemanusiaan di seluruh Indonesia. Mari bersama rawat senyum
                    dan masa depan mereka.
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col items-start lg:items-end gap-3">
                  <div className="pm-sim-in" style={idx(4)}>
                    <ArrowLink
                      href="/dashboard"
                      variant="light"
                      className="text-base"
                    >
                      Masuk ke dashboard resiliensi
                    </ArrowLink>
                  </div>
                  <span
                    className="pm-sim-in text-sm text-brand-100"
                    style={idx(5)}
                  >
                    Panduan keselamatan dapat diakses tanpa akun
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* END: CTA */}

        {/* BEGIN: Footer */}
        <footer
          ref={footRef}
          data-show={footShow}
          className="pm-flow pm-foot relative bg-gradient-to-b from-white to-slate-50 pt-4 pb-8 text-slate-600 text-sm"
        >
          <div
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent"
            aria-hidden="true"
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-0 sm:gap-12 pb-3 sm:pb-12">
              <div className="pm-sim-in col-span-2 md:col-span-1 lg:col-span-4 flex flex-col items-start space-y-4 sm:space-y-5 mb-3 sm:mb-0" style={idx(0)}>
                <Link
                  href="/"
                  className={`inline-flex items-center gap-3 rounded-sm ${focusRing}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/permata.png"
                    loading="lazy"
                    alt=""
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain shrink-0"
                  />
                  <span className="text-xl font-extrabold tracking-tight text-slate-900">
                    PERMATA
                  </span>
                </Link>
                <p className="hidden sm:block text-sm text-slate-600 max-w-sm leading-relaxed">
                  Platform pendidikan resiliensi mental dan pendampingan anak
                  dalam konteks kebencanaan. Memadukan Psychological First Aid
                  (PFA), skrining DASS-21, serta kearifan budaya Aceh (Meuseuraya)
                  dan Kalimantan (Handep Dayak &amp; Rumah Betang).
                </p>
                <a
                  href="tel:119"
                  className={`pm-orn inline-flex items-center gap-2.5 min-h-11 px-4 rounded-full border border-brand-200 bg-brand-50 text-sm font-medium text-brand-900 hover:bg-brand-100 transition-colors duration-200 ${focusRing}`}
                >
                  Terhubung ke Hotline 119
                </a>
              </div>

              <nav
                aria-label="Modul"
                className="pm-sim-in col-span-2 sm:col-span-1 lg:col-span-2 lg:col-start-6"
                style={idx(1)}
              >
                <FooterFold title="Modul" className="text-sm sm:mb-3">
                  <ul className="flex flex-col">
                    {FOOTER_MODULES.map((l) => (
                      <li key={l.label}>
                        <FooterLink href={l.href}>{l.label}</FooterLink>
                      </li>
                    ))}
                  </ul>
                </FooterFold>
              </nav>

              <nav
                aria-label="Layanan"
                className="pm-sim-in col-span-2 sm:col-span-1 lg:col-span-2"
                style={idx(2)}
              >
                <FooterFold title="Layanan" className="text-sm sm:mb-3">
                  <ul className="flex flex-col">
                    {FOOTER_SERVICES.map((l) => (
                      <li key={l.label}>
                        <FooterLink href={l.href}>{l.label}</FooterLink>
                      </li>
                    ))}
                  </ul>
                </FooterFold>
              </nav>

              <div
                className="pm-sim-in col-span-2 lg:col-span-3 lg:col-start-10"
                style={idx(3)}
              >
                <FooterFold title="Panduan untuk pendamping" className="text-sm sm:mb-3">
                  <p className="mb-4 leading-relaxed">
                    Pelajari cara mendampingi anak dan siapkan panduan keluarga
                    sebelum koneksi internet terputus.
                  </p>
                  <FooterLink href="/offline-survival">Buka panduan PFA dan tas siaga</FooterLink>
                </FooterFold>
              </div>
            </div>

            <div className="grid gap-1 sm:gap-6 border-t border-slate-200 py-3 sm:py-6 leading-relaxed md:grid-cols-3">
              <section id="privacy" className="scroll-mt-28">
                <FooterFold title="Privasi anak" anchor="privacy">
                  <p>Hindari memasukkan identitas anak ke percakapan AI. Kartu keselamatan offline disimpan di peramban ini. Hapus kartu dan berkas unduhan setelah memakai perangkat bersama.</p>
                </FooterFold>
              </section>
              <section id="terms" className="scroll-mt-28">
                <FooterFold title="Batas penggunaan" anchor="terms">
                  <p>Gunakan PERMATA untuk edukasi dan pendampingan. Hasil skrining DASS-21 bukan diagnosis. Jawaban AI dapat keliru dan tidak menggantikan bantuan tenaga profesional.</p>
                </FooterFold>
                <p className="sm:hidden">Hasil skrining DASS-21 bukan diagnosis.</p>
              </section>
              <section id="security" className="scroll-mt-28">
                <h2 className="font-semibold text-slate-900">Bantuan darurat</h2>
                <p>PERMATA tidak mengirim petugas darurat. Gunakan <Link className="underline" href="/offline-survival">daftar kontak darurat di panduan offline</Link> atau hubungi petugas setempat.</p>
              </section>
            </div>

            <div
              className="pm-sim-in pt-6 border-t border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-sm text-slate-500"
              style={idx(4)}
            >
              <p>
                © {new Date().getFullYear()} PERMATA. Seluruh hak cipta dilindungi
                undang-undang.
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <Link
                  className={`hidden sm:inline-flex items-center py-1 rounded-sm hover:text-brand-800 transition-colors duration-200 ${focusRing}`}
                  href="#privacy"
                >
                  Perlindungan data anak
                </Link>
                <Link
                  className={`hidden sm:inline-flex items-center py-1 rounded-sm hover:text-brand-800 transition-colors duration-200 ${focusRing}`}
                  href="#terms"
                >
                  Batas penggunaan
                </Link>
                <Link
                  className={`hidden sm:inline-flex items-center py-1 rounded-sm hover:text-brand-800 transition-colors duration-200 ${focusRing}`}
                  href="#security"
                >
                  Bantuan darurat
                </Link>
                <button
                  type="button"
                  aria-label="Kembali ke atas"
                  onClick={() =>
                    window.scrollTo({
                      top: 0,
                      behavior: window.matchMedia(
                        "(prefers-reduced-motion: reduce)",
                      ).matches
                        ? "auto"
                        : "smooth",
                    })
                  }
                  className={`group inline-flex items-center justify-center w-11 h-11 rounded-full border border-slate-300 text-slate-700 hover:border-brand-700 hover:bg-brand-50 hover:text-brand-800 transition-colors duration-200 ${focusRing}`}
                >
                  <Icon
                    name="arrow"
                    strokeWidth={2.5}
                    className="w-4 h-4 -rotate-90 transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  />
                </button>
              </div>
            </div>
          </div>
        </footer>
        {/* END: Footer */}
      </div>

      {
        (swapPhase === "cover" || swapPhase === "reveal") && (
          <LocationTransition
            phase={swapPhase}
            label={locationLabel(cultureKey)}
          />
        )
      }
    </div>
  );
}