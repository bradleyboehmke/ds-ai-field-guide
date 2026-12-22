// The Non-determinism lesson's figure (paths/ai-engineering/images/nondeterminism-split.svg)
// against the split recorded by tests/widgets/nondeterminism_reference.py in
// nondeterminism-figure.expected.json. The split only shows on an Apple GPU in bfloat16, so
// the fixture is that recording, not something CI can redo. Every chip and logit the figure
// shows must be what the recording says.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const r = require("./nondeterminism-figure.expected.json");

const svg = fs.readFileSync(
  path.join(__dirname, "..", "..", "paths", "ai-engineering", "images", "nondeterminism-split.svg"), "utf8");
const shown = (s) => s.replace(/ /g, "␣");
const chips = [...svg.matchAll(/<rect class="token"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const margins = [...svg.matchAll(/<text class="margin"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const num = (x) => String(x);

test("the recording is the mps bfloat16 run, and the two runs split", () => {
  assert.equal(r.environment.device, "mps");
  assert.equal(r.environment.dtype, "bfloat16");
  assert.ok(r.split, "the two runs matched: re-record on an Apple-silicon Mac");
});

test("the shared tokens are the seven before the split, the same in both runs", () => {
  const i = r.split.output_token - 1;
  assert.deepEqual(r.alone.pieces.slice(0, i), r.batched.pieces.slice(0, i));
  assert.deepEqual(chips.slice(0, 7), r.alone.pieces.slice(i - 7, i).map(shown));
  assert.match(svg, new RegExp(`OUTPUT TOKENS 1–${i}:`));
  assert.match(svg, new RegExp(`>TOKEN ${i + 1}<`));
});

test("each branch shows the token its run picked, and its top two logits", () => {
  const i = r.split.output_token - 1;
  const [a1, a2] = r.split.alone_top3;
  const [b1, b2] = r.split.batched_top3;
  assert.equal(chips[7], shown(r.alone.pieces[i]));
  assert.equal(chips[8], shown(r.batched.pieces[i]));
  assert.equal(a1[0], r.alone.pieces[i]);
  assert.equal(b1[0], r.batched.pieces[i]);
  assert.deepEqual(margins, [
    `${shown(a1[0])} ${num(a1[1])}, ${shown(a2[0])} ${num(a2[1])}: margin ${num(a1[1] - a2[1])}`,
    `${shown(b1[0])} ${num(b1[1])}, ${shown(b2[0])} ${num(b2[1])}: margin ${num(b1[1] - b2[1])}`,
  ]);
});

test("each branch's continuation is what that run went on to say", () => {
  const i = r.split.output_token - 1;
  assert.ok(r.alone.pieces.slice(i + 1).join("").startsWith(" measure the financial impact"));
  assert.ok(r.batched.pieces.slice(i + 1).join("").startsWith(". The dashboard should"));
});

// The four-steps figure (nondeterminism-four-steps.svg): its step 3 bars are the same token 23.
test("the four-steps figure's tie bars are the recorded top two at the split", () => {
  const steps = fs.readFileSync(
    path.join(__dirname, "..", "..", "paths", "ai-engineering", "images", "nondeterminism-four-steps.svg"), "utf8");
  const toks = [...steps.matchAll(/<text class="tok"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const scores = [...steps.matchAll(/<text class="score"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const top2 = [...r.split.alone_top3.slice(0, 2), ...r.split.batched_top3.slice(0, 2)];
  assert.deepEqual(toks, top2.map(([t]) => shown(t)));
  assert.deepEqual(scores, top2.map(([, v]) => num(v)));
  // Bars start at 20.5 and run 800 px per logit, so each width encodes its score.
  const widths = [...steps.matchAll(/<text class="tok"[^>]*>[^<]*<\/text><rect [^>]*width="(\d+)"/g)].map((m) => +m[1]);
  assert.deepEqual(widths, top2.map(([, v]) => (v - 20.5) * 800));
});
