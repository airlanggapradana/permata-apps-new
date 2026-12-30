import {
  DASS_CATEGORY_TABLE,
  DASS_SCORE_MULTIPLIER,
  dassQuestions,
  type DassDomain,
  type DassIdentity,
  type DassLevel,
  type DassScoreRange,
} from "../data/dassQuestions";

export interface DassScores {
  depression: number;
  anxiety: number;
  stress: number;
}

export interface DassFullScores {
  raw: DassScores;
  final: DassScores;
  multiplier: number;
}

export interface DassInterpretation {
  depressionLevel: DassLevel;
  anxietyLevel: DassLevel;
  stressLevel: DassLevel;
  motivationMessage: string;
}

const DOMAIN_INDEXES: Record<DassDomain, number[]> = {
  depression: [],
  anxiety: [],
  stress: [],
};

dassQuestions.forEach((question, index) => {
  DOMAIN_INDEXES[question.domain].push(index);
});

export const calculateRawDASS = (answers: readonly number[]): DassScores => {
  const sum = (indexes: readonly number[]) =>
    indexes.reduce((total, i) => total + (answers[i] ?? 0), 0);

  return {
    depression: sum(DOMAIN_INDEXES.depression),
    anxiety: sum(DOMAIN_INDEXES.anxiety),
    stress: sum(DOMAIN_INDEXES.stress),
  };
};

export const calculateDASS = (answers: readonly number[]): DassScores => {
  // Per DASS-complete.pdf: total skor tiap gangguan dikalikan 2 (rentang 0–42).
  const raw = calculateRawDASS(answers);
  return {
    depression: raw.depression * DASS_SCORE_MULTIPLIER,
    anxiety: raw.anxiety * DASS_SCORE_MULTIPLIER,
    stress: raw.stress * DASS_SCORE_MULTIPLIER,
  };
};

export const calculateFullDASS = (
  answers: readonly number[],
): DassFullScores => {
  const raw = calculateRawDASS(answers);
  return {
    raw,
    final: {
      depression: raw.depression * DASS_SCORE_MULTIPLIER,
      anxiety: raw.anxiety * DASS_SCORE_MULTIPLIER,
      stress: raw.stress * DASS_SCORE_MULTIPLIER,
    },
    multiplier: DASS_SCORE_MULTIPLIER,
  };
};

export const getDassLevel = (domain: DassDomain, score: number): DassLevel => {
  for (const band of DASS_CATEGORY_TABLE) {
    const range = band[domain];
    if (range.max === null || score <= range.max) {
      return band.level;
    }
  }
  return "Sangat Berat";
};

export const getDassCategoryRange = (
  domain: DassDomain,
  level: DassLevel,
): DassScoreRange => {
  const band =
    DASS_CATEGORY_TABLE.find((item) => item.level === level) ??
    DASS_CATEGORY_TABLE[DASS_CATEGORY_TABLE.length - 1];
  return band[domain];
};

export const interpretDASS = (scores: DassScores): DassInterpretation => {
  const depressionLevel = getDassLevel("depression", scores.depression);
  const anxietyLevel = getDassLevel("anxiety", scores.anxiety);
  const stressLevel = getDassLevel("stress", scores.stress);

  let motivationMessage = "";

  if (
    depressionLevel === "Normal" &&
    anxietyLevel === "Normal" &&
    stressLevel === "Normal"
  ) {
    motivationMessage =
      "Luar biasa! Kondisi emosional Anda stabil dan sehat. Pertahankan keseimbangan ini.";
  } else if (
    depressionLevel === "Berat" ||
    anxietyLevel === "Berat" ||
    stressLevel === "Berat" ||
    depressionLevel === "Sangat Berat" ||
    anxietyLevel === "Sangat Berat" ||
    stressLevel === "Sangat Berat"
  ) {
    motivationMessage =
      "Anda sedang melalui masa yang berat. Ingat, Anda tidak sendiri. Bantuan profesional dapat sangat membantu.";
  } else {
    motivationMessage =
      "Ada beberapa tekanan emosional yang terdeteksi. Luangkan waktu untuk self-care dan berbagi cerita dengan orang terpercaya.";
  }

  return {
    depressionLevel,
    anxietyLevel,
    stressLevel,
    motivationMessage,
  };
};

function sanitizeText(value: unknown, maxLength = 120): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function sanitizeDassIdentity(input: unknown): DassIdentity | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return null;
  }

  const raw = input as Record<string, unknown>;
  const nomor = sanitizeText(raw.nomor, 60);
  const nama = sanitizeText(raw.nama, 120);
  const rawGender = sanitizeText(raw.jenisKelamin, 20);
  const jenisKelamin: DassIdentity["jenisKelamin"] =
    rawGender === "Laki-laki" || rawGender === "Perempuan" ? rawGender : "";

  let usia = "";
  const rawUsia =
    typeof raw.usia === "number"
      ? String(raw.usia)
      : sanitizeText(raw.usia, 10);
  if (/^\d{1,3}$/.test(rawUsia)) {
    const parsedAge = Number.parseInt(rawUsia, 10);
    if (parsedAge >= 1 && parsedAge <= 120) {
      usia = String(parsedAge);
    }
  }

  const pendidikanTerakhir = sanitizeText(raw.pendidikanTerakhir, 80);
  const pekerjaanSaatIni = sanitizeText(raw.pekerjaanSaatIni, 100);

  const rawDate = sanitizeText(raw.tanggalPemeriksaan, 20);
  const tanggalPemeriksaan = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";

  const pemeriksa = sanitizeText(raw.pemeriksa, 120);

  const identity: DassIdentity = {
    nomor,
    nama,
    jenisKelamin,
    usia,
    pendidikanTerakhir,
    pekerjaanSaatIni,
    tanggalPemeriksaan,
    pemeriksa,
  };

  const hasAnyValue = Object.values(identity).some((value) => value.length > 0);
  return hasAnyValue ? identity : null;
}
