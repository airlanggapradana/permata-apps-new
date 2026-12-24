interface DassScores {
  depression: number;
  anxiety: number;
  stress: number;
}

interface DassInterpretation {
  depressionLevel: string;
  anxietyLevel: string;
  stressLevel: string;
  motivationMessage: string;
}

export const calculateDASS = (answers: number[]): DassScores => {
  const depressionIndexes = [2, 4, 9, 12, 15, 16, 20];
  const anxietyIndexes = [1, 3, 6, 8, 14, 18, 19];
  const stressIndexes = [0, 5, 7, 10, 11, 13, 17];

  // DASS-21 subscales are doubled so scores (0-42) are comparable with the
  // kategori bands in kategorisasi-dass.md.
  const sum = (indexes: number[]) =>
    indexes.reduce((total, i) => total + answers[i], 0) * 2;

  return {
    depression: sum(depressionIndexes),
    anxiety: sum(anxietyIndexes),
    stress: sum(stressIndexes),
  };
};

export const interpretDASS = (scores: DassScores): DassInterpretation => {
  // Upper bounds per kategorisasi-dass.md:
  //   Depression: 9 / 13 / 20 / 27, Anxiety: 7 / 9 / 14 / 19,
  //   Stress: 14 / 18 / 25 / 33 (above the last bound is "Sangat Berat").
  const getLevel = (score: number, limits: [number, number, number, number]) => {
    if (score <= limits[0]) return "Normal";
    if (score <= limits[1]) return "Ringan";
    if (score <= limits[2]) return "Sedang";
    if (score <= limits[3]) return "Berat";
    return "Sangat Berat";
  };

  const depressionLevel = getLevel(scores.depression, [9, 13, 20, 27]);
  const anxietyLevel = getLevel(scores.anxiety, [7, 9, 14, 19]);
  const stressLevel = getLevel(scores.stress, [14, 18, 25, 33]);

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
