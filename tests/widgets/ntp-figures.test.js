// The Next-token prediction lesson's illustrations (paths/ai-engineering/images/ntp-*.svg)
// against a real GPT-2 run. ntp-figures.cases.json lists the prompts; tests/widgets/
// ntp_reference.py runs the lesson's greedy loop on them and records each step's top
// tokens and probabilities in ntp-figures.expected.json (`make widget-fixtures`, in the
// ai-engineering environment with the local-models group, which pins torch and
// transformers). Every token chip and percentage a figure shows must be what GPT-2 gave,
// in order, with spaces drawn as ␣.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const expected = require("./ntp-figures.expected.json");

const IMAGES = path.join(__dirname, "..", "..", "paths", "ai-engineering", "images");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const show = (p) => p.replace(/ /g, "␣");
const pct = (p) => `${(100 * p).toFixed(1)}%`;
const read = (name) => fs.readFileSync(path.join(IMAGES, name), "utf8");

// The text on each chip of a class, in document order.
function chips(svg, cls) {
  const re = new RegExp(`<rect class="${cls}"[^>]*/><text[^>]*>([^<]*)</text>`, "g");
  return [...svg.matchAll(re)].map((m) => unescape(m[1]));
}
const pcts = (svg) => [...svg.matchAll(/<text class="pct"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const count = (svg, cls) => (svg.match(new RegExp(`<rect class="${cls}"`, "g")) || []).length;

const run = expected.runs.revenue;
const chosen = run.steps.map((s) => s[0]);

test("the fixture is GPT-2's 50,257-token vocabulary, and the loop writes the lesson's text", () => {
  assert.equal(expected.model, "gpt2");
  assert.equal(expected.vocab_size, 50257);
  assert.equal(run.result, "The quarterly revenue increased by $1.3 billion to $1");
  assert.equal(expected.runs["q1-q2"].result.slice(-4), "$1.3");
});

test("ntp-distribution.svg: the top 5 tokens and their probabilities", () => {
  const svg = read("ntp-distribution.svg");
  const top = run.steps[0];
  assert.deepEqual(chips(svg, "token"), top.map((t) => show(t.piece)));
  assert.deepEqual(pcts(svg), top.map((t) => pct(t.p)));
  const rest = 1 - top.reduce((a, t) => a + t.p, 0);
  assert.match(svg, new RegExp(`The other ${(expected.vocab_size - 5).toLocaleString("en-US")} tokens share the rest, about ${Math.round(100 * rest)}%`));
});

test("ntp-eight-passes.svg: the eight chosen tokens, in order", () => {
  const svg = read("ntp-eight-passes.svg");
  assert.deepEqual(chips(svg, "token"), chosen.map((t) => show(t.piece)));
  assert.match(svg, new RegExp(`Result: ${run.result.replace(/\$/g, "\\$").replace(/\./g, "\\.")}<`));
});

test("ntp-winner-runner-up.svg: each step's winner and runner-up, and the step 4 gap", () => {
  const svg = read("ntp-winner-runner-up.svg");
  assert.deepEqual(chips(svg, "token"), chosen.map((t) => show(t.piece)));
  assert.deepEqual(chips(svg, "runner"), run.steps.map((s) => show(s[1].piece)));
  assert.deepEqual(pcts(svg), run.steps.flatMap((s) => [pct(s[0].p), pct(s[1].p)]));
  const gap = 100 * (run.steps[3][0].p - run.steps[3][1].p);
  assert.match(svg, new RegExp(`3 beat 4 by ${gap.toFixed(1)} points`));
});

test("ntp-prefill-decode.svg: prefill reads the prompt's tokens, then each pass reads one more", () => {
  const svg = read("ntp-prefill-decode.svg");
  const prompt = run.prompt_pieces.map(show);
  assert.deepEqual(chips(svg, "read"), [...prompt, ...chosen.slice(0, 4).map((t) => show(t.piece))]);
  assert.deepEqual(chips(svg, "token"), chosen.slice(0, 5).map((t) => show(t.piece)));
  // Passes 2 to 5 reuse 5, 6, 7 and 8 earlier tokens from the cache.
  assert.equal(count(svg, "cached"), 5 + 6 + 7 + 8);
});
