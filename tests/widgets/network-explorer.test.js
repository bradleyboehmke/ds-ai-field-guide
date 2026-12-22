// The network explorer (paths/ml/widgets/network-explorer.js) against the trained Keras model.
// The cases in network-explorer.cases.json are the sample test digits the widget offers and
// a few drawn-style digits (off-center, thick, small, nearly blank, empty). What Keras gives
// for each, the 128 hidden activations, the 10 probabilities and what the code strip prints,
// is in network-explorer.expected.json, from tests/widgets/network_reference.py, which also
// writes the rounded weights the widget runs on (paths/ml/widgets/network-explorer-weights.json).
// After changing the lesson's network or the widget's code lines, re-record both with
// the network_reference.py line of `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/network-explorer.js");
const net = require("../../paths/ml/widgets/network-explorer-weights.json");
const cases = require("./network-explorer.cases.json");
const expected = require("./network-explorer.expected.json");

// The widget's weights are rounded to 4 decimal places, so its sums drift from Keras's
// float32 ones: by up to about 0.0012 for a hidden unit and 0.0003 for a probability, on
// these cases. The tolerances allow for that and little more.
const HIDDEN_TOL = 0.003;
const PROB_TOL = 0.0005;

function pixelsOf(c) {
  return c.kind === "sample" ? net.samples.find((s) => s.index === c.index).pixels : c.pixels;
}

cases.forEach((c, i) => {
  const name = c.kind === "sample" ? `test image ${c.index}` : `drawn: ${c.name}`;
  const out = w.forward(net, pixelsOf(c));

  test(`${name}: the 128 hidden activations match Keras`, () => {
    assert.equal(out.hidden.length, 128);
    out.hidden.forEach((v, j) => {
      assert.ok(Math.abs(v - expected[i].hidden[j]) <= HIDDEN_TOL,
        `unit ${j}: widget ${v}, Keras ${expected[i].hidden[j]}`);
    });
  });

  test(`${name}: the 10 probabilities match Keras`, () => {
    assert.equal(out.probs.length, 10);
    out.probs.forEach((p, d) => {
      assert.ok(Math.abs(p - expected[i].probs[d]) <= PROB_TOL,
        `digit ${d}: widget ${p}, Keras ${expected[i].probs[d]}`);
    });
  });

  test(`${name}: the predicted digit matches Keras`, () => {
    assert.equal(out.predicted, expected[i].predicted);
  });

  test(`${name}: the code strip prints what Python prints`, () => {
    assert.deepEqual(w.codeLines(c.kind === "sample" ? c.index : null), expected[i].code);
    assert.deepEqual(w.printed(out), expected[i].printed);
  });
});

test("every sample digit the widget offers is a case", () => {
  const sampled = cases.filter((c) => c.kind === "sample").map((c) => c.index);
  assert.deepEqual(sampled, net.samples.map((s) => s.index));
});

test("the samples are MNIST test images, with their labels", () => {
  net.samples.forEach((s, k) => {
    assert.equal(s.pixels.length, 784);
    assert.equal(s.label, expected.find((e, i) => cases[i].index === s.index).label);
  });
});

test("the weights have the lesson network's shapes: 101,770 in all", () => {
  assert.equal(net.W1.length, 784 * 128);
  assert.equal(net.b1.length, 128);
  assert.equal(net.W2.length, 128 * 10);
  assert.equal(net.b2.length, 10);
  assert.equal(net.W1.length + net.b1.length + net.W2.length + net.b2.length, 101770);
});

test("an empty grid still gives 10 probabilities that add to 1", () => {
  const out = w.forward(net, new Array(784).fill(0));
  assert.ok(Math.abs(out.probs.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test("pyRound rounds half to even, as Python's round() does", () => {
  assert.equal(w.pyRound(0.9985, 3), "0.998");
  assert.equal(w.pyRound(1, 3), "1.0");
  assert.equal(w.pyRound(0.5, 3), "0.5");
});

// The lesson says "A tricky 6" is a real test digit the network reads as a 4, and the widget
// labels its last sample that way. If re-recorded weights stop misreading it, the lesson
// and the widget's button would both be wrong, so fail here rather than on the page.
test("the last sample is test image 3520, a 6 the shipped weights read as a 4", () => {
  const last = net.samples[net.samples.length - 1];
  assert.equal(last.index, 3520);
  assert.equal(last.label, 6);
  const probs = w.forward(net, last.pixels).probs;
  assert.equal(probs.indexOf(Math.max(...probs)), 4);
});
