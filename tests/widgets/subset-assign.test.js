// The subsetting explorer's assignment mode (assign() in
// paths/wrangling/widgets/subset-explorer.js) against real pandas.
// subset-assign.cases.json holds the lines; subset-assign.expected.json holds
// what pandas 2.3 did with each one on a fresh planes8: the warnings it showed
// and planes8's cells afterwards. Re-record with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/subset-explorer.js");
const cases = require("./subset-assign.cases.json");
const expected = require("./subset-assign.expected.json");

cases.forEach((line, i) => {
  test(line, () => {
    const got = W.assign(line);
    const want = expected[i];
    assert.equal(got.kind, "assign", JSON.stringify(got));
    assert.deepEqual(got.warnings, want.warnings);
    assert.deepEqual(got.after, want.values);
  });
});

test("every assignment preset is a case checked against pandas", () => {
  for (const p of W.PRESET_SETS.assign) assert.ok(cases.includes(p), p);
});

test("the cells a line points at are marked, and the ones that changed", () => {
  const chained = W.assign("planes8[planes8['manufacturer'] == 'BOEING']['seats'] = 150");
  assert.deepEqual(chained.target, { rows: [2932, 2934], columns: ["seats"] });
  assert.deepEqual(chained.changed, []);
  const loc = W.assign("planes8.loc[planes8['manufacturer'] == 'BOEING', 'seats'] = 150");
  assert.deepEqual(loc.target, { rows: [2932, 2934], columns: ["seats"] });
  assert.deepEqual(loc.changed, [[2932, "seats"], [2934, "seats"]]);
  assert.deepEqual(loc.conditions.map((c) => c.rows), [[2932, 2934]]);
  // Setting a cell to the value it already holds targets it but changes nothing.
  assert.deepEqual(W.assign("planes8.loc[2935, 'seats'] = 142").changed, []);
});

test("assignments it can't run get a note, not an invented result", () => {
  for (const line of [
    "planes8.loc[2940, 'seats'] = 150",          // pandas would add a row
    "planes8['new'] = 1",                         // pandas would add a column
    "planes8['seats'][planes8['seats'] > 100] = 0",
    "planes8.loc[2931, 'seats'] = 'many'",        // text into a number column
    "planes8.loc[2931, 'seats'] = 1.5",
    "planes8.loc[2931, 'tailnum'] = 5",
    "planes8.loc[2931:2933]['seats'] = 0",        // a slice: a view, not covered
    "planes8.loc[2931, 'seats'] == 12",
    "planes8.head() = 1",
  ]) {
    assert.equal(W.assign(line).kind, "unsupported", line);
  }
});
