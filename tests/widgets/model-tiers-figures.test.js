// The Model tiers lesson's illustrations (paths/ai-engineering/images/model-tiers-*.svg). This
// checks what a reader would notice: the colours stay in the illustration palette (no `int` blue,
// no dark text that vanishes in dark mode), each figure's alt text is the lesson's fig-alt, the
// dials grid has its three rungs and three efforts, and the cost-per-correct figure's numbers are
// the lesson's call_cost() and per_correct() on the recorded run.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/tier-cost.js");

const AI = path.join(__dirname, "..", "..", "paths", "ai-engineering");
const qmd = fs.readFileSync(path.join(AI, "model-tiers.qmd"), "utf8");
const read = (name) => fs.readFileSync(path.join(AI, "images", name), "utf8");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]);
const PALETTE = new Set(["#e8590c", "#198754", "#d6336c", "#868e96", "#fff"]);
const FIGURES = ["model-tiers-dials.svg", "model-tiers-cost-per-correct.svg"];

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

test("the dials grid: three rungs, three efforts, one highlighted cell", () => {
  const t = texts(read("model-tiers-dials.svg"));
  ["Smaller rung", "Middle rung", "Larger rung", "low effort", "medium", "high effort"].forEach((s) => assert.ok(t.includes(s), s));
  assert.equal(t.filter((s) => s === "pass · time · $").length, 8);
  assert.ok(t.includes("cheapest cell that"));
});

test("the cost-per-correct figure's numbers come from the recorded run", () => {
  const t = texts(read("model-tiers-cost-per-correct.svg"));
  const cell = (task, model, effort) => {
    const r = W.DATA.run[task], c = r.cells.find((x) => x[0] === model && x[1] === effort);
    const cost = W.callCost(model, r.inputTokens, c[3]);
    return { passes: c[2], call: "$" + W.pyFixed(cost, 5), correct: W.perCorrect(cost, c[2]) };
  };
  const shown = [cell("orders", "claude-haiku-5-5", "high"), cell("orders", "claude-opus-5-5", "low"),
                 cell("schedule", "claude-haiku-5-5", "low")];
  shown.forEach((c) => {
    assert.ok(t.includes(c.call + " a call"), c.call);
    assert.ok(t.includes(`${c.passes} of 3 passed`), `${c.passes} of 3`);
    assert.equal(t.filter((s) => s === "pass").length + t.filter((s) => s === "fail").length, 9);
  });
  assert.ok(t.includes("$" + W.pyFixed(shown[0].correct, 5)));
  assert.ok(t.includes("$" + W.pyFixed(shown[1].correct, 5)));
  assert.equal(shown[2].correct, Infinity);
  assert.ok(t.includes("never"));
  assert.deepEqual(t.filter((s) => s === "pass").length, shown.reduce((n, c) => n + c.passes, 0));
});
