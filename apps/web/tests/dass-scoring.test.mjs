import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadModule(file, moduleMap = {}) {
  const exports = {};
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const customRequire = (specifier) => {
    if (specifier in moduleMap) return moduleMap[specifier];
    return require(specifier);
  };
  const fn = vm.runInThisContext(`(function(exports, require) {\n${outputText}\n})`);
  fn(exports, customRequire);
  return exports;
}

const dassData = loadModule("../src/data/dassQuestions.ts");
const dassScoring = loadModule("../src/utils/dassScoring.ts", {
  "../data/dassQuestions": dassData,
});

test("DASS-21 dataset has 21 statements mapped 7/7/7 to D, A, S per DASS-complete.pdf", () => {
  const { dassQuestions, DASS_OPTIONS, DASS_CATEGORY_TABLE, DASS_IDENTITY_LABELS } = dassData;
  assert.equal(dassQuestions.length, 21);
  assert.equal(DASS_OPTIONS.length, 4);
  assert.equal(DASS_CATEGORY_TABLE.length, 5);
  assert.deepEqual(Object.keys(DASS_IDENTITY_LABELS), [
    "nomor",
    "nama",
    "jenisKelamin",
    "usia",
    "pendidikanTerakhir",
    "pekerjaanSaatIni",
    "tanggalPemeriksaan",
    "pemeriksa",
  ]);

  const byDomain = {
    depression: dassQuestions.filter((q) => q.domain === "depression").map((q) => q.id),
    anxiety: dassQuestions.filter((q) => q.domain === "anxiety").map((q) => q.id),
    stress: dassQuestions.filter((q) => q.domain === "stress").map((q) => q.id),
  };

  assert.deepEqual(byDomain.depression, [3, 5, 10, 13, 16, 17, 21]);
  assert.deepEqual(byDomain.anxiety, [2, 4, 7, 9, 15, 19, 20]);
  assert.deepEqual(byDomain.stress, [1, 6, 8, 11, 12, 14, 18]);
});

test("calculateFullDASS multiplies raw subscale totals by 2 per PDF example (raw 8 -> 16 -> Sedang)", () => {
  // Set depression items (ids 3,5,10,13,16,17,21 -> 0-based indexes 2,4,9,12,15,16,20) to sum to 8
  const answers = Array(21).fill(0);
  answers[2] = 2;
  answers[4] = 2;
  answers[9] = 2;
  answers[12] = 2;

  const full = dassScoring.calculateFullDASS(answers);
  assert.equal(full.multiplier, 2);
  assert.equal(full.raw.depression, 8);
  assert.equal(full.final.depression, 16);
  assert.equal(full.raw.anxiety, 0);
  assert.equal(full.final.anxiety, 0);
  assert.equal(full.raw.stress, 0);
  assert.equal(full.final.stress, 0);

  const interpreted = dassScoring.interpretDASS(full.final);
  assert.equal(interpreted.depressionLevel, "Sedang");
  assert.equal(interpreted.anxietyLevel, "Normal");
  assert.equal(interpreted.stressLevel, "Normal");
});

test("getDassLevel matches every boundary in DASS-complete.pdf page 5 table", () => {
  const { getDassLevel } = dassScoring;

  // Depression: 0-9 Normal, 10-13 Ringan, 14-20 Sedang, 21-27 Berat, 28+ Sangat Berat
  assert.equal(getDassLevel("depression", 0), "Normal");
  assert.equal(getDassLevel("depression", 9), "Normal");
  assert.equal(getDassLevel("depression", 10), "Ringan");
  assert.equal(getDassLevel("depression", 13), "Ringan");
  assert.equal(getDassLevel("depression", 14), "Sedang");
  assert.equal(getDassLevel("depression", 20), "Sedang");
  assert.equal(getDassLevel("depression", 21), "Berat");
  assert.equal(getDassLevel("depression", 27), "Berat");
  assert.equal(getDassLevel("depression", 28), "Sangat Berat");
  assert.equal(getDassLevel("depression", 42), "Sangat Berat");

  // Anxiety: 0-7 Normal, 8-9 Ringan, 10-14 Sedang, 15-19 Berat, 20+ Sangat Berat
  assert.equal(getDassLevel("anxiety", 0), "Normal");
  assert.equal(getDassLevel("anxiety", 7), "Normal");
  assert.equal(getDassLevel("anxiety", 8), "Ringan");
  assert.equal(getDassLevel("anxiety", 9), "Ringan");
  assert.equal(getDassLevel("anxiety", 10), "Sedang");
  assert.equal(getDassLevel("anxiety", 14), "Sedang");
  assert.equal(getDassLevel("anxiety", 15), "Berat");
  assert.equal(getDassLevel("anxiety", 19), "Berat");
  assert.equal(getDassLevel("anxiety", 20), "Sangat Berat");
  assert.equal(getDassLevel("anxiety", 42), "Sangat Berat");

  // Stress: 0-14 Normal, 15-18 Ringan, 19-25 Sedang, 26-33 Berat, 34+ Sangat Berat
  assert.equal(getDassLevel("stress", 0), "Normal");
  assert.equal(getDassLevel("stress", 14), "Normal");
  assert.equal(getDassLevel("stress", 15), "Ringan");
  assert.equal(getDassLevel("stress", 18), "Ringan");
  assert.equal(getDassLevel("stress", 19), "Sedang");
  assert.equal(getDassLevel("stress", 25), "Sedang");
  assert.equal(getDassLevel("stress", 26), "Berat");
  assert.equal(getDassLevel("stress", 33), "Berat");
  assert.equal(getDassLevel("stress", 34), "Sangat Berat");
  assert.equal(getDassLevel("stress", 42), "Sangat Berat");
});

test("sanitizeDassIdentity cleans fields and drops invalid values", () => {
  const { sanitizeDassIdentity } = dassScoring;

  assert.equal(sanitizeDassIdentity(null), null);
  assert.equal(sanitizeDassIdentity({}), null);

  const sanitized = sanitizeDassIdentity({
    nomor: "  012-A  ",
    nama: "  Rizky   Pratama ",
    jenisKelamin: "Laki-laki",
    usia: "16",
    pendidikanTerakhir: "SMP / Sederajat",
    pekerjaanSaatIni: "Pelajar",
    tanggalPemeriksaan: "2026-12-30",
    pemeriksa: "Konselor Sekolah",
  });

  assert.deepEqual(sanitized, {
    nomor: "012-A",
    nama: "Rizky Pratama",
    jenisKelamin: "Laki-laki",
    usia: "16",
    pendidikanTerakhir: "SMP / Sederajat",
    pekerjaanSaatIni: "Pelajar",
    tanggalPemeriksaan: "2026-12-30",
    pemeriksa: "Konselor Sekolah",
  });

  const invalidFields = sanitizeDassIdentity({
    nama: "Anonim",
    jenisKelamin: "Unknown",
    usia: "999",
    tanggalPemeriksaan: "30/12/2026",
  });

  assert.deepEqual(invalidFields, {
    nomor: "",
    nama: "Anonim",
    jenisKelamin: "",
    usia: "",
    pendidikanTerakhir: "",
    pekerjaanSaatIni: "",
    tanggalPemeriksaan: "",
    pemeriksa: "",
  });
});
