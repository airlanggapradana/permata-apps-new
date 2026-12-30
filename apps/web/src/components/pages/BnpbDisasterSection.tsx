"use client";

import React, { useEffect, useState } from "react";

type YearStats = {
  year: number;
  kejadian: number;
  meninggal: number;
  hilang: number;
  terluka: number;
  terdampakMengungsi: number;
  rumahRusak: number;
};

type TypeStat = {
  jenis: string;
  kejadian: number;
};

type RegionData = {
  byYear: YearStats[];
  byType: TypeStat[];
};

type BnpbSnapshot = {
  source: string;
  url: string;
  retrievedAt: string;
  latestCompleteYear: number;
  regions: {
    nasional: RegionData;
    aceh: RegionData;
    kalimantan: RegionData;
  };
};

type RegionKey = "nasional" | "aceh" | "kalimantan";

const REGION_LABELS: { key: RegionKey; label: string }[] = [
  { key: "nasional", label: "Nasional" },
  { key: "aceh", label: "Aceh" },
  { key: "kalimantan", label: "Kalimantan (5 Prov.)" },
];

const fmt = (n: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Math.round(n),
  );

export default function BnpbDisasterSection() {
  const [data, setData] = useState<BnpbSnapshot | null>(null);
  const [region, setRegion] = useState<RegionKey>("nasional");

  useEffect(() => {
    let active = true;
    fetch("/data/bnpb-bencana.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: BnpbSnapshot | null) => {
        if (active && json) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!data) return null;

  const reg = data.regions[region];
  const latest =
    reg.byYear.find((y) => y.year === data.latestCompleteYear) ??
    reg.byYear[reg.byYear.length - 1];
  const topTypes = reg.byType.slice(0, 6);
  const maxType = topTypes[0]?.kejadian || 1;

  return (
    <section
      id="data-bencana"
      className="py-14 sm:py-20 bg-slate-50 border-y border-slate-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Data Resmi {data.source}
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
              Statistik Kejadian Bencana Indonesia ({data.latestCompleteYear})
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Ringkasan dampak bencana berdasarkan data terbuka BNPB untuk
              mendukung kesiapsiagaan dan pemulihan psikososial.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih wilayah data bencana"
            className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-slate-200 shadow-sm self-start max-w-full"
          >
            {REGION_LABELS.map((item) => {
              const active = region === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRegion(item.key)}
                  className={`min-h-11 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {latest && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                Total Kejadian
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900">
                {fmt(latest.kejadian)}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                Meninggal &amp; Hilang
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-semibold text-rose-600">
                {fmt(latest.meninggal + latest.hilang)}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                Luka / Sakit
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-semibold text-amber-600">
                {fmt(latest.terluka)}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                Terdampak &amp; Mengungsi
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-semibold text-sky-700">
                {fmt(latest.terdampakMengungsi)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                Rumah Rusak
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900">
                {fmt(latest.rumahRusak)}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">
            Jenis Bencana Terbanyak ({data.latestCompleteYear})
          </h3>
          <div className="space-y-4">
            {topTypes.map((item) => {
              const pct = Math.max(4, Math.round((item.kejadian / maxType) * 100));
              return (
                <div key={item.jenis}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">
                      {item.jenis}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {fmt(item.kejadian)} kejadian
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-xs text-slate-500">
            Sumber:{" "}
            <a
              href={data.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-700"
            >
              {data.source}
            </a>{" "}
            • Diambil pada {data.retrievedAt}
          </p>
        </div>
      </div>
    </section>
  );
}

