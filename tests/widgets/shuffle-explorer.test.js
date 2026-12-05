// The shuffle explorer (paths/ml/widgets/shuffle-explorer.js) against scikit-learn.
// Each case in shuffle-explorer.cases.json is one shuffle of one column, as the code the
// widget shows. Their expected output in shuffle-explorer.expected.json comes from
// tests/widgets/shuffle_reference.py. After adding cases, regenerate the expected
// output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/shuffle-explorer.js");
const cases = require("./shuffle-explorer.cases.json");
const expected = require("./shuffle-explorer.expected.json");

test("the widget's rules give the tree's predictions for the new homes", () => {
  const want = expected[0].predicted;
  w.QUAL.forEach((q, i) => {
    assert.ok(Math.abs(w.predict(q, w.AREA[i]) - want[i]) < 1e-6, `home ${i}: ${w.predict(q, w.AREA[i])} vs ${want[i]}`);
  });
});

test("the RMSE before shuffling matches the lesson", () => {
  assert.equal(w.pyRound(w.BEFORE), 33945);
});

cases.forEach((c, k) => {
  test(`shuffle ${k} of ${c.column} (${c.order.join(",")}): code and printed lines`, () => {
    assert.deepEqual(w.shuffleCode(c.column, c.order), c.code);
    assert.deepEqual(w.printed(c.column, c.order), expected[k].printed);
  });
});

test("the cases include a shuffle that changes no prediction, for each column", () => {
  for (const col of ["overall_qual", "living_area"]) {
    const none = cases.filter((c) => c.column === col && w.rmseAfter(col, c.order) === w.BEFORE);
    assert.ok(none.length > 0, col);
  }
});

test("a random order uses every home exactly once", () => {
  const rand = w.rng(7);
  for (let k = 0; k < 200; k++) {
    const order = w.randomOrder(rand);
    assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
});
