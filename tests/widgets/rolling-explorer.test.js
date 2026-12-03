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
