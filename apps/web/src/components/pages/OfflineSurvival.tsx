"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useCulture } from "@/context/CultureContext";
import { CultureOrnamentLayer } from "@/components/CultureOrnamentLayer";
import {
  EMERGENCY_NUMBERS,
  GO_BAG_ITEMS,
  GROUNDING_STEPS,
  PFA_PRINCIPLES,
  PHYSICAL_GUIDES,
  PSYCHOLOGICAL_SCENARIOS,
  SurvivalTopicId,
} from "@/data/offlineSurvivalData";
import {
  buildStandaloneSurvivalHtml,
  clearLocalSafetyCard,
  EMPTY_SAFETY_CARD,
  LocalSafetyCard,
  OfflineSyncMeta,
  readGoBagChecked,
  readLocalSafetyCard,
  readOfflineMeta,
  syncOfflineSurvivalBundle,
  writeGoBagChecked,
  writeLocalSafetyCard,
} from "@/lib/offlineCache";

type MainTab = "physical" | "psychological" | "preparedness";

const TOPIC_CHIP_META: Record<
  SurvivalTopicId,
  { icon: string; chipLabel: string }
> = {
  earthquake: { icon: "crisis_alert", chipLabel: "Gempa Bumi" },
  tsunami: { icon: "waves", chipLabel: "Tsunami" },
  flood: { icon: "water_drop", chipLabel: "Banjir" },
  landslide: { icon: "landscape", chipLabel: "Tanah Longsor" },
  fire: { icon: "local_fire_department", chipLabel: "Kebakaran" },
  "first-aid": { icon: "medical_services", chipLabel: "P3K Dasar" },
};

const BREATH_PHASES = [
  { key: "inhale", label: "Tarik napas perlahan lewat hidung", duration: 4 },
  { key: "hold", label: "Tahan lembut tanpa menegangkan bahu", duration: 4 },
  { key: "exhale", label: "Hembuskan perlahan lewat mulut", duration: 6 },
] as const;

const subscribeOnlineStatus = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C55] focus-visible:ring-offset-2";

const inputBaseClass =
  "w-full min-h-11 rounded-[12px] border border-[#BDC9C6] bg-[#F1F4F3] px-4 py-2.5 text-base sm:text-sm text-[#181C1C] placeholder:text-[#6E7977] focus:border-[#005C55] focus:bg-white focus:ring-2 focus:ring-[#C5E6E1] focus:outline-none transition-colors duration-150";

export default function OfflineSurvival() {
  const { culture } = useCulture();

  // Connection & cache readiness state
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true,
  );
  const [syncMeta, setSyncMeta] = useState<OfflineSyncMeta | null>(null);
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [syncError, setSyncError] = useState<string | null>(null);

  // Navigation & search state
  const [activeTab, setActiveTab] = useState<MainTab>("physical");
  const [selectedTopicId, setSelectedTopicId] =
    useState<SurvivalTopicId>("earthquake");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedScenarioId, setExpandedScenarioId] = useState<string | null>(
    PSYCHOLOGICAL_SCENARIOS[0]?.id ?? null,
  );

  // Interactive breathing 4-4-6 state
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathPhaseIdx, setBreathPhaseIdx] = useState<number>(0);
  const [breathRemaining, setBreathRemaining] = useState<number>(
    BREATH_PHASES[0].duration,
  );
  const [breathCycles, setBreathCycles] = useState<number>(0);

  // Interactive grounding 5-4-3-2-1 state
  const [groundingDone, setGroundingDone] = useState<boolean[]>(() =>
    GROUNDING_STEPS.map(() => false),
  );

  // Local Go-Bag checklist & Safety Card (no server, no auth)
  const [goBagChecked, setGoBagChecked] = useState<Record<string, boolean>>({});
  const [safetyCard, setSafetyCard] =
    useState<LocalSafetyCard>(EMPTY_SAFETY_CARD);
  const [cardFeedback, setCardFeedback] = useState<string | null>(null);
  const [confirmClearCard, setConfirmClearCard] = useState<boolean>(false);

  // Hydrate client-only localStorage state after mount without hydration mismatch
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setSyncMeta(readOfflineMeta());
      setGoBagChecked(readGoBagChecked());
      setSafetyCard(readLocalSafetyCard());
    });
    return () => {
      active = false;
    };
  }, []);

  // Breathing timer loop
  useEffect(() => {
    if (!breathRunning) return;

    const timer = window.setInterval(() => {
      setBreathRemaining((prev) => {
        if (prev > 1) {
          return prev - 1;
        }
        const nextIdx = (breathPhaseIdx + 1) % BREATH_PHASES.length;
        if (nextIdx === 0) {
          setBreathCycles((c) => c + 1);
        }
        setBreathPhaseIdx(nextIdx);
        return BREATH_PHASES[nextIdx].duration;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [breathRunning, breathPhaseIdx]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPhysicalGuides = useMemo(() => {
    if (!normalizedQuery) return PHYSICAL_GUIDES;
    return PHYSICAL_GUIDES.filter((guide) => {
      const hay = [
        guide.title,
        guide.summary,
        ...guide.immediateSteps,
        ...guide.firstAidSteps,
        ...guide.avoidList,
        ...guide.seekHelpSigns,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const filteredPsychScenarios = useMemo(() => {
    if (!normalizedQuery) return PSYCHOLOGICAL_SCENARIOS;
    return PSYCHOLOGICAL_SCENARIOS.filter((sc) => {
      const hay = [sc.title, sc.situation, ...sc.forSelf, ...sc.forChildOrPeer]
        .join(" ")
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const activePhysicalGuide = useMemo(() => {
    const matchInFiltered = filteredPhysicalGuides.find(
      (g) => g.id === selectedTopicId,
    );
    return (
      matchInFiltered ||
      filteredPhysicalGuides[0] ||
      PHYSICAL_GUIDES.find((g) => g.id === selectedTopicId) ||
      PHYSICAL_GUIDES[0]
    );
  }, [filteredPhysicalGuides, selectedTopicId]);

  const handleSyncOfflineBundle = async () => {
    setSyncStatus("loading");
    setSyncError(null);
    try {
      const meta = await syncOfflineSurvivalBundle();
      setSyncMeta(meta);
      setSyncStatus("success");
    } catch (err) {
      setSyncStatus("error");
      setSyncError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan paket offline di perangkat ini.",
      );
    }
  };

  const handleDownloadStandaloneHtml = () => {
    const html = buildStandaloneSurvivalHtml(safetyCard);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "permata-panduan-darurat-offline.html";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleResetBreathing = () => {
    setBreathRunning(false);
    setBreathPhaseIdx(0);
    setBreathRemaining(BREATH_PHASES[0].duration);
    setBreathCycles(0);
  };

  const toggleGroundingStep = (idx: number) => {
    setGroundingDone((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  const toggleGoBagItem = (id: string) => {
    setGoBagChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeGoBagChecked(next);
      return next;
    });
  };

  const resetGoBagChecklist = () => {
    setGoBagChecked({});
    writeGoBagChecked({});
  };

  const handleSaveSafetyCard = (e: React.FormEvent) => {
    e.preventDefault();
    const nextCard: LocalSafetyCard = {
      ownerName: safetyCard.ownerName.trim(),
      meetingPoint: safetyCard.meetingPoint.trim(),
      guardianContact: safetyCard.guardianContact.trim(),
      medicalNotes: safetyCard.medicalNotes.trim(),
      updatedAt: new Date().toISOString(),
    };
    setSafetyCard(nextCard);
    writeLocalSafetyCard(nextCard);
    setConfirmClearCard(false);
    setCardFeedback("Tersimpan aman di perangkat ini tanpa dikirim ke server.");
  };

  const handleClearSafetyCard = () => {
    clearLocalSafetyCard();
    setSafetyCard(EMPTY_SAFETY_CARD);
    setConfirmClearCard(false);
    setCardFeedback(
      "Data kartu keselamatan lokal di perangkat ini telah dihapus.",
    );
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const order: MainTab[] = ["physical", "psychological", "preparedness"];
    const next = {
      ArrowRight: (idx + 1) % order.length,
      ArrowLeft: (idx + order.length - 1) % order.length,
      Home: 0,
      End: order.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActiveTab(order[next]);
    document.getElementById(`tab-${order[next]}`)?.focus();
  };

  const currentBreathPhase = BREATH_PHASES[breathPhaseIdx];
  const breathProgressPct = Math.round(
    ((currentBreathPhase.duration - breathRemaining + 1) /
      currentBreathPhase.duration) *
      100,
  );
  const groundingCompletedCount = groundingDone.filter(Boolean).length;
  const goBagCompletedCount = GO_BAG_ITEMS.filter(
    (item) => goBagChecked[item.id],
  ).length;
  const goBagProgressPct = Math.round(
    (goBagCompletedCount / GO_BAG_ITEMS.length) * 100,
  );

  return (
    <div className="flex flex-col min-h-[calc(100dvh-4.5rem)] w-full bg-[#F7FAF8] text-[#181C1C]">
      {/* Main Bento Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col gap-6">
        {/* ================= ZONE 1: HERO BENTO CARD ================= */}
        <section
          aria-labelledby="survival-heading"
          className="relative overflow-hidden bg-[#D9E5E2] rounded-[24px] p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <CultureOrnamentLayer
            variant="tile"
            className="opacity-[0.04] bg-action"
          />

          <div className="relative flex flex-col gap-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isOnline
                    ? "bg-[#DCFCE7] text-[#14532D]"
                    : "bg-[#FEF3C7] text-[#78350F]"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[15px]"
                  aria-hidden="true"
                >
                  {isOnline ? "wifi" : "wifi_off"}
                </span>
                <span>
                  {isOnline
                    ? "Mode Mandiri Siap · Tanpa Login"
                    : "Perangkat Offline · Panduan Lokal Aktif"}
                </span>
              </span>

              {syncMeta && syncStatus !== "error" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-[#BDC9C6] text-[#005C55] font-mono text-xs font-medium tabular-nums">
                  <span
                    className="material-symbols-outlined text-[15px]"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>
                    {syncStatus === "success"
                      ? `Tersimpan (${syncMeta.cachedUrlsCount} aset · ${new Date(
                          syncMeta.lastSyncedAt,
                        ).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })})`
                      : `Offline · ${new Date(
                          syncMeta.lastSyncedAt,
                        ).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`}
                  </span>
                </span>
              )}
            </div>

            <h1
              id="survival-heading"
              className="font-display text-[28px] sm:text-[36px] leading-[1.2] font-bold tracking-[-0.02em] text-[#181C1C] text-balance"
            >
              Panduan Keselamatan Bencana Offline
            </h1>

            <p className="text-sm leading-relaxed text-[#3E4947] text-pretty">
              Simpan panduan ini selagi ada sinyal agar langkah keselamatan
              fisik dan Psychological First Aid (PFA) tetap bisa dibuka tanpa
              internet.
            </p>
          </div>

          {/* Clean Offline Action Pair */}
          <div className="relative flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSyncOfflineBundle}
                disabled={syncStatus === "loading"}
                aria-busy={syncStatus === "loading"}
                className={`inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#005C55] hover:bg-[#0F766E] disabled:opacity-60 text-white text-sm font-semibold transition-colors duration-150 cursor-pointer ${focusRing}`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  download_for_offline
                </span>
                <span>
                  {syncStatus === "loading"
                    ? "Menyimpan paket…"
                    : syncMeta
                      ? "Perbarui Paket Offline"
                      : "Simpan Paket Offline"}
                </span>
              </button>

              <div className="inline-flex items-center rounded-full bg-white border border-[#BDC9C6] overflow-hidden divide-x divide-[#BDC9C6]">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#181C1C] hover:bg-[#F1F4F3] transition-colors duration-150 cursor-pointer ${focusRing}`}
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-[#005C55]"
                    aria-hidden="true"
                  >
                    print
                  </span>
                  <span>Cetak</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadStandaloneHtml}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#181C1C] hover:bg-[#F1F4F3] transition-colors duration-150 cursor-pointer ${focusRing}`}
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-[#005C55]"
                    aria-hidden="true"
                  >
                    download
                  </span>
                  <span>HTML</span>
                </button>
              </div>
            </div>

            {syncStatus === "error" && syncError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] bg-[#FFDAD6] border border-[#BA1A1A] px-3.5 py-2.5 text-xs font-medium text-[#93000A] max-w-md"
              >
                <span
                  className="material-symbols-outlined text-[16px] shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  warning
                </span>
                <span>
                  {syncError} Gunakan tombol HTML sebagai salinan cadangan.
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ================= ZONE 2: CATEGORY TABS, SEARCH & HAZARD CHIPS ================= */}
        <section
          aria-label="Navigasi dan pencarian panduan darurat"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Kategori panduan keselamatan offline"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  {
                    id: "physical" as const,
                    label: "Keselamatan Fisik",
                    icon: "health_and_safety",
                  },
                  {
                    id: "psychological" as const,
                    label: "Psikologis (PFA)",
                    icon: "favorite",
                  },
                  {
                    id: "preparedness" as const,
                    label: "Tas Siaga & Kontak",
                    icon: "backpack",
                  },
                ] as const
              ).map((tab, idx) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    type="button"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    aria-controls={selected ? `panel-${tab.id}` : undefined}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`inline-flex min-h-10 items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer ${focusRing} ${
                      selected
                        ? "bg-[#005C55] text-white border border-[#005C55]"
                        : "bg-white border border-[#BDC9C6] text-[#3E4947] hover:text-[#181C1C] hover:bg-[#F1F4F3]"
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <label htmlFor="survival-search" className="sr-only">
                Cari panduan keselamatan fisik atau psikologis
              </label>
              <span
                className="material-symbols-outlined text-[18px] text-[#3E4947] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="survival-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari: gempa, luka bakar, panik..."
                className="w-full min-h-10 pl-10 pr-4 py-2 rounded-full bg-white border border-[#BDC9C6] text-base sm:text-xs text-[#181C1C] placeholder:text-[#6E7977] focus:border-[#005C55] focus:ring-2 focus:ring-[#C5E6E1] focus:outline-none transition-colors duration-150"
              />
            </div>
          </div>

          {/* Search summary across both domains when filtering */}
          {normalizedQuery && (
            <div className="bg-[#C5E6E1]/60 border border-[#005C55]/25 rounded-[18px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <p className="text-[#181C1C]">
                Hasil pencarian untuk <strong>{searchQuery}</strong>:{" "}
                {filteredPhysicalGuides.length} panduan fisik dan{" "}
                {filteredPsychScenarios.length} skenario psikologis.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className={`min-h-9 px-3.5 py-1.5 rounded-full bg-white border border-[#BDC9C6] text-[#005C55] text-xs font-semibold hover:bg-[#F1F4F3] transition-colors cursor-pointer ${focusRing}`}
              >
                Reset pencarian
              </button>
            </div>
          )}

          {/* Single-Row Concise Hazard Chips (Physical Tab) */}
          {activeTab === "physical" && filteredPhysicalGuides.length > 0 && (
            <div
              className="flex flex-nowrap overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap items-center gap-2"
              role="group"
              aria-label="Pilih situasi bencana atau pertolongan pertama"
            >
              {filteredPhysicalGuides.map((guide) => {
                const isSelected = activePhysicalGuide.id === guide.id;
                const chip = TOPIC_CHIP_META[guide.id];
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => setSelectedTopicId(guide.id)}
                    aria-pressed={isSelected}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors duration-150 cursor-pointer ${focusRing} ${
                      isSelected
                        ? "bg-[#C5E6E1] border-[#005C55] text-[#005C55]"
                        : "bg-white border-[#BDC9C6] text-[#3E4947] hover:text-[#181C1C] hover:bg-[#F1F4F3]"
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      {chip.icon}
                    </span>
                    <span>{chip.chipLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= PANEL 1: KESELAMATAN FISIK ================= */}
        {activeTab === "physical" && (
          <section
            id="panel-physical"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby="tab-physical"
            className="outline-none"
          >
            {filteredPhysicalGuides.length === 0 ? (
              <div className="bg-white border border-[#BDC9C6] rounded-[24px] p-8 text-center shadow-sm flex flex-col items-center gap-3">
                <p className="text-base font-semibold text-[#181C1C]">
                  Tidak ada panduan keselamatan fisik yang cocok dengan kata
                  kunci &quot;{searchQuery}&quot;.
                </p>
                <p className="text-sm text-[#3E4947] max-w-md">
                  Coba kata kunci lain seperti gempa, tsunami, banjir, luka,
                  atau reset pencarian untuk melihat semua panduan.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className={`inline-flex min-h-11 items-center justify-center px-6 py-2.5 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors cursor-pointer ${focusRing}`}
                >
                  Tampilkan semua panduan
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 8 Columns: Active Protocol */}
                <article className="lg:col-span-8 bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-6">
                  <header className="flex flex-col gap-1.5 border-b border-[#BDC9C6] pb-4">
                    <h2 className="font-display text-2xl sm:text-[28px] leading-[1.28] font-bold tracking-tight text-[#181C1C]">
                      {activePhysicalGuide.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#3E4947] text-pretty">
                      {activePhysicalGuide.summary}
                    </p>
                  </header>

                  {/* Langkah Segera Saat Terjadi (Clean Numbered Rows) */}
                  <div className="flex flex-col gap-2">
                    <h3 className="text-base font-semibold text-[#181C1C]">
                      Langkah Segera Saat Terjadi
                    </h3>

                    <ol className="divide-y divide-[#BDC9C6]">
                      {activePhysicalGuide.immediateSteps.map((step, i) => (
                        <li
                          key={i}
                          className="py-3 first:pt-2 last:pb-0 flex items-start gap-4"
                        >
                          <span className="w-7 h-7 rounded-full bg-[#005C55] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                            {i + 1}
                          </span>
                          <p className="text-sm leading-relaxed text-[#181C1C] text-pretty">
                            {step}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Penanganan Awal & Pertolongan Pertama */}
                  <div className="flex flex-col gap-3 pt-4 border-t border-[#BDC9C6]">
                    <h3 className="text-base font-semibold text-[#181C1C]">
                      Penanganan Awal &amp; Pertolongan Pertama
                    </h3>

                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {activePhysicalGuide.firstAidSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="material-symbols-outlined text-[18px] text-[#005C55] shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            check_circle
                          </span>
                          <p className="text-xs leading-relaxed text-[#3E4947] text-pretty">
                            {step}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>

                {/* Right 4 Columns: Warnings + Medical Emergency */}
                <aside className="lg:col-span-4 flex flex-col gap-6">
                  {/* Hal yang Harus Dihindari */}
                  <article className="bg-white border border-[#C2410C] rounded-[24px] p-6 shadow-sm flex flex-col gap-3">
                    <header className="flex items-center gap-2 text-[#C2410C]">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        warning
                      </span>
                      <h2 className="text-base font-semibold text-[#C2410C]">
                        Hal yang Harus Dihindari
                      </h2>
                    </header>

                    <ul className="flex flex-col gap-2 text-[#3E4947] list-disc pl-5">
                      {activePhysicalGuide.avoidList.map((item, i) => (
                        <li
                          key={i}
                          className="text-xs leading-relaxed text-pretty"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>

                  {/* Segera Cari Bantuan Medis */}
                  <article className="bg-[#005C55] text-white rounded-[24px] p-6 shadow-sm flex flex-col gap-4">
                    <header className="flex items-center gap-2">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        medical_services
                      </span>
                      <h2 className="text-base font-semibold text-white">
                        Segera Cari Bantuan Medis
                      </h2>
                    </header>

                    <ul className="flex flex-col gap-2 text-[#A3FAEF] list-disc pl-5">
                      {activePhysicalGuide.seekHelpSigns.map((sign, i) => (
                        <li
                          key={i}
                          className="text-xs leading-relaxed text-pretty"
                        >
                          {sign}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => setActiveTab("preparedness")}
                      className={`w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#005C55] text-xs font-semibold hover:bg-[#F1F4F3] transition-colors duration-150 cursor-pointer ${focusRing}`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        call
                      </span>
                      <span>Lihat Daftar Nomor Darurat</span>
                    </button>
                  </article>
                </aside>
              </div>
            )}
          </section>
        )}

        {/* ================= PANEL 2: KESELAMATAN PSIKOLOGIS (PFA) ================= */}
        {activeTab === "psychological" && (
          <section
            id="panel-psychological"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby="tab-psychological"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start outline-none"
          >
            {/* Left Column: Roleplay, Cultural Anchor, PFA Principles & Scenarios */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Roleplay Offline Card */}
              <div className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="inline-flex w-fit items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C5E6E1] text-[#005C55] text-xs font-semibold">
                    <span
                      className="material-symbols-outlined text-[14px]"
                      aria-hidden="true"
                    >
                      theater_comedy
                    </span>
                    <span>Simulasi Offline</span>
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#181C1C]">
                    Berlatih menemani lewat cerita
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#3E4947] text-pretty">
                    Jelajahi cerita Roleplay Psikoedukasi untuk belajar
                    mendengarkan, memberi pilihan, dan mencari bantuan
                    pendamping. Bisa dimainkan tanpa sinyal setelah paket
                    disimpan.
                  </p>
                </div>
                <a
                  href="/roleplay"
                  className={`shrink-0 inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold transition-colors ${focusRing}`}
                >
                  <span>Buka Roleplay</span>
                  <span
                    className="material-symbols-outlined text-[17px]"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </a>
              </div>

              {/* Cultural Wisdom Anchor */}
              <div className="bg-[#FEF3C7] border border-[#B45309]/30 rounded-[24px] p-5 flex flex-col gap-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78350F]">
                  {culture === "kalimantan"
                    ? "Penguat Budaya: Kearifan Handep Dayak"
                    : "Penguat Budaya: Kearifan Meuseuraya"}
                </p>
                <p className="text-sm text-[#78350F] leading-relaxed text-pretty">
                  {culture === "kalimantan"
                    ? "Reaksi takut, gemetar, atau menangis setelah bencana adalah respon wajar tubuh untuk bertahan. Di bawah lindungan Betang, pelan-pelan kita pulih dan bangkit bersama."
                    : "Dalam kebersamaan Meuseuraya, rasa cemas tidak perlu dipikul sendirian. Menemani anak dengan tutur lembut adalah langkah awal pemulihan."}
                </p>
              </div>

              {/* 3-Step PFA Guide */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-5">
                <header className="flex flex-col gap-1 border-b border-[#BDC9C6] pb-4">
                  <h2 className="font-display text-xl font-bold text-[#181C1C]">
                    Pertolongan Pertama Psikologis (PFA): 3 Langkah
                  </h2>
                  <p className="text-xs sm:text-sm text-[#3E4947]">
                    Panduan praktis untuk orang tua, relawan, guru, atau remaja
                    saat menenangkan diri dan mendampingi anak di situasi
                    darurat.
                  </p>
                </header>

                <div className="flex flex-col gap-4">
                  {PFA_PRINCIPLES.map((principle) => (
                    <div
                      key={principle.step}
                      className="bg-[#F1F4F3] rounded-[18px] p-4 sm:p-5 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#005C55] text-white font-mono text-xs font-semibold shrink-0 tabular-nums">
                          {principle.step}
                        </span>
                        <div>
                          <span className="text-xs font-semibold tracking-wider text-[#005C55] uppercase">
                            {principle.code}
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-[#181C1C]">
                            {principle.title}
                          </h3>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-[#3E4947] leading-relaxed">
                        {principle.description}
                      </p>
                      <ul className="flex flex-col gap-1.5 pt-1">
                        {principle.practicalActions.map((act, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#181C1C] leading-relaxed"
                          >
                            <span
                              className="material-symbols-outlined text-[17px] text-[#005C55] shrink-0 mt-0.5"
                              aria-hidden="true"
                            >
                              check_circle
                            </span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </article>

              {/* Acute Stress Scenarios Accordion */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-4">
                <header className="flex flex-col gap-1">
                  <h2 className="font-display text-xl font-bold text-[#181C1C]">
                    Penanganan Kondisi Psikologis Saat Darurat
                  </h2>
                  <p className="text-xs sm:text-sm text-[#3E4947]">
                    Pilih kondisi yang sedang dialami untuk melihat langkah
                    penanganan mandiri dan cara mendampingi anak.
                  </p>
                </header>

                {filteredPsychScenarios.length === 0 ? (
                  <div className="bg-[#F1F4F3] rounded-[18px] p-6 text-center flex flex-col items-center gap-3">
                    <p className="text-sm text-[#181C1C]">
                      Tidak ada skenario psikologis yang cocok dengan kata kunci
                      &quot;{searchQuery}&quot;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className={`min-h-11 px-5 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-sm font-semibold cursor-pointer ${focusRing}`}
                    >
                      Tampilkan semua skenario
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {filteredPsychScenarios.map((sc) => {
                      const isOpen = expandedScenarioId === sc.id;
                      const panelId = `scenario-panel-${sc.id}`;
                      return (
                        <div
                          key={sc.id}
                          className="border border-[#BDC9C6] rounded-[18px] overflow-hidden"
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() =>
                              setExpandedScenarioId(isOpen ? null : sc.id)
                            }
                            className={`w-full min-h-12 px-4 py-3.5 bg-white hover:bg-[#F1F4F3] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${focusRing}`}
                          >
                            <span className="text-sm font-semibold text-[#181C1C]">
                              {sc.title}
                            </span>
                            <span
                              className={`material-symbols-outlined text-[20px] text-[#3E4947] shrink-0 transition-transform duration-200 ${
                                isOpen ? "rotate-180" : ""
                              }`}
                              aria-hidden="true"
                            >
                              expand_more
                            </span>
                          </button>

                          {isOpen && (
                            <div
                              id={panelId}
                              className="px-4 pb-4 pt-3 bg-[#F1F4F3] border-t border-[#BDC9C6] flex flex-col gap-4"
                            >
                              <p className="text-xs sm:text-sm text-[#3E4947] leading-relaxed">
                                {sc.situation}
                              </p>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                <div className="bg-white border border-[#BDC9C6] rounded-[14px] p-4 flex flex-col gap-2">
                                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#005C55]">
                                    Untuk Diri Sendiri
                                  </h4>
                                  <ul className="flex flex-col gap-2 list-disc pl-4 text-xs text-[#3E4947] leading-relaxed">
                                    {sc.forSelf.map((item, idx) => (
                                      <li key={idx}>{item}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="bg-white border border-[#BDC9C6] rounded-[14px] p-4 flex flex-col gap-2">
                                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#005C55]">
                                    Saat Mendampingi Anak atau Teman
                                  </h4>
                                  <ul className="flex flex-col gap-2 list-disc pl-4 text-xs text-[#3E4947] leading-relaxed">
                                    {sc.forChildOrPeer.map((item, idx) => (
                                      <li key={idx}>{item}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              <p className="text-xs text-[#78350F] bg-[#FEF3C7] rounded-[12px] px-3.5 py-2.5 leading-relaxed">
                                {culture === "kalimantan"
                                  ? sc.culturalNoteKalimantan
                                  : sc.culturalNoteAceh}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            </div>

            {/* Right Column: Interactive Offline Calming Tools */}
            <aside className="lg:col-span-5 flex flex-col gap-6">
              {/* Interactive 4-4-6 Breathing Tool */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col gap-5">
                <header className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#005C55]">
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        air
                      </span>
                      <span>Latihan Napas Offline</span>
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#181C1C]">
                      Napas Tenang 4-4-6
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#C5E6E1] text-[#005C55] font-mono text-xs font-semibold tabular-nums">
                    Siklus: {breathCycles}
                  </span>
                </header>

                <div
                  aria-live="polite"
                  className="bg-[#D9E5E2] rounded-[18px] p-5 text-center flex flex-col gap-3"
                >
                  <p className="text-sm font-semibold text-[#005C55]">
                    {currentBreathPhase.label}
                  </p>
                  <div className="font-mono text-4xl font-bold text-[#181C1C] tabular-nums">
                    {breathRemaining} detik
                  </div>
                  <div className="h-2.5 w-full bg-white rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#005C55] rounded-full transition-all duration-300"
                      style={{ width: `${breathProgressPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#3E4947]">
                    Tarik 4 detik, tahan 4 detik, hembuskan perlahan 6 detik.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setBreathRunning((r) => !r)}
                    className={`flex-1 inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors cursor-pointer ${focusRing}`}
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      {breathRunning ? "pause" : "play_arrow"}
                    </span>
                    <span>
                      {breathRunning ? "Jeda Latihan" : "Mulai Napas Tenang"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetBreathing}
                    className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#BDC9C6] hover:bg-[#F1F4F3] text-[#181C1C] text-sm font-semibold transition-colors cursor-pointer ${focusRing}`}
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-[#005C55]"
                      aria-hidden="true"
                    >
                      refresh
                    </span>
                    <span>Ulang</span>
                  </button>
                </div>
              </article>

              {/* Interactive 5-4-3-2-1 Grounding */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 shadow-sm flex flex-col gap-4">
                <header className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#005C55]">
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        pan_tool
                      </span>
                      <span>Stabilisasi Emosi</span>
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#181C1C]">
                      Grounding Sensori 5-4-3-2-1
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F1F4F3] border border-[#BDC9C6] font-mono text-xs font-semibold text-[#181C1C] tabular-nums">
                    {groundingCompletedCount} / {GROUNDING_STEPS.length}
                  </span>
                </header>

                <p className="text-xs sm:text-sm text-[#3E4947]">
                  Tandai setiap langkah secara perlahan untuk membantu pikiran
                  kembali hadir di tempat yang aman saat panik.
                </p>

                <div className="flex flex-col gap-2.5">
                  {GROUNDING_STEPS.map((step, idx) => {
                    const checked = groundingDone[idx];
                    return (
                      <label
                        key={step.count}
                        className={`flex items-start gap-3 min-h-11 p-3.5 rounded-[16px] border cursor-pointer transition-colors ${
                          checked
                            ? "bg-[#C5E6E1]/50 border-[#005C55]"
                            : "bg-[#F1F4F3] border-transparent hover:border-[#BDC9C6]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroundingStep(idx)}
                          className={`w-5 h-5 mt-0.5 accent-[#005C55] rounded shrink-0 ${focusRing}`}
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-semibold text-[#181C1C]">
                            {step.count} {step.sense}: {step.prompt}
                          </span>
                          <span className="text-xs text-[#3E4947]">
                            {step.example}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {groundingCompletedCount > 0 && (
                  <div className="flex items-center justify-between pt-3 border-t border-[#BDC9C6]">
                    <span className="text-xs text-[#3E4947]">
                      {groundingCompletedCount === GROUNDING_STEPS.length
                        ? "Semua langkah selesai. Ambil satu napas tenang lagi."
                        : "Lanjutkan sesuai kenyamananmu."}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGroundingDone(GROUNDING_STEPS.map(() => false))
                      }
                      className={`min-h-9 px-3 rounded-full text-xs font-semibold text-[#005C55] hover:bg-[#C5E6E1]/50 cursor-pointer ${focusRing}`}
                    >
                      Reset
                    </button>
                  </div>
                )}
              </article>

              {/* Reminder for Human Help */}
              <article className="bg-[#FFDAD6] border border-[#BA1A1A] rounded-[24px] p-6 flex flex-col gap-3">
                <header className="flex items-center gap-2 text-[#93000A]">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    support_agent
                  </span>
                  <h3 className="text-sm font-bold text-[#93000A]">
                    Butuh Pendampingan Manusia Segera?
                  </h3>
                </header>
                <p className="text-xs text-[#93000A] leading-relaxed">
                  Jika ada anak atau penyintas yang tampak sangat putus asa,
                  menyakiti diri, atau terpisah dari keluarga, segera laporkan
                  ke petugas posko terdekat atau hubungi{" "}
                  <strong>119 ekstensi 8 (Healing119)</strong> bila sinyal
                  seluler tersedia.
                </p>
                <a
                  href="tel:119"
                  className={`w-fit inline-flex min-h-10 items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#BA1A1A] text-white text-xs font-semibold hover:opacity-90 transition-opacity ${focusRing}`}
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    call
                  </span>
                  <span>Hubungi 119</span>
                </a>
              </article>
            </aside>
          </section>
        )}

        {/* ================= PANEL 3: TAS SIAGA, KARTU LOKAL & KONTAK ================= */}
        {activeTab === "preparedness" && (
          <section
            id="panel-preparedness"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby="tab-preparedness"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start outline-none"
          >
            {/* Left: Go-Bag Checklist */}
            <article className="lg:col-span-6 bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-5">
              <header className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-xl font-bold text-[#181C1C]">
                    Checklist Tas Siaga Bencana
                  </h2>
                  <p className="text-xs sm:text-sm text-[#3E4947]">
                    Tersimpan otomatis di perangkat ini tanpa perlu akun.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#C5E6E1] text-[#005C55] font-mono text-xs font-semibold shrink-0 tabular-nums">
                  {goBagCompletedCount} / {GO_BAG_ITEMS.length} siap
                </span>
              </header>

              <div>
                <div className="h-2.5 w-full bg-[#EBEFED] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#005C55] rounded-full transition-all duration-300"
                    style={{ width: `${goBagProgressPct}%` }}
                  />
                </div>
                <p className="font-mono text-xs text-[#3E4947] mt-2 tabular-nums">
                  Kesiapan perlengkapan: {goBagProgressPct}%
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {GO_BAG_ITEMS.map((item) => {
                  const checked = !!goBagChecked[item.id];
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 min-h-11 p-3.5 rounded-[16px] border cursor-pointer transition-colors ${
                        checked
                          ? "bg-[#C5E6E1]/50 border-[#005C55]"
                          : "bg-[#F1F4F3] border-transparent hover:border-[#BDC9C6]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGoBagItem(item.id)}
                        className={`w-5 h-5 mt-0.5 accent-[#005C55] rounded shrink-0 ${focusRing}`}
                      />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-sm font-semibold text-[#181C1C]">
                          {item.label}
                        </span>
                        <span className="text-xs text-[#3E4947]">
                          {item.note}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {goBagCompletedCount > 0 && (
                <div className="pt-3 border-t border-[#BDC9C6] flex justify-end">
                  <button
                    type="button"
                    onClick={resetGoBagChecklist}
                    className={`min-h-10 px-4 rounded-full border border-[#BDC9C6] text-xs font-semibold text-[#005C55] hover:bg-[#F1F4F3] cursor-pointer ${focusRing}`}
                  >
                    Kosongkan checklist
                  </button>
                </div>
              )}
            </article>

            {/* Right: Local Family Safety Card + Official Emergency Numbers */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Local Safety Card (Client-Only LocalStorage) */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-5">
                <header className="flex flex-col gap-1.5">
                  <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-semibold">
                    <span
                      className="material-symbols-outlined text-[15px]"
                      aria-hidden="true"
                    >
                      shield_lock
                    </span>
                    <span>Penyimpanan Lokal Perangkat</span>
                  </span>
                  <h2 className="font-display text-xl font-bold text-[#181C1C]">
                    Kartu Keselamatan Keluarga (Offline)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#3E4947]">
                    Catat titik kumpul dan kontak wali di perangkat ini agar
                    mudah ditunjukkan saat darurat. Data tidak dikirim ke server
                    mana pun.
                  </p>
                </header>

                <form
                  onSubmit={handleSaveSafetyCard}
                  className="flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="card-owner-name"
                      className="text-xs font-semibold text-[#181C1C]"
                    >
                      Nama Anak atau Pemilik Perangkat
                    </label>
                    <input
                      id="card-owner-name"
                      type="text"
                      value={safetyCard.ownerName}
                      onChange={(e) =>
                        setSafetyCard((s) => ({
                          ...s,
                          ownerName: e.target.value,
                        }))
                      }
                      placeholder="Nama lengkap atau nama panggilan"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="card-meeting-point"
                      className="text-xs font-semibold text-[#181C1C]"
                    >
                      Titik Kumpul Keluarga yang Disepakati
                    </label>
                    <input
                      id="card-meeting-point"
                      type="text"
                      value={safetyCard.meetingPoint}
                      onChange={(e) =>
                        setSafetyCard((s) => ({
                          ...s,
                          meetingPoint: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Lapangan Balai Desa / Halaman Masjid"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="card-guardian-contact"
                      className="text-xs font-semibold text-[#181C1C]"
                    >
                      Nama &amp; Nomor Telepon Wali / Orang Dewasa Tepercaya
                    </label>
                    <input
                      id="card-guardian-contact"
                      type="text"
                      value={safetyCard.guardianContact}
                      onChange={(e) =>
                        setSafetyCard((s) => ({
                          ...s,
                          guardianContact: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Ibu / Wali - 08xx-xxxx-xxxx"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="card-medical-notes"
                      className="text-xs font-semibold text-[#181C1C]"
                    >
                      Catatan Medis, Alergi, atau Obat Rutin
                    </label>
                    <textarea
                      id="card-medical-notes"
                      rows={3}
                      value={safetyCard.medicalNotes}
                      onChange={(e) =>
                        setSafetyCard((s) => ({
                          ...s,
                          medicalNotes: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Golongan darah O, asma (bawa inhaler)"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      className={`w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors cursor-pointer ${focusRing}`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        save
                      </span>
                      <span>Simpan di Perangkat</span>
                    </button>

                    {!confirmClearCard ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearCard(true)}
                        className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 rounded-full text-xs font-semibold text-[#3E4947] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/40 transition-colors cursor-pointer ${focusRing}`}
                      >
                        <span
                          className="material-symbols-outlined text-[17px]"
                          aria-hidden="true"
                        >
                          delete
                        </span>
                        <span>Hapus Data Lokal</span>
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleClearSafetyCard}
                          className={`min-h-10 px-4 rounded-full bg-[#BA1A1A] text-white text-xs font-semibold cursor-pointer ${focusRing}`}
                        >
                          Ya, hapus data
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearCard(false)}
                          className={`min-h-10 px-4 rounded-full border border-[#BDC9C6] bg-white text-[#181C1C] text-xs font-semibold cursor-pointer ${focusRing}`}
                        >
                          Batal
                        </button>
                      </div>
                    )}
                  </div>

                  {cardFeedback && (
                    <p
                      role="status"
                      className="text-xs text-[#14532D] font-semibold bg-[#DCFCE7] rounded-[14px] px-4 py-2.5"
                    >
                      {cardFeedback}
                    </p>
                  )}
                </form>
              </article>

              {/* Official Emergency Directory */}
              <article className="bg-white border border-[#BDC9C6] rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-4">
                <header className="flex flex-col gap-1">
                  <h2 className="font-display text-xl font-bold text-[#181C1C]">
                    Nomor Darurat Resmi Indonesia
                  </h2>
                  <p className="text-xs sm:text-sm text-[#3E4947]">
                    Panggilan suara tetap memerlukan sinyal seluler lokal. Jika
                    jaringan terputus total, segera datangi posko resmi,
                    puskesmas, atau orang dewasa tepercaya di sekitar.
                  </p>
                </header>

                <div className="divide-y divide-[#BDC9C6] border border-[#BDC9C6] rounded-[18px] overflow-hidden">
                  {EMERGENCY_NUMBERS.map((item) => (
                    <div
                      key={item.number}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-bold text-[#181C1C] tabular-nums">
                            {item.number}
                          </span>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F4F3] text-[#3E4947] border border-[#BDC9C6]">
                            {item.scope}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[#005C55]">
                          {item.agency}
                        </div>
                        <p className="text-xs text-[#3E4947] leading-relaxed">
                          {item.note}
                        </p>
                      </div>

                      <a
                        href={item.dialHref}
                        className={`w-full sm:w-auto inline-flex min-h-10 items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-xs font-semibold shrink-0 transition-colors ${focusRing}`}
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          call
                        </span>
                        <span>Panggil {item.number}</span>
                      </a>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </section>
        )}

        {/* Quick Links & External References Bento Bar */}
        <section
          aria-label="Akses cepat modul relaksasi dan bacaan lanjutan"
          className="bg-white border border-[#BDC9C6] rounded-[24px] px-6 py-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-bold text-[#181C1C]">
              Akses Modul Pendukung Tanpa Login
            </h2>
            <p className="text-xs text-[#3E4947]">
              Latihan napas &amp; simulasi tas siaga tetap berjalan offline
              setelah paket disimpan. Referensi:{" "}
              <a
                className="underline text-[#005C55] font-medium hover:text-[#0F766E]"
                href="https://www.bmkg.go.id/gempabumi/mitigasi/antisipasi-gempabumi"
                target="_blank"
                rel="noreferrer"
              >
                BMKG
              </a>{" "}
              &amp;{" "}
              <a
                className="underline text-[#005C55] font-medium hover:text-[#0F766E]"
                href="https://www.who.int/publications/i/item/9789241548205"
                target="_blank"
                rel="noreferrer"
              >
                WHO PFA
              </a>{" "}
              (perlu internet).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/game-breath"
              className={`inline-flex min-h-10 items-center justify-center px-4 py-2 rounded-full bg-[#F1F4F3] border border-[#BDC9C6] hover:bg-[#EBEFED] text-[#181C1C] text-xs font-semibold transition-colors ${focusRing}`}
            >
              Latihan Napas Tenang
            </a>
            <a
              href="/game-healing"
              className={`inline-flex min-h-10 items-center justify-center px-4 py-2 rounded-full bg-[#F1F4F3] border border-[#BDC9C6] hover:bg-[#EBEFED] text-[#181C1C] text-xs font-semibold transition-colors ${focusRing}`}
            >
              Simulasi Tas Siaga
            </a>
            <Link
              href="/dashboard"
              className={`inline-flex min-h-10 items-center justify-center px-4 py-2 rounded-full bg-[#C5E6E1] hover:bg-[#b2ddd6] text-[#005C55] text-xs font-semibold transition-colors ${focusRing}`}
            >
              Ke Dashboard
            </Link>
          </div>
        </section>
      </main>

      {/* App Shell Footer */}
      <footer className="w-full bg-white border-t border-[#BDC9C6] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#3E4947]">
          <p>
            ©{new Date().getFullYear()} PERMATA Nusantara. Seluruh Hak Cipta
            Dilindungi.
          </p>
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
