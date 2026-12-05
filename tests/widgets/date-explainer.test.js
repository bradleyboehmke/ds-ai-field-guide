// The date Explainer (paths/wrangling/widgets/date-explainer.js) against real
// pandas. date-explainer.expected.json holds the Explainer's data (January 1 to
// 4's count, the hourly counts from January 5 to 9, and every transaction within
// an hour of each midnight a range can end on) and, for each of the four filter
// ends, what pandas gives: the code strip's line and what it prints, the first
// moment the filter leaves out and whether it keeps that moment, and the live
// text zoomed out and in. Re-record it with `make widget-fixtures`, which also
// rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const dx = require("../../paths/wrangling/widgets/date-explainer.js");
const expected = require("./date-explainer.expected.json");

test("the Explainer's data is what pandas recorded", () => {
  assert.equal(dx.DATA.start, expected.start);
  assert.equal(dx.DATA.days, expected.days);
  assert.equal(dx.DATA.zoomMinutes, expected.zoom_minutes);
  assert.deepEqual(dx.DATA.filters, expected.filters);
  assert.equal(dx.DATA.before, expected.before);
  assert.deepEqual(dx.DATA.hourly, expected.hourly);
  assert.deepEqual(dx.DATA.zoom, expected.zoom);
  assert.equal(dx.DATA.hourly.length, 24 * expected.days);
});

test("the Explainer offers the four filter ends", () => {
  assert.deepEqual(dx.FILTERS, ["between", "le", "lt", "day"]);
});

test("each day's count is the sum of its hours", () => {
  expected.day_counts.forEach((n, d) => assert.equal(dx.dayCount(d), n, `day ${d}`));
  // The lesson's 2,139 transactions on January 7.
  assert.equal(dx.dayCount(2), 2139);
});

for (const r of expected.results) {
  test(`${r.key}: where the range ends, what it keeps, the code strip and live text`, () => {
    const e = dx.end(r.key);
    assert.equal(e.hours, r.cut_hours);
    assert.equal(e.inclusive, r.inclusive);
    assert.equal(dx.kept(r.key), r.kept);
    assert.deepEqual(dx.code(r.key), r.code);
    assert.equal(dx.output(r.key), r.printed);
    assert.equal(dx.live(r.key, false), r.live);
    assert.equal(dx.live(r.key, true), r.live_zoom);
  });
}

test("a date string is midnight: .between() and <= drop all of January 7", () => {
  // The lesson's numbers: 11,357 against 13,496, a gap of January 7's 2,139.
  assert.equal(dx.kept("between"), 11357);
  assert.equal(dx.kept("lt"), 13496);
  assert.equal(dx.kept("lt") - dx.kept("between"), dx.dayCount(2));
  assert.equal(dx.kept("le"), dx.kept("between"));
  assert.equal(dx.kept("day"), dx.kept("lt"));
});

test("the zoomed window's dots split at the end", () => {
  for (const key of dx.FILTERS) {
    const w = dx.windowCounts(key), e = dx.end(key);
    const date = new Date(Date.parse(expected.start + "T00:00:00Z") + e.hours * 3600e3).toISOString().slice(0, 10);
    const times = expected.zoom[date];
    assert.equal(w.total, times.length, key);
    assert.equal(w.kept, times.filter((s) => s < 0).length, key);
    // The window's kept dots are the hour before the end.
    assert.equal(w.kept, expected.hourly[e.hours - 1], key);
  }
});
