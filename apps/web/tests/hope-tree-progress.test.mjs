import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function load(file) {
  const exports = {};
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  vm.runInNewContext(outputText, { exports, require });
  return exports;
}

const { calculateTreeStats, TREE_SPECIES, TREE_STAGES, isTreeSpecies } = load(
  "../src/lib/treeProgress.ts",
);
const { activityRecordId } = load("../src/lib/activitySubmission.ts");
const empty = {
  journalCount: 0,
  waterCount: 0,
  breatheCount: 0,
  wateredToday: false,
};

test("tree species share the same five XP thresholds", () => {
  assert.equal(TREE_SPECIES.length, 5);
  assert.equal(TREE_STAGES.length, 5);
  for (const { id } of TREE_SPECIES) {
    assert.equal(isTreeSpecies(id), true);
    for (const [index, xp] of [150, 250, 500, 850, 1300].entries()) {
      const stats = calculateTreeStats({
        ...empty,
        gameXp: xp - 150,
        species: id,
      });
      assert.equal(stats.totalXp, xp);
      assert.equal(stats.level, index + 1);
      assert.equal(stats.species, id);
    }
  }
  assert.equal(isTreeSpecies("unknown"), false);
});

test("history and XP can count different numbers of records without reducing legacy XP", () => {
  const history = {
    ...empty,
    journalCount: 2,
    screeningCount: 3,
    moodFoodCount: 1,
  };
  const legacy = calculateTreeStats(history);
  assert.equal(legacy.totalXp, 590);
  const tracked = calculateTreeStats({
    ...history,
    journalXpCount: 1,
    screeningXpCount: 1,
  });
  assert.equal(tracked.journalCount, 2);
  assert.equal(tracked.screeningCount, 3);
  assert.equal(tracked.journalXp, 50);
  assert.equal(tracked.screeningXp, 100);
  assert.equal(tracked.totalXp, 340);
});

test("activity retries are stable and isolated by activity, account, and profile", () => {
  const key = "12345678-1234-4321-aaaa-123456789abc";
  const id = activityRecordId("screening", "user-a", "profile-a", key);
  assert.equal(
    activityRecordId("screening", "user-a", "profile-a", key.toUpperCase()),
    id,
  );
  assert.notEqual(activityRecordId("rje", "user-a", "profile-a", key), id);
  assert.notEqual(
    activityRecordId("screening", "user-b", "profile-a", key),
    id,
  );
  assert.notEqual(
    activityRecordId("screening", "user-a", "profile-b", key),
    id,
  );
  assert.equal(
    activityRecordId("screening", "user-a", "profile-a", "invalid"),
    null,
  );
  assert.notEqual(
    activityRecordId("screening", "user-a", "profile-a", null),
    activityRecordId("screening", "user-a", "profile-a", null),
  );
});
