// The image explorer (paths/ml/widgets/image-explorer.js) against numpy and scipy.
// The cases in image-explorer.cases.json come from the widget: every pixel in the pixels
// and flatten modes, and every output cell for both filters. What Python prints for each
// is in image-explorer.expected.json, from tests/widgets/image_reference.py.
// After changing the widget's code lines, regenerate both with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/image-explorer.js");
const cases = require("./image-explorer.cases.json");
const expected = require("./image-explorer.expected.json");

const show = {
  pixels: [w.pixelCode, w.pixelPrinted],
  flatten: [w.flattenCode, w.flattenPrinted],
};

cases.forEach((c, i) => {
  const where = c.mode === "filter" ? `${c.filter} filter at (${c.r}, ${c.c})` : `pixel (${c.r}, ${c.c})`;
  test(`${c.mode} mode, ${where}: code and output`, () => {
    if (c.mode === "filter") {
      assert.deepEqual(w.filterCode(c.filter, c.r, c.c), c.code);
      assert.deepEqual(w.filterPrinted(c.filter, c.r, c.c), expected[i].printed);
    } else {
      assert.deepEqual(show[c.mode][0](c.r, c.c), c.code);
      assert.deepEqual(show[c.mode][1](c.r, c.c), expected[i].printed);
    }
  });
});

test("every view is covered: 64 pixels in two modes, 36 output cells per filter", () => {
  assert.equal(cases.filter((c) => c.mode === "pixels").length, 64);
  assert.equal(cases.filter((c) => c.mode === "flatten").length, 64);
  for (const f of Object.keys(w.FILTERS)) assert.equal(cases.filter((c) => c.filter === f).length, 36);
});

test("each filter's whole output matches scipy's correlate2d (what Conv2D computes)", () => {
  cases.forEach((c, i) => {
    if (expected[i].map) assert.deepEqual(w.featureMap(c.filter), expected[i].map);
  });
});

test("neighbors above and below are 8 places away once flattened", () => {
  const n = w.neighbors(3, 4);
  assert.deepEqual(n, { self: 28, above: 20, below: 36, left: 27, right: 29 });
  assert.equal(w.neighbors(0, 0).above, null);
  assert.equal(w.neighbors(7, 7).right, null);
});

test("pyFloat matches Python's repr for the scaled pixel values", () => {
  assert.equal(w.pyFloat(0), "0.0");
  assert.equal(w.pyFloat(1), "1.0");
  assert.equal(w.pyFloat(128 / 255), "0.5019607843137255");
});
