// The PCA explorer (paths/ml/widgets/pca-explorer.js) against scikit-learn.
// The cases in pca-explorer.cases.json are the widget's presets and the lesson's ten
// Ames size columns; their results in pca-explorer.expected.json come from
// tests/widgets/pca_reference.py. After adding cases, regenerate the expected output
// with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const pc = require("../../paths/ml/widgets/pca-explorer.js");
const cases = require("./pca-explorer.cases.json");
const expected = require("./pca-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);

test("every preset is tested against scikit-learn", () => {
  assert.deepEqual(pairs.filter(([c]) => c.kind === "direction").map(([c]) => c.set).sort(), [...pc.SET_ORDER].sort());
});

pairs.filter(([c]) => c.kind === "direction").forEach(([c, want]) => {
  test(`direction, ${c.set}: ratios, PC1 and printout`, () => {
    assert.deepEqual(pc.SETS[c.set].area, c.area);
    assert.deepEqual(pc.SETS[c.set].rooms, c.rooms);
    const x = pc.standardize(c.area), y = pc.standardize(c.rooms);
    const p = pc.pca2(x, y);
    p.ratios.forEach((r, i) => near(r, want.ratios[i], `ratio ${i}`));
    p.components[0].forEach((v, i) => near(v, want.pc1[i], `PC1 entry ${i}`));
    assert.deepEqual(pc.printed("direction", { set: c.set }), want.printed);
  });
  test(`direction, ${c.set}: no line captures more than PC1, and PC1's angle captures its ratio`, () => {
    const x = pc.standardize(c.area), y = pc.standardize(c.rooms);
    const p = pc.pca2(x, y);
    for (let d = 0; d < 180; d++) assert.ok(pc.captured(x, y, d) <= p.ratios[0] + 1e-12, `angle ${d}`);
    const deg = Math.atan2(p.components[0][1], p.components[0][0]) * 180 / Math.PI;
    near(pc.captured(x, y, deg), p.ratios[0], "captured at PC1");
  });
});

pairs.filter(([c]) => c.kind === "keep").forEach(([c, want]) => {
  test("keep: the Ames ratios and every running total match scikit-learn", () => {
    pc.AMES_RATIOS.forEach((r, i) => near(r, want.ratios[i], `ratio ${i}`));
    want.printed.forEach((line, i) => assert.equal(pc.printed("keep", { n: i + 1 })[0], line, `n = ${i + 1}`));
  });
});

test("numpy's array printing: aligned decimals and negative signs", () => {
  assert.equal(pc.npArray([0.5, 0.125]), "[0.5   0.125]");
  assert.equal(pc.npArray([-0.707, 0.707]), "[-0.707  0.707]");
});
