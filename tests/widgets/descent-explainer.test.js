// The descent Explainer (paths/ml/widgets/descent-explainer.js) against NumPy and
// scikit-learn. descent-explainer.cases.json holds, for each learning rate on the slider and
// each scale (raw or standardized ad spend), the code strip after 0, 1, 2, 50 steps and the
// run's last step. tests/widgets/descent_reference.py runs those lines after the lesson's
// own setup and records what they print, b, its squared-miss total and, for the last step,
// the whole path, in descent-explainer.expected.json. scripts/build_widget_data.py writes
// the Explainer's data line from it. After changing a case, regenerate both with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/descent-explainer.js");
const cases = require("./descent-explainer.cases.json");
const expected = require("./descent-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const runs = pairs.filter(([c]) => c.kind === "run");
const data = expected[cases.findIndex((c) => c.kind === "data")];
// Relative closeness, with a floor of 1 so values near 0 compare absolutely.
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test("the Explainer's weeks and least-squares answer are the recorded ones", () => {
  assert.deepEqual(W.DATA.x, data.x);
  assert.deepEqual(W.DATA.y, data.y);
  assert.deepEqual(W.DATA.raw, data.raw, "LinearRegression on ad spend");
  assert.deepEqual(W.DATA.standardized, data.standardized, "LinearRegression on standardized ad spend");
  close(W.mean(), data.mean, 1e-15, "x.mean()");
  close(W.std(), data.std, 1e-15, "x.std()");
  close(W.total([0, 0], "raw"), data.start_total, 1e-15, "the total at b = (0, 0)");
  close(W.total([data.raw.intercept, data.raw.slope], "raw"), data.least_squares_total, 1e-12, "the least-squares total");
  close(W.total([data.standardized.intercept, data.standardized.slope], "std"), data.least_squares_total, 1e-12,
    "standardizing moves the answer, not the total");
});

test("every slider stop on both scales is a tested run, and every preset is a stop", () => {
  for (const scale of ["raw", "std"]) {
    const tested = runs.filter(([c]) => c.scale === scale && c.last).map(([c]) => c.learning_rate);
    assert.deepEqual(tested, W.STOPS[scale], scale);
  }
  assert.equal(W.STOPS.raw.length, W.STOPS.std.length, "the toggle keeps the slider's place");
  W.PRESETS.forEach((p) => assert.ok(p.index >= 0 && p.index < W.STOPS.raw.length, p.label));
});

runs.forEach(([c, want]) => {
  test(`${c.scale} learning_rate=${c.learning_rate}, ${c.steps} steps: code strip, what it prints, and b`, () => {
    assert.deepEqual(W.code(c.scale, c.learning_rate, c.steps), c.code);
    assert.deepEqual(W.printed(c.scale, c.learning_rate, c.steps), want.printed);
    const p = W.run(c.scale, c.learning_rate)[c.steps];
    close(p[0], want.b[0], 1e-12, "b0");
    close(p[1], want.b[1], 1e-12, "b1");
    close(p[2], want.total, 1e-12, "squared-miss total");
  });
});

runs.filter(([c]) => c.last).forEach(([c, want]) => {
  test(`${c.scale} learning_rate=${c.learning_rate}: every step of the path is NumPy's`, () => {
    const path = W.run(c.scale, c.learning_rate);
    assert.equal(path.length, want.path.length, "the run stops where NumPy's passes a trillion, or at 200 steps");
    path.forEach((p, k) => p.forEach((v, j) => close(v, want.path[k][j], 1e-12, `step ${k}, value ${j}`)));
    const blown = path[path.length - 1][2] > W.BLOWN_UP;
    assert.equal(blown, c.steps < W.MAX_STEPS, "a run that stops early has blown up");
  });
});

test("about right on standardized ad spend lands on LinearRegression's line", () => {
  const right = W.PRESETS.find((p) => p.key === "right");
  const lr = W.STOPS.std[right.index];
  const at50 = W.toDollars(W.run("std", lr)[50], "std");
  close(at50.intercept, data.raw.intercept, 1e-4, "intercept after 50 steps");
  close(at50.slope, data.raw.slope, 1e-4, "slope after 50 steps");
  const at200 = W.toDollars(W.run("std", lr)[200], "std");
  close(at200.intercept, data.raw.intercept, 1e-10, "intercept after 200 steps");
  close(at200.slope, data.raw.slope, 1e-10, "slope after 200 steps");
});

test("on raw ad spend no learning rate gets there in 200 steps: the intercept stays under a dollar", () => {
  W.STOPS.raw.forEach((lr) => {
    const path = W.run("raw", lr), end = path[path.length - 1];
    if (end[2] > W.BLOWN_UP) return;
    assert.ok(Math.abs(end[0]) < 1, `${lr}: b0 = ${end[0]}`);
    assert.ok(end[2] > 10 * data.least_squares_total, `${lr}: total ${end[2]}`);
  });
});

test("too large blows up on both scales; too small hasn't arrived after 50 steps", () => {
  const big = W.PRESETS.find((p) => p.key === "large"), small = W.PRESETS.find((p) => p.key === "small");
  for (const scale of ["raw", "std"]) {
    const path = W.run(scale, W.STOPS[scale][big.index]);
    assert.ok(path.length < W.MAX_STEPS + 1 && path[path.length - 1][2] > W.BLOWN_UP, scale);
    assert.ok(W.run(scale, W.STOPS[scale][small.index])[50][2] > 10 * data.least_squares_total, scale);
  }
});

test("the bowl: round on standardized ad spend, a valley 15 million times steeper one way on raw", () => {
  const std = W.bowl("std"), raw = W.bowl("raw");
  close(std.steep / std.shallow, 1, 1e-12, "standardized: the same steepness every way");
  assert.equal(Math.round(raw.steep / raw.shallow / 1e6), 15);
});

test("every point drawn on a contour has that contour's squared-miss total", () => {
  for (const scale of ["raw", "std"]) {
    W.LEVELS.forEach((level) => {
      W.contour(scale, level, 48).forEach((b) => close(W.total(b, scale), level, 1e-9, `${scale} ${level}`));
    });
  }
});

test("the live line restates what the code strip prints", () => {
  const live = W.live("std", "0.1", 50);
  assert.match(live, /Step 50/);
  assert.match(live, /b0 = 5,899\.92/);
  assert.match(live, /1,510,531/);
  assert.match(live, /3,605/, "standardized runs give the line in dollars too");
  assert.match(W.live("raw", "5e-7", 18), /blown up/i);
});

test("numbers print as NumPy prints round(b[0], 2) and round(total)", () => {
  assert.equal(W.pyStr(W.npRound(5900, 2)), "5900.0");
  assert.equal(W.pyStr(W.npRound(-0.001, 2)), "-0.0");
  assert.equal(W.pyStr(W.npRound(3.86099999, 4)), "3.861");
  assert.equal(W.pyStr(1e16), "1e+16");
  assert.equal(W.pyStr(-2.5e-5), "-2.5e-05");
  assert.equal(W.pyStr(123456789.25), "123456789.25");
  assert.equal(W.npRound(2.5, 0), 2, "round half to even");
});

test("the preset notes quote numbers the runs really give", () => {
  const lr = (scale, key) => W.STOPS[scale][W.PRESETS.find((p) => p.key === key).index];
  // Standardized: each step covers 2 × learning_rate of the distance left (the bowl is 8·I).
  assert.match(W.NOTES.std.small, /2%/);
  assert.equal(2 * Number(lr("std", "small")), 0.02);
  assert.match(W.NOTES.std.right, /a fifth/);
  assert.equal(2 * Number(lr("std", "right")), 0.2);
  // Raw, about right: slope 3.86 on the valley floor; 2 cents of intercept after 200 steps.
  const right = W.run("raw", lr("raw", "right"));
  assert.match(W.NOTES.raw.right, /3\.86/);
  assert.equal(W.npRound(right[200][1], 2), 3.86);
  assert.match(W.NOTES.raw.right, /2 cents/);
  assert.equal(W.npRound(right[200][0], 2), 0.02);
  // Raw, too large: blown up at step 18.
  assert.match(W.NOTES.raw.large, /18 steps/);
  assert.equal(W.run("raw", lr("raw", "large")).length - 1, 18);
});
