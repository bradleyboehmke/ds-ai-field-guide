// The rolling explorer (paths/wrangling/widgets/rolling-explorer.js) against
// real pandas. rolling-explorer.expected.json holds the widget's data (2017
// daily sales in cents, as the lesson builds them) and, for every window and
// center choice, what daily_sales.rolling(window, center=center).mean() gives:
// every value, the number of NaN, the average day-to-day move, and the repr of
// the December 20 to 31 slice, rounded. Re-record it with `make widget-fixtures`,
// which also rewrites the widget's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const rx = require("../../paths/wrangling/widgets/rolling-explorer.js");
const expected = require("./rolling-explorer.expected.json");

test("the widget's data is what pandas recorded", () => {
  assert.equal(rx.DATA.dailyStart, expected.daily_start);
  assert.deepEqual(rx.DATA.dailyCents, expected.daily_cents);
  assert.equal(rx.DATA.dailyCents.length, 365);
});

test("the widget offers what the fixtures cover", () => {
  assert.deepEqual(rx.WINDOWS, expected.windows);
  assert.deepEqual(rx.SHOWN, expected.shown);
});

for (const r of expected.results) {
  test(`daily_sales.rolling(${r.window}, center=${r.center}).mean()`, () => {
    const got = rx.rolling(r.window, r.center);
    assert.equal(got.length, r.values.length);
    got.forEach((v, i) => {
      if (r.values[i] === null) assert.equal(v, null, `day ${i} should be NaN`);
      else assert.ok(v !== null && Math.abs(v - r.values[i]) < 1e-5, `day ${i}: ${v} vs ${r.values[i]}`);
    });
    assert.equal(got.filter((v) => v === null).length, r.nan);
    assert.ok(Math.abs(rx.move(got) - r.move) < 1e-5, `move: ${rx.move(got)} vs ${r.move}`);
    assert.equal(rx.shown(got), r.shown);
  });
}

// The window-composition mode (data-mode="window"): day tiles from
// window.first, a width-k bracket that stops on each day from stops[0] to
// stops[1], how many weekend days it holds, and the smoothed value it leaves.
const W = expected.window;

test("the window mode offers what the fixtures cover", () => {
  assert.deepEqual(rx.WINDOW.windows, W.windows);
  assert.equal(rx.WINDOW.first, W.first);
  assert.deepEqual(rx.WINDOW.stops, W.stops);
});

for (const r of W.results) {
  test(`window mode, daily_sales.rolling(${r.window}).mean() stop by stop`, () => {
    const got = rx.windowStops(r.window);
    assert.equal(got.length, r.stops.length);
    got.forEach((s, i) => {
      const e = r.stops[i];
      assert.equal(s.day, e.day);
      assert.equal(s.start, e.start);
      assert.equal(s.weekends, e.weekends, `${e.day}: weekend days`);
      assert.ok(Math.abs(s.value - e.value) < 1e-5, `${e.day}: ${s.value} vs ${e.value}`);
      assert.equal(s.printed, e.printed, `${e.day}: printed`);
      assert.equal(rx.windowCode(r.window, s), `print(round(daily_sales.rolling(${r.window}).mean().loc['${e.day}']))`);
    });
  });
}

test("window mode: the live line restates the dates, weekend count and value", () => {
  const s = rx.windowStops(5)[3];
  assert.equal(rx.windowLive(5, s),
    "Window 2017-03-05 to 2017-03-09, 5 days: 1 weekend day. Smoothed value on 2017-03-09: $11,879.");
  const t = rx.windowStops(7)[0];
  assert.equal(rx.windowLive(7, t),
    "Window 2017-02-28 to 2017-03-06, 7 days: 2 weekend days. Smoothed value on 2017-03-06: $13,014.");
});

test("window mode: the weekend counts lock at 2 only when the window is a whole week", () => {
  assert.deepEqual([...new Set(rx.windowStops(7).map((s) => s.weekends))], [2]);
  assert.ok(new Set(rx.windowStops(5).map((s) => s.weekends)).size > 1);
});
