// The boost Explainer (paths/ml/widgets/boost-explainer.js) against scikit-learn.
// boost-explainer.cases.json lists every state the Explainer can show: each number of
// trees in the residual mode, each district, learning rate and number of trees in the
// gradient mode, and each learning rate and tree count in the trees mode, with the code
// it shows. tests/widgets/boost_reference.py runs that code on the Gradient Boosting
// lesson's California split and records boost-explainer.expected.json, and
// scripts/build_widget_data.py writes the Explainer's data line from it.
// After changing a case, regenerate both with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/boost-explainer.js");
const cases = require("./boost-explainer.cases.json");
const expected = require("./boost-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const want = (kind) => pairs.find(([c]) => c.kind === kind)[1];
const codePairs = pairs.filter(([c]) => c.kind === "code");
const stateOf = (c) => ({ mode: c.mode, rate: c.rate, trees: c.trees, district: c.district });

test("the 300 districts and their starting prediction match the lesson's sample", () => {
  const s = want("sample");
  assert.deepEqual(W.DATA.sample.medinc, s.medinc);
  assert.deepEqual(W.DATA.sample.value, s.value);
  assert.equal(W.DATA.sample.start, s.start);
});

pairs.filter(([c]) => c.kind === "loop").forEach(([c, w]) => {
  test(`learning rate ${c.rate}: each tree's steps, and the predictions they add up to`, () => {
    assert.deepEqual(W.DATA.loops[W.pyFloat(c.rate)].trees, w.trees);
    for (const [m, pred] of Object.entries(w.preds)) {
      assert.deepEqual(W.predict(c.rate, Number(m)), pred, `after ${m} trees`);
    }
  });
});

test("a tree sends a value equal to a cut point to the left step, as scikit-learn does", () => {
  const tree = { cuts: [2, 5], values: [10, 20, 30] };
  assert.equal(W.stepValue(tree, 2), 10);
  assert.equal(W.stepValue(tree, 2.0001), 20);
  assert.equal(W.stepValue(tree, 5), 20);
  assert.equal(W.stepValue(tree, 9), 30);
});

test("the curves and each rate's best tree count match scikit-learn", () => {
  const c = want("curves");
  assert.deepEqual(W.DATA.curves, c);
  for (const rate of W.TREE_RATES) assert.equal(W.best(rate), c.boost[W.pyFloat(rate)].best, `rate ${rate}`);
});

test("every state the controls reach is a tested case", () => {
  const keys = new Set(codePairs.map(([c]) => JSON.stringify(stateOf(c))));
  for (const s of W.states()) assert.ok(keys.has(JSON.stringify(s)), JSON.stringify(s));
  assert.equal(W.states().length, codePairs.length);
});

test("every preset is a state the controls reach", () => {
  const keys = new Set(W.states().map((s) => JSON.stringify(s)));
  for (const [name, p] of Object.entries(W.PRESETS)) {
    const s = { mode: p.mode, rate: p.rate, trees: p.trees, district: p.district };
    assert.ok(keys.has(JSON.stringify(s)), name);
  }
});

codePairs.forEach(([c, w]) => {
  const label = `${c.mode} rate=${c.rate} trees=${c.trees}${c.district === undefined ? "" : " district=" + c.district}`;
  test(`${label}: the code strip and what it prints`, () => {
    assert.deepEqual(W.code(stateOf(c)), c.code);
    assert.deepEqual(W.printed(stateOf(c)), w.printed);
  });
});

test("Python's round: halves go to the even neighbour", () => {
  assert.equal(W.pyRound(2.5), 2);
  assert.equal(W.pyRound(3.5), 4);
  assert.equal(W.pyRound(-2.5), -2);
  assert.equal(W.pyRound(202670.04), 202670);
  assert.equal(W.pyRound(500000.99999999994), 500001);
});

test("the fit drawn in residual mode is one step function with every tree's cuts", () => {
  const f = W.fitSteps(1.0, 3);
  assert.deepEqual(f.cuts, [...new Set(W.DATA.loops["1.0"].trees.slice(0, 3).flatMap((t) => t.cuts))].sort((a, b) => a - b));
  // Each step's level is the prediction for any district inside it.
  const pred = W.predict(1.0, 3);
  W.DATA.sample.medinc.forEach((x, i) => {
    let k = 0;
    while (k < f.cuts.length && x > f.cuts[k]) k++;
    assert.equal(f.values[k], pred[i]);
  });
  assert.deepEqual(W.fitSteps(1.0, 0), { cuts: [], values: [W.DATA.sample.start] });
});

test("the gradient mode's step is the learning rate times the next tree, toward or away from the value", () => {
  for (const rate of W.RATES) {
    for (const i of W.DISTRICTS) {
      for (let m = 0; m < W.MAX_TREES; m++) {
        const g = W.gradient(rate, m, i);
        const now = W.predict(rate, m)[i], next = W.predict(rate, m + 1)[i];
        assert.equal(g.prediction, now);
        assert.equal(g.residual, W.DATA.sample.value[i] - now);
        assert.equal(g.next, next);
        assert.equal(g.step, next - now);
        assert.equal(g.downhill, g.step * g.residual > 0);
      }
    }
  }
});

test("the live line restates each mode's state", () => {
  assert.equal(W.live({ mode: "residual", rate: 1.0, trees: 0 }),
    "Before any trees, every district is predicted at the average, $202,670. RMSE on these 300 districts: $116,095.");
  assert.equal(W.live({ mode: "residual", rate: 1.0, trees: 3 }),
    "After 3 trees, the fit has 10 steps. RMSE on these 300 districts: $71,421.");
  assert.equal(W.live({ mode: "gradient", rate: 0.1, trees: 0, district: 55 }),
    "Typical district, worth $172,900. Prediction after 0 trees: $202,670, a residual of −$29,770, so downhill is down. Tree 1, times 0.1, moves it −$907, toward the value.");
  assert.equal(W.live({ mode: "trees", rate: 0.1, trees: 300 }),
    "Learning rate 0.1, 300 trees: test RMSE $43,912, training RMSE $" + W.commas(W.DATA.curves.boost["0.1"].train[299]) +
    ". Forest of 300 trees: $49,418. Boosting's lowest test RMSE at this rate is $43,197, at 762 trees.");
});
