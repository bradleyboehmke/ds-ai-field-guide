// The level compare in Running the Reference System (paths/ml-systems/widgets/level-compare.js).
// It carries no computed data, so this checks what a reader would notice: each level's steps sit
// in their own slots without two in one place, the steps new at level 2 are exactly the ones
// shown only there (apart from the pull request that replaces editing by hand), every step has its
// text and says where the path covers it, the arrows join steps in the same row, and the lesson
// embeds the widget.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { STEPS, ROWS, KINDS, VIEW, SLOT_X, BOX, CAPTIONS, describe, visible, arrows } =
  require(path.join(MS, "widgets", "level-compare.js"));
const qmd = fs.readFileSync(path.join(MS, "running-the-reference-system.qmd"), "utf8");

test("every step has a unique id, a known row and kind, and its text", () => {
  const ids = new Set();
  for (const s of STEPS) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(ROWS.find((r) => r.id === s.row), `${s.id} has an unknown row`);
    assert.ok(KINDS[s.kind], `${s.id} has an unknown kind`);
    for (const key of ["name", "does", "path"]) {
      assert.ok(typeof s[key] === "string" && s[key].trim(), `${s.id} is missing ${key}`);
      assert.ok(!s[key].includes("—"), `${s.id}.${key} has an em dash`);
    }
    assert.match(s.path, /[Ss]tage [1-8]\b/, `${s.id}.path`);
    for (const t of s.lines) assert.ok(t.length * 7.4 <= BOX.w - 4, `${s.id}: "${t}" is too wide`);
  }
  for (const level of [1, 2]) assert.ok(CAPTIONS[level] && !CAPTIONS[level].includes("—"));
});

test("at each level, no two steps share a slot, and every slot is in the drawing", () => {
  for (const level of [1, 2]) {
    const seen = new Set();
    for (const s of visible(level)) {
      const key = `${s.row}:${s.slot}`;
      assert.ok(!seen.has(key), `two steps in ${key} at level ${level}`);
      seen.add(key);
      assert.ok(SLOT_X[s.slot] !== undefined && SLOT_X[s.slot] + BOX.w <= VIEW.width, `${s.id} is outside the view`);
    }
  }
  for (const r of ROWS) assert.ok(r.y + BOX.h < VIEW.height - 24, `${r.id} runs into the legend`);
});

test("the steps marked NEW appear only at level 2", () => {
  for (const s of STEPS.filter((s) => s.isNew)) assert.deepEqual(s.levels, [2], s.id);
  const onlyTwo = STEPS.filter((s) => s.levels.length === 1 && s.levels[0] === 2 && !s.isNew).map((s) => s.id);
  assert.deepEqual(onlyTwo.sort(), ["merge", "propose"]);
});

test("level 2 puts a person between the gate and the champion, and before the served forecast", () => {
  const between = (level, from, to) => arrows(level).some((a) => a.from === from && a.to === to);
  assert.ok(between(1, "gate", "champion"));
  assert.ok(between(2, "gate", "approve") && between(2, "approve", "champion"));
  assert.ok(between(1, "daily", "served"));
  assert.ok(between(2, "daily", "review") && between(2, "review", "served"));
  assert.equal(describe("approve").kind, "person");
  assert.equal(describe("review").kind, "person");
});

test("arrows join visible steps in the same row, left to right", () => {
  for (const level of [1, 2]) {
    for (const a of arrows(level)) {
      const from = describe(a.from), to = describe(a.to);
      assert.equal(from.row, to.row);
      assert.ok(from.slot < to.slot);
      assert.ok(from.levels.includes(level) && to.levels.includes(level));
    }
  }
});

test("the lesson embeds the widget and lists its files as resources", () => {
  assert.match(qmd, /<div class="level-compare"><\/div>/);
  assert.match(qmd, /widgets\/level-compare\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/level-compare\.css/);
});
