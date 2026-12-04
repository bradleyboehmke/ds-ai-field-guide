// The line fitter (paths/ml/widgets/line-fitter.js) against pandas and scikit-learn.
// regression.cases.json holds the datasets and lines; regression.expected.json holds
// what Python printed for them (tests/widgets/regression_reference.py). After adding
// cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { PRESETS, ORDER, pearson, leastSquares, sse, pyRound2, commas0, pyFloat } = require("../../paths/ml/widgets/line-fitter.js");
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
  } else if (c.kind === "sse") {
    test(`squared misses for intercept ${c.intercept}, slope ${c.slope}`, () => {
      assert.equal("intercept = " + pyFloat(c.intercept), c.code[0], "intercept line");
      assert.equal("slope = " + pyFloat(c.slope), c.code[1], "slope line");
      assert.deepEqual([commas0(sse(c.x, c.y, c.intercept, c.slope))], want.printed);
    });
  }
});

test("every preset is offered, and the surprises are where the lesson says", () => {
  assert.deepEqual([...ORDER].sort(), Object.keys(PRESETS).sort());
  assert.ok(Math.abs(pearson(PRESETS.curve.x, PRESETS.curve.y)) < 0.1, "the U-shaped curve has r near 0");
  const o = PRESETS.outlier;
  assert.ok(pearson(o.x.slice(0, -1), o.y.slice(0, -1)) > 0.97, "without its outlier, r is about 0.98");
});

test("no slider setting beats the least-squares line", () => {
  const w = PRESETS.weeks, best = leastSquares(w.x, w.y);
  const bestTotal = sse(w.x, w.y, best.intercept, best.slope);
  for (let a = 0; a <= 7000; a += 35) {
    for (let b = 0; b <= 3; b += 0.05) assert.ok(sse(w.x, w.y, a, b) >= bestTotal);
  }
});

test("Python's float formatting", () => {
  assert.equal(pyRound2(0.004), "0.0");
  assert.equal(pyRound2(-0.004), "-0.0");
  assert.equal(pyRound2(1), "1.0");
  assert.equal(pyRound2(-0.9), "-0.9");
  assert.equal(pyFloat(4000), "4000.0");
  assert.equal(pyFloat(1.65), "1.65");
  assert.equal(commas0(1510530.69), "1,510,531");
});
