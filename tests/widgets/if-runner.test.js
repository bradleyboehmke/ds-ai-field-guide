// The if runner (paths/wrangling/widgets/if-runner.js) against real Python.
// if-runner.cases.json holds the widget's settings and the code it should show;
// if-runner.expected.json holds what Python did with that code: which lines ran
// (from a line tracer), the test's value, and what printed. After adding cases,
// regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { compute } = require("../../paths/wrangling/widgets/if-runner.js");
const cases = require("./if-runner.cases.json");
const expected = require("./if-runner.expected.json");

cases.forEach((c, ci) => {
  test(c.note, () => {
    const got = compute(c);
    const want = expected[ci];
    assert.equal(got.note, null, "no note for numbers");
    assert.deepEqual(got.code, c.code, "the code it shows");
    assert.equal(got.test, want.test, "the test's value");
    assert.deepEqual(got.prints, want.prints, "what prints");
    // The widget marks a line as run exactly when Python's tracer saw it run.
    // Blank lines and `else:` have nothing to run, so the widget marks them null.
    assert.deepEqual(got.ran.map((r) => r === true), want.ran, "which lines ran");
  });
});

test("blank lines and else: are marked null, not skipped", () => {
  const got = compute({ value: "3.49", op: ">", threshold: "10", hasElse: true, indentDone: false });
  assert.equal(got.ran[1], null);
  assert.equal(got.ran[got.code.indexOf("else:")], null);
});

test("text that isn't a number gives a note instead of a guess", () => {
  for (const bad of ["ten", "", "12,5", "$10"]) {
    const v = compute({ value: bad, op: ">", threshold: "10", hasElse: false, indentDone: false });
    assert.ok(v.note, `note for value ${JSON.stringify(bad)}`);
    assert.deepEqual(v.code, []);
    const t = compute({ value: "12.5", op: ">", threshold: bad, hasElse: false, indentDone: false });
    assert.ok(t.note, `note for threshold ${JSON.stringify(bad)}`);
  }
});

test("an unknown operator falls back to >", () => {
  const got = compute({ value: "12.5", op: "=>", threshold: "10", hasElse: false, indentDone: false });
  assert.equal(got.code[2], "if sales_value > 10:");
});
