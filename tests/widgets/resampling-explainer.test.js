// The resampling Explainer (paths/wrangling/widgets/resampling-explainer.js)
// against real pandas, NumPy and seaborn. resampling-explainer.expected.json
// holds, for each income group in the bootstrap mode: the households and their
// spend as the lesson builds them; the rows group.sample(n, replace=True,
// random_state=k) draws for k < 20 and the mean for k < 1,000; what
// print(round(mean, 2)) shows for each; numpy.percentile of the means at 2.5
// and 97.5; and the bar and whisker sns.barplot draws with seed=0. For a sample
// of pile sizes it holds the code strip's lines, what they print and the live
// text, for each lesson's name for the table: `households` in Advanced Data
// Visualization, `profiles` in Exploratory Data Analysis. For the balance mode
// it holds the eight homes' prices and, for each preset and edit, pandas' mean
// and median, the two middle rows, the distance below the mean, the code strip,
// what it prints and the live text. For the funnel mode it holds each recorded
// group's median and, for each group size and count, the code strip, what it
// prints and the live text. For the subset mode it holds Exploratory Data
// Analysis's 2,469 households (spend, shopper type, whether they have
// demographics); for random_state k < 20, the households
// households.sample(801, random_state=k) draws, their median spend and how many
// light shoppers they hold; the medians of all the households, of `profiles`
// (the actual 801) and of the households left out; and the code strip, what it
// prints and the live text for each draw and for the actual 801. Re-record it
// with `make widget-fixtures`, which also rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const rx = require("../../paths/wrangling/widgets/resampling-explainer.js");
const expected = require("./resampling-explainer.expected.json");

const boot = expected.bootstrap;
const close = (a, b, msg, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);

test("the Explainer's data is what pandas and seaborn recorded", () => {
  const b = rx.DATA.bootstrap;
  assert.deepEqual(b.groups, boot.groups);
  assert.deepEqual(b.tables, boot.tables);
  assert.equal(b.seed, boot.seed);
  assert.equal(b.nBoot, boot.n_boot);
  assert.equal(b.nPicks, boot.n_picks);
  for (const g of boot.groups) {
    const got = b.data[g], want = boot.data[g];
    assert.deepEqual(got.household_id, want.household_id);
    assert.deepEqual(got.spend, want.spend);
    assert.deepEqual(got.picks, want.picks);
    assert.deepEqual(got.means, want.means);
    assert.deepEqual(got.seaborn, want.seaborn);
    assert.equal(got.bar, want.bar);
    assert.equal(got.means.length, boot.n_boot);
    assert.equal(got.picks.length, boot.n_picks);
  }
  assert.equal(b.data["200-249K"].spend.length, 5);
  assert.equal(b.data["50-74K"].spend.length, 192);
});

for (const g of boot.groups) {
  const want = boot.data[g];

  test(`${g}: each recorded resample's rows give pandas' mean`, () => {
    for (let k = 0; k < boot.n_picks; k++) {
      const r = rx.resample(g, k);
      assert.deepEqual(r.rows, want.picks[k]);
      assert.equal(r.rows.length, want.spend.length);
      close(r.mean, want.means[k], `mean of resample ${k}`);
      // How many times each household was drawn, the stacks the page draws.
      const counts = r.counts;
      assert.equal(counts.length, want.spend.length);
      assert.equal(counts.reduce((a, b) => a + b, 0), want.spend.length);
      want.picks[k].forEach((i) => assert.ok(counts[i] > 0));
      assert.equal(r.picked, new Set(want.picks[k]).size);
    }
  });

  test(`${g}: the group's mean is seaborn's bar`, () => {
    close(rx.groupMean(g), want.bar, "bar");
  });

  test(`${g}: the pile's middle 95% is numpy.percentile of the 1,000 means`, () => {
    const [lo, hi] = rx.whisker(g);
    close(lo, want.percentiles[0], "2.5th percentile");
    close(hi, want.percentiles[1], "97.5th percentile");
  });

  test(`${g}: seaborn's whisker is the recorded run`, () => {
    assert.deepEqual(rx.seaborn(g), want.seaborn);
  });

  test(`${g}: round(mean, 2) prints as Python prints it, for all 1,000 means`, () => {
    want.means.forEach((m, k) => assert.equal(rx.printed(m), want.rounded[k], `k = ${k}`));
  });
}

for (const s of boot.states) {
  test(`${s.table}, ${s.group}, pile of ${s.count}: code strip and live text`, () => {
    assert.deepEqual(rx.code(s.group, s.count, s.table), s.code);
    assert.equal(rx.output(s.group, s.count), s.printed);
    assert.equal(rx.live(s.group, s.count), s.live);
  });
}

test("the code strip names households unless the markup names another table", () => {
  assert.deepEqual(rx.code("50-74K", 0), rx.code("50-74K", 0, "households"));
  assert.deepEqual(rx.code("50-74K", 0, "transactions"), rx.code("50-74K", 0, "households"));
  assert.equal(rx.code("50-74K", 0, "profiles")[0], "group = profiles[profiles['income'] == '50-74K']");
  assert.ok(boot.states.some((s) => s.table === "profiles"));
});

test("percentile() interpolates as numpy.percentile does", () => {
  // From NumPy: np.percentile([1, 2, 3, 4], [2.5, 97.5]) is [1.075, 3.925].
  close(rx.percentile([4, 1, 3, 2], 2.5), 1.075, "2.5th");
  close(rx.percentile([4, 1, 3, 2], 97.5), 3.925, "97.5th");
  assert.equal(rx.percentile([7], 50), 7);
});

test("fixed() matches Python's f'{v:.{d}f}', ties included", () => {
  // From Python: f"{0.125:.2f}" is '0.12', f"{2.5:.0f}" is '2', f"{3.5:.0f}" is '4'.
  assert.equal(rx.fixed(0.125, 2), "0.12");
  assert.equal(rx.fixed(0.375, 2), "0.38");
  assert.equal(rx.fixed(2.5, 0), "2");
  assert.equal(rx.fixed(3.5, 0), "4");
  assert.equal(rx.fixed(0.145, 2), "0.14");
});

test("printed() matches str(round(np.float64(v), 2))", () => {
  // From NumPy: round(np.float64(v), 2) for each, then str().
  assert.equal(rx.printed(3000.5), "3000.5");
  assert.equal(rx.printed(3000), "3000.0");
  assert.equal(rx.printed(1733.508), "1733.51");
  assert.equal(rx.printed(0.125), "0.12");
});

// ---------- balance ----------

const bal = expected.balance;
const balStates = [
  ...Object.entries(bal.preset_states).map(([name, s]) => [`preset ${name}`, s]),
  ...bal.edit_states.map((s, i) => [`edit ${i} (${JSON.stringify(bal.edits[i])})`, s]),
];

test("balance: the eight prices and the presets are the lesson's homes, as pandas recorded them", () => {
  const b = rx.DATA.balance;
  assert.deepEqual(b.price, bal.data.price);
  assert.deepEqual(b.neighborhood, bal.data.neighborhood);
  assert.deepEqual(Object.keys(b.presets), Object.keys(bal.presets));
  for (const [name, s] of Object.entries(bal.preset_states)) assert.deepEqual(b.presets[name], s.prices, name);
});

for (const [name, s] of balStates) {
  test(`balance, ${name}: mean, median and the two middle prices are pandas'`, () => {
    close(rx.balance.mean(s.prices), s.mean, "mean");
    close(rx.balance.median(s.prices), s.median, "median");
    assert.deepEqual(rx.balance.middle(s.prices), s.middle);
  });

  test(`balance, ${name}: the distances below the mean balance the ones above`, () => {
    const p = rx.balance.pull(s.prices);
    close(p.below, s.pull, "below", 1e-6);
    close(p.above, s.pull, "above", 1e-6);
  });

  test(`balance, ${name}: code strip, what it prints, and live text`, () => {
    assert.deepEqual(rx.balance.code(s.prices), s.code);
    assert.equal(rx.balance.output(s.prices), s.printed);
    assert.equal(rx.balance.live(s.prices), s.live);
  });
}

// ---------- funnel ----------

const fun = expected.funnel;

test("funnel: the medians are the ones pandas' ames.sample(n, random_state=k) gave", () => {
  const f = rx.DATA.funnel;
  assert.deepEqual(f.sizes, fun.sizes);
  assert.equal(f.nGroups, fun.n_groups);
  assert.equal(f.total, fun.data.total);
  assert.equal(f.market, fun.data.market);
  assert.deepEqual(f.medians, fun.data.medians);
  assert.deepEqual(f.neighborhoods, fun.data.neighborhoods);
  assert.deepEqual(f.highlight, fun.neighborhoods);
  for (const n of fun.sizes) assert.equal(f.medians[n].length, fun.n_groups);
  assert.deepEqual(f.neighborhoods.GrnHill.prices.length, 2);
});

for (const s of fun.states) {
  test(`funnel, n = ${s.n}, ${s.count} groups: code strip, what it prints, and live text`, () => {
    assert.deepEqual(rx.funnel.code(s.n, s.count), s.code);
    assert.equal(rx.funnel.output(s.n, s.count), s.printed);
    assert.equal(rx.funnel.live(s.n, s.count), s.live);
  });
}

test("funnel: the range of the medians drawn so far", () => {
  // From the fixture's live text for 100 groups of 2: $111,000 to $380,963.
  assert.deepEqual(rx.funnel.range(2, 100), [111000, 380963]);
  assert.deepEqual(rx.funnel.range(443, 100), [152000, 172500]);
  assert.equal(rx.funnel.range(2, 0), null);
});

test("the Explainer offers the modes it has", () => {
  assert.deepEqual(rx.MODES, ["bootstrap", "balance", "funnel", "subset"]);
});

// ---------- subset: who's missing ----------

const sub = expected.subset;
const sub$ = rx.subset;

test("subset: the Explainer's households are what pandas recorded", () => {
  const h = sub$.households();
  assert.deepEqual(h.spend, sub.households.spend);
  assert.deepEqual(h.type, sub.households.type);
  assert.deepEqual(h.has, sub.households.has);
  assert.equal(h.spend.length, 2469);
  assert.equal(h.has.filter(Boolean).length, sub.n);
  assert.deepEqual(sub$.TYPES, sub.types);
  assert.equal(sub$.N, sub.n);
  assert.equal(sub$.DRAWS, sub.n_draws);
});

test("subset: every recorded draw is the 801 households pandas sampled", () => {
  for (let k = 0; k < sub.n_draws; k++) {
    const m = sub$.members(k);
    assert.deepEqual(m, sub.draws[k].positions, `random_state=${k}`);
    assert.equal(m.length, sub.n);
  }
});

test("subset: the actual 801 are the households with demographics", () => {
  const m = sub$.members(null);
  assert.equal(m.length, sub.n);
  m.forEach((i) => assert.ok(sub.households.has[i]));
});

test("subset: each draw's median and light-shopper count match pandas", () => {
  for (let k = 0; k < sub.n_draws; k++) {
    assert.equal(sub$.median(k), sub.draws[k].median, `median, random_state=${k}`);
    assert.equal(rx.printed(sub$.median(k)), sub.draws[k].printed, `printed, random_state=${k}`);
    assert.equal(sub$.lightCount(k), sub.draws[k].light, `light shoppers, random_state=${k}`);
  }
});

test("subset: the overall, actual and left-out medians match pandas", () => {
  assert.equal(sub$.allMedian(), sub.medians.all);
  assert.equal(sub$.median(null), sub.medians.actual);
  assert.equal(sub$.missingMedian(), sub.medians.missing);
  assert.equal(sub$.lightCount(null), 0);
});

test("subset: every random draw's median sits near the overall one, the actual 801's doesn't", () => {
  // What the lesson says: every random draw lands within about $100 of the
  // overall median, and lights about a third of the light shoppers.
  for (let k = 0; k < sub.n_draws; k++) {
    assert.ok(Math.abs(sub$.median(k) - sub$.allMedian()) < 100, `median, k = ${k}`);
    const share = sub$.lightCount(k) / 345;
    assert.ok(share > 0.28 && share < 0.39, `light-shopper share, k = ${k}`);
  }
  assert.ok(sub$.median(null) > 2 * sub$.allMedian());
});

for (const s of sub.states) {
  test(`subset, ${s.view === "actual" ? "the actual 801" : `random_state=${s.k}`}: code strip and live text`, () => {
    assert.deepEqual(sub$.code(s.k), s.code);
    assert.equal(sub$.output(s.k), s.printed);
    assert.equal(sub$.live(s.k), s.live);
  });
}
