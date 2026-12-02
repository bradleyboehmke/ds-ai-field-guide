// The chain stepper (paths/wrangling/widgets/chain-stepper.js) against real
// pandas. chain-stepper.cases.json holds the lesson's eight Ames homes and every
// chain the widget offers; chain-stepper.expected.json holds what pandas handed
// on after each step: the code line, the table (index, columns, cells), the
// shape `.pipe(peek)` prints, what the step changed (the rows and columns the
// widget marks), and the median a flag step compared with.
// Re-record it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const cs = require("../../paths/wrangling/widgets/chain-stepper.js");
const expected = require("./chain-stepper.expected.json");

test("the widget's table and chains are the ones checked against pandas", () => {
  assert.equal(cs.CSV, expected.csv);
  assert.deepEqual(cs.DTYPES, expected.dtypes);
  assert.deepEqual(cs.CHAINS, expected.chains);
});

const df = cs.parseCSV(expected.csv, expected.dtypes);

for (const [key, variants] of Object.entries(expected.results)) {
  variants.forEach((chain, v) => {
    const got = cs.runChain(df, expected.chains[key][v].steps, expected.name);
    test(`${key} (${chain.label}): one table per step`, () => {
      assert.equal(got.length, chain.steps.length);
    });
    chain.steps.forEach((want, i) => {
      const name = `${key} (${chain.label}) step ${i}: ${want.code}`;
      test(`${name}: code, table and shape`, () => {
        assert.equal(got[i].code, want.code);
        assert.deepEqual(got[i].index, want.index);
        assert.deepEqual(got[i].columns, want.columns);
        assert.deepEqual(got[i].cells, want.cells);
        assert.equal(got[i].shape, want.shape);
      });
      if (i === 0) return;
      test(`${name}: marks match what changed in pandas`, () => {
        assert.deepEqual(got[i].rows_removed, want.rows_removed);
        assert.deepEqual(got[i].cols_removed, want.cols_removed);
        assert.deepEqual(got[i].cols_added, want.cols_added);
        assert.deepEqual(got[i].renamed, want.renamed);
        assert.equal(got[i].stat, want.stat);
      });
    });
  });
}
