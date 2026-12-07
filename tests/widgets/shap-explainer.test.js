// The SHAP Explainer (paths/ml/widgets/shap-explainer.js) against shap and scikit-learn.
// shap-explainer.cases.json lists every home the Explainer offers, with the lines of
// Python it shows for each state. tests/widgets/shap_reference.py rebuilds the lesson's
// tree and boosted model, runs those lines, and records shap-explainer.expected.json.
// scripts/build_widget_data.py writes the Explainer's data line from it. After changing a
// case, regenerate both with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/shap-explainer.js");
const cases = require("./shap-explainer.cases.json");
const expected = require("./shap-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected.cases[i]]);
const orders = pairs.filter(([c]) => c.kind === "orders");
const waterfalls = pairs.filter(([c]) => c.kind === "waterfall");

test("every home the presets offer is a tested case", () => {
  assert.deepEqual(orders.map(([c]) => String(c.row)), W.ROWS);
  assert.deepEqual(waterfalls.map(([c]) => String(c.label)), W.HOMES);
});

test("the data line is the recorded fixture", () => {
  orders.forEach(([c, want]) => assert.deepEqual(W.DATA.orders[c.row], want));
  waterfalls.forEach(([c, want]) => assert.deepEqual(W.DATA.waterfall[c.label], want));
});

test("Python's rounding: halves go to the even number", () => {
  assert.equal(W.pyRound(2.5), 2);
  assert.equal(W.pyRound(3.5), 4);
  assert.equal(W.pyRound(-2.5), -2);
  assert.equal(W.pyRound(34158.65), 34159);
});

orders.forEach(([c, want]) => {
  W.VIEWS.forEach((view) => {
    const s = { mode: "orders", row: String(c.row), view, step: 0 };
    const last = W.maxStep(s);
    test(`row ${c.row}, ${view}: code and output at every step`, () => {
      for (let step = 0; step <= last; step++) {
        const t = { ...s, step };
        assert.deepEqual(W.code(t), view === "average" ? c.code[view] : c.code[view].slice(0, step + 2));
        assert.deepEqual(W.printed(t), view === "average" ? want.printed[view] : want.printed[view].slice(0, step + 1));
      }
    });
    test(`row ${c.row}, ${view}: the steps end at the tree's prediction`, () => {
      const b = W.bars({ ...s, step: last });
      assert.equal(b.base, want.base);
      assert.equal(b.prediction, want.both);
      assert.ok(Math.abs(b.steps[b.steps.length - 1].end - want.both) < 0.005, "to the cent");
      // Each step is drawn where the one before it ended.
      b.steps.slice(1).forEach((st, i) => assert.equal(st.start, b.steps[i].end));
    });
  });

  test(`row ${c.row}: each SHAP value is its feature's average jump over the two orders`, () => {
    const b = W.bars({ mode: "orders", row: String(c.row), view: "average", step: 0 });
    b.steps.forEach((st, j) => {
      assert.ok(Math.abs((st.jumps[0] + st.jumps[1]) / 2 - want.shap[j]) < 0.005, "to the cent: shap works in float32");
      assert.ok(Math.abs((st.end - st.start) - want.shap[j]) < 1e-9);
    });
    // The rounded SHAP values are what shap prints.
    const shown = want.printed.average[0].replace(/[[\].]/g, " ").trim().split(/\s+/).map(Number);
    assert.deepEqual(want.shap.map(W.pyRound), shown);
  });
});

waterfalls.forEach(([c, want]) => {
  const s = { mode: "waterfall", label: String(c.label), step: 0 };
  test(`home ${c.label}: the base value plus the SHAP values is the model's prediction, to the cent`, () => {
    const sum = want.shap.reduce((a, b) => a + b, want.base);
    assert.ok(Math.abs(sum - want.prediction) < 0.005, `${sum} vs ${want.prediction}`);
  });
  test(`home ${c.label}: code, output and running totals at every step`, () => {
    for (let step = 0; step <= W.maxStep(s); step++) {
      const t = { ...s, step };
      assert.deepEqual(W.code(t), c.code[step]);
      assert.deepEqual(W.printed(t), want.printed[step]);
      const b = W.bars(t);
      const at = b.steps.length ? b.steps[b.steps.length - 1].end : b.base;
      assert.equal(W.pyRound(at), want.totals[step]);
    }
    assert.equal(W.pyRound(W.bars({ ...s, step: 5 }).prediction), Number(want.printed[5][1]));
  });
  test(`home ${c.label}: features are added largest first`, () => {
    const sizes = W.bars({ ...s, step: 5 }).steps.map((st) => Math.abs(st.end - st.start));
    sizes.slice(1).forEach((v, i) => assert.ok(v <= sizes[i]));
  });
});

test("the live line restates the state", () => {
  assert.equal(W.live({ mode: "orders", row: "8", view: "quality-first", step: 2 }),
    "Row 8 (quality 8, 1,970 sq ft), quality first: base value $150,093; quality +$34,159 to $184,251; living area +$96,749 to $281,000, the prediction.");
  assert.equal(W.live({ mode: "orders", row: "8", view: "area-first", step: 1 }),
    "Row 8 (quality 8, 1,970 sq ft), living area first: base value $150,093; living area +$58,907 to $209,000. 1 of 2 features added.");
  assert.equal(W.live({ mode: "orders", row: "8", view: "average", step: 0 }),
    "Row 8 (quality 8, 1,970 sq ft), SHAP values: quality +$53,079 (the average of +$34,159 and +$72,000); living area +$77,828 (the average of +$96,749 and +$58,907). Base value $150,093 + both = $281,000, the prediction.");
  assert.equal(W.live({ mode: "waterfall", label: "2045", step: 0 }),
    "Home 2045 (quality 5, 3,086 sq ft, built 1946, basement 1,598 sq ft, no garage): base value $177,787. No features added yet.");
  assert.equal(W.live({ mode: "waterfall", label: "1195", step: 2 }),
    "Home 1195 (quality 5, 1,728 sq ft, built 1965, basement 1,728 sq ft, 2-car garage): base value $177,787; Overall Qual -$28,917 to $148,870; Total Bsmt SF +$15,749 to $164,619. 2 of 5 features added.");
});

test("presets open on their home, and unknown ones fall back to the first", () => {
  assert.deepEqual(W.initial("waterfall", "home-2445"), { mode: "waterfall", label: "2445", step: 0 });
  assert.deepEqual(W.initial("waterfall", "nope"), { mode: "waterfall", label: "2045", step: 0 });
  assert.deepEqual(W.initial("orders", "row-1"), { mode: "orders", row: "1", view: "quality-first", step: 0 });
});
