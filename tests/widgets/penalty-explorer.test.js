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

// ---- Geometry mode -------------------------------------------------------------------

const slices = cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.kind === "slice");

test("every geometry stop is recorded, and every preset is a stop", () => {
  for (const mode of ["ridge", "lasso"]) {
    assert.deepEqual(slices.filter(([c]) => c.mode === mode).map(([c]) => c.alpha), W.GEO_STOPS[mode], mode);
  }
  assert.equal(W.GEO_STOPS.ridge.length, W.GEO_STOPS.lasso.length, "the toggle keeps the slider's place");
  W.GEO_PRESETS.forEach((p) => {
    for (const mode of p.mode ? [p.mode] : ["ridge", "lasso"]) assert.ok(W.GEO_STOPS[mode].includes(p.alpha), `${p.label}`);
  });
});

slices.forEach(([c, want]) => {
  test(`geometry ${c.mode} alpha=${c.alpha}: the touch point is scikit-learn's coef_`, () => {
    const sl = W.geoSlice(c.mode, c.alpha);
    [2, 3].forEach((j, k) => {
      if (want.scaled[j] === 0) assert.equal(sl.g[k], 0, `${W.FEATURES[j]} is exactly 0`);
      else close(sl.g[k], want.scaled[j], 1e-6, W.FEATURES[j]);
    });
    sl.c.forEach((v, k) => close(v, want.centre[k], 1e-6, `centre ${k}`));
    sl.H.forEach((row, a) => row.forEach((v, b) => close(v, want.cross[a][b], 1e-9, `cross ${a},${b}`)));
    close(sl.trainRmse, want.train_rmse, 1e-8, "training RMSE");
  });

  test(`geometry ${c.mode} alpha=${c.alpha}: code strip and what it prints`, () => {
    assert.deepEqual(W.geoCode(c.mode, c.alpha), want.code);
    assert.deepEqual([W.geoPrinted(c.mode, c.alpha)], want.printed);
    // The recorded print runs Lasso at its default tolerance, so it can stop short of the
    // exact fit the canvas draws. The gap stays under 1% of the penalty shape's size, about
    // a pixel at the view's zoom (the view is at least 2.6 shape sizes across 300 px).
    const pair = want.printed[0].slice(1, -1).trim().split(/\s+/).map(Number);
    const sl = W.geoSlice(c.mode, c.alpha), size = W.penaltySize(c.mode, sl.g);
    pair.forEach((v, k) => assert.ok(Math.abs(v - sl.g[k]) <= 0.5 + 0.01 * size, `${v} vs ${sl.g[k]}`));
  });

  test(`geometry ${c.mode} alpha=${c.alpha}: the shape touches the smallest ellipse it can reach`, () => {
    const sl = W.geoSlice(c.mode, c.alpha);
    const n = W.X.length, g = sl.g, a = c.alpha;
    // The ellipse through the point is the fit's own squared misses.
    close(W.sliceRss(sl, g), n * want.train_rmse ** 2, 1e-9, "contour level");
    // Optimality in the slice. grad = H(g - c), the slope of the squared misses.
    const grad = [0, 1].map((r) => sl.H[r][0] * (g[0] - sl.c[0]) + sl.H[r][1] * (g[1] - sl.c[1]));
    const scale = Math.max(...sl.H.flat()) * Math.max(1, Math.hypot(sl.c[0], sl.c[1]));
    if (a === 0) grad.forEach((v) => assert.ok(Math.abs(v) <= 1e-8 * scale, "the centre"));
    else if (c.mode === "ridge") {
      // Ridge: H(g - c) + alpha g = 0, so the ellipse and the circle share a tangent.
      grad.forEach((v, k) => assert.ok(Math.abs(v + a * g[k]) <= 1e-8 * scale, `tangent ${k}`));
      g.forEach((v) => assert.notEqual(v, 0, "ridge never lands on an axis"));
    } else {
      // Lasso: H(g - c)/n + alpha·sign(g) = 0 for a non-zero coefficient, |H(g - c)/n| <= alpha
      // for a zero one: the ellipse meets the diamond at a corner or along an edge.
      grad.forEach((v, k) => {
        if (g[k] !== 0) assert.ok(Math.abs(v / n + a * Math.sign(g[k])) <= 1e-6 * a, `edge ${k}`);
        else assert.ok(Math.abs(v / n) <= a * (1 + 1e-9), `corner ${k}`);
      });
    }
    // Nothing on the circle or diamond through the point has smaller squared misses.
    if (a > 0) {
      const size = W.penaltySize(c.mode, g);
      for (let t = 0; t < 720; t++) {
        const th = (t / 720) * 2 * Math.PI;
        let b = [Math.cos(th), Math.sin(th)];
        if (c.mode === "lasso") { const l1 = Math.abs(b[0]) + Math.abs(b[1]); b = b.map((v) => v / l1); }
        b = b.map((v) => v * size);
        assert.ok(W.sliceRss(sl, b) >= W.sliceRss(sl, g) * (1 - 1e-9), `angle ${t / 2}°`);
      }
    }
  });
});

test("the ellipses are long and thin, tilted along the one-up-one-down diagonal", () => {
  const sl = W.geoSlice("ridge", 0), e = W.ellipseAxes(sl.H, 1);
  close(e.long / e.short, 7.47, 0.01, "about 7.5 times longer than wide");
  close(Math.abs(e.angle), Math.PI / 4, 1e-9, "45 degrees");
  // A point one semi-axis out along each axis sits on the ellipse.
  for (const [len, ang] of [[e.long, e.angle], [e.short, e.angle + Math.PI / 2]]) {
    const b = [sl.c[0] + len * Math.cos(ang), sl.c[1] + len * Math.sin(ang)];
    close(W.sliceRss(sl, b) - sl.rssMin, 1, 1e-9, "on the ellipse");
  }
});

test("the trough view's contours are the training RMSEs they're labelled with", () => {
  const sl = W.geoSlice("lasso", 0), n = W.X.length;
  W.TROUGH_RMSE.forEach((R) => {
    const e = W.ellipseAxes(sl.H, n * R * R - sl.rssMin);
    const b = [sl.c[0] + e.long * Math.cos(e.angle), sl.c[1] + e.long * Math.sin(e.angle)];
    close(Math.sqrt(W.sliceRss(sl, b) / n), R, 1e-9, `$${R}`);
  });
});

test("ridge's Garage Cars crosses 0 without stopping; lasso's lands on it", () => {
  const ridge = W.GEO_STOPS.ridge.map((a) => W.geoSlice("ridge", a).g[0]);
  assert.ok(ridge[W.GEO_STOPS.ridge.indexOf(2)] < 0 && ridge[W.GEO_STOPS.ridge.indexOf(3)] > 0);
  assert.ok(ridge.every((v) => v !== 0));
  const at2500 = W.geoSlice("lasso", 2500).g, at3000 = W.geoSlice("lasso", 3000).g;
  assert.equal(at2500[0], 0); assert.ok(at2500[1] > 0, "on the Garage Area axis: a corner");
  assert.deepEqual(at3000, [0, 0]);
});

test("the live line restates what's on screen", () => {
  assert.equal(W.geoLive("lasso", 0, "plane"),
    "No penalty: the point sits at the bottom of the trough. Garage Cars −$116,399, Garage Area $96,521 per standard deviation. Training RMSE $20,368.");
  assert.equal(W.geoLive("ridge", 0, "trough"),
    "Least squares: the point sits at the bottom of the trough. Garage Cars −$116,399, Garage Area $96,521 per standard deviation. Training RMSE $20,368.");
  assert.equal(W.geoLive("ridge", 3),
    "Ridge, alpha 3: the circle touches the ellipse off both axes. Garage Cars $1,569, Garage Area $13,394 per standard deviation. Training RMSE $37,008.");
  assert.equal(W.geoLive("lasso", 2000),
    "Lasso, alpha 2,000: an edge of the diamond touches the ellipse. Garage Cars −$14,398, Garage Area $13,457 per standard deviation. Training RMSE $28,908.");
  assert.equal(W.geoLive("lasso", 2500),
    "Lasso, alpha 2,500: the diamond's corner touches the ellipse. Garage Cars exactly 0, Garage Area $1,081 per standard deviation. Training RMSE $31,334.");
  assert.equal(W.geoLive("lasso", 3000),
    "Lasso, alpha 3,000: the diamond has shrunk to the origin. Both garage coefficients exactly 0. Training RMSE $32,034.");
  // The training RMSE it states is the recorded one, rounded half to even.
  slices.forEach(([c, want]) => assert.ok(W.geoLive(c.mode, c.alpha).endsWith("Training RMSE $" + W.pyRound(want.train_rmse).toLocaleString("en-US") + ".")));
});

test("rounding is half to even, and the ticks read cleanly", () => {
  assert.equal(W.pyRound(0.5), 0); assert.equal(W.pyRound(1.5), 2); assert.equal(W.pyRound(2.5), 2); assert.equal(W.pyRound(-2.5), -2);
  assert.deepEqual(W.ticks(-130000, 130000), [-100000, -50000, 0, 50000, 100000]);
  assert.equal(W.tickLabel(-50000), "−50k"); assert.equal(W.tickLabel(2500), "2.5k"); assert.equal(W.tickLabel(500), "500");
});
