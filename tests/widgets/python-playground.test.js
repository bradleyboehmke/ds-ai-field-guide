// The Python playground (paths/wrangling/widgets/python-playground.js) against
// real Python. python-playground.cases.json holds setup lines and the lines to
// run; python-playground.expected.json holds what Python 3.12 printed for them.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { run } = require("../../paths/wrangling/widgets/python-playground.js");
const cases = require("./python-playground.cases.json");
const expected = require("./python-playground.expected.json");

cases.forEach((c, ci) => {
  test(`case ${ci + 1}: ${c.setup.join("; ")}`, () => {
    const got = run(c.setup, c.lines);
    c.lines.forEach((line, i) => {
      const g = got.results[i];
      if (g.unsupported) return;   // the playground says to try it in a notebook
      assert.deepEqual(
        { prints: g.prints, value: g.value, error: g.error },
        expected[ci].results[i],
        line
      );
    });
    assert.deepEqual(got.vars, expected[ci].vars, "variables afterwards");
    // The variables panel (data-show="vars") shows each variable's type.
    assert.deepEqual(got.types, expected[ci].types, "variable types afterwards");
  });
});
