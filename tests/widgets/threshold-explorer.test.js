// The threshold explorer (paths/ml/widgets/threshold-explorer.js) against scikit-learn.
// The "threshold" cases in classification.cases.json come from the widget; what Python
// prints for each is in classification.expected.json, from tests/widgets/classification_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { PRESETS, counts, codeLines, printed } = require("../../paths/ml/widgets/threshold-explorer.js");
const cases = require("./classification.cases.json");
const expected = require("./classification.expected.json");

const thresholds = cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.kind === "threshold");

test("every preset is tested against scikit-learn", () => {
  for (const mode of ["matrix", "threshold"]) {
    const tested = thresholds.filter(([c]) => c.mode === mode).map(([c]) => c.t);
    PRESETS[mode].forEach((p) => assert.ok(tested.includes(p.t), mode + " " + p.label));
  }
});

thresholds.forEach(([c, want]) => {
  test(`${c.mode} mode at ${c.t}: code and output`, () => {
    assert.deepEqual(codeLines(c.mode, c.t), c.code);
    assert.deepEqual(printed(c.mode, c.t), want.printed);
  });
});

test("the four counts always cover the twenty customers and the four defaulters", () => {
  for (let i = 5; i <= 100; i++) {
    const k = counts(i / 100);
    assert.equal(k.tp + k.fp + k.fn + k.tn, 20);
    assert.equal(k.tp + k.fn, 4);
  }
});

test("the 18% preset is the highest threshold that catches every defaulter", () => {
  assert.equal(counts(0.18).fn, 0);
  assert.ok(counts(0.19).fn > 0);
});
