// The penalty explorer (paths/ml/widgets/penalty-explorer.js) against scikit-learn.
// penalty-explorer.cases.json lists every alpha on both sliders; the expected output in
// penalty-explorer.expected.json comes from tests/widgets/penalty_reference.py.
// After changing the cases or the data, regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/penalty-explorer.js");
const cases = require("./penalty-explorer.cases.json");
const expected = require("./penalty-explorer.expected.json");

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test("the widget's homes and held-out summary match the lesson's sample", () => {
  const want = expected[cases.findIndex((c) => c.kind === "data")];
  assert.deepEqual(W.X, want.X);
  assert.deepEqual(W.Y, want.y);
  assert.equal(W.REST_N, want.rest_n);
  W.REST_MEAN.forEach((v, i) => close(v, want.rest_mean[i], 1e-12, `mean ${i}`));
  W.REST_COV.forEach((row, i) => row.forEach((v, j) => close(v, want.rest_cov[i][j], 1e-12, `cov ${i},${j}`)));
});

test("every slider stop is tested against scikit-learn", () => {
  for (const mode of ["ridge", "lasso"]) {
    const tested = cases.filter((c) => c.kind === "fit" && c.mode === mode).map((c) => c.alpha);
    assert.deepEqual(tested, W.STOPS[mode], mode);
  }
});

test("every preset is a slider stop", () => {
  for (const mode of ["ridge", "lasso"]) {
    W.PRESETS[mode].forEach((p) => assert.ok(W.STOPS[mode].includes(p.alpha), `${mode} ${p.alpha}`));
  }
});

cases.forEach((c, i) => {
  if (c.kind !== "fit") return;
  test(`${c.mode} alpha=${c.alpha}: coefficients and printed RMSEs`, () => {
    const want = expected[i];
    const m = W.fit(c.mode, c.alpha);
    m.coef.forEach((v, j) => {
      if (want.coef[j] === 0) assert.equal(v, 0, `${W.FEATURES[j]} is dropped`);
      else close(v, want.coef[j], 1e-6, W.FEATURES[j]);
    });
    close(m.intercept, want.intercept, 1e-6, "intercept");
    assert.deepEqual(W.printed(c.mode, c.alpha), want.printed);
  });
});

test("ridge never sets a coefficient to exactly 0; lasso drops columns as alpha grows", () => {
  W.STOPS.ridge.forEach((a) => W.fit("ridge", a).coef.forEach((v) => assert.notEqual(v, 0)));
  const zeros = W.STOPS.lasso.map((a) => W.fit("lasso", a).coef.filter((v) => v === 0).length);
  zeros.slice(1).forEach((z, i) => assert.ok(z >= zeros[i], "zeros never come back"));
});

test("the code line names the model the slider is on", () => {
  assert.equal(W.modelLine("ridge", 0), "model = make_pipeline(StandardScaler(), LinearRegression())");
  assert.equal(W.modelLine("ridge", 0.3), "model = make_pipeline(StandardScaler(), Ridge(alpha=0.3))");
  assert.equal(W.modelLine("lasso", 10000), "model = make_pipeline(StandardScaler(), Lasso(alpha=10000))");
});
