// The Sampling lesson's illustrations (paths/ai-engineering/images/sampling-*.svg) against
// SmolLM2-360M-Instruct's real first-token distribution for the capital-of-Australia prompt,
// recorded by tests/widgets/sampling_reference.py in sampler-explainer.expected.json
// (`make widget-fixtures`). Every token chip, percentage and kept count a figure shows must
// be what the lesson's softmax and next_distribution() give, row by row.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const expected = require("./sampler-explainer.expected.json");

const IMAGES = path.join(__dirname, "..", "..", "paths", "ai-engineering", "images");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const pct = (p) => `${(100 * p).toFixed(1)}%`;
const read = (name) => fs.readFileSync(path.join(IMAGES, name), "utf8");
const chips = (svg) => [...svg.matchAll(/<rect class="token"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)].map((m) => unescape(m[1]));
const pcts = (svg) => [...svg.matchAll(/<text class="pct"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const sum = (a) => a.reduce((x, y) => x + y, 0);

const r = expected.prompts.peaked;
const other = expected.vocab_size - 40;

test("both figures show the top six first tokens, in the model's order", () => {
  assert.deepEqual(r.pieces.slice(0, 6), ["S", "Can", "The", "B", "C", "To"]);
  for (const f of ["sampling-temperature.svg", "sampling-top-p.svg"]) assert.deepEqual(chips(read(f)), r.pieces.slice(0, 6));
  // The arrows: where greedy goes from each.
  assert.equal(r.gloss[0], "Sydney");
  assert.match(r.gloss[1], /^Can you please provide the city name\?$/);
  assert.match(r.gloss[2], /Canberra/);
  assert.ok(r.gloss.slice(0, 6).filter((g) => /Canberra/.test(g)).length === 1);
});

test("sampling-temperature.svg: each row at T = 0.5, 1 and 1.5", () => {
  const svg = read("sampling-temperature.svg");
  const ts = ["0.5", "1.0", "1.5"];
  const rows = [...r.pieces.slice(0, 6).map((_, i) => ts.map((t) => r.probs[t][i])),
    ts.map((t) => sum(r.probs[t].slice(6, 40))), ts.map((t) => r.rest[t])];
  assert.deepEqual(pcts(svg), rows.flat().map(pct));
  assert.match(svg, new RegExp(`Other ${other.toLocaleString("en-US")}<`));
});

test("sampling-top-p.svg: top-p 0.9 at T = 1 keeps the recorded count and rescales by its mass", () => {
  const svg = read("sampling-top-p.svg");
  const { kept, mass } = r.nucleus["1.0|0.9"];
  const p = r.probs["1.0"];
  const before = [...p.slice(0, 6), sum(p.slice(6, kept)), sum(p.slice(kept, 40)), r.rest["1.0"]];
  const after = [...p.slice(0, 6), sum(p.slice(6, kept))].map((x) => x / mass);
  const shown = [];
  before.forEach((b, i) => { shown.push(pct(b)); if (i < after.length) shown.push(pct(after[i])); });
  assert.deepEqual(pcts(svg), shown);
  assert.equal((svg.match(/<text class="cut"/g) || []).length, 2);
  assert.match(svg, new RegExp(`Ranks 7–${kept}<`));
  assert.match(svg, new RegExp(`Ranks ${kept + 1}–40<`));
  assert.match(svg, new RegExp(`The top ${kept} tokens hold ${pct(mass)}`));
  assert.match(svg, new RegExp(`the ${(100 * (1 - mass)).toFixed(1)}% below the line is cut`));
});
