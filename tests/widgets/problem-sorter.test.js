// The problem sorter (paths/ml/widgets/problem-sorter.js), for Introduction to ML and AI.
// No Python runs here: the widget grades which kind of problem a business question is.
// These tests check the scenarios are consistent with the lesson's rules.
const assert = require("node:assert/strict");
const test = require("node:test");
const { MODES, SCENARIOS, grade, learningType } = require("../../paths/ml/widgets/problem-sorter.js");

test("each mode lists scenarios that exist, with answers among its choices", () => {
  for (const [name, mode] of Object.entries(MODES)) {
    assert.ok(mode.ids.length >= 4, `${name} has at least four scenarios`);
    for (const id of mode.ids) {
      const s = SCENARIOS[id];
      assert.ok(s, `${name}: scenario ${id} exists`);
      assert.ok(mode.choices.includes(s.answer), `${name}: ${id} answer ${s.answer} is a choice`);
    }
    // Every choice is the right answer at least once, so no option is a decoy.
    for (const c of mode.choices) {
      assert.ok(mode.ids.some((id) => SCENARIOS[id].answer === c), `${name}: ${c} is used`);
    }
  }
});

test("each scenario marks exactly one clue and explains its answer", () => {
  for (const [id, s] of Object.entries(SCENARIOS)) {
    const clues = s.text.filter((p) => p[1] === "clue");
    assert.equal(clues.length, 1, `${id} has one clue`);
    assert.ok(s.why.length > 20, `${id} has an explanation`);
  }
});

test("learning types follow the lesson", () => {
  assert.equal(learningType("regression"), "supervised");
  assert.equal(learningType("classification"), "supervised");
  assert.equal(learningType("clustering"), "unsupervised");
  assert.equal(learningType("summary"), "no model");
});

test("grade marks right and wrong picks", () => {
  for (const [name, mode] of Object.entries(MODES)) {
    for (const id of mode.ids) {
      const s = SCENARIOS[id];
      const right = grade(name, id, s.answer);
      assert.equal(right.correct, true);
      assert.equal(right.choice, s.answer, "grade echoes the pick");
      assert.equal(right.answer, s.answer);
      assert.equal(right.learning, learningType(s.answer));
      for (const c of mode.choices.filter((c) => c !== s.answer)) {
        const wrong = grade(name, id, c);
        assert.equal(wrong.correct, false);
        assert.equal(wrong.answer, s.answer);
        assert.equal(wrong.why, s.why);
      }
    }
  }
});

test("grade refuses a choice the mode doesn't offer, or a scenario not in it", () => {
  assert.throws(() => grade("supervised", MODES.supervised.ids[0], "clustering"));
  const outside = MODES.all.ids.find((id) => !MODES.supervised.ids.includes(id));
  assert.throws(() => grade("supervised", outside, "regression"));
});

// The steps mode walks the lesson's two questions, then number or category.
const { STEPS, pathFor, checkStep } = require("../../paths/ml/widgets/problem-sorter.js");

test("each answer has one path through the questions", () => {
  assert.deepEqual(pathFor("summary"), [["inData", "yes"]]);
  assert.deepEqual(pathFor("clustering"), [["inData", "no"], ["recorded", "no"]]);
  assert.deepEqual(pathFor("regression"), [["inData", "no"], ["recorded", "yes"], ["shape", "number"]]);
  assert.deepEqual(pathFor("classification"), [["inData", "no"], ["recorded", "yes"], ["shape", "category"]]);
  for (const [step, choice] of [...pathFor("regression"), ...pathFor("summary"), ...pathFor("clustering"), ["shape", "category"]]) {
    assert.ok(STEPS[step].choices.some((c) => c[0] === choice), `${step} offers ${choice}`);
  }
});

test("checkStep grades each step of a scenario's path, and says where it lands", () => {
  for (const id of MODES.all.ids) {
    const path = pathFor(SCENARIOS[id].answer);
    path.forEach(([step, choice], i) => {
      const right = checkStep(id, i, choice);
      assert.equal(right.correct, true, `${id} step ${i}`);
      assert.equal(right.step, step);
      assert.equal(right.done, i === path.length - 1);
      const wrong = STEPS[step].choices.map((c) => c[0]).find((c) => c !== choice);
      assert.equal(checkStep(id, i, wrong).correct, false);
    });
    assert.throws(() => checkStep(id, path.length, "yes"), "no step past the end");
  }
});
