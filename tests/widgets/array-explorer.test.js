// The array explorer (paths/wrangling/widgets/array-explorer.js) against real
// NumPy. array-explorer.cases.json holds each state (sqft in order, shuffled or one
// short; a threshold for the mask) and the line run on it; array-explorer.expected.json
// holds what NumPy 2 printed, or the error it raised. After adding cases, re-record
// the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/array-explorer.js");
const cases = require("./array-explorer.cases.json");
const expected = require("./array-explorer.expected.json");

cases.forEach((c, i) => {
  const want = expected[i];
  test(`${c.sqft}, > ${c.threshold}: ${c.line}`, () => {
    const got = W.evaluate(c);
    if (want.error) {
      assert.equal(got.error, want.error);
      assert.equal(got.output, undefined);
    } else {
      assert.equal(got.output, want.output);
      assert.equal(got.error, undefined);
    }
  });
});

test("the code strip types sqft the way NumPy got it", () => {
  cases.forEach((c, i) => {
    const line = W.codeLines(c).find((l) => l.startsWith("sqft = "));
    assert.equal(line, `sqft = np.array([${expected[i].sqft.join(", ")}])`);
  });
});

test("the code strip sets the mask with the case's threshold, and runs the case's line last", () => {
  const lines = W.codeLines({ sqft: "in order", threshold: 195500, line: "prices[mask]" });
  assert.ok(lines.includes("mask = prices > 195500"));
  assert.equal(lines[lines.length - 1], "prices[mask]");
});

test("the mask lane's True cells are the positions NumPy keeps", () => {
  cases.forEach((c, i) => {
    assert.deepEqual(W.evaluate(c).kept, expected[i].kept, `${c.sqft} > ${c.threshold}`);
  });
});

test("a masked line marks the kept cells of the array it filters, and only those", () => {
  cases.forEach((c, i) => {
    const marks = W.evaluate(c).marks;
    if (c.line === "prices[mask]") {
      assert.deepEqual(marks.prices, expected[i].kept);
      assert.deepEqual(marks.sqft, []);
    } else if (c.line === "sqft[mask]" && !expected[i].error) {
      assert.deepEqual(marks.sqft, expected[i].kept);
      assert.deepEqual(marks.prices, []);
    }
  });
});

test("making the mask marks every price, since prices > T asks each one", () => {
  for (const line of ["mask", "mask.sum()"]) {
    const marks = W.evaluate({ sqft: "in order", threshold: 190000, line }).marks;
    assert.deepEqual(marks.prices, [0, 1, 2, 3, 4, 5], line);
    assert.deepEqual(marks.sqft, [], line);
  }
});

test("division marks every cell of both arrays", () => {
  const marks = W.evaluate({ sqft: "shuffled", threshold: 190000, line: "(prices / sqft).round(2)" }).marks;
  assert.deepEqual(marks.prices, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(marks.sqft, [0, 1, 2, 3, 4, 5]);
});

test("each sqft value is connected to the house it belongs to", () => {
  const inOrder = expected[cases.findIndex((c) => c.sqft === "in order")].sqft;
  for (const state of ["in order", "shuffled", "short"]) {
    const values = expected[cases.findIndex((c) => c.sqft === state)].sqft;
    const owners = W.owners(state);
    assert.equal(owners.length, values.length, state);
    owners.forEach((house, pos) => assert.equal(values[pos], inOrder[house], `${state} position ${pos}`));
  }
});

test("shuffled, every house is paired with another house's square footage", () => {
  W.owners("shuffled").forEach((house, pos) => assert.notEqual(house, pos));
  assert.deepEqual(W.owners("in order"), [0, 1, 2, 3, 4, 5]);
});

test("the buttons offer exactly the cases checked against NumPy", () => {
  const states = new Set(cases.map((c) => c.sqft));
  const thresholds = new Set(cases.map((c) => c.threshold));
  const lines = new Set(cases.map((c) => c.line));
  assert.deepEqual([...W.STATES].sort(), [...states].sort());
  assert.deepEqual([...W.THRESHOLDS].sort(), [...thresholds].sort());
  assert.deepEqual([...W.LINES].sort(), [...lines].sort());
});

test("the live line says when a shuffled division gives wrong numbers with no error", () => {
  const msg = W.describe({ sqft: "shuffled", threshold: 190000, line: "(prices / sqft).round(2)" });
  assert.match(msg, /no error/i);
  assert.match(msg, /6 of 6/);
});
