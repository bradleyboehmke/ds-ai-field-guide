// The figure explorer (paths/wrangling/widgets/figure-explorer.js) against
// real seaborn and Matplotlib. figure-explorer.expected.json holds the
// widget's data as pandas built it; for every estimator and errorbar choice,
// the bar heights and whisker ends sns.barplot draws; and after each anatomy
// step, what Matplotlib reports about the chart. Re-record it with
// `make widget-fixtures`, which also rewrites the widget's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const fe = require("../../paths/wrangling/widgets/figure-explorer.js");
const expected = require("./figure-explorer.expected.json");

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);

test("the widget's data is what pandas recorded", () => {
  assert.deepEqual(fe.DATA.households, expected.households);
  assert.deepEqual(fe.DATA.groups, expected.estimator.groups);
  assert.deepEqual(fe.DATA.monthly, expected.monthly);
  assert.deepEqual(fe.DATA.ticks, expected.anatomy.ticks);
});

const ebName = (eb) => (eb === null ? "None" : Array.isArray(eb) ? "('ci', 95)" : `'${eb}'`);
for (const r of expected.estimator.results) {
  test(`barplot: estimator='${r.estimator}', errorbar=${ebName(r.errorbar)}`, () => {
    const got = fe.barplot(r.estimator, ebName(r.errorbar));
    got.heights.forEach((h, i) => close(h, r.heights[i], 1e-6, `bar ${i}`));
    assert.equal(got.whiskers.length, r.whiskers.length);
    got.whiskers.forEach((w, i) => {
      close(w[0], r.whiskers[i][0], 1e-6, `whisker ${i} low`);
      close(w[1], r.whiskers[i][1], 1e-6, `whisker ${i} high`);
    });
  });
}

expected.anatomy.results.forEach((r, k) => {
  test(`anatomy after ${r.step}`, () => {
    const on = [...Array(k + 1).keys()];
    assert.equal(fe.STEPS[k].code, r.step);
    const got = fe.anatomy(on);
    assert.equal(got.title, r.title);
    assert.equal(got.ylabel, r.ylabel);
    assert.deepEqual(got.ticklabels, r.ticklabels);
    assert.equal(got.hlines.length, r.hlines.length);
    got.hlines.forEach((h, i) => close(h, r.hlines[i], 1e-6, "reference line"));
    assert.deepEqual(got.spines, r.spines);
    assert.deepEqual(got.annotations, r.annotations);
  });
});

test("anatomy with nothing switched on is the bare chart", () => {
  const got = fe.anatomy([]);
  assert.equal(got.title, "");
  assert.deepEqual(got.ticklabels, expected.anatomy.ticks.map((t) => String(t)));
});
