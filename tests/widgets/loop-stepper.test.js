// The loop stepper (paths/wrangling/widgets/loop-stepper.js) against real Python.
// loop-stepper.cases.json holds control settings and the code they should build;
// loop-stepper.expected.json holds what Python did on each pass of that code,
// traced line by line (tests/widgets/loop_reference.py). After adding cases,
// regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { compute } = require("../../paths/wrangling/widgets/loop-stepper.js");
const cases = require("./loop-stepper.cases.json");
const expected = require("./loop-stepper.expected.json");

cases.forEach((c, ci) => {
  const label = `${c.body}, ${c.control} if rows ${c.op} ${c.limit}, items [${c.items}]`;
  test(label, () => {
    const got = compute(c);
    const want = expected[ci];
    assert.equal(got.note, null, "no 'try it in the notebook' note");
    assert.deepEqual(got.code, c.code, "the code it builds");
    // Each pass Python made: the value of rows, the if test, what the pass did,
    // and the accumulator when it ended.
    const reached = got.passes.filter((p) => p.status !== "unreached");
    assert.deepEqual(reached.map((p) => ({ item: p.item, cond: p.cond, status: p.status, acc: p.acc })),
                     want.passes, "passes");
    // Items after a break are shown, greyed out, as never reached.
    const unreached = got.passes.length - reached.length;
    assert.equal(got.passes.length, got.items.length, "one mark per item");
    assert.equal(unreached, got.items.length - want.passes.length, "items after a break");
    assert.deepEqual(got.prints, want.prints, "printed");
    assert.equal(got.error, want.error, "error");
  });
});

test("print() output builds up pass by pass", () => {
  const got = compute({ items: "1, 2, 3", body: "print", control: "continue", op: "==", limit: "2" });
  assert.deepEqual(got.passes.map((p) => p.printed), [["1"], ["1"], ["1", "3"]]);
});

test("a list it can't read gets the notebook note, not an invented error", () => {
  for (const items of ["1, two, 3", "1.5, 2", "[1, 2]"]) {
    const got = compute({ items, body: "total", control: "none", op: ">", limit: "0" });
    assert.match(got.note, /notebook/, items);
    assert.equal(got.error, null, items);
  }
  const badLimit = compute({ items: "1, 2", body: "total", control: "break", op: ">", limit: "lots" });
  assert.match(badLimit.note, /notebook/);
});
