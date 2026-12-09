"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  PhoneCall,
  ShieldCheck,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { AnimatedSection } from "@/components/PageMotion";
import { getRoleLabel } from "@/lib/rbac";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]";

const inputBase =
  "w-full min-h-11 px-3.5 py-2.5 rounded-[0.5rem] border border-outline-variant/80 bg-surface-container-lowest text-base sm:text-[14px] text-on-surface placeholder:text-outline focus:border-action focus:ring-1 focus:ring-action focus:outline-none transition-all";

function getSafeNextPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("next");
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

const subscribeOnlineStatus = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const FEATURE_PILLS: { icon: LucideIcon; label: string }[] = [
  { icon: BadgeCheck, label: "Psikolog Profesional & PFA" },
  { icon: Leaf, label: "Pendekatan Holistik & Budaya" },
  { icon: ShieldCheck, label: "Better Auth & RBAC Ramah Anak" },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, login, logout } = useAuth();
  const { config: cultureConfig } = useCulture();
  const heroTheme = cultureConfig.hero;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Masukkan alamat email yang valid.");
      return;
    }
    if (!password) {
      setErrorMessage("Kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    const nextPath = getSafeNextPath();
    const result = await login(trimmedEmail, password, {
      next: nextPath,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error || "Email atau kata sandi salah.");
      return;
    }

    router.push(result.redirectTo || nextPath);
  };

  const loggedIn = !authLoading && !!user;

  return (
    <main className="w-full min-h-screen-safe grid grid-cols-1 lg:grid-cols-2 bg-surface-container-lowest text-on-surface">
      {/* LEFT: brand panel */}
      <div className="relative min-h-0 sm:min-h-[360px] lg:min-h-screen-safe flex flex-col justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top,0px))] sm:p-8 lg:p-14 overflow-hidden bg-emphasis text-on-primary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroTheme.src}
          alt={heroTheme.alt}
          className="absolute inset-0 w-full h-full object-cover object-center saturate-90"
        />
        <div
          className="absolute inset-0 bg-brand-900/80 backdrop-blur-[2px]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-800/75 to-brand-900/90"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Link
            href="/"
            className={`inline-flex items-center gap-3 min-h-11 group ${focusRing}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/permata-logo.webp"
              alt="Logo PERMATA"
              width={40}
              height={40}
              className="w-10 h-10 object-contain shrink-0 brightness-0 invert drop-shadow-[0_2px_12px_rgba(255,255,255,0.2)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
            />
            <span className="flex flex-col">
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white leading-none">
                PERMATA
              </span>
              <span className="text-[11px] text-white/80 font-medium mt-1">
                Resiliensi Jiwa &amp; PFA Anak
              </span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 my-auto py-4 sm:py-8 lg:py-12 max-w-lg">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest/15 backdrop-blur-md text-brand-100 text-[12px] font-semibold mb-3 sm:mb-4 border border-white/20">
            <BrainCircuit size={15} strokeWidth={2} aria-hidden="true" />
            Sistem Resiliensi Psikososial Tanggap Bencana
          </div>
          <h2 className="text-2xl sm:text-[32px] lg:text-[42px] font-bold text-white leading-tight tracking-tight mb-2 sm:mb-4">
            Pulihkan Senyum &amp; Resiliensi Jiwa Anak Pascabencana
          </h2>
          <p className="text-white/85 leading-relaxed mb-0 sm:mb-6 text-sm sm:text-[15px] lg:text-[16px]">
            Platform pendampingan psikososial berbasis kearifan budaya lokal
            untuk mengembalikan harapan dan keceriaan anak.
          </p>
          <div className="hidden sm:flex flex-wrap gap-2.5">
            {FEATURE_PILLS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/10 backdrop-blur-sm border border-white/10 text-white text-[12px] font-medium"
              >
                <Icon
                  size={16}
                  strokeWidth={2}
                  className="text-secondary-fixed"
                  aria-hidden="true"
                />
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 hidden sm:flex flex-wrap items-center justify-between gap-2 text-[11px] text-primary-fixed-dim tracking-wider uppercase font-semibold border-t border-white/10 pt-4">
          <span>PERMATA NUSANTARA</span>
          <span className="italic font-normal lowercase tracking-normal text-secondary-fixed">
            &quot;Mambangkik Batang Tarandam&quot;
          </span>
        </div>
      </div>

      {/* RIGHT: auth panel */}
      <div className="flex flex-col justify-center items-center px-4 py-6 sm:p-10 lg:p-14 pb-[max(2rem,env(safe-area-inset-bottom,0px))] bg-surface-container-lowest">
        <AnimatedSection index={1} className="w-full max-w-[440px] py-2 sm:py-6">
          <div className="mb-6">
            <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
              Selamat Datang!{" "}
              <span aria-hidden="true" className="inline-block">
                👋
              </span>
            </h1>
            <p className="text-[14px] leading-[22px] text-on-surface-variant mt-1">
              {loggedIn
                ? "Sesi Better Auth Anda aktif. Lanjutkan ke ruang pendampingan sesuai peran RBAC atau keluar."
                : "Masuk untuk mengakses layanan PERMATA Nusantara. Peran dan hak akses RBAC diterapkan otomatis sesuai akun Anda."}
            </p>
          </div>

          {loggedIn && user ? (
            <div className="rounded-[0.75rem] bg-surface-container-low border border-outline-variant/60 p-4 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={22}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-primary">
                    Anda sudah masuk sebagai {user.fullName}
                  </p>
                  <p className="text-xs text-on-surface-variant break-all">
                    {user.email}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-action/10 text-fg-brand text-[11px] font-semibold">
                      <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
                      Peran Aktif: {user.activeRoleLabel}
                    </span>
                    {user.roles.length > 1 && (
                      <span className="text-[11px] text-on-surface-variant">
                        ({user.roles.map((r) => getRoleLabel(r)).join(", ")})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-[0.5rem] bg-surface-container-lowest border border-outline-variant/50 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                  Hak Akses RBAC Aktif
                </p>
                <p className="text-[12px] text-on-surface-variant leading-snug">
                  {user.accessScope}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {user.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-medium text-on-surface"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  href="/dashboard"
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-[0.75rem] bg-primary-container hover:bg-primary text-white text-[15px] font-semibold shadow-sm transition-all active:scale-[0.99] ${focusRing}`}
                >
                  Ke Dashboard
                  <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link
                  href="/safety-passport"
                  className={`flex-1 inline-flex items-center justify-center py-3 px-4 rounded-[0.75rem] border border-outline-variant hover:bg-surface-container text-on-surface text-[14px] font-semibold transition-all ${focusRing}`}
                >
                  My Safety Passport
                </Link>
              </div>
              <button
                type="button"
                onClick={logout}
                className={`w-full min-h-11 px-4 rounded-[0.75rem] text-sm font-medium text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors ${focusRing}`}
              >
                Keluar dari akun ini
              </button>
            </div>
          ) : (
            <>
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-3.5"
              >
                {errorMessage && (
                  <div
                    role="alert"
                    className="bg-error-container text-on-error-container rounded-[0.5rem] p-3.5 flex items-start gap-2.5 text-sm"
                  >
                    <AlertCircle
                      size={18}
                      strokeWidth={1.75}
                      className="shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="login-email"
                    className="text-[13px] font-medium text-on-surface"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@contoh.com"
                    className={inputBase}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="login-password"
                    className="text-[13px] font-medium text-on-surface"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi Anda"
                      aria-describedby="login-password-help"
                      className={`${inputBase} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? "Sembunyikan kata sandi"
                          : "Tampilkan kata sandi"
                      }
                      className={`absolute right-0 min-w-11 min-h-11 inline-flex items-center justify-center rounded-[0.5rem] text-on-surface-variant hover:text-on-surface ${focusRing}`}
                    >
                      {showPassword ? (
                        <EyeOff
                          size={18}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p
                    id="login-password-help"
                    className="text-[12px] text-on-surface-variant"
                  >
                    Gunakan kata sandi akun PERMATA Anda.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span
                    className={`text-[12px] font-medium flex items-center gap-1 ${isOnline ? "text-fg-brand" : "text-error"
                      }`}
                  >
                    {isOnline ? (
                      <Wifi size={14} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <WifiOff size={14} strokeWidth={2} aria-hidden="true" />
                    )}
                    {isOnline ? "Koneksi Stabil" : "Tidak Ada Koneksi"}
                  </span>
                  <Link
                    href="/offline-survival"
                    className={`text-[12px] text-fg-brand font-semibold hover:underline inline-flex items-center gap-1 min-h-11 px-1 ${focusRing}`}
                  >
                    <WifiOff size={14} strokeWidth={2} aria-hidden="true" />
                    Siaga Posko Offline
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  className={`relative overflow-hidden w-full mt-1 min-h-12 py-3 px-4 rounded-[0.75rem] bg-action hover:bg-action-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-[15px] flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99] ${focusRing}`}
                >
                  <CultureOrnamentLayer />
                  <span className="relative z-10">
                    {submitting ? "Memproses masuk..." : "Masuk Sekarang"}
                  </span>
                  {!submitting && (
                    <ArrowRight size={18} strokeWidth={2} aria-hidden="true" className="relative z-10" />
                  )}
                </button>

                <p className="text-center py-1 text-[13px] text-on-surface-variant">
                  Belum punya akun?{" "}
                  <Link
                    href="/register"
                    className={`font-semibold text-fg-brand hover:underline inline-flex items-center min-h-11 px-1 ${focusRing}`}
                  >
                    Daftar di sini
                  </Link>
                </p>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-outline-variant/50" />
                  <span className="flex-shrink mx-3 text-[12px] text-outline">
                    atau
                  </span>
                  <div className="flex-grow border-t border-outline-variant/50" />
                </div>

                <Link
                  href="/"
                  className={`w-full min-h-11 py-2.5 px-4 rounded-[0.75rem] border border-outline-variant hover:bg-surface-container text-on-surface font-semibold text-[14px] flex items-center justify-center gap-2 transition-all ${focusRing}`}
                >
                  <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
                  <span>Kembali ke Beranda</span>
                </Link>
              </form>

              <div className="mt-4 p-3 rounded-[0.75rem] bg-surface-container-low border border-surface-container-high flex items-start gap-2.5 text-left">
                <LockKeyhole
                  size={16}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-[11.5px] text-on-surface-variant leading-relaxed">
                  Dilindungi oleh <strong>Better Auth</strong> dengan otorisasi
                  RBAC otomatis di server, sesi cookie HttpOnly, dan pencatatan
                  audit keamanan.
                </p>
              </div>
            </>
          )}

          {/* Emergency support card */}
          <div className="mt-5 p-3.5 rounded-[0.75rem] bg-[#fff7ed] border border-[#ffedd5] flex items-start gap-3 text-left">
            <PhoneCall
              size={20}
              strokeWidth={2}
              className="text-[#c2410c] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col text-[12px]">
              <span className="font-bold text-[#9a3412]">
                Butuh bantuan segera?
              </span>
              <span className="text-[#7c2d12] mt-0.5">
                Hotline 24 Jam:{" "}
                <a
                  href="tel:119"
                  className={`font-semibold underline-offset-2 hover:underline ${focusRing}`}
                >
                  119 (SafeConnect)
                </a>{" "}
                | Darurat:{" "}
                <a
                  href="tel:112"
                  className={`font-semibold underline-offset-2 hover:underline ${focusRing}`}
                >
                  112
                </a>
              </span>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </main>
  );
}
