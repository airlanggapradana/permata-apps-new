"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import { dassQuestions } from "@/data/dassQuestions";
import { useActivitySubmission } from "@/lib/useActivitySubmission";
import { calculateDASS, interpretDASS } from "@/utils/dassScoring";

const DASS_OPTIONS = [
  {
    score: 0,
    title: "Tidak Pernah",
    desc: "Tidak dialami sama sekali atau tidak pernah terjadi selama sepekan terakhir.",
  },
  {
    score: 1,
    title: "Kadang-kadang",
    desc: "Dialami beberapa kali dalam skala ringan dan biasanya mereda dengan sendirinya.",
  },
  {
    score: 2,
    title: "Cukup Sering",
    desc: "Cukup sering dirasakan dan mulai sedikit mengganggu konsentrasi belajar atau istirahat.",
  },
  {
    score: 3,
    title: "Sering Sekali / Hampir Selalu",
    desc: "Sangat intens dirasakan hampir setiap hari dan membutuhkan bimbingan pendamping.",
  },
] as const;

// Indeks soal DASS-21 yang selaras dengan utils/dassScoring.ts
const DEPRESSION_INDEXES = [2, 4, 9, 12, 15, 16, 20];
const ANXIETY_INDEXES = [1, 3, 6, 8, 14, 18, 19];
const STRESS_INDEXES = [0, 5, 7, 10, 11, 13, 17];

type DomainKey = "anxiety" | "stress" | "depression";

interface DomainMeta {
  key: DomainKey;
  label: string;
  icon: string;
  indexes: number[];
}

const DOMAIN_META: DomainMeta[] = [
  {
    key: "anxiety",
    label: "Kecemasan",
    icon: "sentiment_neutral",
    indexes: ANXIETY_INDEXES,
  },
  {
    key: "stress",
    label: "Stres",
    icon: "mood_bad",
    indexes: STRESS_INDEXES,
  },
  {
    key: "depression",
    label: "Depresi",
    icon: "cloud",
    indexes: DEPRESSION_INDEXES,
  },
];

function getDomainForIndex(index: number): DomainMeta {
  if (ANXIETY_INDEXES.includes(index)) return DOMAIN_META[0];
  if (STRESS_INDEXES.includes(index)) return DOMAIN_META[1];
  return DOMAIN_META[2];
}

function getLevelStyle(level: string) {
  switch (level) {
    case "Normal":
      return {
        badge: "bg-secondary-fixed text-primary",
        bar: "bg-secondary",
        desc: "Respon emosional berada pada rentang stabil dan adaptif.",
      };
    case "Ringan":
      return {
        badge: "bg-primary-fixed text-primary",
        bar: "bg-secondary",
        desc: "Terdapat respons adaptif ringan yang umum muncul pascabencana.",
      };
    case "Sedang":
      return {
        badge: "bg-tertiary-fixed text-on-tertiary-fixed",
        bar: "bg-on-tertiary-container",
        desc: "Tekanan emosional cukup terasa; disarankan jeda relaksasi dan bercerita.",
      };
    case "Berat":
      return {
        badge: "bg-error-container text-on-error-container",
        bar: "bg-error",
        desc: "Beban psikologis tinggi; penting berbicara dengan pendamping atau konselor.",
      };
    default:
      return {
        badge: "bg-error text-on-error",
        bar: "bg-error",
        desc: "Memerlukan perhatian dan dukungan pendamping profesional sesegera mungkin.",
      };
  }
}

export default function TeleScreening() {
  const { culture } = useCulture();
  const { setTreeStats } = useAuth();
  const submission = useActivitySubmission();

  const count = dassQuestions.length;
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(count).fill(null),
  );
  const [current, setCurrent] = useState(0);
  const [resultAnswers, setResultAnswers] = useState<number[] | null>(null);
  const [validationError, setValidationError] = useState("");
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "guest" | "error"
  >("idle");
  const [xp, setXp] = useState(0);
  const [pendingHref, setPendingHref] = useState("/dashboard");

  const heading = useRef<HTMLHeadingElement>(null);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  const initial = useRef(true);

  const answeredCount = answers.filter((answer) => answer !== null).length;
  const hasDraft = !resultAnswers && answeredCount > 0;
  const progressPercent = Math.round((answeredCount / count) * 100);
  const allAnswered = answeredCount === count;

  useEffect(() => {
    if (initial.current && current === 0 && !resultAnswers) return;
    heading.current?.focus();
  }, [current, resultAnswers]);

  useEffect(() => {
    if (!hasDraft) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasDraft]);

  async function save(completedAnswers: number[]) {
    const request = submission.begin({ answers: completedAnswers, culture });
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
    initial.current = false;
    setCurrent(index);
    setValidationError("");
  }

  function submitScreening(nextAnswers: (number | null)[] = answers) {
    const firstMissing = nextAnswers.indexOf(null);
    if (firstMissing !== -1) {
      const remaining = nextAnswers.filter((a) => a === null).length;
      goTo(firstMissing);
      setValidationError(
        `Jawab pertanyaan ini sebelum mengirim hasil. Masih ada ${remaining} soal yang belum terjawab.`,
      );
      return;
    }

    const completed = nextAnswers as number[];
    initial.current = false;
    setValidationError("");
    setResultAnswers(completed);
    void save(completed);
  }

  function advance() {
    if (answers[current] === null) {
      setValidationError("Pilih satu jawaban untuk melanjutkan.");
      return;
    }
    if (current < count - 1) {
      goTo(current + 1);
      return;
    }
    submitScreening(answers);
  }

  function skipForNow() {
    const nextUnansweredAfter = answers.findIndex(
      (answer, idx) => idx > current && answer === null,
    );
    if (nextUnansweredAfter !== -1) {
      goTo(nextUnansweredAfter);
      return;
    }
    const firstUnansweredBefore = answers.findIndex(
      (answer, idx) => idx < current && answer === null,
    );
    if (firstUnansweredBefore !== -1) {
      goTo(firstUnansweredBefore);
      return;
    }
    if (current < count - 1) {
      goTo(current + 1);
    }
  }

  function jumpToDomain(indexes: number[]) {
    const firstUnanswered = indexes.find((idx) => answers[idx] === null);
    goTo(firstUnanswered !== undefined ? firstUnanswered : indexes[0]);
  }

  function restart() {
    setAnswers(Array(count).fill(null));
    setResultAnswers(null);
    setSaveStatus("idle");
    setXp(0);
    goTo(0);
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

  const rawScores = useMemo(
    () => (resultAnswers ? calculateDASS(resultAnswers) : null),
    [resultAnswers],
  );
  const result = useMemo(
    () => (rawScores ? interpretDASS(rawScores) : null),
    [rawScores],
  );

  const currentDomain = getDomainForIndex(current);
  const currentQuestion = dassQuestions[current];
  const canSkip =
    answers.some((answer, idx) => idx !== current && answer === null) ||
    current < count - 1;

  const domainCounts = useMemo(
    () => ({
      anxiety: ANXIETY_INDEXES.filter((idx) => answers[idx] !== null).length,
      stress: STRESS_INDEXES.filter((idx) => answers[idx] !== null).length,
      depression: DEPRESSION_INDEXES.filter((idx) => answers[idx] !== null)
        .length,
    }),
    [answers],
  );

  const liveTriage = useMemo(() => {
    const activeAnswers = resultAnswers ?? answers;
    const filledCount = activeAnswers.filter((a) => a !== null).length;
    if (filledCount === 0) {
      return {
        title: "Kategori: Siap Dimulai",
        subtitle: "Jawab pertanyaan untuk memantau indikator emosi secara langsung",
        icon: "sentiment_satisfied",
        badgeClass: "bg-secondary-fixed text-primary",
        dotClass: "bg-secondary",
        isAlert: false,
      };
    }

    const partialScores = calculateDASS(
      activeAnswers.map((answer) => (answer === null ? 0 : answer)),
    );
    const interp = interpretDASS(partialScores);
    const levels = [
      interp.depressionLevel,
      interp.anxietyLevel,
      interp.stressLevel,
    ];

    if (levels.includes("Sangat Berat") || levels.includes("Berat")) {
      return {
        title: "Kategori: Perlu Perhatian",
        subtitle: "Indikasi tekanan emosional tinggi, siaga pendampingan",
        icon: "emergency",
        badgeClass: "bg-error text-on-error",
        dotClass: "bg-error",
        isAlert: true,
      };
    }
    if (levels.includes("Sedang")) {
      return {
        title: "Kategori: Sedang",
        subtitle: "Terdeteksi fluktuasi emosi, perlu jeda relaksasi",
        icon: "sentiment_neutral",
        badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
        dotClass: "bg-on-tertiary-container",
        isAlert: false,
      };
    }
    if (levels.includes("Ringan")) {
      return {
        title: "Kategori: Ringan",
        subtitle: "Respon adaptif normal pascabencana",
        icon: "sentiment_satisfied",
        badgeClass: "bg-secondary-fixed text-primary",
        dotClass: "bg-secondary",
        isAlert: false,
      };
    }
    return {
      title: "Kategori: Normal",
      subtitle: "Kondisi emosional terpantau stabil & adaptif",
      icon: "sentiment_satisfied",
      badgeClass: "bg-secondary-fixed text-primary",
      dotClass: "bg-secondary",
      isAlert: false,
    };
  }, [answers, resultAnswers]);

  const resultDomains =
    result && rawScores
      ? [
          {
            key: "depression",
            title: "Depresi (D)",
            icon: "cloud",
            level: result.depressionLevel,
            score: rawScores.depression,
          },
          {
            key: "anxiety",
            title: "Kecemasan (A)",
            icon: "sentiment_neutral",
            level: result.anxietyLevel,
            score: rawScores.anxiety,
          },
          {
            key: "stress",
            title: "Stres (S)",
            icon: "mood_bad",
            level: result.stressLevel,
            score: rawScores.stress,
          },
        ]
      : [];

  const needsSupport = resultDomains.some(
    ({ level }) => level === "Berat" || level === "Sangat Berat",
  );

  return (
    <div className="flex flex-col min-h-[calc(100dvh-4.5rem)] w-full bg-canvas text-on-surface">
      {/* Draft Leave Confirmation Dialog */}
      {hasDraft && (
        <dialog
          ref={leaveDialog}
          aria-labelledby="screening-leave-title"
          aria-describedby="screening-leave-description"
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-5 text-on-surface shadow-lg backdrop:bg-black/45"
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
              className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-semibold text-on-primary transition-colors hover:bg-secondary"
              onClick={() => leaveDialog.current?.close()}
            >
              Lanjut mengisi
            </button>
            <Link
              href={pendingHref}
              onClick={() => leaveDialog.current?.close()}
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-surface-container px-4 py-2 font-label-md text-label-md font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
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
                <span>Sensor PII Aktif (Anonim)</span>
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

          {/* Compact Single-Row Hero Header */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary to-primary-container px-5 py-3.5 text-on-primary shadow-sm mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px] text-primary-fixed">
                  {result ? "verified" : "psychology"}
                </span>
              </div>
              <div>
                <h1 className="font-headline-sm text-headline-sm font-bold tracking-tight text-white leading-tight">
                  {result
                    ? "Hasil Triase & Ringkasan Kondisi Emosional"
                    : "Tele-Screening & Deteksi Emosi Mandiri"}
                </h1>
                <p className="font-body-sm text-body-sm text-primary-fixed-dim leading-snug">
                  {result
                    ? "Ringkasan kondisi depresi, kecemasan, dan stres sepekan terakhir. Diagnosis memerlukan penilaian profesional."
                    : "Asesmen psikometrik ramah anak untuk mengenali kecemasan, stres, dan kelelahan emosi pascabencana."}
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-lg shrink-0 self-start sm:self-center">
              <span className="material-symbols-outlined text-[16px] text-secondary-fixed">
                {result ? "military_tech" : "schedule"}
              </span>
              <span className="font-label-sm text-label-sm text-white font-semibold">
                {result
                  ? saveStatus === "saved" && xp > 0
                    ? `+${xp} XP Pohon Harapan`
                    : `${count}/${count} Terjawab`
                  : `${count} Pertanyaan • 4-6 Menit`}
              </span>
            </div>
          </div>

          {/* 12-Column Balanced Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Interactive DASS-21 Questionnaire OR Result (8 Columns) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {result && resultAnswers && rawScores ? (
                <section
                  aria-labelledby="screening-heading"
                  className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
                >
                  <CultureOrnamentLayer variant="tile" className="opacity-[0.05] bg-action" />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold block mb-1">
                        Evaluasi 3 Domain DASS-21
                      </span>
                      <h2
                        id="screening-heading"
                        ref={heading}
                        tabIndex={-1}
                        className="font-headline-sm text-headline-sm font-bold text-on-surface outline-none"
                      >
                        Ringkasan Skrining Mandiri
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
                      <span className="material-symbols-outlined text-[15px] text-secondary">
                        check_circle
                      </span>
                      <span>21/21 Pernyataan Dianalisis</span>
                    </span>
                  </div>

                  {/* 3 Domain Result Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {resultDomains.map((item) => {
                      const style = getLevelStyle(item.level);
                      const pct = Math.min(
                        100,
                        Math.round((item.score / 21) * 100),
                      );
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-3.5"
                        >
                          <div className="flex flex-col gap-1.5">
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
                                className={`px-2 py-0.5 rounded-full font-label-sm text-label-sm font-bold ${style.badge}`}
                              >
                                {item.level}
                              </span>
                            </div>
                            <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug">
                              {style.desc}
                            </p>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
                              <span>Skor Domain</span>
                              <span className="text-primary font-bold tabular-nums">
                                {item.score} / 21
                              </span>
                            </div>
                            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                                style={{ width: `${Math.max(6, pct)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Motivation & Next Steps */}
                  <div
                    className={`p-4 rounded-xl flex flex-col gap-2.5 ${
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
                        className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          edit_note
                        </span>
                        <span>Tulis Jurnal</span>
                      </Link>
                      <Link
                        href="/game-breath"
                        className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          air
                        </span>
                        <span>Latihan Napas</span>
                      </Link>
                      <Link
                        href="/ai-companion"
                        className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-xs hover:bg-primary-fixed/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          forum
                        </span>
                        <span>Sahabat AI</span>
                      </Link>
                      {needsSupport && (
                        <a
                          href="tel:119"
                          className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-error text-on-error font-label-sm text-label-sm font-semibold shadow-xs hover:opacity-95 transition-opacity"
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
                    className="p-3.5 rounded-xl bg-surface-container/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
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
                        {saveStatus === "idle" && "Hasil skrining siap ditinjau."}
                      </span>
                    </div>
                    {saveStatus === "guest" && (
                      <Link
                        href="/login?next=/tele-screening"
                        className="inline-flex min-h-9 items-center justify-center px-3.5 py-1.5 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold hover:bg-secondary transition-colors shrink-0"
                      >
                        Masuk Akun
                      </Link>
                    )}
                  </div>

                  {/* Bottom Actions */}
                  <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <Link
                      href="/dashboard#pohon-harapan"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-semibold hover:bg-secondary transition-all shadow-sm"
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
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors"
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
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          replay
                        </span>
                        <span>Isi Lagi</span>
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <>
                  {/* Category Tracker / Domain Sub-Navigation */}
                  <div className="bg-surface-container-lowest rounded-xl px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      {DOMAIN_META.map((domain) => {
                        const isActive = currentDomain.key === domain.key;
                        const doneCount = domainCounts[domain.key];
                        return (
                          <button
                            key={domain.key}
                            type="button"
                            onClick={() => jumpToDomain(domain.indexes)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-label-sm transition-colors cursor-pointer ${
                              isActive
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {domain.icon}
                            </span>
                            <span>
                              {domain.label} ({doneCount}/7)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-label-sm text-label-sm text-secondary font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">
                        healing
                      </span>
                      <span>Domain: {currentDomain.label}</span>
                    </span>
                  </div>

                  {/* Question Container */}
                  <section
                    aria-labelledby="screening-heading"
                    className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4"
                  >
                    {/* Step indicator & Progress */}
                    <div className="flex flex-col gap-1.5">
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
                          {progressPercent}% Selesai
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
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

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
                        Ingatlah kejadian dalam 7 hari terakhir. Pilihlah opsi
                        yang paling mewakili keadaan hatimu tanpa takut dinilai
                        salah.
                      </p>
                    </div>

                    {/* 4 Compact Interactive Option Cards */}
                    <fieldset
                      aria-labelledby="screening-heading"
                      aria-describedby={
                        validationError ? "screening-error" : undefined
                      }
                      className="flex flex-col gap-2.5 border-0 p-0 m-0"
                    >
                      <legend className="sr-only">Skala Pilihan Respon</legend>
                      {DASS_OPTIONS.map((option) => {
                        const isSelected = answers[current] === option.score;
                        return (
                          <label
                            key={option.score}
                            className={`group relative flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-secondary ${
                              isSelected
                                ? "bg-surface-container-lowest ring-2 ring-secondary shadow-sm"
                                : "bg-surface-container-low hover:bg-surface-container"
                            }`}
                          >
                            <div className="pt-0.5">
                              <input
                                className="sr-only peer"
                                name={`dass_q${current + 1}`}
                                type="radio"
                                value={option.score}
                                checked={isSelected}
                                onChange={() => {
                                  setAnswers((previous) =>
                                    previous.map((answer, idx) =>
                                      idx === current ? option.score : answer,
                                    ),
                                  );
                                  setValidationError("");
                                }}
                              />
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                  isSelected
                                    ? "bg-primary"
                                    : "bg-surface-container-lowest"
                                }`}
                              >
                                <div
                                  className={`w-2 h-2 rounded-full bg-white transition-opacity ${
                                    isSelected ? "opacity-100" : "opacity-0"
                                  }`}
                                />
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`font-label-md text-label-md ${
                                      isSelected
                                        ? "text-primary font-bold"
                                        : "text-on-surface font-semibold"
                                    }`}
                                  >
                                    {option.title}
                                  </span>
                                  {isSelected && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-fixed text-primary text-xs font-semibold">
                                      <span className="material-symbols-outlined text-[13px]">
                                        check
                                      </span>
                                      Terpilih
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`font-label-sm text-label-sm px-2 py-0.5 rounded ${
                                    isSelected
                                      ? "text-secondary font-bold bg-secondary-fixed/50"
                                      : "text-on-surface-variant bg-surface-container"
                                  }`}
                                >
                                  Skor {option.score}
                                </span>
                              </div>
                              <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug mt-0.5">
                                {option.desc}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </fieldset>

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

                    {/* Quick Submit Notice when all 21 answered before last index */}
                    {allAnswered && current < count - 1 && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-secondary-fixed/40 px-3.5 py-2.5 text-primary">
                        <span className="font-body-sm text-body-sm font-medium leading-snug">
                          Semua {count} pertanyaan sudah terjawab. Kamu bisa
                          langsung melihat hasil skrining sekarang.
                        </span>
                        <button
                          type="button"
                          onClick={() => submitScreening(answers)}
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold hover:bg-secondary transition-colors shrink-0"
                        >
                          <span>Lihat Hasil</span>
                          <span className="material-symbols-outlined text-[16px]">
                            check_circle
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Bottom Navigation Action Bar */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <button
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        type="button"
                        disabled={current === 0}
                        onClick={() => goTo(current - 1)}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          arrow_back
                        </span>
                        <span>Sebelumnya</span>
                      </button>

                      <div className="w-full sm:w-auto flex items-center gap-2.5">
                        {canSkip && (
                          <button
                            className="w-1/2 sm:w-auto px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low font-label-md text-label-md font-medium transition-colors"
                            type="button"
                            onClick={skipForNow}
                          >
                            Lewati Sementara
                          </button>
                        )}
                        <button
                          className={`${
                            canSkip ? "w-1/2 sm:w-auto" : "w-full sm:w-auto"
                          } inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-semibold hover:bg-secondary transition-all shadow-sm`}
                          type="button"
                          onClick={advance}
                        >
                          <span>
                            {current + 1 === count
                              ? "Lihat Hasil"
                              : "Selanjutnya"}
                          </span>
                          <span className="material-symbols-outlined text-[18px]">
                            {current + 1 === count
                              ? "check_circle"
                              : "arrow_forward"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>

            {/* RIGHT COLUMN: Minimalist Live Triage & SafeConnect 119 (4 Columns) */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              {/* Live Triage Indicator Card */}
              <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase font-semibold">
                    Live Triase Psikologis
                  </span>
                  <span className="relative flex h-2.5 w-2.5">
                    <span
                      className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${liveTriage.dotClass}`}
                    />
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${liveTriage.dotClass}`}
                    />
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-surface-container-low flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${liveTriage.badgeClass}`}
                  >
                    <span className="material-symbols-outlined text-[24px]">
                      {liveTriage.icon}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-headline-sm text-headline-sm font-bold text-primary leading-tight">
                      {liveTriage.title}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug">
                      {liveTriage.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant bg-surface-container/50 p-3 rounded-xl">
                  <span className="material-symbols-outlined text-secondary text-[18px] shrink-0 mt-0.5">
                    security
                  </span>
                  <span className="leading-snug">
                    Jawaban dienkripsi di browser tanpa menyimpan nama lengkap.
                  </span>
                </div>
              </div>

              {/* Compact SafeConnect 119 Emergency Card */}
              <div
                className={`bg-error-container text-on-error-container rounded-xl p-5 shadow-sm flex flex-col gap-3 transition-all ${
                  liveTriage.isAlert || needsSupport
                    ? "ring-2 ring-error shadow-md"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-error text-on-error flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">
                        call
                      </span>
                    </div>
                    <h4 className="font-label-md text-label-md font-bold text-on-error-container">
                      Siaga SafeConnect 119
                    </h4>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-on-error-container text-error-container text-[11px] font-bold shrink-0">
                    24 Jam
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-error-container/90 leading-snug">
                  Butuh bantuan segera untuk serangan panik atau sesak
                  emosional?
                </p>
                <a
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-error text-on-error font-label-md text-label-md font-bold shadow-sm hover:opacity-95 transition-opacity"
                  href="tel:119"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    emergency
                  </span>
                  <span>Hubungi SafeConnect 119</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Minimalist Single-Row Footer */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/20 mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-on-surface-variant">
          <p>© 2024 PERMATA Nusantara. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 font-medium">
            {renderGuardedLink(
              "/jurnal",
              "hover:text-primary transition-colors",
              "AI Jurnal Hikmah",
            )}
            {renderGuardedLink(
              "/dashboard#pohon-harapan",
              "hover:text-primary transition-colors",
              "Pohon Harapan",
            )}
            <a
              className="hover:text-primary transition-colors"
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
