// The correlation Explainer (paths/wrangling/widgets/correlation-explainer.js)
// against real pandas. correlation-explainer.expected.json holds the Explainer's
// data (the four shapes from the lesson's correlation illustration, and living
// area and price for every Ames home) and, for every preset and a set of edited
// point clouds, what pandas gives: r from Series.corr, the means and sample
// standard deviations, each point's standard units, the positive and negative
// areas, what the code strip's lines print, and the live text line. Re-record
// it with `make widget-fixtures`, which also rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const cx = require("../../paths/wrangling/widgets/correlation-explainer.js");
const expected = require("./correlation-explainer.expected.json");

const close = (a, b, msg, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);
const unit = (key) => (key.startsWith("ames") ? "homes" : "points");

test("the Explainer's data is what pandas recorded", () => {
  assert.deepEqual(cx.DATA.shapes, expected.shapes);
  assert.deepEqual(cx.DATA.ames, expected.ames);
  assert.equal(cx.DATA.ames.area.length, 2930);
  assert.equal(cx.DATA.ames.sample.length, 60);
  assert.equal(cx.DATA.ames.odd.length, 3);
});

test("the Explainer offers what the fixtures cover", () => {
  assert.deepEqual(cx.PRESETS, Object.keys(expected.presets));
  assert.deepEqual(cx.SHAPES.map((s) => s[0]), Object.keys(expected.shapes));
  assert.equal(cx.SEED, expected.seed);
});

for (const [key, want] of Object.entries(expected.presets)) {
  test(`preset ${key}`, () => {
    const p = cx.preset(key);
    assert.equal(p.x.length, want.n);
    if (want.x) {
      assert.deepEqual(p.x, want.x);
      assert.deepEqual(p.y, want.y);
    }
    const s = cx.stats(p);
    close(s.r, want.r, "r");
    close(s.mean[0], want.mean[0], "mean x", 1e-6);
    close(s.mean[1], want.mean[1], "mean y", 1e-6);
    close(s.std[0], want.std[0], "std x", 1e-6);
    close(s.std[1], want.std[1], "std y", 1e-6);
    if (want.zx) {
      s.zx.forEach((z, i) => close(z, want.zx[i], `zx ${i}`, 1e-8));
      s.zy.forEach((z, i) => close(z, want.zy[i], `zy ${i}`, 1e-8));
    }
    close(s.pos, want.pos, "positive area", 1e-6);
    close(s.neg, want.neg, "negative area", 1e-6);
    // The rectangles' signed areas add up to r × (n − 1).
    close(s.area.reduce((a, b) => a + b, 0), want.r * (want.n - 1), "signed area", 1e-6);
    assert.deepEqual(cx.code(key, false), want.code);
    assert.equal(cx.printed(s.r), want.printed);
    assert.equal(cx.live(s, unit(key)), want.live);
  });
}

expected.edits.forEach((want, n) => {
  test(`edit ${n + 1}: ${want.preset} ${JSON.stringify(want.ops)}`, () => {
    let p = cx.preset(want.preset);
    for (const op of want.ops) p = cx.edit(p, op);
    const s = cx.stats(p);
    assert.equal(s.n, want.n);
    close(s.r, want.r, "r");
    close(s.area.reduce((a, b) => a + b, 0), want.r * (want.n - 1), "signed area", 1e-6);
    close(s.pos, want.pos, "positive area", 1e-6);
    close(s.neg, want.neg, "negative area", 1e-6);
    assert.equal(cx.printed(s.r), want.printed);
    assert.equal(cx.live(s, unit(want.preset)), want.live);
  });
});

test("printed() matches Python's print(round(r, 3))", () => {
  assert.equal(cx.printed(0.5), "0.5");
  assert.equal(cx.printed(1), "1.0");
  assert.equal(cx.printed(0.70749), "0.707");
  assert.equal(cx.printed(-0.0001), "-0.0");
  assert.equal(cx.printed(null), "nan");
  // Exact ties go to the even digit, as Python's round() does.
  assert.equal(cx.printed(0.0625), "0.062");
  assert.equal(cx.printed(-0.0625), "-0.062");
  assert.equal(cx.printed(0.1875), "0.188");
});

test("fixed() matches Python's f'{v:.{d}f}', ties included", () => {
  // Expected values from Python: f"{0.125:.2f}" is '0.12', f"{0.375:.2f}" is '0.38'.
  assert.equal(cx.fixed(0.125, 2), "0.12");
  assert.equal(cx.fixed(0.375, 2), "0.38");
  assert.equal(cx.fixed(-0.125, 2), "-0.12");
  assert.equal(cx.fixed(2.5, 1), "2.5");
  assert.equal(cx.fixed(0.25, 1), "0.2");
  assert.equal(cx.fixed(0.75, 1), "0.8");
  // Not a tie in binary (0.145 is stored a hair below), so the plain rounding stands.
  assert.equal(cx.fixed(0.145, 2), "0.14");
  assert.equal(cx.fixed(0.70749, 2), "0.71");
});

test("every point with the same x leaves r undefined, as pandas gives NaN", () => {
  const s = cx.stats({ x: [1, 1, 1], y: [1, 2, 3] });
  assert.equal(s.r, null);
  assert.equal(cx.printed(s.r), "nan");
});
