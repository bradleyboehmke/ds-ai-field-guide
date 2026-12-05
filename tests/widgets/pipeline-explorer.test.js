// The pipeline explorer (paths/ml/widgets/pipeline-explorer.js) against scikit-learn.
// The cases in pipeline-explorer.cases.json are the widget's two "fit on" settings,
// each with the code of its three steps. Their expected output in
// pipeline-explorer.expected.json comes from tests/widgets/pipeline_reference.py,
// which runs that code and transforms all eight homes with the fitted objects.
// After changing the widget's code or data, regenerate the cases with this line, then
// the expected output with `make widget-fixtures`. (np.round results checked with NumPy.)
//
//   node -e 'const w=require("./paths/ml/widgets/pipeline-explorer.js");require("fs").writeFileSync("tests/widgets/pipeline-explorer.cases.json",JSON.stringify(["train","all"].map(f=>({fit:f,homes:w.HOMES,new_homes:w.NEW_HOMES,steps:["impute","onehot","scale"].map(s=>({step:s,code:w.stepCode(s,f)}))})),null,1)+"\n")'
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/pipeline-explorer.js");
const cases = require("./pipeline-explorer.cases.json");
const expected = require("./pipeline-explorer.expected.json");

test("the cases use the widget's homes, and both fit settings", () => {
  assert.deepEqual(cases.map((c) => c.fit), ["train", "all"]);
  for (const c of cases) {
    assert.deepEqual(c.homes, w.HOMES);
    assert.deepEqual(c.new_homes, w.NEW_HOMES);
  }
});

test("the raw step shows the data as typed, gaps included", () => {
  const raw = w.transformAll("raw", w.fitAll("train"));
  assert.equal(raw.length, 8);
  assert.deepEqual(raw.map((r) => r.lot_frontage), [141, 80, null, 65, 70, 88, 47, null]);
  assert.deepEqual(raw.map((r) => r.garage_type), ["Attchd", "Attchd", "Attchd", "Detchd", null, "Detchd", "BuiltIn", "Attchd"]);
});

cases.forEach((c, i) => {
  c.steps.forEach((s, k) => {
    const want = expected[i].steps[k];
    test(`fit on ${c.fit}, step ${s.step}: code and printed lines`, () => {
      assert.deepEqual(w.stepCode(s.step, c.fit), s.code);
      assert.deepEqual(w.stepPrinted(s.step, c.fit), want.printed);
    });
    test(`fit on ${c.fit}, step ${s.step}: every home's values match scikit-learn`, () => {
      const got = w.transformAll(s.step, w.fitAll(c.fit));
      assert.deepEqual(Object.keys(got[0]), Object.keys(want.table), "columns");
      for (const col of Object.keys(want.table)) {
        want.table[col].forEach((v, r) => {
          if (typeof v === "string") assert.equal(got[r][col], v, `${col}, row ${r}`);
          else assert.ok(Math.abs(got[r][col] - v) < 1e-9, `${col}, row ${r}: ${got[r][col]} vs ${v}`);
        });
      }
    });
  });
});

test("fitting on the training homes leaves the unseen 'BuiltIn' garage as all zeros", () => {
  const row = w.transformAll("onehot", w.fitAll("train"))[6];
  assert.deepEqual(Object.keys(row).filter((k) => k.startsWith("garage_type_")).map((k) => row[k]), [0, 0, 0]);
});

test("fitting on all eight homes moves what the new homes see", () => {
  const train = w.fitAll("train"), all = w.fitAll("all");
  assert.equal(train.medians[1], 80);
  assert.equal(all.medians[1], 75);
  assert.ok(all.categories.includes("BuiltIn") && !train.categories.includes("BuiltIn"));
  const a = w.transformAll("scale", train)[6].living_area, b = w.transformAll("scale", all)[6].living_area;
  assert.ok(a > 7.8 && b < 2.5, `new home A's scaled living area: ${a} vs ${b}`);
});

test("npRound1 rounds halves to even, as NumPy does", () => {
  assert.equal(w.npRound1(0.25), 0.2);
  assert.equal(w.npRound1(0.35), 0.4);
  assert.equal(w.npRound1(1108.6666), 1108.7);
});
