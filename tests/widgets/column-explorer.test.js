// The column explorer (paths/wrangling/widgets/column-explorer.js) against real
// pandas. column-explorer.cases.json holds control settings for each mode and
// the cells of code they should build; column-explorer.expected.json holds what
// pandas 2.3 showed for each cell (see tests/widgets/column_reference.py). After
// adding cases, re-record the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/column-explorer.js");
const cases = require("./column-explorer.cases.json");
const expected = require("./column-explorer.expected.json");

cases.forEach((c, i) => {
  test(`${c.mode}: ${c.code.join(" | ")}`, () => {
    const got = W.run(c.mode, c.state);
    assert.deepEqual(got.cells.map((x) => x.code), c.code, "the line built from the controls");
    assert.deepEqual(got.cells.map((x) => x.out), expected[i]);
  });
});

const casesOf = (mode) => cases.map((c, i) => [c, expected[i]]).filter(([c]) => c.mode === mode);

test("every preset is a case checked against pandas", () => {
  for (const [mode, states] of Object.entries(W.PRESETS)) {
    for (const s of states) assert.ok(casesOf(mode).some(([c]) => JSON.stringify(c.state) === JSON.stringify(s)), JSON.stringify(s));
  }
});

test("rename: the marked header is the one pandas renamed, and 'kept' says whether ames changed", () => {
  const before = ["Sale Type", "Sale Condition", "SalePrice"];
  const indexNames = (text) => [...text.match(/\[(.*)\]/)[1].matchAll(/'([^']*)'/g)].map((m) => m[1]);
  for (const [c, want] of casesOf("rename")) {
    const r = W.run("rename", c.state);
    const after = indexNames(want[1].text);
    const shown = want[0] ? want[0].columns : after;
    assert.deepEqual(r.renamed, before.filter((n, j) => shown[j] !== n), JSON.stringify(c.state));
    assert.equal(r.kept, after.join() !== before.join(), JSON.stringify(c.state));
  }
});

test("arithmetic: the new column's cells are the values pandas prints, row by row", () => {
  for (const [c, want] of casesOf("arithmetic")) {
    const r = W.run("arithmetic", c.state);
    const lines = want[0].text.split("\n");
    r.rows.forEach((row, j) => assert.equal(row.result, lines[j].replace(/^\d+\s+/, ""), c.code[0]));
  }
});

test("replace: the marked garage types are the ones pandas relabels, and the NaN counts match", () => {
  const nanOf = (text) => Number((text.match(/^NaN\s+(\d+)$/m) || [0, 0])[1]);
  const labels = (text) => text.split("\n").slice(1, -1).map((l) => l.split(/\s+/)[0]);
  const original = ["Attchd", "Detchd", "BuiltIn", "Basment", "2Types", "CarPort"];
  for (const [c, want] of casesOf("replace")) {
    const r = W.run("replace", c.state);
    assert.deepEqual(r.listed, original.filter((g) => !labels(want[1].text).includes(g)), c.code[0]);
    assert.equal(r.missing.replace, nanOf(want[1].text), c.code[0]);
    assert.equal(r.missing.map, nanOf(want[2].text), c.code[0]);
  }
});

test("a number it can't read gets a note, not an invented error", () => {
  for (const number of ["abc", "", "10**3", "1e5", "12345678901"]) {
    const r = W.run("arithmetic", { left: "saleprice", op: "/", right: { number } });
    assert.equal(r.kind, "unsupported", number);
  }
});
