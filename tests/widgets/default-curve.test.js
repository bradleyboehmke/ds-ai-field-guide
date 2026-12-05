// The default curve (paths/ml/widgets/default-curve.js) against scikit-learn.
// The "fit" and "curve" cases in classification.cases.json come from the widget; their
// results in classification.expected.json come from tests/widgets/classification_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { MODELS, PRESETS, codeLines, printed, probability } = require("../../paths/ml/widgets/default-curve.js");
const cases = require("./classification.cases.json");
const expected = require("./classification.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);

pairs.filter(([c]) => c.kind === "fit").forEach(([c, want]) => {
  test(`the ${c.model} model's coefficients match the lesson's fit`, () => {
    const m = MODELS[c.model];
    assert.ok(Math.abs(m.intercept - want.intercept) < 1e-6, "intercept");
    assert.ok(Math.abs(m.balance - want.coef[0]) < 1e-9, "balance");
    if (c.model === "both") assert.ok(Math.abs(m.student - want.coef[1]) < 1e-6, "student");
  });
});

const curves = pairs.filter(([c]) => c.kind === "curve");

test("every preset balance is tested in both modes", () => {
  const tested = new Set(curves.map(([c]) => c.model + ":" + c.balance));
  PRESETS.odds.forEach((b) => assert.ok(tested.has("balance:" + b), "odds " + b));
  PRESETS.student.forEach((b) => assert.ok(tested.has("both:" + b), "student " + b));
});

curves.forEach(([c, want]) => {
  test(`${c.model} model, balance ${c.balance}${c.student ? ", student" : ""}: code and output`, () => {
    assert.deepEqual(codeLines(c.model, c.balance, c.student), c.code);
    assert.deepEqual(printed(c.model, c.balance, c.student), want.printed);
  });
});

test("a student's chance is lower than a non-student's at every balance", () => {
  for (let b = 0; b <= 3000; b += 50) {
    assert.ok(probability("both", b, true) < probability("both", b, false), String(b));
  }
});
