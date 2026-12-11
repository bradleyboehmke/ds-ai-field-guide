// The Base model and post-training lesson's illustrations (paths/ai-engineering/images/base-model-*.svg)
// and the numbers its prose quotes, against a real run of SmolLM2-360M and SmolLM2-360M-Instruct.
// base-model-figures.cases.json lists the runs; tests/widgets/base_model_reference.py runs the
// lesson's greedy loop on them and records every token written, the top 5 first tokens and the stop
// reason in base-model-figures.expected.json (`make widget-fixtures`, in the ai-engineering
// environment with the local-models group, which pins torch and transformers). Colours stay in the
// illustration palette (no `int` blue, no dark text that vanishes in dark mode), and each figure's
// alt text is the lesson's fig-alt.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const expected = require("./base-model-figures.expected.json");

const AI = path.join(__dirname, "..", "..", "paths", "ai-engineering");
const qmd = fs.readFileSync(path.join(AI, "base-model.qmd"), "utf8");
const read = (name) => fs.readFileSync(path.join(AI, "images", name), "utf8");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const show = (p) => p.replace(/\n/g, "↵").replace(/ /g, "␣");
const pct = (p) => `${(100 * p).toFixed(1)}%`;
const PALETTE = new Set(["#e8590c", "#198754", "#d6336c", "#868e96", "#fff"]);
const FIGURES = ["base-model-two-stages.svg", "base-model-stopping.svg"];

// The text on each chip of a class, in document order.
function chips(svg, cls) {
  const re = new RegExp(`<rect class="${cls}"[^>]*/><text[^>]*>([^<]*)</text>`, "g");
  return [...svg.matchAll(re)].map((m) => unescape(m[1]));
}

const { base, assistant } = expected.runs;
const fewShot = expected.runs["few-shot"];

for (const name of FIGURES) {
  test(`${name}: palette colours only, a title, and the lesson's alt text`, () => {
    const svg = read(name);
    const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/gi)].map((m) => m[1].toLowerCase());
    assert.ok(colours.length > 0);
    colours.forEach((c) => assert.ok(PALETTE.has(c), `${c} is outside the palette`));
    assert.ok(svg.match(/<title>[^<]+<\/title>/), "has a title");
    const alt = unescape(svg.match(/aria-label="([^"]*)"/)[1]);
    assert.ok(qmd.includes(`![](images/${name}){fig-alt="${alt}"}`), "fig-alt in the lesson matches the SVG");
  });
}

test("the fixture: two models with the same parameters, run as the lesson says", () => {
  assert.equal(expected.base, "HuggingFaceTB/SmolLM2-360M");
  assert.equal(expected.assistant, "HuggingFaceTB/SmolLM2-360M-Instruct");
  assert.equal(expected.parameters.base, expected.parameters.assistant);
  assert.equal(base.stopped_by, "max_tokens");
  assert.equal(assistant.stopped_by, "end token");
  assert.equal(assistant.output, "The capital of France is Paris.<|im_end|>");
});

test("base-model-stopping.svg: the base model's tokens, then the limit", () => {
  const svg = read("base-model-stopping.svg");
  // The orange chips are the base model's tokens, then the assistant's words (its end token is pink).
  const assistantWords = assistant.written.length - 1;
  const shown = chips(svg, "token").slice(0, -assistantWords);
  assert.deepEqual(shown, base.written.slice(0, shown.length).map(show));
  assert.ok(svg.includes(`… ${base.tokens - shown.length} more tokens`));
  assert.deepEqual(chips(svg, "limit"), [`stopped by max_tokens: ${base.tokens} of ${expected.max_tokens}`]);
  assert.deepEqual(chips(svg, "prompt"), [`prompt: ${base.prompt_tokens} tokens`, `chat template: ${assistant.prompt_tokens} tokens`]);
});

test("base-model-stopping.svg: the assistant's tokens, ending on its end token", () => {
  const svg = read("base-model-stopping.svg");
  const words = assistant.written.slice(0, -1).map(show);
  assert.deepEqual(chips(svg, "token").slice(-words.length), words);
  assert.deepEqual(chips(svg, "end"), ["<|im_end|>"]);
  assert.deepEqual(chips(svg, "stop"), [`stopped by its end token: ${assistant.tokens} tokens`]);
});

test("the lesson's prose quotes the recorded numbers", () => {
  const paris = base.top5.find((t) => t.piece === " Paris");
  assert.equal(base.top5.indexOf(paris), 3, "' Paris' is fourth");
  assert.ok(qmd.includes(`\`' Paris'\` sits fourth at ${pct(paris.p)}`));
  assert.equal(base.top5[0].piece, "\n");
  assert.ok(Math.abs(base.top5[0].p - 2 / 3) < 0.03, "a new line at about two in three");
  assert.ok(qmd.includes(`after ${assistant.tokens} tokens`));
  assert.ok(qmd.includes(`reads ${assistant.prompt_tokens} tokens where the base model read ${base.prompt_tokens}`));
  assert.ok(qmd.includes(`${expected.parameters.base.toLocaleString("en-US")} numbers`));
  assert.equal(fewShot.top5[0].piece, " Paris");
  assert.ok(qmd.includes(`top guess, at ${pct(fewShot.top5[0].p)}`));
  assert.equal(fewShot.stopped_by, "max_tokens");
  assert.ok(fewShot.output.includes("Germany"));
});
