// The selection Explainer (paths/ml/widgets/selection-explainer.js) against pandas and
// scikit-learn. selection-explainer.cases.json holds the record of splits the canvas
// draws, and the code strips the Explainer shows for one split and for the whole pile.
// tests/widgets/selection_reference.py reruns the Cross-validation lesson's 40-tree
// contest on train_test_split(..., random_state=k) for k = 0 ... 999, runs those code
// strips as written, and records what they print in selection-explainer.expected.json.
// scripts/build_widget_data.py writes the Explainer's data line from it. After changing
// a case, regenerate both with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/selection-explainer.js");
const cases = require("./selection-explainer.cases.json");
const expected = require("./selection-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const [[recordCase, record]] = pairs.filter(([c]) => c.kind === "record");
const D = W.DATA.resplit;

test("the data line holds every recorded tree and winner, as scikit-learn scored them", () => {
  assert.equal(D.nTest, record.n_test);
  assert.equal(D.nNew, record.n_new);
  assert.deepEqual(Object.keys(D.full).sort(), recordCase.full.map(String).sort());
  for (const k of recordCase.full) {
    const trees = W.split(k);
    assert.equal(trees.length, 40);
    trees.forEach((t, i) => assert.deepEqual([t.test, t.new], record.full[k][i], `split ${k}, tree ${i}`));
  }
  for (const n of W.COUNTS) {
    assert.equal(record.winners[n].length, recordCase.resplits);
    record.winners[n].forEach(([, t, v], k) => assert.deepEqual(W.counts(k, n), [t, v], `split ${k}, ${n} candidates`));
  }
});

test("the lesson's split gives the lesson's numbers", () => {
  const w = W.winner(42, 40);
  assert.deepEqual(W.tree(w.i), { depth: 4, leaf: 10 });
  assert.equal(w.ties, 7, "seven trees tie for the best test score, as the notebook's answer says");
  assert.equal((w.test / D.nTest * 100).toFixed(1), "77.6");
  assert.equal((w.new / D.nNew * 100).toFixed(1), "69.7");
  const all = W.split(42).reduce((s, t) => s + t.new, 0) / 40 / D.nNew;
  assert.equal(all.toFixed(3), "0.739", "the 40 trees average 73.9% on new patients");
});

test("the candidate sets are the ones results.query keeps", () => {
  const keep = (n) => Array.from({ length: 40 }, (_, i) => i).filter((i) => W.isCandidate(i, n));
  assert.equal(keep(40).length, 40);
  assert.deepEqual(keep(5).map(W.tree), [1, 2, 3, 4, 5].map((d) => ({ depth: d, leaf: 10 })));
  assert.deepEqual(keep(1).map(W.tree), [{ depth: 4, leaf: 10 }]);
});

test("the winner is pandas' idxmax on every recorded split and candidate count", () => {
  for (const k of recordCase.full) {
    for (const n of W.COUNTS) {
      const [label, t, v] = record.winners[n][k] || [];
      if (k < recordCase.resplits) {
        const w = W.winner(k, n);
        assert.deepEqual([w.i, w.test, w.new], [label, t, v], `split ${k}, ${n} candidates`);
      }
    }
  }
  pairs.filter(([c]) => c.kind === "split").forEach(([c, want]) => {
    assert.equal(W.winner(c.k, c.n).i, want.best, `split ${c.k}, ${c.n} candidates`);
  });
});

pairs.filter(([c]) => c.kind === "split").forEach(([c, want]) => {
  test(`split random_state=${c.k}, ${c.n} candidates: the code strip and what it prints`, () => {
    const s = { key: "lesson", n: c.n, count: c.k === 42 ? 0 : c.k + 1, shown: c.k };
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "pile").forEach(([c, want]) => {
  test(`the pile of 1,000 re-splits, ${c.n} candidates: the code strip and what it prints`, () => {
    const s = { key: "forty", n: c.n, count: 1000, shown: 42 };
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), want.printed);
  });
});

test("the pile's mean and share above 0 are NumPy's, after 1 to 20 splits and after 1,000", () => {
  for (const n of W.COUNTS) {
    for (const [m, mean] of Object.entries(record.means[n])) {
      const p = W.pile(n, Number(m));
      assert.equal(p.mean, mean, `np.mean of the first ${m} gaps, ${n} candidates`);
      assert.equal(p.above, record.above[n][m], `share above 0 of the first ${m}, ${n} candidates`);
    }
  }
});

test("each gap is best['test'] - best['new'] as pandas computes it, and its patients add up", () => {
  for (const n of W.COUNTS) {
    const p = W.pile(n, 1000);
    p.gaps.forEach((g, k) => {
      const [, t, v] = record.winners[n][k];
      assert.equal(g, t / D.nTest - v / D.nNew);
      assert.equal(p.patients[k], t - v);
    });
  }
});

test("more candidates push the pile further above 0, and one candidate centers it on 0", () => {
  const m = Object.fromEntries(W.COUNTS.map((n) => [n, W.pile(n, 1000).mean]));
  assert.ok(m[40] > m[5] && m[5] > m[1]);
  assert.equal(W.py3(m[1]), "0.001");
  assert.equal(W.py3(m[40]), "0.043");
});

test("NumPy's pairwise sum, beyond the 1,000 gaps", () => {
  const v = Array.from({ length: 300 }, (_, i) => ((i * 37) % 41 - 20) / 76);
  const plain = v.reduce((s, x) => s + x, 0);
  assert.ok(Math.abs(W.pairwise(v, 0, v.length) - plain) < 1e-12);
  assert.equal(W.pairwise([0.1, 0.2, 0.3], 0, 3), 0.1 + 0.2 + 0.3);
});

test("Python's round(v, 3) as print shows it", () => {
  assert.equal(W.py3(0.776315789), "0.776");
  assert.equal(W.py3(0.5), "0.5");
  assert.equal(W.py3(0), "0.0");
  assert.equal(W.py3(-0.02631578947368418), "-0.026");
  assert.equal(W.py3(0.0625), "0.062");
});

test("every preset opens on the state it names", () => {
  assert.deepEqual(W.PRESETS.map((p) => p[0]), ["lesson", "forty", "one"]);
  assert.deepEqual(W.preset("lesson"), { key: "lesson", n: 40, count: 0, shown: 42 });
  assert.deepEqual(W.preset("forty"), { key: "forty", n: 40, count: 1000, shown: 42 });
  assert.deepEqual(W.preset("one"), { key: "one", n: 1, count: 1000, shown: 42 });
  W.PRESETS.forEach(([key]) => assert.ok(W.NOTES[key], key));
});

test("the live line restates the state with the numbers on screen", () => {
  assert.equal(W.live(W.preset("lesson")),
    "Split random_state=42, 40 candidates: the winner (max_depth 4, min_samples_leaf 10, first of 7 tied) scored 77.6% on test and 69.7% on new patients, a gap of +7.9 points. The pile is empty.");
  assert.equal(W.live(W.preset("forty")),
    "Pile of 1,000 re-splits: mean gap +4.3 points; the winner did worse on new patients in 68.1% of them. " +
    "Shown: Split random_state=42, 40 candidates: the winner (max_depth 4, min_samples_leaf 10, first of 7 tied) scored 77.6% on test and 69.7% on new patients, a gap of +7.9 points.");
  assert.equal(W.live(W.preset("one")),
    "Pile of 1,000 re-splits: mean gap +0.1 points; the winner did worse on new patients in 46.9% of them. " +
    "Shown: Split random_state=42, 1 candidate: the one tree (max_depth 4, min_samples_leaf 10) scored 77.6% on test and 69.7% on new patients, a gap of +7.9 points.");
  const once = W.live({ key: "lesson", n: 5, count: 1, shown: 0 });
  assert.match(once, /^Split random_state=0, 5 candidates: .* Pile of 1 re-split: mean gap [+−]\d+\.\d points; .* in (0|100)\.0% of them\.$/);
});

test("the gaps fit the pile's axis", () => {
  for (const n of W.COUNTS) W.pile(n, 1000).patients.forEach((p) => assert.ok(Math.abs(p) <= 20));
});

test("a third of the splits give a gap as big as the lesson's, or bigger, as the lesson says", () => {
  const p = W.pile(40, 1000), lesson = W.winner(42, 40);
  const asBig = p.patients.filter((g) => g >= lesson.test - lesson.new).length;
  assert.equal(lesson.test - lesson.new, 6);
  assert.equal(asBig, 335);
});
