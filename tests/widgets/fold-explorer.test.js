// The fold explorer (paths/ml/widgets/fold-explorer.js) against scikit-learn.
// The cases in fold-explorer.cases.json are every k, shuffle setting and feature set
// the widget offers. Their expected output in fold-explorer.expected.json comes from
// tests/widgets/fold_reference.py, which runs the widget's code with KFold and
// cross_val_score. After adding cases, regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/fold-explorer.js");
const cases = require("./fold-explorer.cases.json");
const expected = require("./fold-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const close = (got, want, what) => assert.ok(Math.abs(got - want) < 1e-6 * Math.max(1, Math.abs(want)), `${what}: ${got} vs ${want}`);
const label = (c) => `k=${c.k}, shuffle ${c.seed === null ? "off" : "random_state=" + c.seed}`;

test("the cases use the widget's homes", () => {
  for (const [c] of pairs) {
    assert.deepEqual(c.area, w.AREA);
    assert.deepEqual(c.qual, w.QUAL);
    assert.deepEqual(c.price, w.PRICE);
  }
});

test("every setting the widget offers is tested", () => {
  const folds = pairs.filter(([c]) => c.kind === "folds").map(([c]) => [c.k, c.seed, c.model].join());
  const compare = pairs.filter(([c]) => c.kind === "compare").map(([c]) => [c.k, c.seed].join());
  for (const k of w.KS) for (const seed of w.SEEDS) {
    for (const model of ["area", "both"]) assert.ok(folds.includes([k, seed, model].join()), `folds ${k} ${seed} ${model}`);
    assert.ok(compare.includes([k, seed].join()), `compare ${k} ${seed}`);
  }
});

pairs.forEach(([c, want]) => {
  test(`${c.kind}, ${label(c)}${c.model ? ", " + c.model : ""}: folds match KFold`, () => {
    assert.deepEqual(w.splits(c.k, c.seed), want.folds);
  });
});

pairs.filter(([c]) => c.kind === "folds").forEach(([c, want]) => {
  test(`folds, ${label(c)}, ${c.model}: code, scores and printed lines`, () => {
    assert.deepEqual(w.foldsCode(c.k, c.seed, c.model), c.code);
    w.foldScores(c.k, c.seed, c.model).forEach((s, i) => close(s, want.scores[i], `round ${i + 1}`));
    assert.deepEqual(w.foldsPrinted(c.k, c.seed, c.model), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "compare").forEach(([c, want]) => {
  test(`compare, ${label(c)}: code, scores and printed lines`, () => {
    assert.deepEqual(w.compareCode(c.k, c.seed), c.code);
    for (const model of ["area", "both"]) {
      w.foldScores(c.k, c.seed, model).forEach((s, i) => close(s, want.scores[model][i], `${model} round ${i + 1}`));
    }
    assert.deepEqual(w.comparePrinted(c.k, c.seed), want.printed);
  });
});

test("every home is a validation home exactly once", () => {
  for (const k of w.KS) for (const seed of w.SEEDS) {
    const all = w.splits(k, seed).flat().sort((a, b) => a - b);
    assert.deepEqual(all, w.AREA.map((_, i) => i));
  }
});

test("Python's round() sends halves to the even neighbour", () => {
  assert.equal(w.pyRound(2.5), 2);
  assert.equal(w.pyRound(3.5), 4);
  assert.equal(w.pyRound(36401.6), 36402);
});
