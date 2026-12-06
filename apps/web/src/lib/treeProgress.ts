export const TREE_SPECIES = [
  {
    id: "sakura",
    name: "Sakura",
    description: "Harapan, ketenangan, dan pertumbuhan.",
    color: "#fbe7ef",
    accent: "#8e305a",
  },
  {
    id: "mangga",
    name: "Mangga",
    description: "Ketekunan, hasil, dan kelimpahan.",
    color: "#eef4da",
    accent: "#45611e",
  },
  {
    id: "maple",
    name: "Maple",
    description: "Ketahanan, semangat, dan perubahan.",
    color: "#ffeadc",
    accent: "#9c421d",
  },
  {
    id: "tabebuya",
    name: "Tabebuya",
    description: "Keindahan, optimisme, dan awal baru.",
    color: "#f0e8fc",
    accent: "#633c97",
  },
  {
    id: "pinus",
    name: "Pinus",
    description: "Kekuatan, ketahanan, dan konsistensi.",
    color: "#e0f2e9",
    accent: "#27634e",
  },
] as const;

export type TreeSpecies = (typeof TREE_SPECIES)[number]["id"];
export const TREE_STAGES = [
  "Benih",
  "Tunas",
  "Bibit",
  "Pohon Muda",
  "Pohon Dewasa",
] as const;

export function isTreeSpecies(value: unknown): value is TreeSpecies {
  return TREE_SPECIES.some(({ id }) => id === value);
}

export const SCREENING_XP = 100;
export const JOURNAL_XP = 50;
export const MOOD_FOOD_XP = 40;
export const MOOD_FOOD_JOURNAL_PREFIX = "mood-food-v2-journal-";
export const WATER_XP = 20;

export interface TreeLevelInfo {
  level: number;
  levelName: string;
  stageName: string;
  stageDescription: string;
  minXp: number;
  targetXp: number;
  icon: string;
  nextLevelName: string;
}

export interface TreeStats extends TreeLevelInfo {
  species?: TreeSpecies | null;
  snapshotAt?: number;
  totalXp: number;
  progressPercent: number;
  journalCount: number;
  journalXp?: number;
  waterCount: number;
  breatheCount: number;
  screeningCount?: number;
  screeningXp?: number;
  moodFoodCount?: number;
  gameXp?: number;
  wateredToday: boolean;
}

const TREE_LEVELS: TreeLevelInfo[] = [
  {
    level: 1,
    levelName: "Lv 1: Benih Asa",
    stageName: "Benih Tertanam",
    stageDescription: "Langkah awalan menanam harapan di tanah ketangguhan.",
    minXp: 0,
    targetXp: 250,
    icon: "🌱",
    nextLevelName: "Lv 2: Tunas Muda",
  },
  {
    level: 2,
    levelName: "Lv 2: Tunas Muda",
    stageName: "Ketangguhan Bertunas",
    stageDescription: "Setiap kata refleksi adalah tetesan air bagi jiwamu.",
    minXp: 250,
    targetXp: 500,
    icon: "🌿",
    nextLevelName: "Lv 3: Tunas Mekar",
  },
  {
    level: 3,
    levelName: "Lv 3: Tunas Mekar",
    stageName: "Kuncup Kebaikan",
    stageDescription: "Pohon jiwamu mulai bercabang dan menaungi kecemasan.",
    minXp: 500,
    targetXp: 850,
    icon: "🌸",
    nextLevelName: "Lv 4: Pohon Rindang",
  },
  {
    level: 4,
    levelName: "Lv 4: Pohon Rindang",
    stageName: "Dahan Ketabahan",
    stageDescription: "Akar ketabahanmu semakin dalam menembus rasa takut.",
    minXp: 850,
    targetXp: 1300,
    icon: "🌲",
    nextLevelName: "Lv 5: Rimba Mandiri",
  },
  {
    level: 5,
    levelName: "Lv 5: Rimba Mandiri",
    stageName: "Rimba Resiliensi Mandiri",
    stageDescription:
      "Ketangguhan jiwamu telah menjadi tempat berteduh bagi teman-teman di posko.",
    minXp: 1300,
    targetXp: 2000,
    icon: "🌳",
    nextLevelName: "Tingkat Tertinggi",
  },
];

export function calculateTreeStats(params: {
  species?: TreeSpecies | null;
  snapshotAt?: number;
  journalCount: number;
  journalXpCount?: number;
  waterCount: number;
  breatheCount: number;
  screeningCount?: number;
  screeningXpCount?: number;
  moodFoodCount?: number;
  gameXp?: number;
  wateredToday: boolean;
}): TreeStats {
  const {
    journalCount,
    waterCount,
    breatheCount,
    screeningCount = 0,
    moodFoodCount = 0,
    wateredToday,
  } = params;

  // Base XP: 150 (initial sprout starter)
  const baseXp = 150;
  const journalXp = (params.journalXpCount ?? journalCount) * JOURNAL_XP;
  const waterXp = waterCount * WATER_XP;
  const breatheXp = breatheCount * 15;
  const screeningXp =
    (params.screeningXpCount ?? screeningCount) * SCREENING_XP;
  const moodFoodXp = moodFoodCount * MOOD_FOOD_XP;

  const gameXp = params.gameXp ?? 0;
  const totalXp =
    baseXp +
    journalXp +
    waterXp +
    breatheXp +
    screeningXp +
    moodFoodXp +
    gameXp;

  // Find level tier
  let levelInfo = TREE_LEVELS[0];
  for (let i = TREE_LEVELS.length - 1; i >= 0; i--) {
    if (totalXp >= TREE_LEVELS[i].minXp) {
      levelInfo = TREE_LEVELS[i];
      break;
    }
  }

  // Calculate percentage within the current level
  const range = levelInfo.targetXp - levelInfo.minXp;
  const currentInLevel = Math.max(0, totalXp - levelInfo.minXp);
  const rawPercent = Math.round((currentInLevel / range) * 100);
  const progressPercent = Math.min(100, Math.max(5, rawPercent));

  return {
    ...levelInfo,
    species: params.species ?? null,
    snapshotAt: params.snapshotAt,
    totalXp,
    progressPercent,
    journalCount,
    journalXp,
    waterCount,
    breatheCount,
    screeningCount,
    screeningXp,
    moodFoodCount,
    gameXp,
    wateredToday,
  };
}
