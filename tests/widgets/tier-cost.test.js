// The tier-cost calculator (paths/ai-engineering/widgets/tier-cost.js) against the Model tiers
// lesson's own code. tier-cost.cases.json lists configs and the Python the widget shows for each;
// tests/widgets/tier_reference.py runs that Python with PRICES, call_cost(), RUN and per_correct()
// read from the lesson, and records what it prints in tier-cost.expected.json, along with the
// lesson's prices, its recorded run and what its `cheapest` chunk prints. After changing a case or
// the lesson's code, regenerate it with `make widget-fixtures`, then rewrite the widget's data
// line with `python3 scripts/build_widget_data.py tier-cost`.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/tier-cost.js");
const spec = require("./tier-cost.cases.json");
const expected = require("./tier-cost.expected.json");

const source = fs.readFileSync(path.join(__dirname, "..", "..", "paths", "ai-engineering", "widgets", "tier-cost.js"), "utf8");
const cellOf = (c) => W.DATA.run[c.task].cells.findIndex((x) => x[0] === c.model);
const state = (c) => ({ model: c.model, input: c.input, out: c.out, passes: c.passes, volume: c.volume });

test("the widget's data is the lesson's prices and recorded run", () => {
  assert.deepEqual(W.DATA, { prices: expected.prices, run: expected.run });
});

test("every case names a task and model the widget offers", () => {
  spec.cases.forEach((c) => assert.ok(cellOf(c) >= 0, `${c.task} ${c.model}`));
});

spec.cases.forEach((c, i) => {
  test(`${c.task}, ${c.model}: ${c.input} in, ${c.out} out, ${c.passes} of 3, ${c.volume}`, () => {
    const want = expected.results[i];
    assert.equal(want.code, c.code);
    assert.equal(W.code(state(c)).join("\n"), c.code, "the code it shows");
    assert.deepEqual(W.printed(state(c)), want.prints, "what it prints");
    assert.equal(want.error, null);
  });
});

test("call_cost() gives Python's numbers for every recorded cell", () => {
  for (const [task, r] of Object.entries(W.DATA.run)) {
    r.cells.forEach((cell, i) => {
      const got = W.callCost(cell[0], r.inputTokens, cell[3]);
      assert.equal(Math.round(got * 1e12) / 1e12, expected.costs[task][i], `${task} ${cell[0]} ${cell[1]}`);
    });
  }
});

test("the highlighted row is the one the lesson's cheapest loop prints", () => {
  const tasks = Object.keys(W.DATA.run);
  assert.equal(expected.cheapest.length, tasks.length);
  tasks.forEach((task, t) => {
    const r = W.DATA.run[task];
    const best = r.cells[W.cheapest(r.cells.map((c) => ({ model: c[0], input: r.inputTokens, out: c[3], passes: c[2] })))];
    const [name, model, effort, price] = expected.cheapest[t].trim().split(/\s+/);
    assert.deepEqual([task, best[0], best[1]], [name, model, effort]);
    const s = { model: best[0], input: r.inputTokens, out: best[3], passes: best[2], volume: 1 };
    assert.equal("$" + W.pyFixed(W.perCorrect(W.callCost(s.model, s.input, s.out), s.passes), 5), price);
  });
});

test("the script's printed costs match call_cost() in 18 of 20 cells, the rest by $0.00001", () => {
  let same = 0;
  for (const [task, r] of Object.entries(W.DATA.run)) {
    r.cells.forEach((cell, i) => {
      const mine = W.pyFixed(W.callCost(cell[0], r.inputTokens, cell[3]), 5), printed = W.PRINTED[task][i];
      if (mine === printed) same += 1;
      else assert.ok(Math.abs(Number(mine) - Number(printed)) < 0.0000101, `${task} ${i}: ${mine} vs ${printed}`);
    });
  }
  assert.equal(same, 18);
});

test("pyFixed() formats as Python's f-strings do, ties to even and inf included", () => {
  assert.equal(W.pyFixed(0.125, 2), "0.12");
  assert.equal(W.pyFixed(0.375, 2), "0.38");
  assert.equal(W.pyFixed(2.5, 0), "2");
  assert.equal(W.pyFixed(1234567.891, 2, true), "1,234,567.89");
  assert.equal(W.pyFixed(Infinity, 5), "inf");
  assert.equal(W.pyFixed(Infinity, 2, true), "inf");
});

test("the live line names the config, its costs and the cheapest row", () => {
  const r = W.DATA.run.orders;
  const rows = r.cells.map((c) => ({ model: c[0], effort: c[1], input: r.inputTokens, out: c[3], passes: c[2], volume: 100000 }));
  assert.equal(W.live(rows, 1),
    "Haiku 5.5, high effort: $0.00121 a call, 1 of 3 passed, $0.00364 a correct answer. Cheapest per correct answer on this task: Haiku 5.5, low effort.");
  const s = W.DATA.run.schedule;
  const never = s.cells.map((c) => ({ model: c[0], effort: c[1], input: s.inputTokens, out: c[3], passes: c[2], volume: 100000 }));
  assert.match(W.live(never, 0), /0 of 3 passed, so no correct answer to buy\./);
});

test("the widget never draws its own random numbers", () => {
  assert.doesNotMatch(source, /Math\.random/);
});
