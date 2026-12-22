// The boundary Explainer (paths/wrangling/widgets/boundary-explainer.js)
// against real pandas and pytest. boundary-explainer.expected.json holds each
// month's transactions, its decline rate unrounded and round(rate, 1), as the
// Testing Your Functions lesson's check_month() computes them; and, for each
// preset's thresholds and each version of check_month() (compare raw or round
// first, with > or >=): every month's flag, the code strip's lines (in that
// preset's lesson's own names) and what they print, the live text, and, for a
// preset that shows the test panel, whether pytest passes each of the four
// tests and pytest's summary line. Re-record it with `make widget-fixtures`, which also
// rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const bx = require("../../paths/wrangling/widgets/boundary-explainer.js");
const expected = require("./boundary-explainer.expected.json");

test("the Explainer's data is what pandas recorded", () => {
  assert.deepEqual(bx.DATA.months, expected.data.months);
  assert.deepEqual(bx.DATA.transactions, expected.data.transactions);
  assert.deepEqual(bx.DATA.pct, expected.data.pct);
  assert.deepEqual(bx.DATA.rounded, expected.data.rounded);
  assert.deepEqual(bx.DATA.presets, expected.presets);
  assert.equal(bx.DATA.months.length, 11);
});

test("round1() rounds every month's rate as NumPy does", () => {
  expected.data.pct.forEach((v, i) => assert.equal(bx.round1(v), expected.data.rounded[i], expected.data.months[i]));
});

test("rounding moves each rate to its bin's centre, never more than 0.05 away", () => {
  expected.data.pct.forEach((v, i) => {
    assert.equal(bx.shown(i, "raw"), v);
    assert.ok(Math.abs(bx.shown(i, "round") - v) <= 0.05);
  });
});

test("the boundary pair: February and October both display as 12.0, on either side of 12", () => {
  const feb = expected.data.months.indexOf("Feb"), oct = expected.data.months.indexOf("Oct");
  assert.equal(bx.shown(feb, "round"), 12.0);
  assert.equal(bx.shown(oct, "round"), 12.0);
  assert.ok(bx.shown(feb, "raw") > 12 && bx.shown(oct, "raw") < 12);
});

test("every preset and version is recorded", () => {
  const n = Object.values(expected.presets).reduce((a, p) => a + p.thresholds.length, 0);
  assert.equal(expected.states.length, n * bx.MODES.length * bx.OPS.length);
});

for (const s of expected.states) {
  const args = [s.threshold, s.mode, s.op];
  const name = `${s.preset}, threshold ${s.threshold}, ${s.mode}, ${s.op}`;

  test(`${name}: flags match check_month()`, () => {
    assert.deepEqual(bx.flags(...args), s.flags);
  });

  if (s.tests) {
    test(`${name}: tests pass and fail as pytest says`, () => {
      assert.deepEqual(bx.tests(...args), s.tests);
      assert.equal(bx.summary(...args), s.summary);
    });
  }

  test(`${name}: code strip, what it prints, and live text`, () => {
    assert.deepEqual(bx.code(...args, s.preset), s.code);
    assert.equal(bx.output(...args, s.preset), s.printed);
    assert.equal(bx.live(...args, s.preset), s.live);
  });
}

test("only Testing Your Functions shows the test panel; the lessons before it haven't met pytest", () => {
  assert.equal(bx.showsTests("testing"), true);
  assert.equal(bx.showsTests("loops"), false);
  assert.equal(bx.showsTests("control-flow"), false);
  for (const s of expected.states) assert.equal("tests" in s, bx.showsTests(s.preset), s.preset);
});

test("Repeating Work with Loops opens on the lesson's check, with every flag right", () => {
  const o = bx.opening("loops");
  assert.deepEqual(o, { threshold: 12, mode: "raw", op: ">" });
  assert.deepEqual(bx.wrong(o.threshold, o.mode, o.op), { flagged: [], unflagged: [] });
});

test("More Control Flow opens on the assistant's round-first loop, which misses February and March", () => {
  const o = bx.opening("control-flow");
  assert.deepEqual(o, { threshold: 12, mode: "round", op: ">" });
  assert.deepEqual(bx.wrong(o.threshold, o.mode, o.op), { flagged: [], unflagged: ["Feb", "Mar"] });
});

test("an unknown preset falls back to Testing Your Functions", () => {
  assert.deepEqual(bx.opening("nope"), bx.opening("testing"));
  assert.deepEqual(bx.code(12, "raw", ">"), bx.code(12, "raw", ">", "testing"));
});

test("the shape-only test stays green whatever the comparison", () => {
  for (const s of expected.states.filter((x) => x.tests)) {
    assert.ok(s.tests.find((t) => t.name === "test_returns_the_four_keys").passed);
  }
});

test("the lesson's version flags no month wrongly; each broken one does", () => {
  const w = (m, op) => bx.wrong(12, m, op);
  assert.deepEqual(w("raw", ">"), { flagged: [], unflagged: [] });
  assert.deepEqual(w("round", ">"), { flagged: [], unflagged: ["Feb", "Mar"] });
  assert.deepEqual(w("round", ">="), { flagged: ["Oct"], unflagged: [] });
});

test("fixed() matches Python's f'{v:.{d}f}', ties included", () => {
  assert.equal(bx.fixed(12, 1), "12.0");
  assert.equal(bx.fixed(11.95, 1), "11.9"); // 11.95 is stored a hair under
  assert.equal(bx.fixed(0.125, 2), "0.12");
  assert.equal(bx.fixed(2.5, 0), "2");
});
