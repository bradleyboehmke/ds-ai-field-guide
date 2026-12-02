// The goal checker (paths/wrangling/widgets/goal-checker.js) against real Python.
// goal-checker.cases.json holds control settings and the code they should build;
// goal-checker.expected.json holds what Python printed when it ran that code.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { compute } = require("../../paths/wrangling/widgets/goal-checker.js");
const cases = require("./goal-checker.cases.json");
const expected = require("./goal-checker.expected.json");

cases.forEach((c, ci) => {
  const label = `${c.mode}: ${c.attendees} at ${c.price}, goal ${c.goal}, ${c.op}` + (c.expect ? `, expect ${c.expect}` : "");
  test(label, () => {
    const got = compute(c);
    const want = expected[ci];
    assert.deepEqual(got.lines.map((l) => l.text), c.code, "the code it builds");
    // Each `# result` comment is the value Python gives that line's variable.
    got.lines.forEach((l, i) => {
      if (l.result !== null) assert.equal(l.result, want.values[i], l.text);
    });
    const shown = got.lines.filter((l) => l.result !== null).map((l) => l.text.split(" = ")[0]);
    assert.deepEqual(shown, ["total_revenue", "goal_met"], "lines with a result comment");
    // The bar and the verdict are coloured by goal_met.
    assert.equal(got.met ? "True" : "False", want.values[4], "goal_met mark");
    assert.deepEqual(got.prints, want.prints, "printed");
    assert.equal(got.error, want.error, "error");
  });
});
