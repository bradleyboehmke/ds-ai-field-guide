// The Reasoning models lesson's illustrations (paths/ai-engineering/images/reasoning-models-*.svg).
// This checks what a reader would notice: the colours stay in the illustration palette (no `int`
// blue, no dark text that vanishes in dark mode), each figure's alt text is the lesson's fig-alt,
// the request figure's token counts are the recorded call's and are drawn to scale, and the ladder
// has its three stages in order.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/thinking-cost.js");

const AI = path.join(__dirname, "..", "..", "paths", "ai-engineering");
const qmd = fs.readFileSync(path.join(AI, "reasoning-models.qmd"), "utf8");
const read = (name) => fs.readFileSync(path.join(AI, "images", name), "utf8");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]);
const PALETTE = new Set(["#e8590c", "#198754", "#d6336c", "#868e96", "#fff"]);
const FIGURES = ["reasoning-models-request.svg", "reasoning-models-ladder.svg"];

for (const name of FIGURES) {
  test(`${name}: palette colours only, a title, and the lesson's alt text`, () => {
    const svg = read(name);
    const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/gi)].map((m) => m[1].toLowerCase());
    assert.ok(colours.length > 0);
    colours.forEach((c) => assert.ok(PALETTE.has(c), `${c} is outside the palette`));
    const alt = unescape(svg.match(/aria-label="([^"]*)"/)[1]);
    assert.equal(unescape(svg.match(/<title>([^<]+)<\/title>/)[1]), alt, "title matches the label");
    assert.ok(qmd.includes(`![](images/${name}){fig-alt="${alt}"}`), "fig-alt in the lesson matches the SVG");
  });
}

test("the request figure is run A's high call, drawn to scale", () => {
  const svg = read("reasoning-models-request.svg"), t = texts(svg);
  const [setting, input, output, thinking] = W.DATA.runs.A[3];
  assert.equal(setting, "high");
  [`${input} tokens`, `${thinking} tokens`, `${output - thinking} tokens`].forEach((s) => assert.ok(t.includes(s), s));
  assert.ok(t.some((s) => s.includes(`output_tokens = ${output}`) && s.includes(`thinking_tokens = ${thinking}`)));
  const widths = ["#e8590c", "#d6336c", "#198754"].map((c) =>
    Number(svg.match(new RegExp(`<rect [^>]*width="([\\d.]+)"[^>]*fill="${c}"`))[1]));
  const counts = [input, thinking, output - thinking];
  widths.forEach((w, i) => assert.ok(Math.abs(w / widths[1] - counts[i] / counts[1]) < 0.02, `segment ${i}`));
});

test("the ladder: three stages, in order, each with what it gives", () => {
  const t = texts(read("reasoning-models-ladder.svg"));
  const order = ["Pre-training", "Post-training", "More post-training"].map((s) => t.indexOf(s));
  order.forEach((i) => assert.ok(i >= 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  ["Base model", "Assistant model", "Reasoning model"].forEach((s) => assert.ok(t.includes(s), s));
});
