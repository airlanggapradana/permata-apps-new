"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import {
  DASS_DOCUMENT_META,
  DASS_DOMAINS,
  DASS_EDUCATION_OPTIONS,
  DASS_GENDER_OPTIONS,
  DASS_IDENTITY_LABELS,
  DASS_INSTRUCTIONS,
  DASS_OPTIONS,
  dassQuestions,
  type DassDomain,
  type DassIdentity,
  type DassLevel,
} from "@/data/dassQuestions";
import { useActivitySubmission } from "@/lib/useActivitySubmission";
import {
  calculateFullDASS,
  interpretDASS,
  sanitizeDassIdentity,
} from "@/utils/dassScoring";

type ScreeningPhase = "intro" | "questions" | "results";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const EMPTY_IDENTITY: DassIdentity = {
  nomor: "",
  nama: "",
  jenisKelamin: "",
  usia: "",
  pendidikanTerakhir: "",
  pekerjaanSaatIni: "",
  tanggalPemeriksaan: "",
  pemeriksa: "",
};

function getLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatExamDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getLevelStyle(level: DassLevel) {
  switch (level) {
    case "Normal":
      return {
        badge: "bg-secondary-fixed text-primary",
        desc: "Respon emosional berada pada rentang stabil dan adaptif.",
      };
    case "Ringan":
      return {
        badge: "bg-primary-fixed text-primary",
        desc: "Terdapat respons adaptif ringan yang umum muncul pascabencana.",
      };
    case "Sedang":
      return {
        badge: "bg-tertiary-fixed text-on-tertiary-fixed",
        desc: "Tekanan emosional cukup terasa; disarankan jeda relaksasi dan bercerita.",
      };
    case "Berat":
      return {
        badge: "bg-error-container text-on-error-container",
        desc: "Beban psikologis tinggi; penting berbicara dengan pendamping atau konselor.",
      };
    default:
      return {
        badge: "bg-error text-on-error",
        desc: "Memerlukan perhatian dan dukungan pendamping profesional sesegera mungkin.",
      };
  }
}

export default function TeleScreening() {
  const { culture } = useCulture();
  const { user, setTreeStats } = useAuth();
  const submission = useActivitySubmission();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const count = dassQuestions.length;
  const [phase, setPhase] = useState<ScreeningPhase>("intro");
  const [identity, setIdentity] = useState<DassIdentity>(EMPTY_IDENTITY);
  const [identityError, setIdentityError] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(count).fill(null),
  );
  const [current, setCurrent] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [resultAnswers, setResultAnswers] = useState<number[] | null>(null);
  const [validationError, setValidationError] = useState("");
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "guest" | "error"
  >("idle");
  const [xp, setXp] = useState(0);
  const [pendingHref, setPendingHref] = useState("/dashboard");

  const heading = useRef<HTMLHeadingElement>(null);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initial = useRef(true);
  const namaTouched = useRef(false);
  const dateInitialized = useRef(false);

  const answeredCount = answers.filter((answer) => answer !== null).length;
  const hasDraft = phase === "questions" && answeredCount > 0;

  function clearAdvanceTimer() {
    if (advanceTimer.current !== null) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  }

  useEffect(() => {
    return () => clearAdvanceTimer();
  }, []);

  useEffect(() => {
    if (dateInitialized.current) return;
    dateInitialized.current = true;
    const today = getLocalIsoDate();
    queueMicrotask(() => {
      setIdentity((prev) =>
        prev.tanggalPemeriksaan ? prev : { ...prev, tanggalPemeriksaan: today },
      );
    });
  }, []);

  useEffect(() => {
    if (!user?.fullName || namaTouched.current) return;
    const defaultName = user.fullName;
    queueMicrotask(() => {
      setIdentity((prev) =>
        prev.nama || namaTouched.current ? prev : { ...prev, nama: defaultName },
      );
    });
  }, [user?.fullName]);

  useEffect(() => {
    if (phase !== "results") return;
    heading.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (!hasDraft) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasDraft]);

  function updateIdentityField<K extends keyof DassIdentity>(
    field: K,
    value: DassIdentity[K],
  ) {
    if (field === "nama") {
      namaTouched.current = true;
    }
    setIdentity((prev) => ({ ...prev, [field]: value }));
    if (identityError) setIdentityError("");
  }

  function startScreening() {
    const trimmedUsia = identity.usia.trim();
    if (trimmedUsia) {
      const parsedAge = Number.parseInt(trimmedUsia, 10);
      if (!/^\d{1,3}$/.test(trimmedUsia) || parsedAge < 1 || parsedAge > 120) {
        setIdentityError("Usia harus berupa angka antara 1 sampai 120 tahun.");
        return;
      }
    }

    setIdentityError("");
    setValidationError("");
    initial.current = false;
    setCurrent(0);
    setPhase("questions");
  }

  async function save(completedAnswers: number[]) {
    const sanitizedIdentity = sanitizeDassIdentity(identity);
    const request = submission.begin({
      answers: completedAnswers,
      culture,
      ...(sanitizedIdentity ? { identity: sanitizedIdentity } : {}),
    });
    if (!request) return;
    let saved = false;
    setSaveStatus("saving");
    try {
      const response = await fetch("/api/screening", {
        method: "POST",
        ...request,
      });
      if (response.status === 401) {
        setSaveStatus("guest");
        return;
      }
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error("Screening could not be saved");
      }
      if (data.treeStats) setTreeStats(data.treeStats);
      setXp(data.creditedXp ?? data.xpAwarded ?? 0);
      setSaveStatus("saved");
      saved = true;
    } catch {
      setSaveStatus("error");
    } finally {
      submission.finish(saved);
    }
  }

  function goTo(index: number) {
    if (index <= current || index >= count) return;
    initial.current = false;
    setCurrent(index);
    setValidationError("");
  }

  function submitScreening(nextAnswers: (number | null)[] = answers) {
    const firstMissing = nextAnswers.indexOf(null);
    if (firstMissing !== -1) {
      const remaining = nextAnswers.filter((a) => a === null).length;
      if (firstMissing > current) {
        goTo(firstMissing);
      }
      setValidationError(
        `Jawab pertanyaan ini sebelum mengirim hasil. Masih ada ${remaining} soal yang belum terjawab.`,
      );
      return;
    }

    const completed = nextAnswers as number[];
    initial.current = false;
    setValidationError("");
    setResultAnswers(completed);
    setPhase("results");
    void save(completed);
  }

  function selectAnswer(score: number) {
    if (selectedOption !== null) return;

    const nextAnswers = answers.map((answer, idx) =>
      idx === current ? score : answer,
    );
    setSelectedOption(score);
    setAnswers(nextAnswers);
    setValidationError("");

    clearAdvanceTimer();
    const delayMs = prefersReducedMotion ? 80 : 260;

    advanceTimer.current = setTimeout(() => {
      advanceTimer.current = null;
      setSelectedOption(null);

      if (current < count - 1) {
        goTo(current + 1);
        return;
      }

      submitScreening(nextAnswers);
    }, delayMs);
  }

  function restart() {
    clearAdvanceTimer();
    initial.current = false;
    setSelectedOption(null);
    setAnswers(Array(count).fill(null));
    setResultAnswers(null);
    setSaveStatus("idle");
    setXp(0);
    setValidationError("");
    setIdentityError("");
    setCurrent(0);
    setPhase("intro");
  }

  function openLeaveDialog(href: string) {
    setPendingHref(href);
    leaveDialog.current?.showModal();
  }

  function renderGuardedLink(
    href: string,
    className: string,
    children: React.ReactNode,
  ) {
    if (hasDraft) {
      return (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => openLeaveDialog(href)}
          className={`${className} text-left cursor-pointer`}
        >
          {children}
        </button>
      );
    }
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  const fullScores = useMemo(
    () => (resultAnswers ? calculateFullDASS(resultAnswers) : null),
    [resultAnswers],
  );
  const result = useMemo(
    () => (fullScores ? interpretDASS(fullScores.final) : null),
    [fullScores],
  );
  const sanitizedIdentity = useMemo(
    () => sanitizeDassIdentity(identity),
    [identity],
  );

  const filledIdentityEntries = useMemo(() => {
    if (!sanitizedIdentity) return [];
    const order: (keyof DassIdentity)[] = [
      "nomor",
      "nama",
      "jenisKelamin",
      "usia",
      "pendidikanTerakhir",
      "pekerjaanSaatIni",
      "tanggalPemeriksaan",
      "pemeriksa",
    ];
    return order
      .map((key) => {
        const rawValue = sanitizedIdentity[key];
        if (!rawValue) return null;
        let displayValue = rawValue;
        if (key === "usia") displayValue = `${rawValue} tahun`;
        if (key === "tanggalPemeriksaan") {
          displayValue = formatExamDate(rawValue);
        }
        return {
          key,
          label: DASS_IDENTITY_LABELS[key],
          value: displayValue,
        };
      })
      .filter(
        (entry): entry is { key: keyof DassIdentity; label: string; value: string } =>
          entry !== null,
      );
  }, [sanitizedIdentity]);

  const currentQuestion = dassQuestions[current];

  const resultDomains: Array<{
    key: DassDomain;
    title: string;
    icon: string;
    level: DassLevel;
  }> = result
    ? [
        {
          key: "depression",
          title: DASS_DOMAINS.depression.title,
          icon: DASS_DOMAINS.depression.icon,
          level: result.depressionLevel,
        },
        {
          key: "anxiety",
          title: DASS_DOMAINS.anxiety.title,
          icon: DASS_DOMAINS.anxiety.icon,
          level: result.anxietyLevel,
        },
        {
          key: "stress",
          title: DASS_DOMAINS.stress.title,
          icon: DASS_DOMAINS.stress.icon,
          level: result.stressLevel,
        },
      ]
    : [];

  const needsSupport = resultDomains.some(
    ({ level }) => level === "Berat" || level === "Sangat Berat",
  );

  const inputBaseClass =
    "w-full min-h-11 rounded-xl border border-outline-variant/40 bg-surface-container-low px-3.5 py-2 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/65 focus:border-secondary focus:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/35 transition-colors";

  return (
    <div className="flex flex-col min-h-[calc(100dvh-4.5rem)] w-full bg-canvas text-on-surface">
      {/* Draft Leave Confirmation Dialog */}
      {hasDraft && (
        <dialog
          ref={leaveDialog}
          aria-labelledby="screening-leave-title"
          aria-describedby="screening-leave-description"
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-5 text-on-surface shadow-lg backdrop:bg-black/45"
        >
          <div className="flex items-center gap-2 text-primary">
            <span className="material-symbols-outlined text-[20px] text-secondary">
              warning
            </span>
            <h2
              id="screening-leave-title"
              className="font-headline-sm text-headline-sm font-bold text-primary"
            >
              Keluar dari skrining?
            </h2>
          </div>
          <p
            id="screening-leave-description"
            className="mt-2 font-body-sm text-body-sm text-on-surface-variant"
          >
            {answeredCount} jawaban yang sudah kamu isi akan terhapus saat
            meninggalkan halaman ini.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-semibold text-on-primary transition-colors hover:bg-secondary"
              onClick={() => leaveDialog.current?.close()}
            >
              Lanjut mengisi
            </button>
            <Link
              href={pendingHref}
              onClick={() => leaveDialog.current?.close()}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-surface-container px-4 py-2 font-label-md text-label-md font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
            >
              Keluar
            </Link>
          </div>
        </dialog>
      )}

      <main className="w-full bg-canvas flex-1 py-4 sm:py-5">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10">
          {/* Breadcrumb & Protocol Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm"
            >
              {renderGuardedLink(
                "/",
                "hover:text-primary transition-colors flex items-center gap-1",
                <>
                  <span className="material-symbols-outlined text-[15px]">
                    cottage
                  </span>
                  <span>Beranda</span>
                </>,
              )}
              <span className="text-outline-variant">/</span>
              {renderGuardedLink(
                "/dashboard",
                "hover:text-primary transition-colors",
                "Modul Resiliensi",
              )}
              <span className="text-outline-variant">/</span>
              <span className="text-primary font-semibold">
                Tele-Screening DASS-21 Adaptif
              </span>
            </nav>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-[14px] text-secondary">
                  verified
                </span>
                <span>Instrumen DASS-21 Terstandar</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-[14px] text-secondary">
                  lock
                </span>
                <span>Rahasia · Keperluan Terbatas</span>
              </span>
              <a
                href="tel:119"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-sm text-label-sm hover:bg-secondary-container/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">
                  support_agent
                </span>
                <span>SafeConnect 119 Siaga</span>
              </a>
            </div>
          </div>

          {/* Full-Width Layout Aligned with Hero Header */}
          <div className="w-full flex flex-col gap-4">
            <AnimatePresence mode="wait" initial={false}>
              {phase === "intro" ? (
                <motion.section
                  key="screening-intro"
                  aria-labelledby="screening-intro-heading"
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -12 }
                  }
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
                >
                  <CultureOrnamentLayer
                    variant="tile"
                    className="opacity-[0.04] bg-action"
                  />

                  {/* Confidential Header */}
                  <div className="relative flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/25 pb-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-fixed/75 px-2.5 py-0.5 font-label-sm text-label-sm font-bold tracking-wide text-primary uppercase">
                        <span className="material-symbols-outlined text-[14px] text-secondary">
                          shield_lock
                        </span>
                        <span>{DASS_DOCUMENT_META.classification}</span>
                      </span>
                      <h1
                        id="screening-intro-heading"
                        className="mt-2 font-headline-sm text-headline-sm font-bold text-on-surface"
                      >
                        Kuesioner {DASS_DOCUMENT_META.title} (DASS-21)
                      </h1>
                      <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                        {DASS_DOCUMENT_META.subtitle} — Lengkapi data identitas
                        pemeriksaan dan baca petunjuk pengisian sebelum memulai.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1 font-label-sm text-label-sm font-semibold text-on-surface-variant">
                      <span className="material-symbols-outlined text-[15px] text-secondary">
                        fact_check
                      </span>
                      <span>21 Pernyataan · 3 Domain (D, A, S)</span>
                    </span>
                  </div>

                  {/* Two-Column: Identitas Form + Petunjuk Pengisian */}
                  <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left: Formulir Identitas */}
                    <div className="lg:col-span-7 flex flex-col gap-3.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-center gap-2 text-primary">
                          <span className="material-symbols-outlined text-[19px] text-secondary">
                            badge
                          </span>
                          <h2 className="font-label-md text-label-md font-bold text-primary">
                            Identitas
                          </h2>
                        </div>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          Boleh dikosongkan sebagian untuk pengisian anonim
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Nomor */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-nomor"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.nomor}
                          </label>
                          <input
                            id="dass-nomor"
                            type="text"
                            value={identity.nomor}
                            onChange={(e) =>
                              updateIdentityField("nomor", e.target.value)
                            }
                            placeholder="Contoh: 001 / No. Registrasi"
                            maxLength={60}
                            className={inputBaseClass}
                          />
                        </div>

                        {/* Nama */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-nama"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.nama}
                          </label>
                          <input
                            id="dass-nama"
                            type="text"
                            value={identity.nama}
                            onChange={(e) =>
                              updateIdentityField("nama", e.target.value)
                            }
                            placeholder="Nama lengkap atau inisial"
                            maxLength={120}
                            className={inputBaseClass}
                          />
                        </div>

                        {/* Jenis Kelamin */}
                        <div className="flex flex-col gap-1">
                          <span
                            id="dass-gender-label"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.jenisKelamin}
                          </span>
                          <div
                            role="radiogroup"
                            aria-labelledby="dass-gender-label"
                            className="grid grid-cols-2 gap-2"
                          >
                            {DASS_GENDER_OPTIONS.map((option) => {
                              const active = identity.jenisKelamin === option;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() =>
                                    updateIdentityField(
                                      "jenisKelamin",
                                      active ? "" : option,
                                    )
                                  }
                                  className={`min-h-11 rounded-xl px-3 py-2 font-label-sm text-label-sm font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? "bg-primary text-on-primary shadow-xs"
                                      : "border border-outline-variant/40 bg-surface-container-low text-on-surface hover:bg-surface-container"
                                  }`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Usia */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-usia"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.usia}
                          </label>
                          <div className="relative flex items-center">
                            <input
                              id="dass-usia"
                              type="text"
                              inputMode="numeric"
                              value={identity.usia}
                              onChange={(e) =>
                                updateIdentityField(
                                  "usia",
                                  e.target.value.replace(/[^\d]/g, "").slice(0, 3),
                                )
                              }
                              placeholder="Contoh: 17"
                              className={`${inputBaseClass} pr-16 tabular-nums`}
                            />
                            <span className="pointer-events-none absolute right-3.5 font-label-sm text-label-sm text-on-surface-variant">
                              tahun
                            </span>
                          </div>
                        </div>

                        {/* Pendidikan Terakhir */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-pendidikan"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.pendidikanTerakhir}
                          </label>
                          <select
                            id="dass-pendidikan"
                            value={identity.pendidikanTerakhir}
                            onChange={(e) =>
                              updateIdentityField(
                                "pendidikanTerakhir",
                                e.target.value,
                              )
                            }
                            className={inputBaseClass}
                          >
                            <option value="">Pilih pendidikan terakhir</option>
                            {DASS_EDUCATION_OPTIONS.map((edu) => (
                              <option key={edu} value={edu}>
                                {edu}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Pekerjaan Saat Ini */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-pekerjaan"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.pekerjaanSaatIni}
                          </label>
                          <input
                            id="dass-pekerjaan"
                            type="text"
                            value={identity.pekerjaanSaatIni}
                            onChange={(e) =>
                              updateIdentityField(
                                "pekerjaanSaatIni",
                                e.target.value,
                              )
                            }
                            placeholder="Contoh: Pelajar, Mahasiswa, Pegawai"
                            maxLength={100}
                            className={inputBaseClass}
                          />
                        </div>

                        {/* Tanggal Pemeriksaan */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-tanggal"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.tanggalPemeriksaan}
                          </label>
                          <input
                            id="dass-tanggal"
                            type="date"
                            value={identity.tanggalPemeriksaan}
                            onChange={(e) =>
                              updateIdentityField(
                                "tanggalPemeriksaan",
                                e.target.value,
                              )
                            }
                            className={inputBaseClass}
                          />
                        </div>

                        {/* Pemeriksa */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="dass-pemeriksa"
                            className="font-label-sm text-label-sm font-semibold text-on-surface"
                          >
                            {DASS_IDENTITY_LABELS.pemeriksa}
                          </label>
                          <input
                            id="dass-pemeriksa"
                            type="text"
                            value={identity.pemeriksa}
                            onChange={(e) =>
                              updateIdentityField("pemeriksa", e.target.value)
                            }
                            placeholder="Mandiri / Nama Pemeriksa"
                            maxLength={120}
                            className={inputBaseClass}
                          />
                        </div>
                      </div>

                      {identityError && (
                        <div
                          role="alert"
                          className="flex items-center gap-2 rounded-xl bg-error-container px-3.5 py-2.5 font-label-md text-label-md text-on-error-container"
                        >
                          <span className="material-symbols-outlined text-[18px] shrink-0">
                            info
                          </span>
                          <span>{identityError}</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Petunjuk Pengisian */}
                    <div className="lg:col-span-5 rounded-xl bg-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-primary">
                        <span className="material-symbols-outlined text-[19px] text-secondary">
                          menu_book
                        </span>
                        <h2 className="font-label-md text-label-md font-bold text-primary">
                          {DASS_INSTRUCTIONS.heading}
                        </h2>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                        {DASS_INSTRUCTIONS.intro}
                      </p>

                      <ul className="flex flex-col gap-2">
                        {DASS_OPTIONS.map((opt) => (
                          <li
                            key={opt.score}
                            className="flex items-start gap-2.5 rounded-lg bg-surface-container-lowest/90 p-2.5"
                          >
                            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary-fixed font-label-sm text-label-sm font-bold text-primary tabular-nums">
                              {opt.score}
                            </span>
                            <div className="min-w-0">
                              <span className="block font-label-sm text-label-sm font-bold text-on-surface">
                                {opt.title}
                              </span>
                              <span className="block font-body-sm text-xs text-on-surface-variant leading-snug">
                                {opt.desc}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                        {DASS_INSTRUCTIONS.guidance}
                      </p>
                    </div>
                  </div>

                  {/* Start CTA Bar */}
                  <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-outline-variant/25 pt-4">
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                        info
                      </span>
                      <span>
                        Skrining ini merupakan pemetaan awal mandiri (bukan
                        diagnosis klinis). Estimasi pengisian 3–5 menit.
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={startScreening}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-label-md text-label-md font-semibold text-on-primary shadow-sm hover:bg-secondary transition-colors cursor-pointer shrink-0"
                    >
                      <span>Mulai Skrining (21 Pernyataan)</span>
                      <span className="material-symbols-outlined text-[18px]">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </motion.section>
              ) : phase === "results" && result && resultAnswers && fullScores ? (
                <motion.section
                  key="screening-results"
                  aria-labelledby="screening-heading"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 16, scale: 0.985 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -12 }
                  }
                  transition={{ duration: 0.32, ease: EASE_OUT }}
                  className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
                >
                  <CultureOrnamentLayer
                    variant="tile"
                    className="opacity-[0.05] bg-action"
                  />

                  <div className="relative flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold block mb-1">
                        {DASS_DOCUMENT_META.classification}
                      </span>
                      <h2
                        id="screening-heading"
                        ref={heading}
                        tabIndex={-1}
                        className="font-headline-sm text-headline-sm font-bold text-on-surface outline-none"
                      >
                        Ringkasan Skrining DASS-21
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
                      <span className="material-symbols-outlined text-[15px] text-secondary">
                        check_circle
                      </span>
                      <span>21/21 Pernyataan Dianalisis</span>
                    </span>
                  </div>

                  {/* Ringkasan Identitas */}
                  {filledIdentityEntries.length > 0 && (
                    <div className="relative rounded-xl bg-surface-container-low p-4">
                      <div className="flex items-center gap-2 text-primary mb-2.5">
                        <span className="material-symbols-outlined text-[18px] text-secondary">
                          badge
                        </span>
                        <h3 className="font-label-md text-label-md font-bold text-primary">
                          Identitas Pemeriksaan
                        </h3>
                      </div>
                      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5">
                        {filledIdentityEntries.map((entry) => (
                          <div key={entry.key} className="min-w-0">
                            <dt className="font-label-sm text-xs text-on-surface-variant">
                              {entry.label}
                            </dt>
                            <dd className="font-label-md text-label-md font-semibold text-on-surface truncate">
                              {entry.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}

                  {/* 3 Domain Result Cards */}
                  <div className="relative grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {resultDomains.map((item) => {
                      const style = getLevelStyle(item.level);
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-xl bg-surface-container-low flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-primary">
                              <span className="material-symbols-outlined text-[18px] text-secondary">
                                {item.icon}
                              </span>
                              <h3 className="font-label-md text-label-md font-bold text-primary">
                                {item.title}
                              </h3>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-bold ${style.badge}`}
                            >
                              {item.level}
                            </span>
                          </div>
                          <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug">
                            {style.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Motivation & Next Steps */}
                  <div
                    className={`relative p-4 rounded-xl flex flex-col gap-2.5 ${
                      needsSupport
                        ? "bg-error-container/60 text-on-error-container"
                        : "bg-surface-container-low text-on-surface"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          needsSupport ? "text-error" : "text-secondary"
                        }`}
                      >
                        {needsSupport ? "support_agent" : "volunteer_activism"}
                      </span>
                      <h3 className="font-label-md text-label-md font-bold">
                        Langkah Selanjutnya
                      </h3>
                    </div>
                    <p className="font-body-sm text-body-sm leading-snug">
                      {result.motivationMessage}
                    </p>
                    <p className="font-body-sm text-body-sm opacity-90 leading-snug">
                      {needsSupport
                        ? "Ceritakan apa yang kamu rasakan kepada orang dewasa atau pendamping yang kamu percayai. Kamu juga bisa meminta mereka menemanimu berkonsultasi dengan tenaga profesional."
                        : "Luangkan waktu untuk merawat diri dengan menulis jurnal, berlatih pernapasan tenang, atau berbagi perasaan dengan orang yang kamu percayai."}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href="/journal"
                        className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          edit_note
                        </span>
                        <span>Tulis Jurnal</span>
                      </Link>
                      <Link
                        href="/game-breath"
                        className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          air
                        </span>
                        <span>Latihan Napas</span>
                      </Link>
                      <Link
                        href="/ai-companion"
                        className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          forum
                        </span>
                        <span>Sahabat AI</span>
                      </Link>
                      {needsSupport && (
                        <a
                          href="tel:119"
                          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-error text-on-error font-label-sm text-label-sm font-semibold shadow-xs hover:opacity-95 transition-opacity"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            call
                          </span>
                          <span>Bantuan Darurat 119</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Save Status Bar */}
                  <div
                    className="relative p-3.5 rounded-xl bg-surface-container/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    role="status"
                  >
                    <div className="flex items-start sm:items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                      <span
                        className={`material-symbols-outlined text-[18px] shrink-0 ${
                          saveStatus === "error"
                            ? "text-error"
                            : "text-secondary"
                        }`}
                      >
                        {saveStatus === "saving"
                          ? "sync"
                          : saveStatus === "saved"
                            ? "cloud_done"
                            : saveStatus === "error"
                              ? "error"
                              : "info"}
                      </span>
                      <span className="leading-snug">
                        {saveStatus === "saving" && "Menyimpan hasil…"}
                        {saveStatus === "saved" &&
                          (xp > 0
                            ? `Hasil tersimpan. +${xp} XP untuk Pohon Harapan.`
                            : "Hasil skrining tersimpan ke riwayat akunmu.")}
                        {saveStatus === "guest" &&
                          "Hasil tersedia di layar ini. Masuk sebelum skrining berikutnya untuk menyimpannya ke akun."}
                        {saveStatus === "error" &&
                          "Penyimpanan hasil belum terkonfirmasi. Kamu bisa mencobanya lagi."}
                        {saveStatus === "idle" &&
                          "Hasil skrining siap ditinjau."}
                      </span>
                    </div>
                    {saveStatus === "guest" && (
                      <Link
                        href="/login?next=/tele-screening"
                        className="inline-flex min-h-11 items-center justify-center px-3.5 py-1.5 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold hover:bg-secondary transition-colors shrink-0"
                      >
                        Masuk Akun
                      </Link>
                    )}
                  </div>

                  {/* Bottom Actions */}
                  <div className="relative pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <Link
                      href="/dashboard#pohon-harapan"
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-semibold hover:bg-secondary transition-all shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        forest
                      </span>
                      <span>Kembali ke Dashboard</span>
                    </Link>
                    {saveStatus === "error" ? (
                      <button
                        type="button"
                        onClick={() => void save(resultAnswers)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          refresh
                        </span>
                        <span>Coba Simpan Lagi</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={restart}
                        disabled={saveStatus === "saving"}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          replay
                        </span>
                        <span>Isi Lagi</span>
                      </button>
                    )}
                  </div>
                </motion.section>
              ) : (
                <motion.section
                  key="screening-question-card"
                  aria-labelledby="screening-heading"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -12 }
                  }
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="overflow-hidden bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4"
                >
                  {/* Sementara saya matikan */}
                  {/* Step indicator & Progress */}
                  {/* <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-label-sm font-label-sm">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-primary font-bold">
                          Soal {current + 1}
                        </span>
                        <span className="text-on-surface-variant">
                          dari {count} Pertanyaan
                        </span>
                      </div>
                      <span className="text-secondary font-semibold tabular-nums">
                        {Math.round((answeredCount / count) * 100)}% Selesai
                      </span>
                    </div>
                    <div
                      className="w-full bg-surface-container h-2 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-label="Jumlah pertanyaan yang dijawab"
                      aria-valuenow={answeredCount}
                      aria-valuemin={0}
                      aria-valuemax={count}
                    >
                      <div
                        className="bg-secondary h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.round((answeredCount / count) * 100)}%` }}
                      />
                    </div>
                  </div> */}

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current}
                      variants={{
                        initial: prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: 28 },
                        enter: {
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.28,
                            ease: EASE_OUT,
                          },
                        },
                        exit: prefersReducedMotion
                          ? { opacity: 0, transition: { duration: 0.1 } }
                          : {
                              opacity: 0,
                              x: -28,
                              transition: { duration: 0.2, ease: EASE_OUT },
                            },
                      }}
                      initial="initial"
                      animate="enter"
                      exit="exit"
                      onAnimationStart={(definition) => {
                        if (definition === "enter" && !initial.current) {
                          heading.current?.focus({ preventScroll: true });
                        }
                      }}
                      className="flex flex-col gap-4"
                    >
                      {/* Question Prompt */}
                      <div>
                        <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold mb-1 block">
                          Refleksi Sepekan Terakhir
                        </span>
                        <h2
                          id="screening-heading"
                          ref={heading}
                          tabIndex={-1}
                          className="font-headline-sm text-headline-sm font-bold text-on-surface leading-snug outline-none"
                        >
                          “{currentQuestion.text}”
                        </h2>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                          {DASS_INSTRUCTIONS.guidance}
                        </p>
                      </div>

                      {/* 4 Compact Interactive Option Cards */}
                      <fieldset
                        role="radiogroup"
                        aria-labelledby="screening-heading"
                        aria-describedby={
                          validationError ? "screening-error" : undefined
                        }
                        className="flex flex-col gap-2.5 border-0 p-0 m-0"
                      >
                        <legend className="sr-only">
                          Skala Pilihan Respon
                        </legend>
                        {DASS_OPTIONS.map((option, idx) => {
                          const isSelected =
                            selectedOption === option.score ||
                            (selectedOption === null &&
                              answers[current] === option.score);
                          const isDimmed =
                            selectedOption !== null &&
                            selectedOption !== option.score;

                          return (
                            <motion.button
                              key={option.score}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={selectedOption !== null}
                              onClick={() => selectAnswer(option.score)}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, y: 10 }
                              }
                              animate={{
                                opacity: isDimmed ? 0.55 : 1,
                                y: 0,
                                scale:
                                  isSelected && !prefersReducedMotion
                                    ? [1, 1.015, 1]
                                    : 1,
                              }}
                              transition={{
                                opacity: { duration: 0.18 },
                                y: {
                                  duration: 0.24,
                                  delay: prefersReducedMotion
                                    ? 0
                                    : idx * 0.035,
                                  ease: EASE_OUT,
                                },
                                scale: {
                                  duration: 0.24,
                                  ease: EASE_OUT,
                                },
                              }}
                              whileHover={
                                selectedOption === null &&
                                !prefersReducedMotion
                                  ? { y: -1.5 }
                                  : undefined
                              }
                              whileTap={
                                selectedOption === null &&
                                !prefersReducedMotion
                                  ? { scale: 0.985 }
                                  : undefined
                              }
                              className={`group relative flex items-start gap-3 p-3 rounded-xl text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                                selectedOption !== null
                                  ? "cursor-default"
                                  : "cursor-pointer"
                              } ${
                                isSelected
                                  ? "bg-surface-container-lowest ring-2 ring-secondary shadow-sm"
                                  : "bg-surface-container-low hover:bg-surface-container"
                              }`}
                            >
                              <div className="pt-0.5">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors duration-200 ${
                                    isSelected
                                      ? "bg-primary"
                                      : "bg-surface-container-lowest"
                                  }`}
                                >
                                  <motion.div
                                    initial={false}
                                    animate={{
                                      scale: isSelected ? 1 : 0,
                                      opacity: isSelected ? 1 : 0,
                                    }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 500,
                                      damping: 26,
                                    }}
                                    className="w-2 h-2 rounded-full bg-white"
                                  />
                                </div>
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex size-5 items-center justify-center rounded bg-surface-container font-label-sm text-xs font-bold text-primary tabular-nums">
                                    {option.score}
                                  </span>
                                  <span
                                    className={`font-label-md text-label-md transition-colors ${
                                      isSelected
                                        ? "text-primary font-bold"
                                        : "text-on-surface font-semibold"
                                    }`}
                                  >
                                    {option.title}
                                  </span>
                                  <AnimatePresence>
                                    {isSelected && (
                                      <motion.span
                                        initial={
                                          prefersReducedMotion
                                            ? { opacity: 0 }
                                            : { opacity: 0, scale: 0.85, x: -4 }
                                        }
                                        animate={{ opacity: 1, scale: 1, x: 0 }}
                                        exit={{ opacity: 0, scale: 0.85 }}
                                        transition={{
                                          duration: 0.18,
                                          ease: EASE_OUT,
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-fixed text-primary text-xs font-semibold"
                                      >
                                        <span className="material-symbols-outlined text-[13px]">
                                          check
                                        </span>
                                        Terpilih
                                      </motion.span>
                                    )}
                                  </AnimatePresence>
                                </div>
                                <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug mt-0.5">
                                  {option.desc}
                                </p>
                              </div>
                            </motion.button>
                          );
                        })}
                      </fieldset>

                      {current === count - 1 && (
                        <p className="font-label-sm text-xs text-on-surface-variant text-center">
                          {DASS_DOCUMENT_META.closingNote}
                        </p>
                      )}

                      {/* Validation Alert */}
                      {validationError && (
                        <div
                          id="screening-error"
                          role="alert"
                          className="flex items-center gap-2 rounded-xl bg-error-container px-3.5 py-2.5 font-label-md text-label-md text-on-error-container"
                        >
                          <span className="material-symbols-outlined text-[18px] shrink-0">
                            info
                          </span>
                          <span>{validationError}</span>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Minimalist Single-Row Footer */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/20 mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-on-surface-variant">
          <p>© 2024 PERMATA Nusantara. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-medium">
            {renderGuardedLink(
              "/jurnal",
              "inline-flex items-center min-h-10 sm:min-h-0 hover:text-primary transition-colors",
              "AI Jurnal Hikmah",
            )}
            {renderGuardedLink(
              "/dashboard#pohon-harapan",
              "inline-flex items-center min-h-10 sm:min-h-0 hover:text-primary transition-colors",
              "Pohon Harapan",
            )}
            <a
              className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-primary transition-colors"
              href="tel:119"
            >
              SafeConnect 119
            </a>
          </div>
          <p className="text-on-surface-variant/80 text-center md:text-right">
            Kepatuhan Perlindungan Data Pribadi Anak (UU PDP No. 27/2022)
          </p>
        </div>
      </footer>
    </div>
  );
}
