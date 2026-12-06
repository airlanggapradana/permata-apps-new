"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCulture } from "@/context/CultureContext";
import { dassQuestions } from "@/data/dassQuestions";
import { useActivitySubmission } from "@/lib/useActivitySubmission";
import { calculateDASS, interpretDASS } from "@/utils/dassScoring";

const OPTIONS = [
  "Tidak pernah",
  "Kadang-kadang",
  "Cukup sering",
  "Sering sekali / hampir selalu",
];
const primary =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-line-strong px-4 py-2.5 text-sm font-semibold text-fg hover:bg-sunken";
const dashboardControl =
  "inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-muted hover:text-fg";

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
  const heading = useRef<HTMLHeadingElement>(null);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  const initial = useRef(true);

  useEffect(() => {
    if (initial.current && current === 0 && !resultAnswers) return;
    heading.current?.focus();
  }, [current, resultAnswers]);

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
      if (!response.ok || !data.success)
        throw new Error("Screening could not be saved");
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

  function advance() {
    if (answers[current] === null) {
      setValidationError("Pilih satu jawaban untuk melanjutkan.");
      return;
    }
    if (current < count - 1) {
      goTo(current + 1);
      return;
    }

    const completed = answers.filter((answer) => answer !== null);
    if (completed.length !== count) {
      goTo(answers.indexOf(null));
      setValidationError("Jawab pertanyaan ini sebelum mengirim hasil.");
      return;
    }

    setResultAnswers(completed);
    void save(completed);
  }

  function restart() {
    setAnswers(Array(count).fill(null));
    setResultAnswers(null);
    setSaveStatus("idle");
    setXp(0);
    goTo(0);
  }

  const result = resultAnswers
    ? interpretDASS(calculateDASS(resultAnswers))
    : null;
  const answeredCount = answers.filter((answer) => answer !== null).length;
  const hasDraft = !resultAnswers && answeredCount > 0;
  const domains = result
    ? [
        ["Depresi", result.depressionLevel],
        ["Kecemasan", result.anxietyLevel],
        ["Stres", result.stressLevel],
      ]
    : [];
  const needsSupport = domains.some(
    ([, level]) => level === "Berat" || level === "Sangat Berat",
  );

  return (
    <main className="mx-auto min-h-screen-safe w-full max-w-2xl px-4 pb-12 pt-6 sm:px-8 sm:pt-12">
      <header className="mb-8 flex items-center justify-between gap-4">
        {hasDraft ? (
          <button
            type="button"
            aria-haspopup="dialog"
            className={dashboardControl}
            onClick={() => leaveDialog.current?.showModal()}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Dashboard
          </button>
        ) : (
          <Link href="/dashboard" className={dashboardControl}>
            <ArrowLeft size={17} aria-hidden="true" />
            Dashboard
          </Link>
        )}
        <span className="text-sm font-semibold text-fg">Tele-Screening</span>
      </header>

      {hasDraft && (
        <dialog
          ref={leaveDialog}
          aria-labelledby="screening-leave-title"
          aria-describedby="screening-leave-description"
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-surface p-5 text-fg shadow-lg backdrop:bg-black/45 sm:p-6"
        >
          <h2 id="screening-leave-title" className="text-lg font-semibold">
            Keluar dari skrining?
          </h2>
          <p
            id="screening-leave-description"
            className="mt-2 text-sm leading-relaxed text-fg-muted"
          >
            Jawaban yang sudah kamu isi akan terhapus saat keluar.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => leaveDialog.current?.close()}
            >
              Lanjut mengisi
            </button>
            <Link href="/dashboard" className={secondary}>
              Keluar
            </Link>
          </div>
        </dialog>
      )}

      {result && resultAnswers ? (
        <section
          className="space-y-6 rounded-2xl border border-line bg-surface p-5 sm:p-8"
          aria-labelledby="screening-heading"
        >
          <div>
            <h1
              id="screening-heading"
              ref={heading}
              tabIndex={-1}
              className="text-2xl font-bold text-fg"
            >
              Hasil skrining mandiri
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              Hasil ini membantu kamu memahami kondisi selama sepekan terakhir.
              Diagnosis memerlukan penilaian dari tenaga profesional.
            </p>
          </div>

          <dl className="divide-y divide-line rounded-xl border border-line px-4">
            {domains.map(([domain, level]) => (
              <div
                key={domain}
                className="flex flex-wrap justify-between gap-2 py-3 text-sm"
              >
                <dt className="text-fg-muted">{domain}</dt>
                <dd className="font-semibold text-fg">{level}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-2">
            <h2 className="font-semibold text-fg">Langkah selanjutnya</h2>
            {needsSupport ? (
              <p className="text-sm leading-relaxed text-fg-muted">
                Ceritakan apa yang kamu rasakan kepada orang dewasa atau
                pendamping yang kamu percayai. Kamu juga bisa meminta mereka
                menemanimu berkonsultasi dengan tenaga profesional.
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-fg-muted">
                Luangkan waktu untuk merawat diri atau berbagi perasaan dengan
                orang yang kamu percayai.
              </p>
            )}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-fg-brand">
              <Link
                href="/journal"
                className="min-h-11 content-center underline underline-offset-4"
              >
                Tulis jurnal
              </Link>
              <Link
                href="/game-breath"
                className="min-h-11 content-center underline underline-offset-4"
              >
                Latihan napas
              </Link>
              {needsSupport && (
                <a
                  href="tel:119"
                  className="min-h-11 content-center underline underline-offset-4"
                >
                  Bantuan darurat
                </a>
              )}
            </div>
          </div>

          <div
            className="border-t border-line pt-4 text-sm text-fg-muted"
            role="status"
          >
            {saveStatus === "saving" && "Menyimpan hasil…"}
            {saveStatus === "saved" &&
              (xp > 0
                ? `Hasil tersimpan. +${xp} XP untuk Pohon Harapan.`
                : "Hasil tersimpan.")}
            {saveStatus === "guest" &&
              "Hasil tersedia di layar ini. Masuk sebelum skrining berikutnya untuk menyimpannya ke akun."}
            {saveStatus === "error" &&
              "Penyimpanan hasil belum terkonfirmasi. Kamu bisa mencobanya lagi."}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard#pohon-harapan" className={primary}>
              Kembali ke Dashboard
            </Link>
            {saveStatus === "error" ? (
              <button
                type="button"
                className={secondary}
                onClick={() => void save(resultAnswers)}
              >
                Coba simpan lagi
              </button>
            ) : (
              <button
                type="button"
                className={secondary}
                onClick={restart}
                disabled={saveStatus === "saving"}
              >
                Isi lagi
              </button>
            )}
          </div>
        </section>
      ) : (
        <section
          className="rounded-2xl border border-line bg-surface p-5 sm:p-8"
          aria-labelledby="screening-heading"
        >
          <div className="mb-6 space-y-2">
            <p className="text-sm font-semibold text-fg-muted">
              {current + 1} dari {count}
            </p>
            <progress
              className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-sunken [&::-webkit-progress-bar]:bg-sunken [&::-webkit-progress-value]:bg-action [&::-moz-progress-bar]:bg-action"
              value={answeredCount}
              max={count}
              aria-label="Jumlah pertanyaan yang dijawab"
            />
          </div>

          {current === 0 && (
            <p className="mb-3 text-sm leading-relaxed text-fg-muted">
              Pilih jawaban yang paling menggambarkan pengalamanmu selama
              sepekan terakhir.
            </p>
          )}
          <h1
            id="screening-heading"
            ref={heading}
            tabIndex={-1}
            className="mb-5 text-xl font-semibold leading-snug text-fg sm:text-2xl"
          >
            {dassQuestions[current].text}
          </h1>
          <div>
            <fieldset
              className="grid gap-2.5"
              aria-labelledby="screening-heading"
              aria-describedby={validationError ? "screening-error" : undefined}
            >
              {OPTIONS.map((label, value) => (
                <label
                  key={label}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line-strong px-4 py-3 text-sm text-fg hover:bg-sunken has-checked:border-action has-checked:bg-tint focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-action"
                >
                  <input
                    type="radio"
                    name={`screening-question-${current}`}
                    checked={answers[current] === value}
                    onChange={() => {
                      setAnswers((previous) =>
                        previous.map((answer, index) =>
                          index === current ? value : answer,
                        ),
                      );
                      setValidationError("");
                    }}
                    className="size-4 accent-[var(--brand-600)]"
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            {validationError && (
              <p
                id="screening-error"
                role="alert"
                className="mt-3 text-sm font-medium text-error"
              >
                {validationError}
              </p>
            )}
            <div className="mt-6 flex justify-between gap-3">
              {current > 0 ? (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => goTo(current - 1)}
                >
                  Kembali
                </button>
              ) : (
                <span />
              )}
              <button type="button" className={primary} onClick={advance}>
                {current + 1 === count ? "Lihat hasil" : "Lanjut"}
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
