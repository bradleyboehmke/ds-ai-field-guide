// The bin explorer (paths/ml/widgets/bin-explorer.js) against scikit-learn.
// bin-explorer.cases.json lists every column and max_bins the widget offers, with the
// lines of NumPy it shows. tests/widgets/bin_reference.py runs them on the Gradient
// Boosting lesson's training rows, checks the cut points against scikit-learn's own
// binner, and records bin-explorer.expected.json. scripts/build_widget_data.py writes the
// widget's data line from it. After changing a case, regenerate both with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/bin-explorer.js");
const cases = require("./bin-explorer.cases.json");
const expected = require("./bin-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const binPairs = pairs.filter(([c]) => c.kind === "bins");

test("every column and max_bins the controls offer is a tested case", () => {
  const tested = binPairs.map(([c]) => c.column + ":" + c.max_bins);
  const offered = W.COLUMNS.flatMap((col) => W.MAX_BINS.map((b) => col + ":" + b));
  assert.deepEqual(tested, offered);
});

pairs.filter(([c]) => c.kind === "column").forEach(([c, want]) => {
  test(`${c.column}: the histogram the widget draws`, () => {
    assert.deepEqual(W.DATA.columns[c.column], want);
    const total = want.counts.reduce((a, b) => a + b, 0);
    assert.equal(total, W.N_ROWS, "every training row is in a bar");
  });
});

binPairs.forEach(([c, want]) => {
  const s = { column: c.column, maxBins: c.max_bins };
  test(`${c.column}, max_bins=${c.max_bins}: cut points, rows per bin, code and output`, () => {
    assert.deepEqual(W.cuts(s), want.edges);
    assert.deepEqual(W.rows(s), want.rows);
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
    assert.equal(W.rows(s).reduce((a, b) => a + b, 0), W.N_ROWS);
  });
});

test("the code takes the binner's branch: every value its own bin, or percentiles", () => {
  assert.equal(W.code({ column: "HouseAge", maxBins: 64 })[0], "values = np.unique(X_train['HouseAge'])");
  assert.match(W.code({ column: "HouseAge", maxBins: 16 })[0], /^edges = np\.percentile/);
  assert.match(W.code({ column: "MedInc", maxBins: 255 })[0], /np\.linspace\(0, 100, 256\)/);
});

test("the live line restates the state", () => {
  assert.equal(W.live({ column: "MedInc", maxBins: 16 }),
    "MedInc has 10,932 different values in the 16,512 training rows. With max_bins=16, the model tries 15 split points instead of 10,931, with 1,030 to 1,034 rows in each bin.");
  assert.equal(W.live({ column: "HouseAge", maxBins: 64 }),
    "HouseAge has 52 different values in the 16,512 training rows. With max_bins=64, every value gets its own bin, so the model tries all 51 split points.");
  assert.equal(W.live({ column: "Latitude", maxBins: 255 }),
    "Latitude has 845 different values in the 16,512 training rows. With max_bins=255, the model tries 209 different split points instead of 844, with 0 to 209 rows in each bin. Some percentiles land on the same value, and 46 bins are empty.");
});
