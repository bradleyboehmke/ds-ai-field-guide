// The default curve (paths/ml/widgets/default-curve.js) against scikit-learn and pandas.
// The "fit", "curve", "groups" and "same" cases in classification.cases.json come from the
// widget; their results in classification.expected.json come from
// tests/widgets/classification_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`, then
// rewrite the widget's DATA line with `python3 scripts/build_widget_data.py default-curve`.
const assert = require("node:assert/strict");
const test = require("node:test");
const {
  MODELS, PRESETS, DATA, codeLines, printed, probability, sameLines, samePrinted, npRow3,
  GROUPS_CODE, percent1, shareFrom, binOf, bars
} = require("../../paths/ml/widgets/default-curve.js");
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

// ---- odds mode ----

const curves = pairs.filter(([c]) => c.kind === "curve");

test("every odds preset balance is tested", () => {
  const tested = new Set(curves.map(([c]) => c.model + ":" + c.balance));
  PRESETS.odds.forEach((b) => assert.ok(tested.has("balance:" + b), "odds " + b));
});

curves.forEach(([c, want]) => {
  test(`${c.model} model, balance ${c.balance}${c.student ? ", student" : ""}: code and output`, () => {
    assert.deepEqual(codeLines(c.model, c.balance, c.student), c.code);
    assert.deepEqual(printed(c.model, c.balance, c.student), want.printed);
  });
});

// ---- student mode: the Explainer ----

const same = pairs.filter(([c]) => c.kind === "same");
const [[groupsCase, groups]] = pairs.filter(([c]) => c.kind === "groups");

test("every balance the cursor can reach is recorded, $0 to $3,000 in $50 steps", () => {
  const tested = same.map(([c]) => c.balance);
  const want = [];
  for (let b = 0; b <= 3000; b += 50) want.push(b);
  assert.deepEqual(tested, want);
  PRESETS.student.forEach((b) => assert.ok(tested.includes(b), "chip " + b));
});

same.forEach(([c, want]) => {
  test(`at the same $${c.balance}: code, output and both chances`, () => {
    assert.deepEqual(sameLines(c.balance), c.code);
    assert.deepEqual(samePrinted(c.balance), want.printed);
    assert.ok(Math.abs(probability("both", c.balance, false) - want.chances[0]) < 1e-12, "non-student");
    assert.ok(Math.abs(probability("both", c.balance, true) - want.chances[1]) < 1e-12, "student");
  });
});

test("the lesson's $1,500 pair: 9.9% for a non-student, 5.5% for a student", () => {
  assert.deepEqual(samePrinted(1500), ["[0.099 0.055]"]);
});

test("NumPy's padding and rounding of a two-value array", () => {
  assert.equal(npRow3([0, 0]), "[0. 0.]");
  assert.equal(npRow3([0.0012, 0.0001]), "[0.001 0.   ]");
  assert.equal(npRow3([0.0101, 0.0061]), "[0.01  0.006]");
  assert.equal(npRow3([0.99, 0.98]), "[0.99 0.98]");
  assert.equal(npRow3([1, 0.9996]), "[1. 1.]");
  assert.equal(npRow3([0.0625, 0.0635]), "[0.062 0.064]"); // half to even, as np.round
});

test("the groups view's code and output are the lesson's groupby", () => {
  assert.deepEqual(GROUPS_CODE, groupsCase.code);
  assert.deepEqual(DATA.groups.printed, groups.printed);
  assert.deepEqual(DATA.groups.printed.slice(2), ["No           0.029  771.770", "Yes          0.043  987.818"]);
});

test("the DATA line matches the recorded bins", () => {
  assert.deepEqual(DATA.groups.edges, groups.edges);
  ["No", "Yes"].forEach((g) => {
    const want = groups.groups[g], got = DATA.groups[g];
    assert.equal(got.size, want.size);
    assert.equal(got.defaulted, want.defaulted);
    assert.deepEqual(got.counts, want.counts);
    assert.deepEqual(got.defaults, want.defaults);
    assert.ok(Math.abs(got.mean - want.mean_balance) < 5e-4, "mean");
    assert.equal(got.counts.reduce((a, n) => a + n, 0), want.size, "every customer is in a bin");
  });
  assert.equal(DATA.groups.No.size + DATA.groups.Yes.size, 10000);
});

test("the equation: a group's solid bars add up to its default rate", () => {
  ["No", "Yes"].forEach((g) => {
    const G = DATA.groups[g];
    const solid = bars(g).reduce((a, r) => a + r.solid, 0);
    assert.ok(Math.abs(solid - G.defaulted / G.size) < 1e-12, g);
    const all = bars(g).reduce((a, r) => a + r.share, 0);
    assert.ok(Math.abs(all - 1) < 1e-12, g + " bars add to the whole group");
  });
  // ...which round to the groupby's 0.029 and 0.043, and the labels' 2.9% and 4.3%.
  assert.equal(percent1(DATA.groups.No.defaulted, DATA.groups.No.size), "2.9%");
  assert.equal(percent1(DATA.groups.Yes.defaulted, DATA.groups.Yes.size), "4.3%");
});

test("no bar is taller than the panel allows (a fifth of its group)", () => {
  ["No", "Yes"].forEach((g) => bars(g).forEach((r) => assert.ok(r.share <= 0.2, g)));
});

test("the cursor's bin follows pd.cut(right=False)", () => {
  assert.equal(binOf(0), 0);
  assert.equal(binOf(249), 0);
  assert.equal(binOf(250), 1);
  assert.equal(binOf(1500), 6);
  assert.equal(binOf(2950), 11);
  assert.equal(binOf(3000), -1);
});

test("percent1 rounds half to even with whole numbers", () => {
  assert.equal(percent1(25, 225), "11.1%");
  assert.equal(percent1(56, 331), "16.9%");
  assert.equal(percent1(1, 8), "12.5%");
  assert.equal(percent1(1, 16), "6.2%"); // 6.25 → 6.2
  assert.equal(percent1(3, 16), "18.8%"); // 18.75 → 18.8
  assert.equal(percent1(3, 3), "100.0%");
});

test("the groups note: students owe $1,500 or more twice as often", () => {
  assert.equal(shareFrom(1500, "Yes"), "14.4%");
  assert.equal(shareFrom(1500, "No"), "6.9%");
});

test("a student's chance is lower than a non-student's at every balance", () => {
  for (let b = 0; b <= 3000; b += 50) {
    assert.ok(probability("both", b, true) < probability("both", b, false), String(b));
  }
});

test("the note's claim: in the data, students default less in every bin from $1,000 to $2,500", () => {
  const e = DATA.groups.edges;
  for (let i = e.indexOf(1000); i < e.indexOf(2500); i++) {
    const s = DATA.groups.Yes, n = DATA.groups.No;
    assert.ok(s.defaults[i] / s.counts[i] < n.defaults[i] / n.counts[i], "bin from " + e[i]);
  }
});
