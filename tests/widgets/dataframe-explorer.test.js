// The DataFrame explorer (paths/wrangling/widgets/dataframe-explorer.js) against
// real pandas. dataframe-explorer.expected.json holds what pandas printed for each
// column and row of data/airlines.csv, with the default index, after
// set_index('carrier'), and after reset_index(). Regenerate it with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const dfe = require("../../paths/wrangling/widgets/dataframe-explorer.js");
const expected = require("./dataframe-explorer.expected.json");

const start = dfe.parseCSV(expected.csv);
const indexed = dfe.setIndex(start, expected.index_col);
const frames = [start, indexed, dfe.resetIndex(indexed)];
const labels = ["default index", "after set_index", "after reset_index"];

frames.forEach((df, s) => {
  const want = expected.states[s];
  test(`${labels[s]}: columns`, () => {
    assert.deepEqual(df.columns, Object.keys(want.columns));
    for (const c of df.columns) {
      const got = dfe.column(df, c, "airlines");
      assert.equal(got.repr, want.columns[c].repr, c);
      assert.equal(got.shape, want.columns[c].shape, c);
    }
  });
  test(`${labels[s]}: rows`, () => {
    assert.equal(df.index.length, want.rows.length);
    want.rows.forEach((r, i) => {
      const got = dfe.row(df, i, "airlines");
      assert.equal(String(df.index[i]), r.label);
      assert.equal(got.repr, r.repr, r.label);
      assert.equal(got.shape, r.shape, r.label);
    });
  });
});

test("the code shown matches the label's type", () => {
  assert.equal(dfe.row(start, 7, "airlines").code, "airlines.loc[7]");
  assert.equal(dfe.row(indexed, 7, "airlines").code, "airlines.loc['FL']");
  assert.equal(dfe.column(start, "name", "airlines").code, "airlines['name']");
});
