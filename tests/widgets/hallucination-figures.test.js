// The Hallucination lesson's illustrations (paths/ai-engineering/images/hallucination-*.svg): the
// colours stay in the illustration palette, each figure's alt text is the lesson's fig-alt, and the
// runs figure's counts and bar widths are the labels in data/hallucination_runs.csv, as
// guess_reference.py counted them for guess-cost.expected.json.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/guess-cost.js");
const expected = require("./guess-cost.expected.json");

const AI = path.join(__dirname, "..", "..", "paths", "ai-engineering");
const qmd = fs.readFileSync(path.join(AI, "hallucination.qmd"), "utf8");
const read = (name) => fs.readFileSync(path.join(AI, "images", `hallucination-${name}.svg`), "utf8");
const PALETTE = new Set(["#e8590c", "#198754", "#d6336c", "#868e96", "#fff"]);

for (const name of ["kinds", "two-birthdays", "runs", "cutoff", "threshold"]) {
  test(`${name}: palette colours only, a title, and the lesson's alt text`, () => {
    const svg = read(name);
    const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/gi)].map((m) => m[1].toLowerCase());
    assert.ok(colours.length > 0);
    colours.forEach((c) => assert.ok(PALETTE.has(c), `${c} is outside the palette`));
    const alt = svg.match(/aria-label="([^"]*)"/)[1];
    assert.equal(svg.match(/<title>([^<]+)<\/title>/)[1], alt, "title matches the label");
    assert.ok(qmd.includes(`![](images/hallucination-${name}.svg){fig-alt="${alt.replace(/&#x27;/g, "'")}"}`));
  });
}

test("the runs figure's counts and bar widths come from the labelled replies", () => {
  const svg = read("runs"), alt = svg.match(/aria-label="([^"]*)"/)[1];
  for (const r of expected.runs) {
    const [model, instruction] = r.name.split(", ");
    assert.ok(alt.includes(`${model} with ${instruction}: ${r.right} correct, ${r.wrong} wrong, ${W.N - r.right - r.wrong} abstained`), r.name);
  }
  const bars = [...svg.matchAll(/width="(\d+)"[^>]*class="(\w+)"\/>\n<text[^>]*>(\d+)</g)];
  assert.equal(bars.length, 14);   // five runs, three outcomes, and one of them has no wrong answers
  bars.forEach((m) => assert.equal(Number(m[1]) + 2, 18 * Number(m[3])));
});

test("the threshold figure's percentages are break_even()", () => {
  const svg = read("threshold");
  [1, 3, 9].forEach((c) => assert.ok(svg.includes(`>above ${Math.round(W.breakEven(c) * 100)}%<`), `cost ${c}`));
});
