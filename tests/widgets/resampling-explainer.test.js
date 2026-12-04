// The resampling Explainer (paths/wrangling/widgets/resampling-explainer.js)
// against real pandas, NumPy and seaborn. resampling-explainer.expected.json
// holds, for each income group in the bootstrap mode, the households and their
// spend as the lesson builds them, the rows group.sample(n, replace=True,
// random_state=k) picks for the first resamples and the means of the first
// 1,000, np.percentile's 2.5th and 97.5th percentiles of those means, the
// whisker sns.barplot draws with the recorded seed, and for a set of pile sizes
// the code strip's lines, what they print and the live text. Re-record it with
// `make widget-fixtures`, which also rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const rx = require("../../paths/wrangling/widgets/resampling-explainer.js");
const expected = require("./resampling-explainer.expected.json");

const close = (a, b, msg, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test("the Explainer offers what the fixtures cover", () => {
  assert.deepEqual(rx.MODES, ["bootstrap"]);
  assert.deepEqual(rx.GROUPS, expected.groups);
  assert.equal(rx.PICKS, expected.picks);
  assert.equal(rx.RESAMPLES, expected.resamples);
  assert.equal(rx.SEED, expected.seed);
});

for (const name of expected.groups) {
  const want = expected.data[name];

  test(`${name}: the data and resamples are what pandas recorded`, () => {
    const got = rx.DATA.groups[name];
    assert.deepEqual(got.households, want.households);
    assert.deepEqual(got.spend, want.spend);
    assert.equal(got.mean, want.mean);
    assert.deepEqual(got.picks, want.picks);
    assert.deepEqual(got.means, want.means);
    assert.equal(got.picks.length, expected.picks);
    assert.equal(got.means.length, expected.resamples);
    got.picks.forEach((p) => assert.equal(p.length, want.spend.length));
  });

  test(`${name}: each recorded resample's mean matches pandas`, () => {
    close(rx.mean(want.spend), want.mean, "group mean");
    for (let k = 0; k < expected.picks; k++) {
      const r = rx.resample(name, k);
      assert.deepEqual(r.picks, want.picks[k]);
      assert.deepEqual(r.spend, want.picks[k].map((i) => want.spend[i]));
      close(r.mean, want.means[k], `resample ${k}`);
    }
    assert.equal(rx.resample(name, expected.resamples - 1).mean, want.means[expected.resamples - 1]);
    assert.equal(rx.resample(name, expected.picks).picks, null);
    assert.throws(() => rx.resample(name, -1), RangeError);
    assert.throws(() => rx.resample(name, expected.resamples), RangeError);
  });

  test(`${name}: repeats are counted per household`, () => {
    for (let k = 0; k < expected.picks; k++) {
      const c = rx.counts(name, k);
      assert.equal(c.reduce((a, b) => a + b, 0), want.spend.length);
      want.picks[k].forEach((i) => assert.ok(c[i] > 0));
    }
    assert.ok(rx.counts(name, -1).every((v) => v === 0));
  });

  test(`${name}: the pile's middle 95% matches numpy.percentile`, () => {
    const w = rx.whisker(name);
    close(w[0], want.pile[0], "2.5th percentile");
    close(w[1], want.pile[1], "97.5th percentile");
  });

  test(`${name}: seaborn's whisker is the one seaborn drew`, () => {
    assert.deepEqual(rx.DATA.groups[name].seaborn, want.seaborn);
  });

  for (const s of want.states) {
    test(`${name}: code strip and live text with a pile of ${s.count}`, () => {
      assert.deepEqual(rx.code(name, s.count), s.code);
      assert.equal(rx.printed(rx.value(name, s.count)), s.printed);
      assert.equal(rx.live(name, s.count), s.live);
    });
  }
}

test("percentile interpolates between ranks as NumPy does", () => {
  assert.equal(rx.percentile([1, 2, 3, 4], 50), 2.5);
  assert.equal(rx.percentile([4, 1, 3, 2], 0), 1);
  assert.equal(rx.percentile([4, 1, 3, 2], 100), 4);
  close(rx.percentile([10, 20, 30, 40, 50], 2.5), 11, "2.5th of five");
});

test("rounding follows Python on exact ties", () => {
  assert.equal(rx.fixed(0.125, 2), "0.12");
  assert.equal(rx.fixed(0.375, 2), "0.38");
  assert.equal(rx.dollars(2.5), "$2");
  assert.equal(rx.dollars(3.5), "$4");
  assert.equal(rx.dollars(1733.508), "$1,734");
  assert.equal(rx.printed(3073.0), "3073.0");
  assert.equal(rx.printed(3073.6), "3073.6");
});
