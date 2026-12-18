// The pull request flow in Changing the System Through a Pull Request
// (paths/ml-systems/widgets/pr-flow.js). It carries no computed data, so this checks what a
// reader would notice: the steps run in the lesson's order with all four lines of panel text,
// the boxes sit inside the drawing without overlapping, and the lesson embeds the widget and
// lists its files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { STEPS, VIEW, COLORS, describe } = require(path.join(MS, "widgets", "pr-flow.js"));

test("the steps run issue, branch, pull request, checks, review, merge, numbered in order", () => {
  assert.deepEqual(STEPS.map((s) => s.id), ["issue", "branch", "pr", "checks", "review", "merge"]);
  STEPS.forEach((s, i) => assert.ok(s.name.startsWith(`${i + 1}. `), `${s.id} is numbered ${s.name}`));
});

test("every step has a known colour and all four lines of text, with no em dashes", () => {
  for (const s of STEPS) {
    assert.ok(COLORS[s.color], `${s.id} has an unknown colour`);
    for (const key of ["what", "why", "who", "lesson"]) {
      assert.ok(typeof s[key] === "string" && s[key].trim().length > 0, `${s.id} is missing ${key}`);
      assert.ok(!s[key].includes("—"), `${s.id}.${key} has an em dash`);
    }
  }
});

test("boxes sit inside the drawing and don't overlap", () => {
  for (const s of STEPS) {
    assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= VIEW.width && s.y + s.h <= VIEW.height, `${s.id} is outside the view`);
  }
  for (let i = 0; i < STEPS.length; i++) {
    for (let j = i + 1; j < STEPS.length; j++) {
      const a = STEPS[i], b = STEPS[j];
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.ok(!overlap, `${a.id} overlaps ${b.id}`);
    }
  }
});

test("describe finds a step by id, and returns null for an unknown one", () => {
  assert.equal(describe("review").name, "5. Review");
  assert.equal(describe("nope"), null);
});

test("the lesson embeds the flow and lists its files as resources", () => {
  const qmd = fs.readFileSync(path.join(MS, "changing-the-system.qmd"), "utf8");
  assert.match(qmd, /<div class="pr-flow"><\/div>/);
  assert.match(qmd, /widgets\/pr-flow\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/pr-flow\.css/);
});
