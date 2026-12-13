// The thinking-cost calculator (paths/ai-engineering/widgets/thinking-cost.js) against the Reasoning
// models lesson's own code. thinking-cost.cases.json lists states and the Python the widget shows
// for each; tests/widgets/thinking_reference.py runs that Python with PRICES, call_cost(), RUNS and
// thinking_share() read from the lesson, and records what it prints (or the error it raises) in
// thinking-cost.expected.json, along with the lesson's prices, its recorded runs and what its
// runs-table chunk prints. After changing a case or the lesson's code, regenerate it with
// `make widget-fixtures`, which also rewrites the widget's data line.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/thinking-cost.js");
const spec = require("./thinking-cost.cases.json");
const expected = require("./thinking-cost.expected.json");

const source = fs.readFileSync(path.join(__dirname, "..", "..", "paths", "ai-engineering", "widgets", "thinking-cost.js"), "utf8");
const state = (c) => ({ model: c.model, input: c.input, think: c.think, answer: c.answer, volume: c.volume });

test("the widget's data is the lesson's prices and recorded runs", () => {
  assert.deepEqual(W.DATA, { prices: expected.prices, runs: expected.runs });
});

test("every case names a model the widget offers", () => {
  spec.cases.forEach((c) => assert.ok(W.DATA.prices[c.model], c.model));
});

spec.cases.forEach((c, i) => {
  test(`${c.model}: ${c.input} in, ${c.think} thinking, ${c.answer} answer, ${c.volume} requests`, () => {
    const want = expected.results[i];
    assert.equal(want.code, c.code);
    assert.equal(W.code(state(c)).join("\n"), c.code, "the code it shows");
    assert.deepEqual(W.printed(state(c)), { prints: want.prints, error: want.error }, "what it prints");
  });
});

test("the cases cover a ZeroDivisionError and a call that's all thinking", () => {
  assert.ok(expected.results.some((r) => r.error === "ZeroDivisionError: float division by zero"));
  assert.ok(expected.results.some((r) => r.prints.length && r.prints[0].includes("100% of it thinking")));
});

test("call_cost() gives Python's numbers for every recorded call", () => {
  for (const [run, rows] of Object.entries(W.DATA.runs)) {
    rows.forEach((r, i) => {
      const got = W.callCost("claude-haiku-5-5", r[1], r[2]);
      assert.equal(Math.round(got * 1e12) / 1e12, expected.costs[run][i], `run ${run} ${r[0]}`);
    });
  }
});

test("every preset prints what the lesson's runs table prints for it", () => {
  const lines = expected.table.filter((l) => !l.startsWith("run "));
  const presets = W.presets();
  assert.equal(lines.length, presets.length);
  presets.forEach((p, i) => {
    const s = { model: "claude-haiku-5-5", input: p.input, think: p.think, answer: p.output - p.think, volume: 1 };
    const [cost, share] = W.printed(s).prints[0].split(" a request, ");
    assert.ok(lines[i].includes(cost), `${p.run} ${p.setting}: ${cost}`);
    assert.ok(lines[i].includes(share.replace(" of it thinking", " thinking")), `${p.run} ${p.setting}: ${share}`);
  });
});

test("the script's printed cost matches call_cost() for all ten recorded calls", () => {
  W.presets().forEach((p) => {
    assert.equal(W.pyFixed(W.callCost("claude-haiku-5-5", p.input, p.output), 6), W.PRINTED[p.run][p.index]);
    const s = { model: "claude-haiku-5-5", input: p.input, think: p.think, answer: p.output - p.think, volume: 1 };
    assert.match(W.recordedNote(s, p), /The calculator matches it\.$/);
  });
});

test("the note says when the numbers are a what-if", () => {
  const p = W.presets()[3];
  const s = { model: "claude-opus-5-5", input: p.input, think: p.think, answer: p.output - p.think, volume: 1 };
  assert.match(W.recordedNote(s, p), /what-if/);
  assert.match(W.recordedNote(Object.assign({}, s, { model: "claude-haiku-5-5", think: 1 }), p), /edited/);
});

test("the three parts of the bar add up to call_cost()", () => {
  W.presets().forEach((p) => {
    const c = W.parts("claude-opus-5-5", p.input, p.think, p.output - p.think);
    assert.ok(Math.abs(c.input + c.thinking + c.answer - W.callCost("claude-opus-5-5", p.input, p.output)) < 1e-15);
  });
});

test("pyFixed() and pyPercent() format as Python's f-strings do", () => {
  assert.equal(W.pyFixed(0.125, 2), "0.12");
  assert.equal(W.pyFixed(2.5, 0), "2");
  assert.equal(W.pyFixed(1234567.891, 2, true), "1,234,567.89");
  assert.equal(W.pyPercent(0.5), "50%");
  assert.equal(W.pyPercent(0.125), "12%");
  assert.equal(W.pyPercent(0.5622), "56%");
});

test("the live line restates the model and the costs", () => {
  assert.equal(W.live({ model: "claude-opus-5-5", input: 121, think: 302, answer: 211, volume: 100000 }),
    "Opus 5.5: $0.010744 a request, 56% of it thinking; $1,074.40 for 100,000 requests.");
  assert.match(W.live({ model: "claude-haiku-5-5", input: 0, think: 0, answer: 0, volume: 1 }), /costs nothing/);
});

test("the widget never draws its own random numbers", () => {
  assert.doesNotMatch(source, /Math\.random/);
});
