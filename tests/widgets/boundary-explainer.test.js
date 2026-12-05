// The boundary Explainer (paths/wrangling/widgets/boundary-explainer.js)
// against real pandas and pytest. boundary-explainer.expected.json holds each
// month's transactions, its decline rate unrounded and round(rate, 1), as the
// Testing Your Functions lesson's check_month() computes them; and, for each
// preset's thresholds and each version of check_month() (compare raw or round
// first, with > or >=): every month's flag, the code strip's lines and what
// they print, whether pytest passes each of the four tests, pytest's summary
// line and the live text. Re-record it with `make widget-fixtures`, which also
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
  assert.deepEqual(bx.DATA.pair, expected.pair);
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

  test(`${name}: tests pass and fail as pytest says`, () => {
    assert.deepEqual(bx.tests(...args), s.tests);
    assert.equal(bx.summary(...args), s.summary);
  });

  test(`${name}: code strip, what it prints, and live text`, () => {
    assert.deepEqual(bx.code(...args), s.code);
    assert.equal(bx.output(...args), s.printed);
    assert.equal(bx.live(...args), s.live);
  });
}

test("the shape-only test stays green whatever the comparison", () => {
  for (const s of expected.states) {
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
