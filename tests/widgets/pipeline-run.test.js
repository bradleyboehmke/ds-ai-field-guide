// The pipeline run in Running the Reference System (paths/ml-systems/widgets/pipeline-run.js).
// Its figures come from the pipeline's first run on the snapshot, so this checks what a reader
// would notice: the seven steps in the pipeline's order, all three lines of panel text, results
// that fit under their boxes, boxes inside the drawing without overlapping, figures that agree
// with the lesson, and that the lesson embeds the widget and lists its files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { STEPS, STAGES, VIEW, BOX, OUTPUT, describe } = require(path.join(MS, "widgets", "pipeline-run.js"));
const qmd = fs.readFileSync(path.join(MS, "running-the-reference-system.qmd"), "utf8");

test("seven steps, in the pipeline's order, with unique ids and known stages", () => {
  assert.deepEqual(STEPS.map((s) => s.id),
    ["ingest", "validate-raw", "features", "validate-features", "train", "evaluate", "register"]);
  assert.equal(new Set(STEPS.map((s) => s.id)).size, 7);
  for (const s of STEPS) assert.ok(STAGES[s.stage], `${s.id} has an unknown stage`);
  // Data steps come before model steps, so each stage's band is one unbroken run.
  const firstModel = STEPS.findIndex((s) => s.stage === "model");
  assert.ok(STEPS.slice(firstModel).every((s) => s.stage === "model"));
});

test("the three checks are the two validations and the gate", () => {
  assert.deepEqual(STEPS.filter((s) => s.check).map((s) => s.id), ["validate-raw", "validate-features", "evaluate"]);
});

test("every step has all its text, with no em dashes", () => {
  for (const s of STEPS) {
    for (const key of ["name", "does", "found", "path"]) {
      assert.ok(typeof s[key] === "string" && s[key].trim().length > 0, `${s.id} is missing ${key}`);
      assert.ok(!s[key].includes("—"), `${s.id}.${key} has an em dash`);
    }
    assert.match(s.path, /[Ss]tage [1-8]\b/, `${s.id}.path`);
    assert.ok(s.lines.length >= 1 && s.lines.length <= 2, `${s.id} label lines`);
    assert.equal(s.result.length, 2, `${s.id} result lines`);
    // About 6.5px a character at 12px: a result line wider than its box would run into the next.
    for (const t of [...s.lines, ...s.result]) assert.ok(t.length * 6.5 <= BOX.w + 12, `${s.id}: "${t}" is too wide`);
  }
});

test("boxes sit inside the drawing, in order, without overlapping", () => {
  for (let i = 0; i < STEPS.length; i++) {
    const s = STEPS[i];
    assert.ok(s.x >= 8 && s.x + BOX.w <= VIEW.width - 8, `${s.id} is outside the frame`);
    if (i > 0) assert.ok(s.x >= STEPS[i - 1].x + BOX.w + 14, `${s.id} crowds the step before it`);
  }
  assert.ok(BOX.y + BOX.h + 20 + 15 < VIEW.height - 30, "results run into the legend");
});

test("the figures agree with each other and with the lesson", () => {
  const dropped = describe("validate-raw").found;
  // 394 missing + 39 NEVP + 7 PSCO + 739 SRP = 1,179.
  assert.equal(394 + 39 + 7 + 739, 1179);
  assert.match(dropped, /1,179/);
  assert.match(describe("validate-raw").result.join(" "), /1,179/);
  assert.match(qmd, /about 740 SRP hours/);
  assert.match(describe("register").found, /version 1/);
  assert.match(OUTPUT.join(" "), /Version 1 is now the champion/);
});

test("describe finds a step by id, and returns null for an unknown one", () => {
  assert.equal(describe("train").name, "Train");
  assert.equal(describe("nope"), null);
});

test("the lesson embeds the widget and lists its files as resources", () => {
  assert.match(qmd, /<div class="pipeline-run"><\/div>/);
  assert.match(qmd, /widgets\/pipeline-run\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/pipeline-run\.css/);
});
