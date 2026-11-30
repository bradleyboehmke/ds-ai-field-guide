// The DataFrame explorer (paths/wrangling/widgets/dataframe-explorer.js) against
// real pandas. dataframe-explorer.expected.json holds what pandas printed for the
// lesson's homes DataFrame (dataframe-explorer.cases.json): each column and row
// with the default index, after set_index('pid') and after reset_index(), and
// what print() shows for each method on each number column. Regenerate it with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const dfe = require("../../paths/wrangling/widgets/dataframe-explorer.js");
const expected = require("./dataframe-explorer.expected.json");

const start = dfe.parseCSV(expected.csv, expected.dtypes);
const indexed = dfe.setIndex(start, expected.index_col);
const frames = [start, indexed, dfe.resetIndex(indexed)];
const labels = ["default index", "after set_index", "after reset_index"];

frames.forEach((df, s) => {
  const want = expected.states[s];
  test(`${labels[s]}: columns`, () => {
    assert.deepEqual(df.columns, Object.keys(want.columns));
    for (const c of df.columns) {
      const got = dfe.column(df, c, "homes");
      assert.equal(got.repr, want.columns[c].repr, c);
      assert.equal(got.shape, want.columns[c].shape, c);
    }
  });
  test(`${labels[s]}: rows`, () => {
    assert.equal(df.index.length, want.rows.length);
    want.rows.forEach((r, i) => {
      const got = dfe.row(df, i, "homes");
      assert.equal(String(df.index[i]), r.label);
      assert.equal(got.repr, r.repr, r.label);
      assert.equal(got.shape, r.shape, r.label);
    });
  });
});

test("methods print what pandas prints", () => {
  const cols = Object.keys(expected.method_results);
  assert.deepEqual(cols, start.columns.filter((c) => start.dtypes[c] === "int64"));
  assert.deepEqual(dfe.METHODS, expected.methods);
  for (const c of cols) {
    for (const m of expected.methods) {
      assert.equal(dfe.method(start, c, m, "homes").value, expected.method_results[c][m], `${c}.${m}`);
    }
  }
});

test("the code shown matches the label's type", () => {
  assert.equal(dfe.row(start, 0, "homes").code, "homes.loc[0]");
  assert.equal(dfe.row(indexed, 0, "homes").code, "homes.loc['0526301100']");
  assert.equal(dfe.column(start, "price", "homes").code, "homes['price']");
  assert.equal(dfe.method(start, "price", "mean", "homes").code, "homes['price'].mean()");
});
