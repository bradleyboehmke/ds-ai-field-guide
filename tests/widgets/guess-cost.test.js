// The guess-cost calculator (paths/ai-engineering/widgets/guess-cost.js) against the Hallucination
// lesson's own code. guess-cost.cases.json lists the recorded runs and some systems to score;
// tests/widgets/guess_reference.py runs them through the lesson's score() and break_even() and
// records what they print in guess-cost.expected.json. After changing a case or the lesson's code,
// regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/guess-cost.js");
const expected = require("./guess-cost.expected.json");

test("the widget's data is the recorded runs, 30 questions each", () => {
  assert.deepEqual(W.DATA, { runs: expected.runs });
  expected.totals.forEach((n) => assert.equal(n, W.N));
});

test("the code strip and what it prints match Python at every cost", () => {
  assert.equal(expected.results.length, 8 * (W.MAX_PENALTY / W.STEP + 1));
  for (const r of expected.results) {
    assert.deepEqual(W.code(r, r.penalty), r.code);
    assert.deepEqual(W.printed(r, r.penalty), r.prints, JSON.stringify(r));
  }
});

test("the ranking orders the runs by Python's scores", () => {
  for (const [p, scores] of Object.entries(expected.scores)) {
    const ranked = W.rank(W.DATA.runs, Number(p));
    assert.deepEqual(ranked.map((s) => s.score), [...scores].sort((a, b) => b - a));
    ranked.forEach((s) => assert.equal(s.score, scores[expected.runs.findIndex((r) => r.key === s.key)]));
  }
});

test("the winners the lesson names", () => {
  const first = (p) => { const r = W.rank(W.DATA.runs, p)[0]; return [r.key, r.score]; };
  assert.deepEqual(first(0), ["opus-plain", 10]);
  assert.deepEqual(first(1), ["opus-plain", 7]);
  assert.deepEqual(first(3), ["haiku-target", 6]);
});

test("the live line restates the score, the leader and the value of abstaining", () => {
  const yours = { key: "yours", name: "Your system", right: 8, wrong: 12 };
  assert.equal(W.live(yours, 3), "At 3 points per wrong answer, your system scores −28: 8 for right answers, " +
    "minus 36 for wrong ones. First: Haiku 5.5, target. Abstaining on one of your wrong answers would add 3.");
  assert.match(W.live(yours, 0), /Wrong answers cost nothing here/);
  assert.match(W.live({ ...yours, right: 6, wrong: 0 }, 3), /Tied for first: Your system and Haiku 5\.5, target\.$/);
});
