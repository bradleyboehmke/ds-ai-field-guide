// The line fitter (paths/ml/widgets/line-fitter.js) against pandas and scikit-learn.
// regression.cases.json holds the datasets and the line; regression.expected.json holds
// what Python printed for them (tests/widgets/regression_reference.py). After adding
// cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { PRESETS, ORDER, pearson, leastSquares, pyRound2 } = require("../../paths/ml/widgets/line-fitter.js");
const cases = require("./regression.cases.json");
const expected = require("./regression.expected.json");

cases.forEach((c, i) => {
  const want = expected[i];
  if (c.kind === "corr") {
    test(`correlation preset ${c.preset} matches pandas`, () => {
      const p = PRESETS[c.preset];
      assert.deepEqual(p.x, c.x, "the widget's x values are the tested ones");
      assert.deepEqual(p.y, c.y, "the widget's y values are the tested ones");
      const r = pearson(p.x, p.y);
      assert.ok(Math.abs(r - want.r) < 1e-12, `r ${r} vs pandas ${want.r}`);
      assert.equal(pyRound2(r), want.printed, "print(round(r, 2))");
    });
  } else if (c.kind === "fit") {
    test("least squares matches LinearRegression", () => {
      const fit = leastSquares(c.x, c.y);
      assert.ok(Math.abs(fit.intercept - want.intercept) < 1e-8, "intercept");
      assert.ok(Math.abs(fit.slope - want.slope) < 1e-12, "slope");
    });
  }
});

test("every preset is offered, and the surprises are where the lesson says", () => {
  assert.deepEqual([...ORDER].sort(), Object.keys(PRESETS).sort());
  assert.ok(Math.abs(pearson(PRESETS.curve.x, PRESETS.curve.y)) < 0.1, "the U-shaped curve has r near 0");
  const o = PRESETS.outlier;
  assert.ok(pearson(o.x.slice(0, -1), o.y.slice(0, -1)) > 0.97, "without its outlier, r is about 0.98");
});

test("Python's float formatting", () => {
  assert.equal(pyRound2(0.004), "0.0");
  assert.equal(pyRound2(-0.004), "-0.0");
  assert.equal(pyRound2(1), "1.0");
  assert.equal(pyRound2(-0.9), "-0.9");
});
