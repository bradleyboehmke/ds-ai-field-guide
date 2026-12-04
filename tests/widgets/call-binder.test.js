// Tests for the call binder's logic. Expected values come from real Python and
// pandas runs of the same calls (call_reference.py, recorded by
// `make widget-fixtures` into call-binder.expected.json).
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/call-binder.js");
const X = require("./call-binder.expected.json");

// Calls whose matching works but whose comparison pandas hands to NumPy (a
// lesson variable against text). NumPy's error differs from Python's, so the
// widget shows the matching, then says to run the call in the notebook.
const NEEDS_NOTEBOOK = new Set([
  "is_flagged(feb_pct, '12')",
]);

for (const r of X.results) {
  test("matches Python: " + r.call, () => {
    const got = W.run(r.call);
    assert.deepEqual(got.bound, r.bound, "parameters matched as Python matched them");
    if (NEEDS_NOTEBOOK.has(r.call)) {
      assert.equal(got.output, null);
      assert.equal(got.error, null);
      assert.ok(got.note, "says to try it in the notebook");
    } else {
      assert.equal(got.output, r.output);
      assert.equal(got.error, r.error);
      assert.equal(got.note, null);
    }
  });
}

test("the widget's data is the recorded pandas decline rates", () => {
  assert.deepEqual(W.DATA.names, X.names);
});

test("errors for extra or missing arguments name is_flagged and its 1 to 2 parameters", () => {
  assert.match(W.run("is_flagged(1, 2, 3)").error, /takes from 1 to 2 positional/);
  assert.match(W.run("is_flagged()").error, /^TypeError: is_flagged\(\) missing/);
});

test("the def it shows is the lesson's function, with its default", () => {
  assert.equal(W.DEF, "def is_flagged(decline_pct, threshold=12):\n    return decline_pct > threshold");
});

test("calls it can't read get a note, never an invented error", () => {
  for (const call of [
    "is_flagged(feb_pct + 1)",
    "is_flagged(feb_pct, 12",
    "print('hi')",
    "is_flagged(None)",
    "is_flagged(True)",
    "is_flagged(feb_pct, [12])",
    "is_flagged('12', feb_pct)",
    "",
  ]) {
    const got = W.run(call);
    assert.equal(got.error, null, call);
    assert.equal(got.output, null, call);
    assert.ok(got.note, call);
  }
});

test("presets all run, and the swapped one is the quiet False", () => {
  for (const [, call] of W.PRESETS) assert.ok(W.run(call), call);
  const swapped = W.PRESETS.find((p) => p[0] === "swapped")[1];
  assert.equal(W.run(swapped).output, "False");
  assert.equal(W.run(swapped).error, null);
});

test("the numbers presets (slides) give what Python gives", () => {
  // Checked against Python 3.12: is_flagged(decline_pct, threshold=12).
  const expected = {
    "is_flagged(15, 12)": "True",
    "is_flagged(12, 15)": "False",
    "is_flagged(threshold=12, decline_pct=15)": "True",
    "is_flagged(9)": "False",
    "is_flagged(9, threshold=8)": "True",
    "is_flagged('15')": "TypeError",
    "is_flagged()": "TypeError",
    "is_flagged(15, decline_pct=12)": "TypeError",
    "is_flagged(15, treshold=12)": "TypeError",
    "is_flagged(threshold=12, 15)": "SyntaxError",
  };
  assert.equal(W.NUMBER_PRESETS.length, W.PRESETS.length);
  for (const [, call] of W.NUMBER_PRESETS) {
    const got = W.run(call);
    const shown = got.error ? got.error.split(":")[0] : got.output;
    assert.equal(shown, expected[call], call);
  }
});
