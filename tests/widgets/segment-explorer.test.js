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

// note() writes the sentence under the chart. It must agree with the pandas
// fixtures: name the groups pandas has under 30 households, and count the
// households groupby() leaves out.
test("the note flags every small group and every left-out household", () => {
  const n = expected.profiles.spend.length;
  for (const r of expected.results) {
    const text = se.note(se.summarize(r.column, r.metric, r.agg), r.column, r.agg);
    const inGroups = r.sizes.reduce((a, b) => a + b, 0);
    for (const g of r.few) assert.ok(text.includes(g), `${r.column}: ${g} not flagged`);
    if (r.few.length) assert.ok(text.includes(`${r.few.length} group`), `${r.column}: small-group count`);
    else assert.ok(!text.includes("fewer than"), `${r.column}: no small groups to flag`);
    if (inGroups < n) {
      assert.ok(text.includes(`left out ${n - inGroups} households`), `${r.column}: blank count`);
      assert.ok(text.includes(`add up to ${inGroups}, not ${n}.`), `${r.column}: sizes total`);
    } else {
      assert.ok(!text.includes("left out"), `${r.column}: nothing left out`);
    }
    assert.equal(text.includes("A total grows"), r.agg === "sum", `${r.column}/${r.agg}: total warning`);
    assert.equal(text.includes("sorts the labels as text"), r.column === "income", `${r.column}: sort note`);
  }
});

test("the note names the biggest group when it has the biggest total", () => {
  assert.equal(
    se.note(se.summarize("age", "spend", "sum"), "age", "sum"),
    "A total grows with the number of households, and the biggest group, 45-54 (288 households), " +
      "has the biggest total. Switch to the mean to compare households, not group sizes.");
  const notBiggest = { groups: ["a", "b"], sizes: [40, 50], values: [900, 800], few: [], blank: 0 };
  assert.match(se.note(notBiggest, "x", "sum"),
    /^A total grows with the number of households, so compare it with the size column/);
});

test("the note says so when every group is big enough and nothing is left out", () => {
  assert.equal(se.note(se.summarize("age", "spend", "mean"), "age", "mean"),
    "Every group has at least 30 households. Each dot is one household: compare the bar with the spread of its dots.");
});
