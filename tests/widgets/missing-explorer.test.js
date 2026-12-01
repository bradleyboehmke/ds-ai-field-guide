// The missing-values explorer (paths/wrangling/widgets/missing-explorer.js)
// against real pandas. missing-explorer.cases.json holds the lines to run on
// homes6; missing-explorer.expected.json holds what pandas 2.3 gave for them (a
// DataFrame's index, columns, dtypes and cell values, or a Series' repr). After
// adding cases, re-record the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/missing-explorer.js");
const cases = require("./missing-explorer.cases.json");
const expected = require("./missing-explorer.expected.json");

cases.forEach((expr, i) => {
  test(expr, () => {
    const got = W.evaluate(expr);
    const want = expected[i];
    assert.equal(got.kind, want.kind);
    if (want.kind === "frame") {
      assert.deepEqual({ index: got.index, columns: got.columns, dtypes: got.dtypes, values: got.values },
        { index: want.index, columns: want.columns, dtypes: want.dtypes, values: want.values });
    } else {
      assert.equal(got.text, want.text);
    }
  });
});

test("every preset is a case checked against pandas", () => {
  for (const p of W.PRESETS) assert.ok(cases.includes(p), p);
  assert.equal(W.evaluate("homes6.head()").kind, "unsupported");
});

// homes6's missing cells, as pandas reports them.
const isna = expected[cases.indexOf("homes6.isna()")];
const missingCells = [];
isna.index.forEach((r, i) => isna.columns.forEach((c, j) => { if (isna.values[i][j]) missingCells.push(`${r} ${c}`); }));

test("the explorer's table has the same missing cells as pandas", () => {
  const ours = [];
  W.INDEX.forEach((r) => W.COLUMNS.forEach((c) => { if (W.cell(r, c) === null) ours.push(`${r} ${c}`); }));
  assert.deepEqual(ours, missingCells);
});

test("rows marked as dropped are the rows pandas drops", () => {
  for (const line of W.PRESETS.filter((p) => p.includes("dropna"))) {
    const kept = expected[cases.indexOf(line)].index;
    assert.deepEqual(W.evaluate(line).dropped, W.INDEX.filter((r) => !kept.includes(r)), line);
  }
});

test("cells marked as filled are the cells pandas fills", () => {
  for (const line of W.PRESETS.filter((p) => p.includes("fillna"))) {
    const want = expected[cases.indexOf(line)];
    const filled = [];
    if (want.kind === "frame") {
      want.index.forEach((r, i) => want.columns.forEach((c, j) => {
        if (missingCells.includes(`${r} ${c}`) && want.values[i][j] !== null) filled.push(`${r} ${c}`);
      }));
    } else {
      // A Series fill: every missing cell of that column is filled.
      const col = line.match(/\['(\w+)'\]\.fillna/)[1];
      missingCells.filter((m) => m.endsWith(" " + col)).forEach((m) => filled.push(m));
    }
    assert.deepEqual(W.evaluate(line).marks.map((m) => m.join(" ")), filled, line);
  }
});
