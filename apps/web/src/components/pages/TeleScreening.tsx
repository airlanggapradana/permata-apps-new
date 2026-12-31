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
  type DassInterpretation,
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

interface LevelVisualStyle {
  step: 1 | 2 | 3 | 4 | 5;
  badge: string;
  iconBox: string;
  meterFill: string;
  recCard: string;
  recBadge: string;
  recMeta: string;
  recText: string;
  recIconColor: string;
  desc: string;
}

function getLevelStyle(level: DassLevel): LevelVisualStyle {
  switch (level) {
    case "Normal":
      return {
        step: 1,
        badge: "bg-[#DCFCE7] text-[#14532D]",
        iconBox: "bg-[#DCFCE7] text-[#14532D]",
        meterFill: "bg-[#15803D]",
        recCard: "bg-[#DCFCE7]",
        recBadge: "bg-[#15803D] text-white",
        recMeta: "text-[#14532D]",
        recText: "text-[#14532D]",
        recIconColor: "text-[#15803D]",
        desc: "Respon emosional berada pada rentang stabil dan adaptif.",
      };
    case "Ringan":
      return {
        step: 2,
        badge: "bg-[#C5E6E1] text-[#005C55]",
        iconBox: "bg-[#C5E6E1] text-[#005C55]",
        meterFill: "bg-[#005C55]",
        recCard: "bg-[#C5E6E1]",
        recBadge: "bg-[#005C55] text-white",
        recMeta: "text-[#003733]",
        recText: "text-[#003733]",
        recIconColor: "text-[#005C55]",
        desc: "Terdapat respons adaptif ringan yang umum muncul pascabencana.",
      };
    case "Sedang":
      return {
        step: 3,
        badge: "bg-[#FEF3C7] text-[#78350F]",
        iconBox: "bg-[#FEF3C7] text-[#78350F]",
        meterFill: "bg-[#B45309]",
        recCard: "bg-[#FEF3C7]",
        recBadge: "bg-[#B45309] text-white",
        recMeta: "text-[#78350F]",
        recText: "text-[#78350F]",
        recIconColor: "text-[#B45309]",
        desc: "Tekanan emosional cukup terasa; disarankan jeda relaksasi dan bercerita.",
      };
    case "Berat":
      return {
        step: 4,
        badge: "bg-[#FFEDD5] text-[#7C2D12]",
        iconBox: "bg-[#FFEDD5] text-[#7C2D12]",
        meterFill: "bg-[#C2410C]",
        recCard: "bg-[#FFEDD5]",
        recBadge: "bg-[#C2410C] text-white",
        recMeta: "text-[#7C2D12]",
        recText: "text-[#7C2D12]",
        recIconColor: "text-[#C2410C]",
        desc: "Beban psikologis tinggi; penting berbicara dengan pendamping atau konselor.",
      };
    default:
      return {
        step: 5,
        badge: "bg-[#BA1A1A] text-white",
        iconBox: "bg-[#FFDAD6] text-[#93000A]",
        meterFill: "bg-[#BA1A1A]",
        recCard: "bg-[#FFDAD6]",
        recBadge: "bg-[#BA1A1A] text-white",
        recMeta: "text-[#93000A]",
        recText: "text-[#93000A]",
        recIconColor: "text-[#BA1A1A]",
        desc: "Memerlukan perhatian dan dukungan pendamping profesional sesegera mungkin.",
      };
  }
}

function getScaleBadgeClass(score: 0 | 1 | 2 | 3): string {
  switch (score) {
    case 0:
      return "bg-[#E5E9E7] text-[#181C1C]";
    case 1:
      return "bg-[#C5E6E1] text-[#005C55]";
    case 2:
      return "bg-[#FEF3C7] text-[#78350F]";
    case 3:
      return "bg-[#FFEDD5] text-[#7C2D12]";
  }
}

function getDomainIcon(domain: DassDomain): string {
  switch (domain) {
    case "depression":
      return "cloud";
    case "anxiety":
      return "sentiment_stressed";
    case "stress":
      return "sentiment_dissatisfied";
  }
}

interface ActionRecommendation {
  key: DassDomain;
  domainLabel: string;
  level: DassLevel;
  style: LevelVisualStyle;
  priorityTag: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaIcon: string;
  href: string;
  tieOrder: number;
}

function buildRecommendations(
  result: DassInterpretation,
): ActionRecommendation[] {
  const anxietyStyle = getLevelStyle(result.anxietyLevel);
  const depressionStyle = getLevelStyle(result.depressionLevel);
  const stressStyle = getLevelStyle(result.stressLevel);

  const anxietyCopy: Record<
    DassLevel,
    { tag: string; title: string; desc: string }
  > = {
    "Sangat Berat": {
      tag: "Prioritas Utama",
      title: "Bicara dengan Pendamping",
      desc: "Skor kecemasanmu berada di tingkat sangat berat. Segera ceritakan kondisimu ke orang dewasa tepercaya, konselor sekolah, atau Sahabat AI.",
    },
    Berat: {
      tag: "Perlu Dukungan",
      title: "Bicara dengan Pendamping",
      desc: "Rasa cemas yang kamu alami cukup tinggi. Berbagi cerita dengan orang dewasa tepercaya atau Sahabat AI dapat membantu menenangkan pikiranmu.",
    },
    Sedang: {
      tag: "Tenangkan Pikiran",
      title: "Ceritakan Kekhawatiranmu",
      desc: "Kecemasan mulai terasa mengganggu aktivitasmu. Ajak Sahabat AI berdiskusi untuk menyusun langkah kecil agar merasa lebih aman.",
    },
    Ringan: {
      tag: "Jaga Ketenangan",
      title: "Sapa Sahabat AI",
      desc: "Ada sedikit rasa waswas yang wajar muncul. Kamu bisa berdiskusi ringan dengan Sahabat AI untuk melatih ketenangan diri.",
    },
    Normal: {
      tag: "Tetap Stabil",
      title: "Pertahankan Rasa Aman",
      desc: "Tingkat kecemasanmu berada di rentang stabil. Sahabat AI tetap siap menemani kapan pun kamu ingin berbagi cerita.",
    },
  };

  const depressionCopy: Record<
    DassLevel,
    { tag: string; title: string; desc: string }
  > = {
    "Sangat Berat": {
      tag: "Prioritas Utama",
      title: "Urai Beban & Cari Bantuan",
      desc: "Perasaan sedih atau hampa terasa sangat berat. Tuangkan isi hatimu di jurnal dan segera minta bantuan pendamping atau konselor.",
    },
    Berat: {
      tag: "Dukungan Diri",
      title: "Urai Beban Lewat Jurnal",
      desc: "Jangan memendam emosi sendirian. Tuliskan hal yang paling mengganjal hari ini agar lebih mudah dibagikan saat sesi konseling.",
    },
    Sedang: {
      tag: "Refleksi Diri",
      title: "Catat Perasaanmu di Jurnal",
      desc: "Suasana hatimu sedang cukup terbebani. Menulis Jurnal Hikmah membantu mengurai pikiran dan menemukan hal kecil yang menguatkan.",
    },
    Ringan: {
      tag: "Rawat Suasana Hati",
      title: "Tulis Jurnal Singkat",
      desc: "Sedikit rasa lelah emosional wajar terjadi. Luangkan beberapa menit menulis jurnal untuk menjaga keseimbangan hatimu.",
    },
    Normal: {
      tag: "Apresiasi Diri",
      title: "Simpan Syukur di Jurnal",
      desc: "Suasana hatimu terjaga dengan baik. Catat hal-hal positif hari ini di Jurnal Hikmah untuk memperkuat resiliensimu.",
    },
  };

  const stressCopy: Record<
    DassLevel,
    { tag: string; title: string; desc: string }
  > = {
    "Sangat Berat": {
      tag: "Prioritas Utama",
      title: "Turunkan Ketegangan Segera",
      desc: "Tingkat stresmu sangat tinggi. Berhenti sejenak, lakukan latihan napas terpandu, dan hubungi orang dewasa atau konselor terdekat.",
    },
    Berat: {
      tag: "Redakan Tekanan",
      title: "Jeda & Latihan Napas",
      desc: "Ketegangan emosionalmu cukup tinggi. Ambil waktu jeda sekarang untuk latihan pernapasan terpandu dan kurangi beban aktivitas.",
    },
    Sedang: {
      tag: "Regulasi Harian",
      title: "Jeda Relaksasi 5 Menit",
      desc: "Beri tubuhmu waktu istirahat dari layar dan tugas. Lakukan teknik pernapasan 4-7-8 serta jaga waktu tidur yang cukup malam ini.",
    },
    Ringan: {
      tag: "Jeda Ringan",
      title: "Latihan Napas Tenang",
      desc: "Tekanan ringan bisa diredakan dengan jeda singkat. Lakukan beberapa siklus napas dalam agar tubuh dan pikiran kembali rileks.",
    },
    Normal: {
      tag: "Keseimbangan Baik",
      title: "Latihan Relaksasi Rutin",
      desc: "Pengelolaan stresmu sudah sangat baik. Tetap sempatkan latihan pernapasan singkat untuk menjaga kebugaran pikiran.",
    },
  };

  const items: ActionRecommendation[] = [
    {
      key: "anxiety",
      domainLabel: DASS_DOMAINS.anxiety.label,
      level: result.anxietyLevel,
      style: anxietyStyle,
      priorityTag: anxietyCopy[result.anxietyLevel].tag,
      title: anxietyCopy[result.anxietyLevel].title,
      description: anxietyCopy[result.anxietyLevel].desc,
      ctaLabel: "Konsultasi Sahabat AI",
      ctaIcon: "forum",
      href: "/ai-companion",
      tieOrder: 0,
    },
    {
      key: "depression",
      domainLabel: DASS_DOMAINS.depression.label,
      level: result.depressionLevel,
      style: depressionStyle,
      priorityTag: depressionCopy[result.depressionLevel].tag,
      title: depressionCopy[result.depressionLevel].title,
      description: depressionCopy[result.depressionLevel].desc,
      ctaLabel: "Tulis Jurnal Hikmah",
      ctaIcon: "edit_note",
      href: "/journal",
      tieOrder: 1,
    },
    {
      key: "stress",
      domainLabel: DASS_DOMAINS.stress.label,
      level: result.stressLevel,
      style: stressStyle,
      priorityTag: stressCopy[result.stressLevel].tag,
      title: stressCopy[result.stressLevel].title,
      description: stressCopy[result.stressLevel].desc,
      ctaLabel: "Mulai Latihan Napas",
      ctaIcon: "air",
      href: "/game-breath",
      tieOrder: 2,
    },
  ];

  return items.sort(
    (a, b) => b.style.step - a.style.step || a.tieOrder - b.tieOrder,
  );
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
        prev.nama || namaTouched.current
          ? prev
          : { ...prev, nama: defaultName },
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
        (
          entry,
        ): entry is { key: keyof DassIdentity; label: string; value: string } =>
          entry !== null,
      );
  }, [sanitizedIdentity]);

  const extraIdentityEntries = useMemo(
    () =>
      filledIdentityEntries.filter(
        (entry) => entry.key !== "tanggalPemeriksaan",
      ),
    [filledIdentityEntries],
  );

  const formattedExamDate = useMemo(() => {
    const rawDate = sanitizedIdentity?.tanggalPemeriksaan || getLocalIsoDate();
    return formatExamDate(rawDate);
  }, [sanitizedIdentity?.tanggalPemeriksaan]);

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
          icon: getDomainIcon("depression"),
          level: result.depressionLevel,
        },
        {
          key: "anxiety",
          title: DASS_DOMAINS.anxiety.title,
          icon: getDomainIcon("anxiety"),
          level: result.anxietyLevel,
        },
        {
          key: "stress",
          title: DASS_DOMAINS.stress.title,
          icon: getDomainIcon("stress"),
          level: result.stressLevel,
        },
      ]
    : [];

  const recommendations = useMemo(
    () => (result ? buildRecommendations(result) : []),
    [result],
  );

  const needsSupport = resultDomains.some(
    ({ level }) => level === "Berat" || level === "Sangat Berat",
  );

  const inputBaseClass =
    "w-full min-h-11 rounded-[12px] border border-[#BDC9C6] bg-[#F1F4F3] px-4 py-2.5 text-sm text-[#181C1C] placeholder:text-[#3E4947]/70 focus:border-[#005C55] focus:bg-white focus:ring-2 focus:ring-[#C5E6E1] focus:outline-none transition-colors duration-150";

  return (
    <div className="flex flex-col min-h-[calc(100dvh-4.5rem)] w-full bg-[#F7FAF8] text-[#181C1C]">
      {/* Draft Leave Confirmation Dialog */}
      {hasDraft && (
        <dialog
          ref={leaveDialog}
          aria-labelledby="screening-leave-title"
          aria-describedby="screening-leave-description"
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-[24px] border border-[#BDC9C6] bg-white p-6 text-[#181C1C] shadow-lg backdrop:bg-black/45"
        >
          <div className="flex items-center gap-2.5 text-[#005C55]">
            <span className="inline-flex size-9 items-center justify-center rounded-[12px] bg-[#FEF3C7] text-[#B45309]">
              <span className="material-symbols-outlined text-[20px]">
                warning
              </span>
            </span>
            <h2
              id="screening-leave-title"
              className="font-display text-lg font-bold text-[#181C1C]"
            >
              Keluar dari skrining?
            </h2>
          </div>
          <p
            id="screening-leave-description"
            className="mt-3 text-sm leading-relaxed text-[#3E4947]"
          >
            {answeredCount} jawaban yang sudah kamu isi akan terhapus saat
            meninggalkan halaman ini.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#005C55] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] cursor-pointer"
              onClick={() => leaveDialog.current?.close()}
            >
              Lanjut mengisi
            </button>
            <Link
              href={pendingHref}
              onClick={() => leaveDialog.current?.close()}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#BDC9C6] bg-white px-5 py-2.5 text-sm font-semibold text-[#181C1C] transition-colors hover:bg-[#F1F4F3]"
            >
              Keluar
            </Link>
          </div>
        </dialog>
      )}

      {/* Sub-header Context & Trust Bar */}
      <div className="w-full bg-[#F1F4F3] border-b border-[#BDC9C6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#3E4947]"
          >
            {renderGuardedLink(
              "/",
              "inline-flex items-center gap-1 hover:text-[#181C1C] transition-colors",
              <>
                <span
                  className="material-symbols-outlined text-[16px] text-[#005C55]"
                  aria-hidden="true"
                >
                  home
                </span>
                <span>Beranda</span>
              </>,
            )}
            <span aria-hidden="true" className="text-[#6E7977]">
              /
            </span>
            {renderGuardedLink(
              "/dashboard",
              "hover:text-[#181C1C] transition-colors",
              "Modul Resiliensi",
            )}
            <span aria-hidden="true" className="text-[#6E7977]">
              /
            </span>
            <span className="text-[#181C1C] font-semibold">
              Tele-Screening DASS-21 Adaptif
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#BDC9C6] text-[#3E4947] text-xs font-semibold">
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                lock
              </span>
              <span>Rahasia · Keperluan Terbatas</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 flex flex-col gap-6">
        <AnimatePresence mode="wait" initial={false}>
          {phase === "intro" ? (
            <motion.div
              key="screening-intro"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }
              }
              transition={{ duration: 0.24, ease: EASE_OUT }}
              className="flex flex-col gap-6"
            >
              {/* Bento Hero Header */}
              <section
                aria-labelledby="screening-intro-heading"
                className="relative overflow-hidden bg-[#D9E5E2] rounded-[24px] p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <CultureOrnamentLayer
                  variant="tile"
                  className="opacity-[0.04] bg-action"
                />

                <div className="relative flex flex-col gap-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#005C55] text-white text-xs font-semibold tracking-wide uppercase">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        shield_lock
                      </span>
                      <span>RAHASIA · KEPERLUAN TERBATAS</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#181C1C] font-mono text-[13px] font-medium tabular-nums">
                      <span
                        className="material-symbols-outlined text-[15px] text-[#005C55]"
                        aria-hidden="true"
                      >
                        schedule
                      </span>
                      <span>3–5 menit</span>
                    </span>
                  </div>
                  <h1
                    id="screening-intro-heading"
                    className="font-display text-[28px] sm:text-[36px] leading-[1.2] font-bold tracking-[-0.02em] text-[#181C1C] text-balance"
                  >
                    Kuesioner {DASS_DOCUMENT_META.title}
                  </h1>
                  <p className="text-sm leading-relaxed text-[#3E4947] text-pretty">
                    {DASS_DOCUMENT_META.subtitle} — Lengkapi data identitas
                    pemeriksaan dan baca petunjuk pengisian sebelum memulai.
                  </p>
                </div>

                {/* 2-Step Bento Progress Card */}
                <div className="relative bg-white rounded-[18px] p-4 flex flex-col gap-2 shrink-0 lg:min-w-64 shadow-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[#3E4947]">
                      Progres Skrining
                    </span>
                    <span className="font-mono text-[13px] font-medium text-[#005C55] tabular-nums">
                      21 Pernyataan
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
                    <div className="h-2 rounded-full bg-[#005C55]" />
                    <div className="h-2 rounded-full bg-[#E5E9E7]" />
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <span className="text-sm font-semibold text-[#181C1C]">
                      1. Identitas &amp; Petunjuk
                    </span>
                    <span className="text-xs text-[#3E4947]">2. 21 Soal</span>
                  </div>
                </div>
              </section>

              {/* 12-Column Bento Split: Identity Form + Color-Coded Scale */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 Columns: Identity Form Bento */}
                <article className="lg:col-span-7 bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-6">
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-[14px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                        <span
                          className="material-symbols-outlined text-[20px]"
                          aria-hidden="true"
                        >
                          badge
                        </span>
                      </span>
                      <div className="flex flex-col">
                        <h2 className="font-display text-lg font-bold text-[#181C1C]">
                          Identitas Pemeriksaan
                        </h2>
                        <span className="text-xs text-[#3E4947]">
                          Boleh dikosongkan sebagian untuk pengisian anonim
                        </span>
                      </div>
                    </div>
                  </header>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      startScreening();
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    {/* Nomor */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-nomor"
                        className="text-xs font-semibold text-[#181C1C]"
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
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-nama"
                        className="text-xs font-semibold text-[#181C1C]"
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

                    {/* Jenis Kelamin (Pill Segmented Control) */}
                    <div className="flex flex-col gap-1.5">
                      <span
                        id="dass-gender-label"
                        className="text-xs font-semibold text-[#181C1C]"
                      >
                        {DASS_IDENTITY_LABELS.jenisKelamin}
                      </span>
                      <div
                        role="radiogroup"
                        aria-labelledby="dass-gender-label"
                        className="grid grid-cols-2 gap-1 p-1 min-h-11 rounded-full bg-[#F1F4F3] border border-[#BDC9C6]"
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
                              className={`py-2 px-3 rounded-full text-sm font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] ${
                                active
                                  ? "bg-[#005C55] text-white shadow-sm"
                                  : "text-[#3E4947] hover:text-[#181C1C]"
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Usia */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-usia"
                        className="text-xs font-semibold text-[#181C1C]"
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
                          className={`${inputBaseClass} pr-16 font-mono tabular-nums`}
                        />
                        <span className="pointer-events-none absolute right-4 text-xs text-[#3E4947]">
                          tahun
                        </span>
                      </div>
                    </div>

                    {/* Pendidikan Terakhir */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-pendidikan"
                        className="text-xs font-semibold text-[#181C1C]"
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
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-pekerjaan"
                        className="text-xs font-semibold text-[#181C1C]"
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
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-tanggal"
                        className="text-xs font-semibold text-[#181C1C]"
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
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>

                    {/* Pemeriksa */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="dass-pemeriksa"
                        className="text-xs font-semibold text-[#181C1C]"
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
                  </form>

                  {identityError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-[14px] bg-[#FFDAD6] px-4 py-3 text-sm font-medium text-[#93000A]"
                    >
                      <span
                        className="material-symbols-outlined text-[18px] shrink-0"
                        aria-hidden="true"
                      >
                        info
                      </span>
                      <span>{identityError}</span>
                    </div>
                  )}
                </article>

                {/* Right 5 Columns: Petunjuk Pengisian Bento */}
                <aside className="lg:col-span-5 bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-4">
                  <header className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-[14px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        menu_book
                      </span>
                    </span>
                    <div className="flex flex-col">
                      <h2 className="font-display text-lg font-bold text-[#181C1C]">
                        {DASS_INSTRUCTIONS.heading}
                      </h2>
                      <span className="text-xs text-[#3E4947]">
                        Skala penilaian 1 minggu terakhir
                      </span>
                    </div>
                  </header>

                  <ul className="flex flex-col gap-2.5">
                    {DASS_OPTIONS.map((opt) => (
                      <li
                        key={opt.score}
                        className="bg-[#F1F4F3] rounded-[18px] p-3.5 flex items-start gap-3"
                      >
                        <span
                          aria-hidden="true"
                          className={`shrink-0 mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full ${getScaleBadgeClass(opt.score)}`}
                        >
                          <span className="w-2 h-2 rounded-full bg-current" />
                        </span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-semibold text-[#181C1C]">
                            {opt.title}
                          </span>
                          <p className="text-xs leading-relaxed text-[#3E4947]">
                            {opt.desc}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                    {DASS_INSTRUCTIONS.guidance}
                  </p>
                </aside>
              </section>

              {/* Bottom Floating Action Dock */}
              <section className="bg-white border border-[#BDC9C6] rounded-[24px] px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-2.5 text-[#3E4947]">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#005C55] shrink-0"
                    aria-hidden="true"
                  >
                    info
                  </span>
                  <p className="text-sm">
                    Skrining ini merupakan pemetaan awal mandiri (bukan
                    diagnosis klinis).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={startScreening}
                  className="shrink-0 w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#005C55] text-white text-sm font-semibold transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>Mulai Skrining (21 Pernyataan)</span>
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </button>
              </section>
            </motion.div>
          ) : phase === "results" && result && resultAnswers && fullScores ? (
            <motion.div
              key="screening-results"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 16, scale: 0.99 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }
              }
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="flex flex-col gap-6"
            >
              {/* Bento Summary Hero */}
              <section
                aria-labelledby="screening-heading"
                className="relative overflow-hidden bg-[#D9E5E2] rounded-[24px] p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <CultureOrnamentLayer
                  variant="tile"
                  className="opacity-[0.04] bg-action"
                />

                <div className="relative flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#005C55] text-white text-xs font-semibold tracking-wide uppercase">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        shield_lock
                      </span>
                      <span>RAHASIA · KEPERLUAN TERBATAS</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-semibold tabular-nums">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <span>21/21 Pernyataan Dianalisis</span>
                    </span>
                  </div>
                  <h1
                    id="screening-heading"
                    ref={heading}
                    tabIndex={-1}
                    className="font-display text-[28px] sm:text-[36px] leading-[1.2] font-bold tracking-[-0.02em] text-[#181C1C] outline-none text-balance"
                  >
                    Ringkasan Skrining
                  </h1>
                </div>

                {/* Identitas Pemeriksaan Bento Pill */}
                <div className="relative bg-white rounded-[18px] px-5 py-4 flex items-center gap-4 shrink-0 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-[12px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        calendar_today
                      </span>
                    </span>
                    <div className="flex flex-col">
                      <span className="text-xs text-[#3E4947]">
                        Tanggal Pemeriksaan
                      </span>
                      <span className="font-mono text-[13px] font-medium text-[#181C1C] tabular-nums">
                        {formattedExamDate}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Ringkasan Identitas Tambahan (hanya tampil bila ada field selain tanggal) */}
              {extraIdentityEntries.length > 0 && (
                <section
                  aria-label="Identitas Pemeriksaan"
                  className="bg-white border border-[#BDC9C6] rounded-[24px] px-6 py-4 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-center gap-2 text-[#005C55]">
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      badge
                    </span>
                    <h2 className="text-sm font-bold text-[#181C1C]">
                      Identitas Pemeriksaan
                    </h2>
                  </div>
                  <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-2.5">
                    {extraIdentityEntries.map((entry) => (
                      <div key={entry.key} className="min-w-0">
                        <dt className="text-xs text-[#3E4947]">
                          {entry.label}
                        </dt>
                        <dd className="text-sm font-semibold text-[#181C1C] truncate">
                          {entry.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {/* 3-Column Bento Psychological Domain Results */}
              <section
                aria-label="Hasil Domain Psikologis"
                className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
              >
                {resultDomains.map((item) => {
                  const style = getLevelStyle(item.level);
                  return (
                    <article
                      key={item.key}
                      className="h-full bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="flex flex-col gap-4">
                        <header className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0 ${style.iconBox}`}
                            >
                              <span
                                className="material-symbols-outlined text-[22px]"
                                aria-hidden="true"
                              >
                                {item.icon}
                              </span>
                            </span>
                            <h2 className="font-display text-lg font-bold text-[#181C1C] truncate">
                              {item.title}
                            </h2>
                          </div>
                          <span
                            role="status"
                            className={`shrink-0 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${style.badge}`}
                          >
                            {item.level}
                          </span>
                        </header>

                        {/* 5-Segment Pill Meter */}
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex-1 grid grid-cols-5 gap-1.5"
                            role="img"
                            aria-label={`Tingkat keparahan ${style.step} dari 5`}
                          >
                            {[1, 2, 3, 4, 5].map((segment) => (
                              <span
                                key={segment}
                                className={`h-2.5 rounded-full ${
                                  segment <= style.step
                                    ? style.meterFill
                                    : "bg-[#E5E9E7]"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[13px] font-medium text-[#3E4947] tabular-nums">
                            {style.step}/5
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-[#3E4947] text-pretty">
                          {style.desc}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </section>

              {/* Rekomendasi Untukmu (What to Do Based on Results) */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-6">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#BDC9C6] pb-4">
                  <div className="flex items-start sm:items-center gap-3">
                    <span className="w-11 h-11 rounded-[16px] bg-[#C5E6E1] text-[#005C55] flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[22px]"
                        aria-hidden="true"
                      >
                        lightbulb
                      </span>
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#181C1C]">
                          Rekomendasi Untukmu
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#C5E6E1] text-[#005C55] text-xs font-semibold">
                          What to Do
                        </span>
                      </div>
                      <p className="text-sm text-[#3E4947] text-pretty">
                        Langkah praktis yang disesuaikan dengan hasil skrining
                        Depresi ({result.depressionLevel}), Kecemasan (
                        {result.anxietyLevel}), dan Stres ({result.stressLevel}
                        ).
                      </p>
                    </div>
                  </div>

                  {needsSupport && (
                    <a
                      href="tel:119"
                      className="shrink-0 inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#BA1A1A] text-white text-sm font-semibold transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BA1A1A] focus-visible:ring-offset-2"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        call
                      </span>
                      <span>Bantuan Darurat 119</span>
                    </a>
                  )}
                </header>

                {/* 3-Column Actionable Recommendations */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.key}
                      className={`${rec.style.recCard} rounded-[18px] p-5 sm:p-6 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${rec.style.recBadge}`}
                          >
                            {rec.priorityTag}
                          </span>
                          <span
                            className={`text-xs font-semibold tabular-nums ${rec.style.recMeta}`}
                          >
                            {rec.domainLabel} · {rec.style.step}/5
                          </span>
                        </div>
                        <h3
                          className={`text-base font-bold pt-1 ${rec.style.recText}`}
                        >
                          {rec.title}
                        </h3>
                        <p
                          className={`text-xs leading-relaxed text-pretty ${rec.style.recText}`}
                        >
                          {rec.description}
                        </p>
                      </div>

                      <Link
                        href={rec.href}
                        className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#181C1C] border border-[#BDC9C6] text-xs font-semibold transition-colors duration-150 hover:bg-[#F1F4F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55]"
                      >
                        <span
                          className={`material-symbols-outlined text-[17px] ${rec.style.recIconColor}`}
                          aria-hidden="true"
                        >
                          {rec.ctaIcon}
                        </span>
                        <span>{rec.ctaLabel}</span>
                      </Link>
                    </div>
                  ))}
                </div>
              </article>

              {/* Account Persistence / Save Status Banner */}
              <section
                role="status"
                className="bg-white border border-[#BDC9C6] rounded-[24px] px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-start sm:items-center gap-2.5 text-[#3E4947]">
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      saveStatus === "error"
                        ? "text-[#BA1A1A]"
                        : saveStatus === "saved"
                          ? "text-[#15803D]"
                          : "text-[#005C55]"
                    }`}
                    aria-hidden="true"
                  >
                    {saveStatus === "saving"
                      ? "sync"
                      : saveStatus === "saved"
                        ? "cloud_done"
                        : saveStatus === "error"
                          ? "error"
                          : "info"}
                  </span>
                  <p className="text-sm leading-snug">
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
                  </p>
                </div>

                {saveStatus === "guest" && (
                  <Link
                    href="/login?next=/tele-screening"
                    className="shrink-0 w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#005C55] text-white text-sm font-semibold transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55]"
                  >
                    Masuk Akun
                  </Link>
                )}

                {saveStatus === "error" && (
                  <button
                    type="button"
                    onClick={() => void save(resultAnswers)}
                    className="shrink-0 w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#BA1A1A] text-white text-sm font-semibold transition-opacity duration-150 hover:opacity-90 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      refresh
                    </span>
                    <span>Coba Simpan Lagi</span>
                  </button>
                )}
              </section>

              {/* Bottom Navigation Actions */}
              <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <Link
                  href="/dashboard#pohon-harapan"
                  className="inline-flex min-h-11 items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#005C55] text-white text-sm font-semibold transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] shadow-sm"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    dashboard
                  </span>
                  <span>Kembali ke Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={restart}
                  disabled={saveStatus === "saving"}
                  className="inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#181C1C] border border-[#BDC9C6] text-sm font-semibold transition-colors duration-150 hover:bg-[#F1F4F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] disabled:opacity-50 cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-[#005C55]"
                    aria-hidden="true"
                  >
                    refresh
                  </span>
                  <span>Isi Lagi</span>
                </button>
              </section>
            </motion.div>
          ) : (
            <motion.section
              key="screening-question-card"
              aria-labelledby="screening-heading"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }
              }
              transition={{ duration: 0.24, ease: EASE_OUT }}
              className="overflow-hidden bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-5"
            >
              {/* Sementara saya matikan */}
              {/* Step indicator & Progress */}
              {/* <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#C5E6E1] text-[#005C55] font-bold">
                      Soal {current + 1}
                    </span>
                    <span className="text-[#3E4947]">
                      dari {count} Pertanyaan
                    </span>
                  </div>
                  <span className="text-[#005C55] font-mono tabular-nums">
                    {Math.round((answeredCount / count) * 100)}% Selesai
                  </span>
                </div>
                <div
                  className="w-full bg-[#EBEFED] h-2 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-label="Jumlah pertanyaan yang dijawab"
                  aria-valuenow={answeredCount}
                  aria-valuemin={0}
                  aria-valuemax={count}
                >
                  <div
                    className="bg-[#005C55] h-full rounded-full transition-all duration-300"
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
                  className="flex flex-col gap-5"
                >
                  {/* Question Prompt */}
                  <div className="flex flex-col gap-2">
                    <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9E5E2] text-[#005C55] text-xs font-semibold uppercase tracking-wide">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        psychology
                      </span>
                      <span>Refleksi Sepekan Terakhir</span>
                    </span>
                    <h2
                      id="screening-heading"
                      ref={heading}
                      tabIndex={-1}
                      className="font-display text-xl sm:text-2xl font-bold text-[#181C1C] leading-snug outline-none text-balance"
                    >
                      “{currentQuestion.text}”
                    </h2>
                    <p className="text-sm text-[#3E4947] leading-relaxed">
                      {DASS_INSTRUCTIONS.guidance}
                    </p>
                  </div>

                  {/* 4 Interactive Option Cards */}
                  <fieldset
                    role="radiogroup"
                    aria-labelledby="screening-heading"
                    aria-describedby={
                      validationError ? "screening-error" : undefined
                    }
                    className="flex flex-col gap-3 border-0 p-0 m-0"
                  >
                    <legend className="sr-only">Skala Pilihan Respon</legend>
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
                            prefersReducedMotion ? false : { opacity: 0, y: 10 }
                          }
                          animate={{
                            opacity: isDimmed ? 0.55 : 1,
                            y: 0,
                            scale:
                              isSelected && !prefersReducedMotion
                                ? [1, 1.012, 1]
                                : 1,
                          }}
                          transition={{
                            opacity: { duration: 0.18 },
                            y: {
                              duration: 0.24,
                              delay: prefersReducedMotion ? 0 : idx * 0.035,
                              ease: EASE_OUT,
                            },
                            scale: {
                              duration: 0.24,
                              ease: EASE_OUT,
                            },
                          }}
                          whileHover={
                            selectedOption === null && !prefersReducedMotion
                              ? { y: -1.5 }
                              : undefined
                          }
                          whileTap={
                            selectedOption === null && !prefersReducedMotion
                              ? { scale: 0.985 }
                              : undefined
                          }
                          className={`group relative flex items-start gap-3.5 p-4 rounded-[18px] text-left border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] ${
                            selectedOption !== null
                              ? "cursor-default"
                              : "cursor-pointer"
                          } ${
                            isSelected
                              ? "bg-white border-[#005C55] ring-2 ring-[#C5E6E1] shadow-sm"
                              : "bg-[#F1F4F3] border-transparent hover:bg-[#EBEFED] hover:border-[#BDC9C6]"
                          }`}
                        >
                          <div className="pt-0.5">
                            <span
                              aria-hidden="true"
                              className={`inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors ${
                                isSelected
                                  ? "bg-[#005C55] text-white"
                                  : getScaleBadgeClass(option.score)
                              }`}
                            >
                              <span className="w-2 h-2 rounded-full bg-current" />
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm transition-colors ${
                                  isSelected
                                    ? "text-[#005C55] font-bold"
                                    : "text-[#181C1C] font-semibold"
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
                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C5E6E1] text-[#005C55] text-xs font-semibold"
                                  >
                                    <span
                                      className="material-symbols-outlined text-[14px]"
                                      aria-hidden="true"
                                    >
                                      check
                                    </span>
                                    Terpilih
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                            <p className="text-xs text-[#3E4947] leading-relaxed mt-0.5">
                              {option.desc}
                            </p>
                          </div>
                        </motion.button>
                      );
                    })}
                  </fieldset>

                  {current === count - 1 && (
                    <p className="text-xs text-[#3E4947] text-center">
                      {DASS_DOCUMENT_META.closingNote}
                    </p>
                  )}

                  {/* Validation Alert */}
                  {validationError && (
                    <div
                      id="screening-error"
                      role="alert"
                      className="flex items-center gap-2 rounded-[14px] bg-[#FFDAD6] px-4 py-3 text-sm font-medium text-[#93000A]"
                    >
                      <span
                        className="material-symbols-outlined text-[18px] shrink-0"
                        aria-hidden="true"
                      >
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
      </main>

      {/* App Shell Footer */}
      <footer className="w-full bg-white border-t border-[#BDC9C6] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#3E4947]">
          <p>© 2024 PERMATA Nusantara. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-medium">
            {renderGuardedLink(
              "/jurnal",
              "inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors",
              "AI Jurnal Hikmah",
            )}
            {renderGuardedLink(
              "/dashboard#pohon-harapan",
              "inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors",
              "Pohon Harapan",
            )}
            <a
              className="inline-flex items-center min-h-10 sm:min-h-0 hover:text-[#181C1C] transition-colors"
              href="tel:119"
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
