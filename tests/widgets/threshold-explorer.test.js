// The threshold explorer (paths/ml/widgets/threshold-explorer.js) against scikit-learn.
// The "threshold" cases in classification.cases.json come from the widget; what Python
// prints for each is in classification.expected.json, from tests/widgets/classification_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const { PRESETS, counts, codeLines, printed } = require("../../paths/ml/widgets/threshold-explorer.js");
const cases = require("./classification.cases.json");
const expected = require("./classification.expected.json");

const thresholds = cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.kind === "threshold");

test("every preset is tested against scikit-learn", () => {
  for (const mode of ["matrix", "threshold"]) {
    const tested = thresholds.filter(([c]) => c.mode === mode).map(([c]) => c.t);
    PRESETS[mode].forEach((p) => assert.ok(tested.includes(p.t), mode + " " + p.label));
  }
});

thresholds.forEach(([c, want]) => {
  test(`${c.mode} mode at ${c.t}: code and output`, () => {
    assert.deepEqual(codeLines(c.mode, c.t), c.code);
    assert.deepEqual(printed(c.mode, c.t), want.printed);
  });
});

test("the four counts always cover the twenty customers and the four defaulters", () => {
  for (let i = 5; i <= 100; i++) {
    const k = counts(i / 100);
    assert.equal(k.tp + k.fp + k.fn + k.tn, 20);
    assert.equal(k.tp + k.fn, 4);
  }
});

test("the 18% preset is the highest threshold that catches every defaulter", () => {
  assert.equal(counts(0.18).fn, 0);
  assert.ok(counts(0.19).fn > 0);
});

// ---------- roc mode (an Explainer) ----------
// The "roc" cases are the presets and the "roc-edit" cases states a reader makes by
// dragging. classification_reference.py runs each case's code against scikit-learn and
// records what it prints, the chances it builds, roc_auc_score, roc_curve and recall at 0.5.
const { roc, DEFAULTED, CHANCE } = require("../../paths/ml/widgets/threshold-explorer.js");
const rocCases = cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.kind === "roc" || c.kind === "roc-edit");
const stateOf = (c, want) => c.kind === "roc" ? roc.preset(c.preset) : { key: "lesson", base: c.base, chance: want.chance };

test("every roc preset is recorded, and DATA holds what scikit-learn recorded", () => {
  roc.PRESETS.forEach((p) => {
    const hit = rocCases.find(([c]) => c.kind === "roc" && c.preset === p.key);
    assert.ok(hit, p.key);
    const [, want] = hit;
    assert.deepEqual(roc.DATA.roc[p.key], { chance: want.chance, auc: want.auc, fpr: want.fpr, tpr: want.tpr, recall: want.recall });
    // The chances the preset's code builds are the ones the widget builds itself.
    assert.deepEqual(roc.build(p.key), want.chance, p.key);
  });
});

rocCases.forEach(([c, want]) => {
  const name = c.kind === "roc" ? "roc preset " + c.preset : "roc edit: " + c.label;
  test(name + ": code, output, AUC, curve and cutoff", () => {
    const st = stateOf(c, want);
    assert.deepEqual(st.chance, want.chance);
    assert.deepEqual(roc.code(st), c.code);
    assert.deepEqual(roc.printed(st), want.printed);
    // The equation the grid draws: filled squares ÷ 64 = roc_auc_score, ties counted as half.
    assert.equal(roc.auc(st.chance), want.auc);
    let filled = 0;
    roc.pairs(st.chance).grid.forEach((row) => row.forEach((v) => { filled += v; }));
    assert.equal(filled / 64, want.auc);
    assert.deepEqual(roc.curve(st.chance), { fpr: want.fpr, tpr: want.tpr });
    const at = roc.atCut(st.chance);
    assert.equal(at.tp / 4, want.recall);
    assert.equal(at.tp + at.fp, want.flagged);
  });
});

test("the staircase's area is the AUC: the walk ends at the top right and its area is halves ÷ 128", () => {
  rocCases.forEach(([c, want]) => {
    const pts = roc.walk(want.chance).points;
    assert.equal(pts.length, 21);
    assert.deepEqual(pts[20], [16, 4]);
    let a = 0;
    for (let k = 1; k < pts.length; k++) a += (pts[k][0] - pts[k - 1][0]) * (pts[k][1] + pts[k - 1][1]) / 2;
    assert.ok(Math.abs(a / 64 - want.auc) < 1e-12, c.preset || c.label);
  });
});

test("halving every chance keeps AUC and drops recall at 0.5 to 0; a tie counts half", () => {
  const get = (k) => rocCases.find(([c]) => c.preset === k)[1];
  assert.equal(get("halved").auc, get("lesson").auc);
  assert.equal(get("lesson").recall, 0.5);
  assert.equal(get("halved").recall, 0);
  assert.equal(roc.halves(get("lesson").chance) - roc.halves(get("tie").chance), 1);
  assert.equal(roc.halves(get("reversed").chance), 128 - roc.halves(get("lesson").chance));
});

test("rounding to 3 places is half to even, as Python's round() is", () => {
  assert.equal(roc.pyRoundFrac(104, 128, 3), "0.812"); // 0.8125
  assert.equal(roc.pyRoundFrac(8, 128, 3), "0.062");   // 0.0625
  assert.equal(roc.pyRoundFrac(128, 128, 3), "1.0");
  assert.equal(roc.pyRoundFrac(64, 128, 3), "0.5");
  assert.equal(roc.pyRoundFrac(0, 128, 3), "0.0");
});

test("the gauge and the live text restate the state", () => {
  const lesson = roc.preset("lesson"), tie = roc.preset("tie"), halved = roc.preset("halved");
  assert.equal(roc.gauge(lesson), "AUC = 55 ÷ 64 = 0.859");
  assert.equal(roc.gauge(tie), "AUC = 54.5 ÷ 64 = 0.852");
  assert.equal(roc.live(lesson), "AUC = 55 ÷ 64 = 0.859: 55 of 64 defaulter-and-payer pairs in the right order. At the 0.50 cutoff: 2 of 4 defaulters caught (recall 0.5), 2 of 16 who paid flagged.");
  assert.equal(roc.live(tie), "AUC = 54.5 ÷ 64 = 0.852: 54.5 of 64 defaulter-and-payer pairs in the right order, with 1 tie counted as half. At the 0.50 cutoff: 2 of 4 defaulters caught (recall 0.5), 2 of 16 who paid flagged.");
  assert.equal(roc.live(halved), "AUC = 55 ÷ 64 = 0.859: 55 of 64 defaulter-and-payer pairs in the right order. At the 0.50 cutoff: 0 of 4 defaulters caught (recall 0.0), 0 of 16 who paid flagged.");
});

test("the lesson state shows the lesson's own line", () => {
  assert.deepEqual(roc.code(roc.preset("lesson")), ["print(round(roc_auc_score(scores['defaulted'], scores['chance']), 3))"]);
  assert.equal(DEFAULTED.length, CHANCE.length);
});
