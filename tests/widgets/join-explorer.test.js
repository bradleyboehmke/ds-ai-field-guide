// The join explorer (paths/wrangling/widgets/join-explorer.js) against real
// pandas. join-explorer.cases.json holds the control settings to try and the
// line of pandas they should write; join-explorer.expected.json holds what
// pandas 2.3 gave for that line (the result's index, columns, dtypes and
// values, and how many result rows each input row ended up in; or the error).
// After adding cases, re-record the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/join-explorer.js");
const cases = require("./join-explorer.cases.json");
const expected = require("./join-explorer.expected.json");

cases.forEach(({ opts, line }, i) => {
  test(line, () => {
    const want = expected[i];
    assert.equal(W.codeFor(opts), line, "the line the controls write");
    const got = W.run(opts);
    assert.equal(got.kind, want.kind);
    if (want.kind === "error") {
      assert.equal(got.error, `${want.type}: ${want.message}`);
      return;
    }
    assert.deepEqual(
      { index: got.index, columns: got.columns, dtypes: got.dtypes, values: got.values },
      { index: want.index, columns: want.columns, dtypes: want.dtypes, values: want.values });
    // The marks on the input tables: how many result rows each input row
    // became (0 is dropped, 2 is a row repeated by a duplicate key).
    assert.deepEqual(got.leftCounts, want.leftCounts, "purchases marks");
    assert.deepEqual(got.rightCounts, want.rightCounts, `${opts.right} marks`);
  });
});

test("a row is marked matched exactly when its key is in the other table", () => {
  // From pandas: an outer join keeps every row, and only matched rows say 'both'.
  const outer = expected[cases.findIndex((c) => c.line === "purchases.merge(households, on='household_id', how='outer', indicator=True)")];
  const bothKeys = outer.values.filter((r) => r[3] === "both").map((r) => r[0]);
  const r = W.run({ right: "households", key: "on", how: "outer", indicator: true, validate: false });
  assert.deepEqual(r.leftMatched, W.TABLES.purchases.rows.map((row) => bothKeys.includes(row[0])));
  assert.deepEqual(r.rightMatched, W.TABLES.households.rows.map((row) => bothKeys.includes(row[0])));
});

test("the result rows are tinted by where their key was found, as _merge says", () => {
  for (const { opts, line } of cases) {
    if (!opts.indicator) continue;
    const want = expected[cases.findIndex((c) => c.line === line)];
    if (want.kind !== "frame") continue;
    assert.deepEqual(W.run(opts).origin, want.values.map((r) => r[r.length - 1]), line);
  }
});

test("the explorer's tables are the lesson's tables", () => {
  assert.deepEqual(W.TABLES.purchases.rows, [[1, 5.99], [1, 1.0], [2, 3.49], [4, 2.5]]);
  assert.deepEqual(W.TABLES.households_dup.rows.map((r) => r[0]), [1, 2, 2, 3]);
  assert.deepEqual(W.TABLES.households_b.columns, ["hshd_id", "age"]);
});
