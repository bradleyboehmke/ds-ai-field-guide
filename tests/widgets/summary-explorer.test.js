// The summary explorer (paths/wrangling/widgets/summary-explorer.js) against
// real pandas. summary-explorer.expected.json holds Hawaii's rows of
// data/colleges.csv and, for each summary on its own, the code, what print()
// shows and which rows pandas used (and, for min and max, which rows hold the
// answer); and for every set of summaries, the .agg([...]) code and its repr.
// Re-record it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const se = require("../../paths/wrangling/widgets/summary-explorer.js");
const expected = require("./summary-explorer.expected.json");

test("the widget shows Hawaii's colleges and their cases_2021 values", () => {
  assert.deepEqual(se.LABELS, expected.labels);
  assert.deepEqual(se.COLLEGES, expected.colleges);
  assert.deepEqual(se.VALUES, expected.values);
  assert.deepEqual(se.FUNCTIONS, expected.functions);
});

for (const r of expected.single) {
  test(`${r.code}: code and printed output`, () => {
    const got = se.summarize(r.function);
    assert.equal(got.code, r.code);
    assert.equal(got.output, r.output);
  });

  test(`${r.code}: the cells it marks`, () => {
    const got = se.summarize(r.function);
    assert.deepEqual(got.used, r.used);
    assert.deepEqual(got.skipped, expected.labels.filter((l) => !r.used.includes(l)));
    assert.deepEqual(got.picked, r.picked);
  });
}

for (const r of expected.agg) {
  test(r.code, () => {
    const got = se.aggregate(r.functions);
    assert.equal(got.code, r.code);
    assert.equal(got.output, r.output);
  });
}
