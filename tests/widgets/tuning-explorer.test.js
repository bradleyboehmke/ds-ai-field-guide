// The tuning explorer (paths/ml/widgets/tuning-explorer.js) against scikit-learn.
// The cases in tuning-explorer.cases.json are the code the widget shows: a KNN pipeline
// for every k on its slider, scaled and not, plus the forest grid search and the random
// search over the same grid. tests/widgets/tuning_reference.py runs each one on the
// lesson's Ames split and records tuning-explorer.expected.json.
// After changing a case, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/tuning-explorer.js");
const cases = require("./tuning-explorer.cases.json");
const expected = require("./tuning-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const kPairs = pairs.filter(([c]) => c.kind === "k");
const [gridCase, gridWant] = pairs.find(([c]) => c.kind === "grid");
const [randomCase, randomWant] = pairs.find(([c]) => c.kind === "random");

test("every k on the slider is tested, scaled and not", () => {
  for (const scaled of [true, false]) {
    assert.deepEqual(kPairs.filter(([c]) => c.scaled === scaled).map(([c]) => c.k), w.K_VALUES);
  }
});

kPairs.forEach(([c, want]) => {
  test(`k=${c.k}, ${c.scaled ? "scaled" : "not scaled"}: code, printed lines and data`, () => {
    assert.deepEqual(w.kCode(c.k, c.scaled), c.code);
    assert.deepEqual(w.kPrinted(c.k, c.scaled), want.printed);
    const d = c.scaled ? w.DATA.scaled : w.DATA.unscaled, i = w.K_VALUES.indexOf(c.k);
    assert.equal(d.train[i], want.train, "training RMSE");
    assert.equal(d.cv[i], want.cv, "CV RMSE");
  });
});

test("the grid's cells are in cv_results_ order, with scikit-learn's scores", () => {
  const params = w.allCells().map(([r, c]) => ({ max_depth: w.DEPTHS[r], min_samples_leaf: w.LEAVES[c] }));
  assert.deepEqual(params, gridWant.params);
  assert.deepEqual(w.DATA.grid.cv, gridWant.cv);
  assert.deepEqual(w.DATA.grid.train, gridWant.train);
});

test("grid search: code, and the best cell GridSearchCV printed", () => {
  assert.deepEqual(w.gridCode(), gridCase.code);
  assert.deepEqual(w.gridPrinted(), gridWant.printed);
});

test("random search: the cells RandomizedSearchCV drew, in order", () => {
  const drawn = w.DATA.random.map(([r, c]) => ({ min_samples_leaf: w.LEAVES[c], max_depth: w.DEPTHS[r] }));
  assert.deepEqual(drawn, randomWant.params);
});

test("random search scores each drawn cell exactly as the grid did", () => {
  assert.deepEqual(w.DATA.random.map(([r, c]) => w.DATA.grid.cv[w.cellIndex(r, c)]), randomWant.cv);
});

test("random search: code, and the best cell RandomizedSearchCV printed", () => {
  assert.deepEqual(w.randomCode(), randomCase.code);
  assert.deepEqual(w.randomPrinted(), randomWant.printed);
});
