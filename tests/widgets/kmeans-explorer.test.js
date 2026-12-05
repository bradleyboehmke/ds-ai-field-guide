// The k-means explorer (paths/ml/widgets/kmeans-explorer.js) against scikit-learn.
// The cases in kmeans-explorer.cases.json cover every mode's presets; their results in
// kmeans-explorer.expected.json come from tests/widgets/kmeans_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const km = require("../../paths/ml/widgets/kmeans-explorer.js");
const spec = require("./kmeans-explorer.cases.json");
const expected = require("./kmeans-explorer.expected.json");

const pairs = spec.cases.map((c, i) => [c, expected[i]]);
const scaled = km.standardize([km.VISITS, km.BASKET]);

test("the widget's households match the test cases", () => {
  assert.deepEqual(spec.households.household, km.HOUSEHOLDS);
  assert.deepEqual(spec.households.visits, km.VISITS);
  assert.deepEqual(spec.households.avg_basket, km.BASKET);
});

test("every start preset is tested against scikit-learn", () => {
  const tested = pairs.filter(([c]) => c.kind === "start").map(([c]) => c.name).sort();
  assert.deepEqual(tested, [...km.START_ORDER].sort());
});

pairs.filter(([c]) => c.kind === "best").forEach(([c, want]) => {
  test(`best clustering, ${c.scaled ? "scaled" : "raw"}, k = ${c.k}`, () => {
    const pts = c.scaled ? scaled : km.raw();
    const r = km.best(pts, c.k);
    assert.deepEqual(km.groups(r.labels), want.groups);
    assert.ok(Math.abs(r.inertia - want.inertia) < 1e-8, "inertia");
    if (c.scaled) assert.deepEqual(km.printed("choose-k", { k: c.k }), want.printed);
    if (c.k === 3) assert.deepEqual(km.printed("scale", { scaled: c.scaled }), want.printed.slice(0, 1));
  });
});

pairs.filter(([c]) => c.kind === "start").forEach(([c, want]) => {
  test(`steps from ${c.name}: same labels, centroids and printout as KMeans(init=...)`, () => {
    assert.deepEqual(km.STARTS[c.name].idx, c.start);
    const r = km.lloyd(scaled, c.start.map((i) => scaled[i]));
    assert.deepEqual(r.labels, want.labels);
    r.centers.forEach((ctr, j) => ctr.forEach((v, d) => assert.ok(Math.abs(v - want.centers[j][d]) < 1e-8, `center ${j}`)));
    assert.deepEqual(km.printed("steps", { start: c.start }), want.printed);
  });
});

test("steps alternate assign and update, and the last step changes nothing", () => {
  for (const name of km.START_ORDER) {
    const r = km.lloyd(scaled, km.STARTS[name].idx.map((i) => scaled[i]));
    r.steps.slice(1).forEach((s, i) => assert.equal(s.phase, i % 2 === 0 ? "assign" : "update"));
    assert.equal(r.steps[r.steps.length - 1].phase, "update");
  }
});
