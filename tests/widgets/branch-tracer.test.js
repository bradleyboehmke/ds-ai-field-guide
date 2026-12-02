// The branch tracer (paths/wrangling/widgets/branch-tracer.js) against real Python.
// branch-tracer.cases.json holds the widget's settings and the code it should show;
// branch-tracer.expected.json holds what Python and numpy did with that code for
// every value. After adding cases, regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { compute } = require("../../paths/wrangling/widgets/branch-tracer.js");
const cases = require("./branch-tracer.cases.json");
const expected = require("./branch-tracer.expected.json");

const pyBool = (b) => (b === null ? null : b ? "True" : "False");

cases.forEach((c, ci) => {
  test(`${c.mode}: ${c.note}`, () => {
    const got = compute(c);
    const want = expected[ci];
    assert.equal(got.note, null, "no notebook note");
    assert.deepEqual(got.code, c.code, "the code it shows");
    assert.equal(got.rows.length, want.rows.length, "one row per value");
    got.rows.forEach((row, i) => {
      const w = want.rows[i];
      // The marks beside each test: True, False, or not checked (null).
      assert.deepEqual(row.tests.map(pyBool), w.tests.map(pyBool), `tests for ${c.values[i]}`);
      if (c.mode === "if") {
        // The branch the widget highlights is the one whose print ran.
        assert.deepEqual(row.label === null ? [] : [row.label], w.prints, `printed for ${c.values[i]}`);
      } else {
        assert.equal(row.label, w.label, `label for ${c.values[i]}`);
      }
    });
    if (c.mode === "if") {
      const sel = want.rows[c.selected];
      assert.deepEqual(got.prints, sel.prints, "output for the selected value");
    }
  });
});

test("the branch index is the first true test, or else", () => {
  const got = compute({
    mode: "if", values: ["12.5", "7", "1"], selected: 0, elseLabel: "small",
    branches: [{ op: ">", value: "10", label: "large" }, { op: ">", value: "5", label: "medium" }],
  });
  assert.deepEqual(got.rows.map((r) => r.branch), [0, 1, "else"]);
});

test("labels are cleaned so the code stays valid Python", () => {
  const got = compute({
    mode: "if", values: ["12.5"], selected: 0, elseLabel: "it's",
    branches: [{ op: ">", value: "10", label: "big'one" }],
  });
  assert.equal(got.note, null);
  assert.equal(got.code[0], "sales_value = 12.5");
  assert.equal(got.code[1], "if sales_value > 10:");
  assert.equal(got.code[2], "    print('bigone')");
  assert.equal(got.code[4], "    print('its')");
});

test("a number it can't read gets the notebook note, not a made-up 0", () => {
  for (const mode of ["if", "select"]) {
    const badThreshold = compute({
      mode, values: ["12.5"], selected: 0, elseLabel: "small",
      branches: [{ op: ">", value: "ten", label: "large" }],
    });
    assert.match(badThreshold.note, /notebook/, mode + ": threshold");
    assert.deepEqual(badThreshold.code, [], mode + ": no code shown");
    assert.deepEqual(badThreshold.rows, [], mode + ": no rows shown");
    const blankThreshold = compute({
      mode, values: ["12.5"], selected: 0, elseLabel: "small",
      branches: [{ op: ">", value: "", label: "large" }],
    });
    assert.match(blankThreshold.note, /notebook/, mode + ": blank threshold");
    const badValue = compute({
      mode, values: ["abc"], selected: 0, elseLabel: "small",
      branches: [{ op: ">", value: "10", label: "large" }],
    });
    assert.match(badValue.note, /notebook/, mode + ": value");
  }
});

test("readable input has no note", () => {
  const got = compute({
    mode: "select", values: ["5.0", "-1", ".5", "1e3"], selected: 0, elseLabel: "small",
    branches: [{ op: ">", value: "10", label: "large" }],
  });
  assert.equal(got.note, null);
  assert.equal(got.rows.length, 4);
});
