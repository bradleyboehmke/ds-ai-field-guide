// Tests for the call binder's logic. Expected values come from real Python and
// pandas runs of the same calls (call_reference.py, recorded by
// `make widget-fixtures` into call-binder.expected.json).
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/call-binder.js");
const X = require("./call-binder.expected.json");

// Calls that run fine in Python but need a total the widget doesn't hold
// (a store or a column outside its data). It still shows the matching, then
// says to run the call in the notebook, rather than guessing a number.
const NEEDS_NOTEBOOK = new Set([
  "store_sales(transactions, 367, 48, 'quantity')",
  "store_sales(transactions, 309, 48)",
]);

for (const r of X.results) {
  test("matches Python: " + r.call, () => {
    const got = W.run(r.call);
    assert.deepEqual(got.bound, r.bound, "parameters matched as Python matched them");
    if (NEEDS_NOTEBOOK.has(r.call)) {
      assert.equal(got.output, null);
      assert.equal(got.error, null);
      assert.ok(got.note, "says to try it in the notebook");
    } else {
      assert.equal(got.output, r.output);
      assert.equal(got.error, r.error);
      assert.equal(got.note, null);
    }
  });
}

test("the widget's data is the recorded pandas totals", () => {
  for (const store of X.stores) {
    for (const col of X.columns) {
      for (let week = 1; week <= 53; week++) {
        const got = W.run("store_sales(transactions, " + store + ", " + week + ", '" + col + "')");
        assert.equal(got.output, X.totals[String(store)][col][week - 1]);
      }
    }
  }
});

test("calls it can't read get a note, never an invented error", () => {
  for (const call of [
    "store_sales(transactions, 367 + 1, 48)",
    "store_sales(transactions, 367, 48",
    "print('hi')",
    "store_sales(transactions.head(), 367, 48)",
    "store_sales(transactions, None, 48)",
    "store_sales(transactions, True, 48)",
    "",
  ]) {
    const got = W.run(call);
    assert.equal(got.error, null, call);
    assert.equal(got.output, null, call);
    assert.ok(got.note, call);
  }
});

test("a store that's in the data but outside the widget's totals still matches", () => {
  const got = W.run("store_sales(transactions, store=309, week=48)");
  assert.deepEqual(got.bound.map((b) => b.how), ["position 1", "keyword", "keyword", "default"]);
  assert.ok(got.note);
});

test("the note for a total it doesn't hold names the stores and columns it does hold", () => {
  const got = W.run("store_sales(transactions, 367, 48, 'quantity')");
  for (const store of X.stores) assert.match(got.note, new RegExp("\\b" + store + "\\b"));
  for (const col of X.columns) assert.match(got.note, new RegExp("\\b" + col + "\\b"));
});
