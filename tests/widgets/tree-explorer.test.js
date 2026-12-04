// The tree explorer (paths/ml/widgets/tree-explorer.js) against scikit-learn.
// The cases in tree-explorer.cases.json are the widget's cut points, its max_depth
// options, and trees grown on bootstrap samples from its own random numbers. Their
// expected output in tree-explorer.expected.json comes from tests/widgets/tree_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/tree-explorer.js");
const cases = require("./tree-explorer.cases.json");
const expected = require("./tree-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);

test("the cases use the widget's homes", () => {
  for (const [c] of pairs) {
    assert.deepEqual(c.area, w.AREA);
    assert.deepEqual(c.price, w.PRICE);
  }
});

test("every cut point the slider offers is tested", () => {
  const tested = pairs.filter(([c]) => c.kind === "split").map(([c]) => c.threshold);
  assert.deepEqual(tested, w.splitScan(w.AREA, w.PRICE).map((s) => s.threshold));
});

pairs.filter(([c]) => c.kind === "split").forEach(([c, want]) => {
  test(`split at ${c.threshold}: code and printed lines`, () => {
    assert.deepEqual(w.splitCode(c.threshold), c.code);
    assert.deepEqual(w.splitPrinted(c.threshold), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "depth").forEach(([c, want]) => {
  test(`max_depth=${c.max_depth}: code and printed lines`, () => {
    assert.deepEqual(w.depthCode(c.max_depth), c.code);
    assert.deepEqual(w.depthPrinted(c.max_depth), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "tree").forEach(([c, want], k) => {
  test(`tree ${k} (max_depth=${c.max_depth}, rows ${c.rows.join(",")}) matches DecisionTreeRegressor`, () => {
    const tree = w.fitTree(c.rows.map((i) => w.AREA[i]), c.rows.map((i) => w.PRICE[i]), c.max_depth);
    assert.equal(w.leaves(tree), want.leaves, "number of leaves");
    c.at.forEach((v, i) => {
      const got = w.predict(tree, v);
      assert.ok(Math.abs(got - want.predicted[i]) < 1e-6, `prediction at ${v}: ${got} vs ${want.predicted[i]}`);
    });
  });
});

test("the best split is the one the depth-1 tree makes", () => {
  const scan = w.splitScan(w.AREA, w.PRICE);
  const best = scan.reduce((a, b) => (b.sse < a.sse ? b : a));
  const tree = w.fitTree(w.AREA, w.PRICE, 1);
  assert.equal(tree.threshold, best.threshold);
  assert.equal(best.threshold, 1537.5);
});
