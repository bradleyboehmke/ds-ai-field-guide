// Tests for the run-order widget's kernel logic. Expected values come from real
// Python 3 runs of the same cells (see the lesson's kernel section).
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/run-order.js");

function runAll(order) {
  let s = W.restart();
  for (const i of order) s = W.run(s, i);
  return s;
}

test("top to bottom prints 66.67 under cell 2", () => {
  const s = runAll([0, 1, 2]);
  assert.equal(s.cells[1].output, "66.67");
  assert.equal(s.cells[1].error, false);
  assert.deepEqual(s.cells.map((c) => c.count), [1, 2, 3]);
});

test("running cell 2 first raises NameError naming calories", () => {
  const s = runAll([1]);
  assert.equal(s.cells[1].output, "NameError: name 'calories' is not defined");
  assert.equal(s.cells[1].error, true);
  assert.equal(s.cells[1].count, 1);
  assert.equal(s.cells[0].count, null);
});

test("running cell 3 then rerunning cell 2 prints 77.78", () => {
  const s = runAll([0, 1, 2, 1]);
  assert.equal(s.cells[1].output, "77.78");
  assert.deepEqual(s.cells.map((c) => c.count), [1, 4, 3]);
});

test("memory shows Python's repr of each value", () => {
  const s = runAll([0, 1, 2]);
  assert.deepEqual(W.memory(s), [["price", "9.0"], ["calories", "700"], ["value", "66.66666666666667"]]);
  const t = runAll([0, 1, 2, 1]);
  assert.deepEqual(W.memory(t), [["price", "9.0"], ["calories", "700"], ["value", "77.77777777777777"]]);
  assert.deepEqual(W.memory(runAll([0])), [["price", "7.5"], ["calories", "500"]]);
});

test("restart clears memory, counts and outputs", () => {
  const s = W.restart();
  assert.deepEqual(W.memory(s), []);
  assert.ok(s.cells.every((c) => c.count === null && c.output === null));
});

test("a failed cell still uses up an execution count", () => {
  const s = runAll([1, 0, 1]);
  assert.equal(s.cells[1].count, 3);
  assert.equal(s.cells[1].output, "66.67");
});
