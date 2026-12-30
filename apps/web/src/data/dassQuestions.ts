export type DassDomain = "depression" | "anxiety" | "stress";
export type DassDomainCode = "D" | "A" | "S";
export type DassLevel =
  | "Normal"
  | "Ringan"
  | "Sedang"
  | "Berat"
  | "Sangat Berat";

export interface DassQuestion {
  id: number;
  text: string;
  domain: DassDomain;
  domainCode: DassDomainCode;
}

export interface DassOption {
  score: 0 | 1 | 2 | 3;
  title: string;
  desc: string;
}

export interface DassScoreRange {
  min: number;
  max: number | null;
  label: string;
}

export interface DassCategoryBand {
  level: DassLevel;
  depression: DassScoreRange;
  anxiety: DassScoreRange;
  stress: DassScoreRange;
}

export interface DassIdentity {
  nomor: string;
  nama: string;
  jenisKelamin: "" | "Laki-laki" | "Perempuan";
  usia: string;
  pendidikanTerakhir: string;
  pekerjaanSaatIni: string;
  tanggalPemeriksaan: string;
  pemeriksa: string;
}

export const DASS_DOCUMENT_META = {
  classification: "RAHASIA — HANYA UNTUK KEPERLUAN TERBATAS",
  title: "DASS",
  subtitle: "Depression, Anxiety, and Stress Scale (DASS-21)",
  closingNote:
    "Pastikan seluruh pernyataan telah Anda isi jawabannya. Terima kasih.",
} as const;

export const DASS_INSTRUCTIONS = {
  heading: "Petunjuk Pengisian",
  intro:
    "Kuesioner ini terdiri dari berbagai pernyataan yang mungkin sesuai dengan pengalaman sehari-hari Anda. Terdapat empat pilihan jawaban yang disediakan untuk setiap pernyataan yaitu:",
  guidance:
    "Selanjutnya, Anda diminta untuk membaca setiap pernyataan dan kemudian memilih salah satu jawaban yang paling sesuai dengan keadaan Anda dalam satu minggu terakhir ini. Isilah dengan cepat berdasarkan jawaban pertama yang terlintas dalam pikiran Anda.",
} as const;

export const DASS_OPTIONS: readonly DassOption[] = [
  {
    score: 0,
    title: "Tidak Pernah",
    desc: "Tidak sesuai dengan saya sama sekali, atau tidak pernah.",
  },
  {
    score: 1,
    title: "Kadang-kadang",
    desc: "Sesuai dengan saya sampai tingkat tertentu, atau kadang-kadang.",
  },
  {
    score: 2,
    title: "Cukup Sering",
    desc: "Sesuai dengan saya sampai batas yang dapat dipertimbangkan, atau lumayan sering.",
  },
  {
    score: 3,
    title: "Sering Sekali",
    desc: "Sangat sesuai dengan saya, atau sering sekali.",
  },
] as const;

export const DASS_GENDER_OPTIONS = ["Laki-laki", "Perempuan"] as const;

export const DASS_EDUCATION_OPTIONS = [
  "Belum / Tidak Sekolah",
  "SD / Sederajat",
  "SMP / Sederajat",
  "SMA / SMK / Sederajat",
  "Diploma (D1–D3)",
  "Sarjana (S1)",
  "Pascasarjana (S2/S3)",
  "Lainnya",
] as const;

export const DASS_IDENTITY_LABELS: Record<keyof DassIdentity, string> = {
  nomor: "Nomor",
  nama: "Nama",
  jenisKelamin: "Jenis Kelamin",
  usia: "Usia",
  pendidikanTerakhir: "Pendidikan Terakhir",
  pekerjaanSaatIni: "Pekerjaan Saat Ini",
  tanggalPemeriksaan: "Tanggal Pemeriksaan",
  pemeriksa: "Pemeriksa",
};

export const DASS_DOMAINS: Record<
  DassDomain,
  {
    key: DassDomain;
    code: DassDomainCode;
    label: string;
    englishLabel: string;
    title: string;
    icon: string;
  }
> = {
  depression: {
    key: "depression",
    code: "D",
    label: "Depresi",
    englishLabel: "Depression",
    title: "Depresi (D)",
    icon: "cloud",
  },
  anxiety: {
    key: "anxiety",
    code: "A",
    label: "Kecemasan",
    englishLabel: "Anxiety",
    title: "Kecemasan (A)",
    icon: "sentiment_neutral",
  },
  stress: {
    key: "stress",
    code: "S",
    label: "Stres",
    englishLabel: "Stress",
    title: "Stres (S)",
    icon: "mood_bad",
  },
};

export const DASS_SCORE_MULTIPLIER = 2;
export const DASS_ITEMS_PER_DOMAIN = 7;
export const DASS_MAX_RAW_SCORE = DASS_ITEMS_PER_DOMAIN * 3;
export const DASS_MAX_FINAL_SCORE = DASS_MAX_RAW_SCORE * DASS_SCORE_MULTIPLIER;

export const DASS_SCORING_STEPS: readonly string[] = [
  "Setiap aitem/pernyataan diberi skor: Tidak Pernah = 0, Kadang-kadang = 1, Cukup Sering = 2, Sering Sekali = 3.",
  "Jumlahkan total skor dari seluruh aitem per gangguan (Depresi, Kecemasan/Anxiety, dan Stres).",
  "Total skor tiap gangguan dikalikan 2 (contoh: total skor depresi 8 → 2 × 8 = 16).",
  "Hasil penjumlahan akhir dinilai berdasarkan tabel kategori skor DASS di bawah ini.",
] as const;

export const DASS_CATEGORY_TABLE: readonly DassCategoryBand[] = [
  {
    level: "Normal",
    depression: { min: 0, max: 9, label: "0 – 9" },
    anxiety: { min: 0, max: 7, label: "0 – 7" },
    stress: { min: 0, max: 14, label: "0 – 14" },
  },
  {
    level: "Ringan",
    depression: { min: 10, max: 13, label: "10 – 13" },
    anxiety: { min: 8, max: 9, label: "8 – 9" },
    stress: { min: 15, max: 18, label: "15 – 18" },
  },
  {
    level: "Sedang",
    depression: { min: 14, max: 20, label: "14 – 20" },
    anxiety: { min: 10, max: 14, label: "10 – 14" },
    stress: { min: 19, max: 25, label: "19 – 25" },
  },
  {
    level: "Berat",
    depression: { min: 21, max: 27, label: "21 – 27" },
    anxiety: { min: 15, max: 19, label: "15 – 19" },
    stress: { min: 26, max: 33, label: "26 – 33" },
  },
  {
    level: "Sangat Berat",
    depression: { min: 28, max: null, label: "28+" },
    anxiety: { min: 20, max: null, label: "20+" },
    stress: { min: 34, max: null, label: "34+" },
  },
] as const;

export const dassQuestions: readonly DassQuestion[] = [
  {
    id: 1,
    text: "Saya merasa bahwa diri saya menjadi marah karena hal-hal sepele.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 2,
    text: "Saya merasa mulut saya sering kering.",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 3,
    text: "Saya sama sekali tidak dapat merasakan perasaan positif.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 4,
    text: "Saya mengalami kesulitan bernafas (misalnya: sering kali terengah-engah atau tidak dapat bernafas padahal tidak melakukan aktivitas fisik sebelumnya).",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 5,
    text: "Saya sepertinya tidak kuat lagi untuk melakukan suatu kegiatan.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 6,
    text: "Saya cenderung bereaksi berlebihan terhadap suatu situasi.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 7,
    text: "Saya merasa gemetar (misalnya: pada tangan).",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 8,
    text: "Saya merasa telah menghabiskan banyak energi disaat merasa cemas.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 9,
    text: "Saya merasa khawatir dengan situasi dimana saya mungkin menjadi panik dan mempermalukan diri sendiri.",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 10,
    text: "Saya merasa tidak ada hal yang dapat diharapkan di masa depan.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 11,
    text: "Saya sedang merasa gelisah.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 12,
    text: "Saya merasa sulit untuk bersantai.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 13,
    text: "Saya merasa sedih dan tertekan.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 14,
    text: "Saya sulit untuk sabar dalam menghadapi gangguan terhadap hal yang sedang saya lakukan.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 15,
    text: "Saya merasa saya hampir panik.",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 16,
    text: "Saya tidak merasa antusias dalam hal apapun.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 17,
    text: "Saya merasa bahwa saya tidak berharga sebagai seorang manusia.",
    domain: "depression",
    domainCode: "D",
  },
  {
    id: 18,
    text: "Saya merasa bahwa saya mudah tersinggung.",
    domain: "stress",
    domainCode: "S",
  },
  {
    id: 19,
    text: "Saya menyadari perubahan detak jantung, walaupun tidak sehabis melakukan aktivitas fisik (misalnya: merasa detak jantung meningkat atau melemah).",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 20,
    text: "Saya merasa takut tanpa alasan yang jelas.",
    domain: "anxiety",
    domainCode: "A",
  },
  {
    id: 21,
    text: "Saya merasa bahwa hidup tidak bermanfaat.",
    domain: "depression",
    domainCode: "D",
  },
] as const;
