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

// The steps mode draws each household's squared distance to its centroid as a square.
// Every step on screen is one scikit-learn recorded (kmeans_reference.py), and the
// squares add up to that step's inertia, and at the last step to KMeans' inertia_.
pairs.filter(([c]) => c.kind === "start").forEach(([c, want]) => {
  test(`steps from ${c.name}: every step matches scikit-learn's, and the squares sum to its inertia`, () => {
    const r = km.lloyd(scaled, c.start.map((i) => scaled[i]));
    assert.equal(r.steps.length, want.steps.length);
    r.steps.forEach((step, k) => {
      const rec = want.steps[k];
      assert.equal(step.phase, rec.phase);
      assert.deepEqual(step.labels, rec.labels);
      step.centers.forEach((ctr, j) => ctr.forEach((v, d) => assert.ok(Math.abs(v - rec.centers[j][d]) < 1e-12, `step ${k} center ${j}`)));
      if (rec.labels === null) { assert.equal(step.inertia, null); return; }
      const area = km.squares(scaled, step.labels, step.centers).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(area - rec.inertia) < 1e-12, `step ${k}: squares ${area} vs ${rec.inertia}`);
      assert.ok(Math.abs(step.inertia - rec.inertia) < 1e-12, `step ${k} inertia`);
      const byCluster = km.parts(scaled, step.labels, step.centers).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(byCluster - rec.inertia) < 1e-12, `step ${k}: cluster shares`);
    });
    const last = want.steps[want.steps.length - 1];
    assert.ok(Math.abs(last.inertia - want.inertia) < 1e-12, "the last step is inertia_");
    for (let k = 2; k < want.steps.length; k++) assert.ok(want.steps[k].inertia <= want.steps[k - 1].inertia + 1e-12, "the area never grows");
  });

  test(`steps from ${c.name}: the code strip and live text`, () => {
    assert.equal(km.stepsCode(c.name),
      `start = X[[${c.start.join(", ")}]]   # households ${c.start.map((i) => km.HOUSEHOLDS[i]).join(", ")}\n` +
      "kmeans = KMeans(n_clusters=3, init=start, n_init=1).fit(X)\n" +
      "print(kmeans.labels_)\n" +
      "print('Inertia:', round(kmeans.inertia_, 2))");
    assert.match(km.liveText(c.name, 0), /no squares/);
    want.steps.forEach((rec, k) => {
      if (k === 0) return;
      assert.ok(km.liveText(c.name, k).includes("Total area " + km.area(rec.inertia) + "."), `step ${k}`);
    });
    const end = km.liveText(c.name, want.steps.length - 1);
    assert.ok(end.endsWith("stops with an inertia of " + want.printed[1].slice("Inertia: ".length) + "."), end);
  });
});

test("the lesson's numbers: 0.62 from A, D, G and 7.56 from A, B, C", () => {
  const at = (name) => expected[spec.cases.findIndex((c) => c.name === name)];
  assert.equal(at("good").printed[1], "Inertia: 0.62");
  assert.equal(at("crowded").printed[1], "Inertia: 7.56");
  assert.deepEqual(at("crowded").steps.slice(1).map((s) => km.area(s.inertia)), ["28.45", "10.39", "8.18", "7.56"]);
  assert.equal(km.liveText("crowded", 4),
    "Round 2, update: each centroid moves to the average of its households. Total area 7.56. " +
    "Nothing changes on the next assign, so k-means stops with an inertia of 7.56.");
});

test("rounding is Python's: half to even on an exact half", () => {
  assert.equal(km.pyRound2(0.125), "0.12");
  assert.equal(km.pyRound2(0.375), "0.38");
  assert.equal(km.pyRound2(7.5614815520461915), "7.56");
  assert.equal(km.pyRound2(2), "2.0");
  assert.equal(km.area(0.4), "0.40");
});
