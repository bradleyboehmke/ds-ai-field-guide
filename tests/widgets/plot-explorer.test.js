// The plot explorer (paths/wrangling/widgets/plot-explorer.js) against real
// pandas. plot-explorer.expected.json holds the widget's data as pandas
// summarized it, and for every choice the reader can make: the bar heights and
// edges np.histogram gives (what .plot.hist() draws), the department Series
// .plot.barh() draws, and the resampled totals with their .head() repr.
// Re-record it with `make widget-fixtures`, then rebuild the widget's data line
// with `python3 scripts/build_widget_data.py plot-explorer`.
const assert = require("node:assert/strict");
const test = require("node:test");
const pe = require("../../paths/wrangling/widgets/plot-explorer.js");
const expected = require("./plot-explorer.expected.json");

test("the widget's data is what pandas recorded", () => {
  assert.deepEqual(pe.DATA.histValues, expected.hist_values);
  assert.deepEqual(pe.DATA.histCounts, expected.hist_counts);
  assert.deepEqual(pe.DATA.departments, expected.departments);
  assert.deepEqual(pe.DATA.departmentCounts, expected.department_counts);
  assert.equal(pe.DATA.departmentBlank, expected.department_blank);
  assert.equal(pe.DATA.dailyStart, expected.daily_start);
  assert.deepEqual(pe.DATA.dailyCents, expected.daily_cents);
});

for (const r of expected.hist.results) {
  test(`histogram: bins=${r.bins}, drop zeros ${r.drop_zeros}`, () => {
    const got = pe.histogram(r.bins, r.drop_zeros);
    assert.deepEqual(got.heights, r.heights);
    got.edges.forEach((e, i) => assert.ok(Math.abs(e - r.edges[i]) < 1e-6, `edge ${i}: ${e} vs ${r.edges[i]}`));
  });
}

for (const r of expected.bars.results) {
  test(`bars: top ${r.top}, other ${r.other}`, () => {
    const got = pe.bars(r.top, r.other);
    assert.deepEqual(got.labels, r.labels);
    assert.deepEqual(got.values, r.values);
    assert.equal(got.output, r.output);
  });
}

for (const r of expected.resample.results) {
  test(`resample('${r.rule}')`, () => {
    const got = pe.resample(r.rule, expected.resample.head);
    assert.equal(got.labels.length, r.length);
    assert.deepEqual(got.labels, r.labels);
    got.totals.forEach((t, i) => assert.ok(Math.abs(t - r.totals[i]) < 0.005, `${r.labels[i]}: ${t} vs ${r.totals[i]}`));
    assert.equal(got.output, r.head);
  });
}
