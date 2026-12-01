// The groupby explorer (paths/wrangling/widgets/groupby-explorer.js) against
// real pandas. groupby-explorer.cases.json holds the lesson's eight homes and
// every choice the widget offers; groupby-explorer.expected.json holds what
// pandas gave for each: the code, what it prints, which rows fall in each
// group, and each group's own result with the label the widget shows for it
// (the value rounded to pandas' six display decimals). Re-record it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const gbe = require("../../paths/wrangling/widgets/groupby-explorer.js");
const expected = require("./groupby-explorer.expected.json");

const df = gbe.parseCSV(expected.csv, expected.dtypes);

test("the widget offers exactly the choices checked against pandas", () => {
  assert.deepEqual(gbe.FUNCTIONS, expected.functions);
  // The lesson embeds the widget with data-group-cols="neighborhood,bedrooms"
  // and data-value-cols="sqft,price".
  const o = gbe.options("neighborhood,bedrooms", "sqft,price");
  assert.deepEqual(o.groupings, expected.groupings);
  assert.deepEqual(o.columns, expected.columns);
});

for (const r of expected.results) {
  const label = `${r.code}`;
  test(label, () => {
    const got = gbe.run(df, r.by, r.column, r.function, expected.name);
    assert.equal(got.code, r.code);
    assert.equal(got.output, r.output);
  });
}

test("each row is marked with the group pandas puts it in", () => {
  expected.groupings.forEach((by, i) => {
    const got = gbe.groups(df, by).map((g) => ({ key: g.key.map(String), labels: g.labels }));
    assert.deepEqual(got, expected.groups[i], JSON.stringify(by));
  });
});

// The middle step the widget shows: one value per group, before they're combined.
for (const r of expected.results) {
  test(`each group's own result for ${r.code}`, () => {
    const got = gbe.groups(df, r.by).map((grp) => gbe.groupValue(df, grp, r.column, r.function));
    assert.deepEqual(got, r.group_values);
  });

  test(`each group's label for ${r.code}`, () => {
    const got = r.group_values.map((v) => gbe.groupLabel(v, r.function));
    assert.deepEqual(got, r.group_labels);
  });
}
