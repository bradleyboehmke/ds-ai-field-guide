// The squares Explainer (paths/ml/widgets/squares-explainer.js) against pandas and
// scikit-learn. squares-explainer.cases.json holds every preset, a set of dragged weeks
// and some hand-set lines, each with the lines of Python the Explainer shows for it.
// tests/widgets/squares_reference.py runs those lines on the lesson's weeks and records the
// weeks, LinearRegression's fit, each miss and what they print, in
// squares-explainer.expected.json. scripts/build_widget_data.py writes the Explainer's data
// line from it. After changing a case, regenerate both with `make widget-fixtures`.
// The r2 mode's cases ("r2" and "r2-edit") start from the Evaluating Regression Models
// lesson's metrics cell and record both piles of squares and r2_score.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/squares-explainer.js");
const cases = require("./squares-explainer.cases.json");
const expected = require("./squares-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test("every preset is a tested case, in the order the buttons show", () => {
  assert.deepEqual(W.PRESETS.map((p) => p[0]), pairs.filter(([c]) => c.kind === "preset").map(([c]) => c.key));
});

pairs.filter(([c]) => c.kind === "preset").forEach(([c, want]) => {
  test(`preset ${c.key}: the weeks, the fit, the code strip and what it prints`, () => {
    const s = { key: c.key, pts: W.preset(c.key), yours: null };
    assert.deepEqual(s.pts, { x: want.x, y: want.y }, "the weeks the code builds");
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
    const f = W.fit(s);
    assert.equal(f.intercept, want.intercept, "the recorded intercept_");
    assert.equal(f.slope, want.slope, "the recorded coef_");
    W.squares(s).forEach((q, i) => close(q.miss, want.misses[i], 1e-9, `week ${i + 1}'s miss`));
    // The closed form a drag would use agrees with LinearRegression on the preset too.
    const ls = W.leastSquares(s.pts.x, s.pts.y);
    close(ls.intercept, want.intercept, 1e-8, "closed-form intercept");
    close(ls.slope, want.slope, 1e-11, "closed-form slope");
  });
});

pairs.filter(([c]) => c.kind === "edit").forEach(([c, want]) => {
  test(`dragged weeks (${c.name}): the closed form matches LinearRegression`, () => {
    const s = { key: "lesson", pts: { x: c.x, y: c.y }, yours: null };
    assert.deepEqual({ x: want.x, y: want.y }, s.pts, "the code strip builds the weeks on screen");
    assert.deepEqual(W.code(s), c.code);
    const f = W.fit(s);
    close(f.intercept, want.intercept, 1e-8, "intercept");
    close(f.slope, want.slope, 1e-11, "slope");
    W.squares(s).forEach((q, i) => close(q.miss, want.misses[i], 1e-8, `week ${i + 1}'s miss`));
    assert.deepEqual(W.printed(s), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "yours").forEach(([c, want]) => {
  test(`your line ${c.intercept} + ${c.slope} × ad spend on ${c.key}: code and what it prints`, () => {
    const s = { key: c.key, pts: W.preset(c.key), yours: { intercept: c.intercept, slope: c.slope } };
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
  });
});

test("the squares' areas add up to the sum of squared misses scikit-learn's fit implies", () => {
  pairs.filter(([c]) => c.kind === "preset" || c.kind === "edit").forEach(([c, want]) => {
    const s = { key: c.key || "lesson", pts: { x: want.x, y: want.y }, yours: null };
    const sse = want.misses.reduce((t, m) => t + m * m, 0);
    const areas = W.squares(s).map((q) => q.area);
    areas.forEach((a, i) => assert.equal(a, W.squares(s)[i].miss ** 2, "each area is its side squared"));
    close(areas.reduce((t, a) => t + a, 0), sse, 1e-6, c.key || c.name);
    close(W.total(s), sse, 1e-6, c.key || c.name);
  });
});

test("one $1,000 miss makes twice the area of two $500 misses", () => {
  const s = { key: "big-miss", pts: W.preset("big-miss"), yours: null };
  const areas = W.squares(s).map((q) => Math.round(q.area));
  assert.deepEqual(areas, [0, 0, 250000, 0, 1000000, 0, 250000, 0]);
  assert.deepEqual(W.printed(s), ["1500000"]);
});

test("no hand-set line beats the fitted line", () => {
  for (const [key] of W.PRESETS) {
    const pts = W.preset(key), best = W.total({ key, pts, yours: null });
    for (let a = 0; a <= 9000; a += 50) {
      for (let b = -1; b <= 3; b += 0.05) {
        assert.ok(W.total({ key, pts, yours: { intercept: a, slope: b } }) >= best - 1e-6, `${key}: ${a} + ${b}x`);
      }
    }
  }
});

test("Python's rounding and number formatting", () => {
  assert.equal(W.pyRound(2.5), 2);
  assert.equal(W.pyRound(3.5), 4);
  assert.equal(W.pyRound(1510530.69), 1510531);
  assert.equal(W.pyFloat(1), "1.0");
  assert.equal(W.pyFloat(1.65), "1.65");
  assert.equal(W.pyFloat(-0.25), "-0.25");
  assert.equal(W.pyFloat(0), "0.0");
  assert.equal(W.fixed(0.125, 2), "0.12");
  assert.equal(W.fixed(2.5, 0), "2");
  assert.equal(W.fixed(3605.2, 0), "3605");
  // NumPy's pairwise sum, as pandas' .sum() adds eight or more values.
  const v = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  assert.equal(W.npSum(v), ((0.1 + 0.2) + (0.3 + 0.4)) + ((0.5 + 0.6) + (0.7 + 0.8)) + 0.9);
});

test("the live line restates the state", () => {
  const lesson = { key: "lesson", pts: W.preset("lesson"), yours: null };
  assert.equal(W.live(lesson),
    "Fitted line: sales = 3,605 + 1.65 × ad spend. Total area 1,510,531, the least any line can make. " +
    "Biggest square: week 6, a $782 miss, area 611,889.");
  assert.equal(W.live({ ...lesson, yours: { intercept: 4000, slope: 1 } }),
    "Your line: sales = 4,000 + 1.00 × ad spend. Total area 4,770,000, 3,259,469 more than the fitted line's 1,510,531. " +
    "Biggest square: week 8, a $1,500 miss, area 2,250,000.");
  assert.match(W.live({ ...lesson, yours: { intercept: 3605, slope: 1.65 } }), /^Your line: sales = 3,605 \+ 1\.65 × ad spend\. Total area 1,510,825, 294 more/);
  const far = { key: "far-right", pts: W.preset("far-right"), yours: { intercept: 6000, slope: -0.25 } };
  assert.match(W.live(far), /^Your line: sales = 6,000 − 0\.25 × ad spend\./);
  const w8 = { key: "week8-4000", pts: W.preset("week8-4000"), yours: null };
  assert.equal(W.live(w8),
    "Fitted line: sales = 4,906 + 0.37 × ad spend. Total area 6,736,539, the least any line can make. " +
    "Biggest square: week 8, a $1,766 miss, area 3,119,046.");
});

test("week 8 at $4,000: the line tilts, and the total rises by less than week 8's square on the old line", () => {
  const lesson = { key: "lesson", pts: W.preset("lesson"), yours: null };
  const w8 = { key: "week8-4000", pts: W.preset("week8-4000"), yours: null };
  const old = W.fit(lesson), oldMiss = 4000 - (2300 * old.slope + old.intercept);
  assert.ok(W.fit(w8).slope < 0.4 && old.slope > 1.6);
  assert.ok(W.total(w8) - W.total(lesson) < oldMiss ** 2);
  assert.equal(Math.round(oldMiss), -3409);
});

// ---------- r2 mode ----------
const R2 = W.r2;
const r2State = (c) => c.kind === "r2" ? R2.preset(c.key) : { key: "lesson", y: c.y.slice(), fitY: c.fit ? c.fit.slice() : null };

test("r2: every preset is a tested case, in the order the buttons show", () => {
  assert.deepEqual(R2.PRESETS.map((p) => p[0]), pairs.filter(([c]) => c.kind === "r2").map(([c]) => c.key));
});

test("r2: the lesson's line is the one LinearRegression fit to the lesson's weeks", () => {
  const lesson = pairs.find(([c]) => c.kind === "r2" && c.key === "lesson")[1];
  assert.deepEqual(W.DATA.r2.line, { intercept: lesson.intercept, slope: lesson.slope });
  assert.deepEqual(W.DATA.r2.line, { intercept: W.DATA.fit.presets.lesson.intercept, slope: W.DATA.fit.presets.lesson.slope });
});

pairs.filter(([c]) => c.kind === "r2" || c.kind === "r2-edit").forEach(([c, want]) => {
  test(`r2 ${c.key || c.name}: the weeks, the line, both piles, the code strip and what it prints`, () => {
    const s = r2State(c);
    assert.deepEqual({ x: W.DATA.r2.x, y: s.y }, { x: want.x, y: want.y }, "the weeks the code builds");
    assert.deepEqual(R2.code(s), c.code);
    assert.deepEqual(R2.printed(s), want.printed);
    const l = R2.line(s);
    close(l.intercept, want.intercept, 1e-8, "intercept_");
    close(l.slope, want.slope, 1e-11, "coef_");
    R2.predicted(s).forEach((p, i) => close(p, want.predicted[i], 1e-8, `week ${i + 1}'s prediction`));
    const q = R2.of(s);
    close(q.line, want.line_pile, 1e-5, "the line's pile");
    close(q.average, want.average_pile, 1e-5, "the average's pile");
    close(q.r2, want.r2, 1e-12, "r2_score");
    if (c.kind === "r2") {
      // A preset as loaded shows the recorded numbers, and the function agrees with them.
      assert.equal(q.r2, want.r2);
      const fresh = R2.piles(s.y, R2.predicted(s));
      close(fresh.r2, want.r2, 1e-12, "r2Piles on the preset");
    }
  });
});

test("r2: R² is 1 − the line's pile ÷ the average's, and the squares add up to each pile", () => {
  pairs.filter(([c]) => c.kind === "r2" || c.kind === "r2-edit").forEach(([c, want]) => {
    const s = r2State(c), q = R2.squares(s);
    const linePile = q.reduce((t, v) => t + v.lineArea, 0), avgPile = q.reduce((t, v) => t + v.averageArea, 0);
    q.forEach((v) => { assert.equal(v.lineArea, v.line ** 2); assert.equal(v.averageArea, v.average ** 2); });
    close(linePile, want.line_pile, 1e-5, `${c.key || c.name}: line's squares`);
    close(avgPile, want.average_pile, 1e-5, `${c.key || c.name}: average's squares`);
    if (want.average_pile > 0) close(1 - linePile / avgPile, want.r2, 1e-12, `${c.key || c.name}: 1 − ratio`);
  });
});

test("r2: line worse than the average — same grey pile as the lesson, a bigger line pile, R² below 0", () => {
  const lesson = R2.of(R2.preset("lesson")), worse = R2.of(R2.preset("worse-than-average"));
  assert.equal(worse.average, lesson.average);
  assert.ok(worse.line > worse.average);
  assert.ok(worse.r2 < 0);
  assert.deepEqual(R2.printed(R2.preset("worse-than-average")), ["-1.44"]);
});

test("r2: a refit line gives R² = r², from pandas' .corr()", () => {
  pairs.filter(([c]) => c.kind === "r2-edit" && c.fit && c.fit.join() === c.y.join()).forEach(([c, want]) => {
    const s = r2State(c), r = R2.corr(s.y);
    if (want.r === null) { assert.equal(r, null); return; }
    close(r, want.r, 1e-12, `${c.name}: r`);
    close(r * r, want.r2, 1e-12, `${c.name}: r²`);
    assert.match(R2.live(s), /refit to these weeks, so R² is r squared/);
  });
  // r for the lesson's own weeks is the lesson's 0.91.
  close(R2.corr(R2.preset("lesson").y), 0.9114044078592047, 1e-12, "lesson r");
});

test("r2: Python's round(v, 2) as printed", () => {
  assert.equal(R2.pyRound2(0.8306579946651879), "0.83");
  assert.equal(R2.pyRound2(-1.4388183121879146), "-1.44");
  assert.equal(R2.pyRound2(0), "0.0");
  assert.equal(R2.pyRound2(1), "1.0");
  assert.equal(R2.pyRound2(0.3), "0.3");
  assert.equal(R2.pyRound2(-0.001), "-0.0");
  assert.equal(R2.pyRound2(0.125), "0.12");
});

test("r2: the gauge and the live line restate the state", () => {
  assert.equal(R2.gauge(R2.preset("lesson")), "R² = 1 − 1,510,531 ÷ 8,920,000 = 0.83");
  assert.equal(R2.live(R2.preset("lesson")),
    "R² = 1 − 1,510,531 ÷ 8,920,000 = 0.83: the line's squares over the average's, around ȳ = $5,900.");
  assert.equal(R2.live(R2.preset("big-surprise")),
    "R² = 1 − 8,771,168 ÷ 13,195,000 = 0.34: the line's squares over the average's, around ȳ = $6,275.");
  assert.equal(R2.live(R2.preset("worse-than-average")),
    "R² = 1 − 21,754,259 ÷ 8,920,000 = −1.44: the line's squares over the average's, around ȳ = $5,900. " +
    "The line's pile is bigger, so R² is below 0: predicting $5,900 every week would miss less.");
  const swapped = R2.preset("worse-than-average");
  assert.equal(R2.live({ ...swapped, fitY: swapped.y.slice() }),
    "R² = 1 − 7,927,070 ÷ 8,920,000 = 0.11: the line's squares over the average's, around ȳ = $5,900. " +
    "The line is refit to these weeks, so R² is r squared: r = −0.33.");
  const flat = { key: "lesson", y: Array(8).fill(6000), fitY: null };
  assert.equal(R2.live(flat), "Every week sold $6,000, so the average misses nothing. The line's squares total 7,489,469, and r2_score reports 0.0.");
  assert.equal(R2.live({ ...flat, fitY: flat.y.slice() }), "Every week sold $6,000, so the average misses nothing. The line misses nothing either, and r2_score reports 1.0.");
});
