// The sampler Explainer (paths/ai-engineering/widgets/sampler-explainer.js) against the
// Sampling lesson's own Python on SmolLM2-360M-Instruct. sampler-explainer.cases.json names
// the model, the two prompts, the temperature and top-p grids and the code-strip cases.
// tests/widgets/sampling_reference.py runs the lesson's next_distribution() and draw() on
// them and records the top 40 tokens, the probabilities, the kept counts, every seeded
// draw and what the code strip prints, in sampler-explainer.expected.json. After changing
// a case, regenerate it with `make widget-fixtures`, which also rewrites the Explainer's
// DATA line from it.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/sampler-explainer.js");
const cases = require("./sampler-explainer.cases.json");
const expected = require("./sampler-explainer.expected.json");

const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "paths", "ai-engineering", "widgets", "sampler-explainer.js"), "utf8");
const names = Object.keys(expected.prompts);

test("the Explainer's data is the fixture's: model, prompts, grids, tokens and draws", () => {
  assert.equal(expected.model, cases.model);
  assert.equal(W.DATA.vocab, expected.vocab_size);
  assert.equal(W.DATA.vocab, 49152);
  assert.deepEqual(W.DATA.temperatures, cases.temperatures);
  assert.deepEqual(W.DATA.topPs, cases.top_ps);
  for (const name of names) {
    const d = W.DATA.prompts[name], r = expected.prompts[name];
    assert.equal(d.prompt, cases.prompts.find((p) => p.name === name).prompt);
    assert.deepEqual(d.pieces, r.pieces);
    assert.deepEqual(d.logits, r.logits);
    assert.deepEqual(d.gloss, r.gloss);
    cases.temperatures.forEach((t, ti) => cases.top_ps.forEach((p, pi) => {
      const c = r.nucleus[`${t === 0 ? 0 : t.toFixed(1)}|${p === 1 ? "1.0" : p}`];
      const [kept, mass, draws] = d.nucleus[ti][pi];
      assert.equal(kept, c.kept, `${name} T=${t} p=${p}`);
      assert.ok(Math.abs(mass - c.mass) < 1e-8);
      assert.deepEqual(draws, c.draws);
    }));
  }
});

test("the browser makes no random numbers", () => {
  assert.doesNotMatch(SRC, /Math\.random|crypto\.getRandom/);
});

test("temperature: the top 40 probabilities match torch.softmax(logits / T)", () => {
  for (const name of names) {
    const r = expected.prompts[name];
    for (const t of cases.temperatures.filter((t) => t > 0)) {
      const key = t.toFixed(1);
      const sh = W.shaped(name, t);
      assert.ok(Math.abs(sh.rest - r.rest[key]) < 1e-8);
      sh.p.forEach((p, i) => assert.ok(Math.abs(p - r.probs[key][i]) < 1e-6, `${name} T=${t} rank ${i + 1}: ${p} vs ${r.probs[key][i]}`));
    }
    // Greedy puts everything on the top token.
    assert.deepEqual(W.shaped(name, 0).p.slice(0, 3), [1, 0, 0]);
  }
});

test("temperature never changes the order", () => {
  for (const name of names)
    for (const t of cases.temperatures.filter((t) => t > 0)) {
      const p = W.shaped(name, t).p;
      for (let i = 1; i < p.length; i++) assert.ok(p[i] <= p[i - 1]);
    }
});

test("top-p: the at-least-p rule keeps the count next_distribution() keeps, wherever the nucleus ends inside the top 40", () => {
  let checked = 0;
  for (const name of names)
    cases.temperatures.filter((t) => t > 0).forEach((t) => cases.top_ps.filter((p) => p < 1).forEach((p) => {
      const kept = W.state(name, t, p).kept;
      if (kept >= 40) return;   // at 40, only the 41st token could say whether it ends there
      assert.equal(W.keptCount(W.shaped(name, t).p, p), kept, `${name} T=${t} p=${p}`);
      checked += 1;
    }));
  assert.ok(checked > 200);
});

test("the canvas: kept rows are rescaled to add up to 1, cut rows draw nothing", () => {
  for (const name of names)
    for (const t of cases.temperatures)
      for (const p of cases.top_ps) {
        const v = W.display({ prompt: name, t: t, topP: p });
        const total = v.rows.reduce((a, r) => a + r.after, 0);
        assert.ok(Math.abs(total - 1) < 1e-5, `${name} T=${t} p=${p}: ${total}`);
        v.rows.forEach((r) => { if (r.kept === 0) assert.equal(r.after, 0); });
        assert.equal(v.rows.reduce((a, r) => a + r.kept, 0), v.kept);
      }
});

test("the code strip is real Python and prints what the lesson's code prints", () => {
  for (const c of expected.printed) {
    const s = { prompt: c.prompt, t: c.temperature, topP: c.top_p, drawn: c.draw };
    assert.deepEqual(W.printed(s), c.printed, `${c.prompt} T=${c.temperature} p=${c.top_p}`);
    const lines = W.code(s);
    assert.equal(lines[0], `probs = next_distribution(${W.PROMPTS[c.prompt]}, temperature=${c.temperature === 0 ? "0" : c.temperature.toFixed(1)}, top_p=${c.top_p === 1 ? "1.0" : c.top_p})`);
    assert.equal(lines.length, c.draw ? 3 : 2);
  }
});

test("pyStr() quotes like Python's repr()", () => {
  assert.equal(W.pyStr("S"), "'S'");
  assert.equal(W.pyStr(" Canberra"), "' Canberra'");
  assert.equal(W.pyStr('"'), "'\"'");
  assert.equal(W.pyStr("'"), '"\'"');
  assert.equal(W.pyStr("a\nb"), "'a\\nb'");
});

test("the live line restates the state", () => {
  const s = { prompt: "peaked", t: 1, topP: 0.9, drawn: true };
  const kept = W.state("peaked", 1, 0.9).kept;
  const line = W.live(s);
  assert.match(line, new RegExp(`^Capital of Australia, temperature 1\\.0, top-p 0\\.9: ${kept} tokens you can draw, holding 90\\.0% of the probability before the rescale\\.`));
  assert.match(line, /Draws: /);
  assert.match(W.live({ prompt: "flat", t: 0, topP: 1, drawn: false }), /temperature 0 \(greedy\), top-p 1 \(off\): 1 token you can draw\. Top token Ch at 100\.0%\./);
});
