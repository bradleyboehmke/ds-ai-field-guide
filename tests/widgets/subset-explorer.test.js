// The subsetting explorer (paths/wrangling/widgets/subset-explorer.js) against
// real pandas. subset-explorer.cases.json holds the lines to run on planes8;
// subset-explorer.expected.json holds what pandas 2.3 gave for them (a
// DataFrame's index, columns and cell values, a Series' or value's repr, or the error's last
// line). After adding cases, re-record the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/subset-explorer.js");
const cases = require("./subset-explorer.cases.json");
const expected = require("./subset-explorer.expected.json");

cases.forEach((expr, i) => {
  test(expr, () => {
    const got = W.evaluate(expr);
    const want = expected[i];
    assert.equal(got.kind, want.kind, JSON.stringify(got));
    if (want.kind === "frame") {
      assert.deepEqual({ index: got.index, columns: got.columns, values: got.values },
        { index: want.index, columns: want.columns, values: want.values });
    } else {
      assert.equal(got.text, want.text);
    }
  });
});

test("every lesson preset is a case checked against pandas", () => {
  for (const p of W.PRESETS) assert.ok(cases.includes(p), p);
});

test("the cells a result keeps are highlighted in planes8", () => {
  assert.deepEqual(W.evaluate("planes8.loc[2931:2932, ['tailnum', 'seats']]").keep,
    { rows: [2931, 2932], columns: ["tailnum", "seats"] });
  assert.deepEqual(W.evaluate("planes8['year'] > 2000").keep, { rows: W.INDEX, columns: ["year"] });
  assert.deepEqual(W.evaluate("planes8.iloc[0, 1]").keep, { rows: [2931], columns: ["year"] });
  assert.equal(W.evaluate("planes8.loc[0]").keep, null);
});

test("lines it can't run get a note, not an invented error", () => {
  for (const line of [
    "planes8.head()",
    "planes8[planes8['year'] > 2000 & planes8['seats'] < 100]",
    "planes8[planes8['manufacturer'] > 'B']",
    "planes8[0:3]",
    "planes",
    "planes8['year'].mean()",
  ]) {
    assert.equal(W.evaluate(line).kind, "unsupported", line);
  }
});
