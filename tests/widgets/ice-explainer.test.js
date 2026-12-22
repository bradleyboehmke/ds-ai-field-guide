// The ICE Explainer (paths/ml/widgets/ice-explainer.js) against scikit-learn.
// ice-explainer.cases.json lists each feature and set of homes the Explainer draws, and
// every state it can show, with the lines of Python it shows for it.
// tests/widgets/ice_reference.py fits the PDP and ICE lesson's forest, records each home's
// ICE line (checked against partial_dependence(kind='both')), runs each state's lines and
// records what they print, in ice-explainer.expected.json. scripts/build_widget_data.py
// writes the Explainer's data line from it. After changing a case, regenerate both with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/ice-explainer.js");
const cases = require("./ice-explainer.cases.json");
const expected = require("./ice-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const lineCases = pairs.filter(([c]) => c.kind === "lines");
const stateCases = pairs.filter(([c]) => c.kind === "state");

lineCases.forEach(([c, want]) => {
  test(`${c.feature}, ${c.homes}: each home's ICE line, to the cent`, () => {
    assert.deepEqual(W.DATA.grids[c.feature], c.grid);
    const got = W.DATA.lines[c.feature][c.homes];
    assert.deepEqual(got.actual, want.actual);
    assert.equal(got.preds.length, want.preds.length);
    got.preds.forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - want.preds[i][k]) <= 0.005 + 1e-6)));
  });
});

test("every state the controls offer is a tested case", () => {
  const key = (s) => [s.feature, s.homes, s.centered, s.value].join("|");
  assert.deepEqual(W.states().map(key), stateCases.map(([c]) => key(c)));
});

stateCases.forEach(([c, want]) => {
  const s = { feature: c.feature, homes: c.homes, centered: c.centered, value: c.value };
  test(`${c.feature}=${c.value}, ${c.homes}${c.centered ? ", centered" : ""}: code and what it prints`, () => {
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
  });
});

test("the partial dependence is the average of the ICE lines", () => {
  const s = { feature: "Gr Liv Area", homes: "five", centered: false, value: 2000 };
  const dots = W.at(s);
  assert.equal(dots.length, 5);
  assert.equal(W.average(s), dots.reduce((a, b) => a + b, 0) / 5);
  const c = { ...s, centered: true, value: 800 };
  assert.ok(W.at(c).every((v) => v === 0), "centered lines start at 0");
});

test("the live line restates the state", () => {
  assert.equal(W.live({ feature: "Gr Liv Area", homes: "five", centered: false, value: 2000 }),
    "Every home's Gr Liv Area set to 2,000 sq ft: 5 predictions from $182,052 to $274,102. Their average, the partial dependence, is $236,843.");
  assert.match(W.live({ feature: "Overall Qual", homes: "sample", centered: true, value: 8 }),
    /^Every home's Overall Qual moved from 1 to 8: the 100 predictions changed by \$[\d,]+ to \$[\d,]+\. The average change, the centered partial dependence, is \$[\d,]+\.$/);
});
