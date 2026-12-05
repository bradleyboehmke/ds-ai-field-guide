// The pivot explorer (paths/wrangling/widgets/pivot-explorer.js) against real
// pandas. pivot-explorer.cases.json holds the settings to try and the line of
// pandas they should write; pivot-explorer.expected.json holds the widget's
// tables as pandas builds them and what pandas 2.3 gave for each line: the
// result's index, columns, dtypes, values and each cell as the notebook prints
// it, or the error. A pivot also records which rows land in each cell (the
// tiles the widget stacks there) and the check below the grid; a melt records
// which grid cell each output row came from (the tile that flies to it).
// After adding cases, re-record the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/pivot-explorer.js");
const cases = require("./pivot-explorer.cases.json");
const expected = require("./pivot-explorer.expected.json");

test("the explorer's tables are the ones pandas builds", () => {
  for (const name of ["items", "totals", "wide"]) {
    const t = W.TABLES[name];
    assert.deepEqual(
      { index: t.index, columns: t.columns, dtypes: t.dtypes, values: t.values },
      expected.tables[name], name);
  }
});

test("wide is the lesson's small table, pivoted", () => {
  // The first lines of Reshaping Data type these six totals in.
  assert.deepEqual(W.TABLES.wide.index, ["MEAT", "PRODUCE"]);
  assert.deepEqual(W.TABLES.wide.values, [[25136, 23746, 24947], [26639, 23452, 26344]]);
});

cases.forEach(({ mode, opts, line }, i) => {
  test(line, () => {
    const want = expected.cases[i];
    assert.equal(W.codeFor(mode, opts), line, "the line the controls write");
    const got = W.run(mode, opts);
    assert.equal(got.kind, want.kind);
    if (want.kind === "error") {
      assert.equal(got.error, `${want.type}: ${want.message}`);
      return;
    }
    assert.deepEqual(
      { index: got.index, indexName: got.indexName, columnsName: got.columnsName,
        columns: got.columns, dtypes: got.dtypes, values: got.values },
      { index: want.index, indexName: want.indexName, columnsName: want.columnsName,
        columns: want.columns, dtypes: want.dtypes, values: want.values });
    assert.deepEqual(got.shown, want.shown, "each cell as the notebook prints it");
    if (mode === "pivot") {
      assert.deepEqual(got.cells, want.cells, "the rows stacked in each cell");
      assert.deepEqual(got.check, want.check, "grid total and data total");
    } else {
      assert.deepEqual(got.sources, want.sources, "where each output row came from");
    }
  });
});

test("a .pivot() collision marks exactly the cells pandas would have to stack", () => {
  // From pandas: the rows that share a cell under items.pivot_table(...).
  const sum = expected.cases[cases.findIndex((c) => c.mode === "pivot" && c.opts.table === "items" && c.opts.call === "sum")];
  const got = W.run("pivot", { table: "items", call: "pivot" });
  assert.deepEqual(got.cells, sum.cells, "tiles still go to their cells");
  assert.deepEqual(got.collisions, sum.cells.map((row) => row.map((rows) => rows.length > 1)));
});

test("the check passes only when the cells add up to the data", () => {
  for (const [i, { mode, opts }] of cases.entries()) {
    if (mode !== "pivot" || opts.call === "pivot" && opts.table === "items") continue;
    const want = expected.cases[i].check;
    assert.equal(W.run(mode, opts).checkPasses, want.grid === want.data, JSON.stringify(opts));
  }
});
