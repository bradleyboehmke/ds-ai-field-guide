// The error explorer (paths/ml/widgets/error-explorer.js) against scikit-learn.
// The "metrics" cases in regression.cases.json are the widget's presets; their
// printed lines in regression.expected.json come from tests/widgets/regression_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { AD, RECORDED, PRESETS, ORDER, predictions, metrics, printed } = require("../../paths/ml/widgets/error-explorer.js");
const cases = require("./regression.cases.json");
const expected = require("./regression.expected.json");

const metricCases = cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.kind === "metrics");

test("every preset is tested against scikit-learn", () => {
  assert.deepEqual(metricCases.map(([c]) => c.preset).sort(), [...ORDER].sort());
});

metricCases.forEach(([c, want]) => {
  test(`preset ${c.preset}: predictions and printed metrics`, () => {
    assert.deepEqual(c.x, AD, "the widget's ad spend");
    assert.deepEqual(c.fit_y, RECORDED, "the line is fitted to the recorded weeks");
    assert.deepEqual(PRESETS[c.preset].y, c.y, "the preset's actual sales");
    const pred = predictions();
    pred.forEach((p, i) => assert.ok(Math.abs(p - want.predicted[i]) < 1e-8, `prediction ${i}`));
    assert.deepEqual(printed(c.y, pred), want.printed);
  });
});

test("RMSE is never below MAE, and a perfect fit scores R² of 1", () => {
  const pred = predictions();
  for (const k of ORDER) {
    const m = metrics(PRESETS[k].y, pred);
    assert.ok(m.rmse >= m.mae - 1e-9, k);
  }
  const perfect = metrics(pred, pred);
  assert.equal(perfect.mae, 0);
  assert.equal(perfect.r2, 1);
});
