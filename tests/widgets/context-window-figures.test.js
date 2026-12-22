// The Context window lesson's illustrations (paths/ai-engineering/images/context-window-*.svg).
// Neither carries model data, so this checks what a reader would notice instead: the colours
// stay in the illustration palette (no `int` blue), each figure's alt text is the lesson's
// fig-alt, and the lost-in-the-middle sketch shows a shape, with no numbers to misread as data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const AI = path.join(__dirname, "..", "..", "paths", "ai-engineering");
const qmd = fs.readFileSync(path.join(AI, "context-window.qmd"), "utf8");
const read = (name) => fs.readFileSync(path.join(AI, "images", name), "utf8");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const PALETTE = new Set(["#e8590c", "#198754", "#d6336c", "#868e96", "#fff"]);
const FIGURES = ["context-window-anatomy.svg", "context-window-lost-in-middle.svg"];

for (const name of FIGURES) {
  test(`${name}: palette colours only, a title, and the lesson's alt text`, () => {
    const svg = read(name);
    const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]+)"/gi)].map((m) => m[1].toLowerCase());
    assert.ok(colours.length > 0);
    colours.forEach((c) => assert.ok(PALETTE.has(c), `${c} is outside the palette`));
    assert.match(svg, /<title>[^<]+<\/title>/);
    const alt = unescape(svg.match(/aria-label="([^"]*)"/)[1]);
    assert.ok(qmd.includes(`![](images/${name}){fig-alt="${alt}"}`), "fig-alt in the lesson matches the SVG");
  });
}

test("the anatomy figure: four input parts, three output parts, output up to max_tokens", () => {
  const texts = [...read("context-window-anatomy.svg").matchAll(/<text[^>]*fill="#fff"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(texts, ["System", "prompt", "Tool", "definitions", "Messages", "so far", "Tool results,",
    "documents,", "images", "Thinking", "Reply", "Tool", "calls"]);
  assert.match(read("context-window-anatomy.svg"), /up to max_tokens/);
});

test("the lost-in-the-middle sketch has no numbers but its source's era", () => {
  const texts = [...read("context-window-lost-in-middle.svg").matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(" ");
  assert.deepEqual(texts.match(/\d+/g), ["2023"]);
  assert.match(texts, /not their numbers/);
});
