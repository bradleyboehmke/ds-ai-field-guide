// The Tokens lesson's illustrations (paths/ai-engineering/images/tokens-*.svg) against
// real tiktoken. token-figures.cases.json lists the texts each figure splits;
// tests/widgets/token_reference.py runs them through o200k_base and records the token
// IDs and each ID's piece in token-figures.expected.json (`make widget-fixtures`, in the
// ai-engineering environment, which pins tiktoken). Every orange token chip and green ID
// chip in a figure must show those pieces and IDs, in order, with spaces drawn as ␣.
// The BPE figure is checked against bpe_reference.py's merges.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const expected = require("./token-figures.expected.json");
const bpe = require("./bpe-explainer.expected.json");

const IMAGES = path.join(__dirname, "..", "..", "paths", "ai-engineering", "images");
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const show = (p) => p.replace(/ /g, "␣");

// The text on each chip of a class, in document order.
function chips(svg, cls) {
  const re = new RegExp(`<rect class="${cls}"[^>]*/><text[^>]*>([^<]*)</text>`, "g");
  return [...svg.matchAll(re)].map((m) => unescape(m[1]));
}
const read = (name) => fs.readFileSync(path.join(IMAGES, name), "utf8");

test("the fixture was recorded with o200k_base", () => {
  assert.equal(expected.encoding, "o200k_base");
});

for (const [figure, rows] of Object.entries(expected.figures)) {
  test(`${figure}: every token and token ID chip is what tiktoken gives`, () => {
    const svg = read(figure);
    if (figure === "tokens-small-changes.svg") {
      // One card per text: its own chips only.
      const cards = [...svg.matchAll(/<g class="card" data-text="([^"]*)">([\s\S]*?)<\/g>/g)];
      assert.deepEqual(cards.map((c) => unescape(c[1])), rows.map((r) => r.text));
      cards.forEach((c, i) => {
        assert.deepEqual(chips(c[2], "token"), rows[i].pieces.map(show), rows[i].text);
        assert.deepEqual(chips(c[2], "id"), rows[i].ids.map(String), rows[i].text);
        assert.match(c[2], new RegExp(`>${rows[i].ids.length} tokens?<`));
      });
      return;
    }
    assert.deepEqual(chips(svg, "token"), rows.flatMap((r) => r.pieces.map(show)));
    const ids = rows.flatMap((r) => r.ids.map(String));
    if (figure !== "tokens-three-ways.svg") assert.deepEqual(chips(svg, "id"), ids);
  });
}

test("tokens-bpe-merges.svg: each column shows the, cat and hat after its merges", () => {
  const svg = read("tokens-bpe-merges.svg");
  const words = ["the", "cat", "hat"];
  const at = (k) => words.flatMap((w) => bpe.steps[k].pieces[bpe.words.indexOf(w)]);
  // Columns after 0, 1, 3 and 4 merges.
  assert.deepEqual(chips(svg, "piece"), [0, 1, 3, 4].flatMap(at));
  assert.deepEqual(bpe.steps[4].merges, [["a", "t"], ["t", "h"], ["th", "e"], ["c", "at"]]);
  assert.deepEqual(bpe.steps[4].counts, [6, 4, 4, 2]);
});
