// The BPE Explainer (paths/ai-engineering/widgets/bpe-explainer.js) against the Tokens
// lesson's own Python. bpe-explainer.cases.json names the corpus, how many merges to
// step through and the words to encode. tests/widgets/bpe_reference.py runs the lesson's
// merge(), learn_merges() and encode() on them and records, for every number of merges,
// the merges and their counts, the corpus's pieces, the pair counts in
// Counter.most_common() order, and what the code strips print, in
// bpe-explainer.expected.json. After changing a case, regenerate it with
// `make widget-fixtures`.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/bpe-explainer.js");
const cases = require("./bpe-explainer.cases.json");
const expected = require("./bpe-explainer.expected.json");

const ROOT = path.join(__dirname, "..", "..");

test("the Explainer runs on the cases' corpus, words and number of merges", () => {
  assert.equal(W.CORPUS, cases.corpus);
  assert.deepEqual(W.WORDS, expected.words);
  assert.deepEqual(W.ENCODE_WORDS, cases.encode);
  assert.equal(W.MAX, cases.max_merges);
  // The last step leaves no pair, so there is nothing more to merge.
  assert.deepEqual(expected.steps[W.MAX].pairs, []);
});

test("each merge, its count and the corpus's pieces match learn_merges()", () => {
  for (const s of expected.steps) {
    const r = W.learnMerges(s.k);
    assert.deepEqual(r.merges, s.merges, `merges after ${s.k}`);
    assert.deepEqual(r.counts, s.counts, `counts after ${s.k}`);
    assert.deepEqual(r.pieces, s.pieces, `pieces after ${s.k}`);
  }
});

test("pair counts come in Counter.most_common() order, ties in order of first appearance", () => {
  for (const s of expected.steps) assert.deepEqual(W.learnMerges(s.k).pairs, s.pairs, `pairs after ${s.k}`);
});

test("encode() splits new words as the lesson's encode() does", () => {
  for (const s of expected.steps) {
    const merges = W.learnMerges(s.k).merges;
    for (const word of cases.encode) {
      assert.deepEqual([W.pyRepr(W.encode(word, merges))], s.printed[word], `${word} after ${s.k}`);
    }
  }
});

test("the code strip is real Python and shows what it prints", () => {
  for (const s of expected.steps) {
    assert.deepEqual(W.code({ k: s.k, word: null }), [`merges = learn_merges(words, ${s.k})`, "print(merges)"]);
    assert.deepEqual(W.printed({ k: s.k, word: null }), s.printed.merges);
    for (const word of cases.encode) {
      assert.deepEqual(W.code({ k: s.k, word }), [`merges = learn_merges(words, ${s.k})`, `print(encode('${word}', merges))`]);
      assert.deepEqual(W.printed({ k: s.k, word }), s.printed[word]);
    }
  }
});

test("the live line restates the merges, the next pair and the encoded word", () => {
  assert.equal(W.live({ k: 0, word: null }), "Start: every word is single characters. Next: a + t, seen 6 times.");
  assert.equal(W.live({ k: 4, word: "math" }),
    "After 4 merges, the vocabulary adds at, th, the, cat. Next: s + at, seen once. math encodes as m | at | h.");
  assert.equal(W.live({ k: 9, word: "chat" }).endsWith("No pairs are left. chat encodes as c | hat."), true);
});

test("the Explainer makes no random numbers", () => {
  const src = fs.readFileSync(path.join(ROOT, "paths/ai-engineering/widgets/bpe-explainer.js"), "utf8");
  assert.doesNotMatch(src, /Math\.random|crypto\./);
});

test("the reference runs the lesson's own BPE code, word for word", () => {
  // bpe_reference.py marks the lesson's code; the lesson must contain it unchanged.
  const ref = fs.readFileSync(path.join(__dirname, "bpe_reference.py"), "utf8");
  const code = ref.split("# ---- the lesson's code ----\n")[1].split("# ---- end of the lesson's code ----")[0];
  const lesson = fs.readFileSync(path.join(ROOT, "paths/ai-engineering/tokens.qmd"), "utf8");
  const normalize = (t) => t.replace(/\n{2,}/g, "\n").trim();
  assert.ok(normalize(lesson).includes(normalize(code)), "tokens.qmd's BPE cell differs from bpe_reference.py");
});
