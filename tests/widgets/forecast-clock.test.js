// The forecast clock in Framing an ML Problem (paths/ml-systems/widgets/forecast-clock.js).
// It does time arithmetic, so this checks the arithmetic against hand-worked cases and the
// rule the reference system relies on: for every operator and target hour, the newest data a
// forecast uses (48 hours before the hour) was already available at the 1 p.m. Eastern issue
// time. It also checks that every mark lands on the drawn axis, and that the lesson embeds it.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { OPERATORS, timing, clock, xOf, AXIS } = require(path.join(MS, "widgets", "forecast-clock.js"));

test("hand-worked cases", () => {
  // PJM is on Eastern time: hour 1 tomorrow starts at midnight, 11 hours after 1 p.m. today.
  assert.equal(timing("PJM", 1).start, 11);
  // CAISO is three hours behind: hour 24 starts at 11 p.m. Pacific, 2 a.m. Eastern the day after.
  assert.equal(timing("CAISO", 24).start, 37);
  // CAISO hour 18 runs 5 to 6 p.m. Pacific, 8 to 9 p.m. Eastern, 31 hours after the issue time.
  const t = timing("CAISO", 18);
  assert.equal(t.start, 31);
  assert.equal(t.localLabel, "5 p.m. to 6 p.m. Pacific time");
  assert.equal(t.easternLabel, "8 p.m. to 9 p.m. Eastern");
  assert.equal(t.inputs, -17);
  assert.equal(t.margin, 17);
  assert.equal(t.naive, 31 - 168);
});

test("clock names midnight and noon", () => {
  assert.equal(clock(0), "midnight");
  assert.equal(clock(12), "noon");
  assert.equal(clock(24), "midnight");
  assert.equal(clock(9), "9 a.m.");
  assert.equal(clock(23), "11 p.m.");
});

test("every forecast's newest data is older than the issue time", () => {
  for (const op of OPERATORS) {
    for (let h = 1; h <= 24; h++) {
      const t = timing(op.name, h);
      assert.ok(t.start > 0, `${op.name} hour ${h} starts after the issue time`);
      assert.ok(t.inputs < 0 && t.margin > 0, `${op.name} hour ${h} uses data from before the issue time`);
    }
  }
});

test("every mark lands on the drawn axis", () => {
  for (const op of OPERATORS) {
    for (let h = 1; h <= 24; h++) {
      const t = timing(op.name, h);
      assert.ok(t.naive >= AXIS.left.from && t.naive + 1 <= AXIS.left.to, `${op.name} ${h} naive`);
      for (const v of [t.inputs, t.start, t.start + 1, 0]) {
        assert.ok(v >= AXIS.right.from && v <= AXIS.right.to, `${op.name} ${h} at ${v}`);
      }
      assert.ok(xOf(t.naive) < xOf(t.inputs) && xOf(t.inputs) < xOf(0) && xOf(0) < xOf(t.start));
    }
  }
});

test("rejects unknown operators and hours", () => {
  assert.equal(timing("SRP", 5), null);
  assert.equal(timing("PJM", 0), null);
  assert.equal(timing("PJM", 25), null);
  assert.equal(timing("PJM", 2.5), null);
});

test("the lesson embeds the clock and lists its files as resources", () => {
  const qmd = fs.readFileSync(path.join(MS, "framing-an-ml-problem.qmd"), "utf8");
  assert.match(qmd, /<div class="forecast-clock"><\/div>/);
  assert.match(qmd, /widgets\/forecast-clock\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/forecast-clock\.css/);
});
