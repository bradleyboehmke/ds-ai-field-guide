// The segment explorer (paths/wrangling/widgets/segment-explorer.js) against
// real pandas. segment-explorer.expected.json holds the widget's data (the 801
// households with demographics, as the lesson builds them) and, for every
// column, metric and summary the reader can pick, what
// profiles.groupby(column)[metric].agg(['size', summary]) gives. Re-record it
// with `make widget-fixtures`, which also rewrites the widget's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const se = require("../../paths/wrangling/widgets/segment-explorer.js");
const expected = require("./segment-explorer.expected.json");

const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`);

test("the widget's data is what pandas recorded", () => {
  assert.deepEqual(se.DATA.spend, expected.profiles.spend);
  assert.deepEqual(se.DATA.trips, expected.profiles.trips);
  assert.deepEqual(se.DATA.labels, expected.profiles.labels);
  assert.equal(se.DATA.spend.length, 801);
});

test("the widget offers what the fixtures cover", () => {
  assert.deepEqual(se.COLUMNS, expected.columns);
  assert.deepEqual(se.METRICS, expected.metrics);
  assert.deepEqual(se.AGGS, expected.aggs);
  assert.equal(se.MIN_HOUSEHOLDS, expected.min_households);
});

for (const r of expected.results) {
  test(`profiles.groupby('${r.column}')['${r.metric}'].agg(['size', '${r.agg}'])`, () => {
    const got = se.summarize(r.column, r.metric, r.agg);
    assert.deepEqual(got.groups, r.groups, "group labels, in pandas' order");
    assert.deepEqual(got.sizes, r.sizes, "households per group");
    assert.equal(got.values.length, r.values.length);
    got.values.forEach((v, i) => close(v, r.values[i], `${r.groups[i]}`));
    assert.deepEqual(got.few, r.few, "groups the page flags as small");
    assert.equal(got.code, `profiles.groupby('${r.column}')['${r.metric}'].agg(['size', '${r.agg}'])`);
  });
}

test("blank labels are left out of the groups, as pandas does", () => {
  for (const col of expected.columns) {
    const r = expected.results.find((x) => x.column === col);
    const inGroups = r.sizes.reduce((a, b) => a + b, 0);
    assert.equal(se.summarize(col, "spend", "mean").blank, 801 - inGroups, col);
  }
  assert.equal(se.summarize("marital_status", "spend", "mean").blank, 137);
  assert.equal(se.summarize("age", "spend", "mean").blank, 0);
});
