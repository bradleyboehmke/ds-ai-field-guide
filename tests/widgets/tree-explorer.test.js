// The tree explorer (paths/ml/widgets/tree-explorer.js) against scikit-learn.
// The cases in tree-explorer.cases.json are the widget's cut points, its max_depth
// options, and trees grown on bootstrap samples from its own random numbers. Their
// expected output in tree-explorer.expected.json comes from tests/widgets/tree_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/tree-explorer.js");
const cases = require("./tree-explorer.cases.json");
const expected = require("./tree-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);

test("the cases use the widget's homes", () => {
  for (const [c] of pairs) {
    assert.deepEqual(c.area, w.AREA);
    assert.deepEqual(c.price, w.PRICE);
  }
});

const splits = pairs.filter(([c]) => c.kind === "split");
const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test("every position the split slider offers is tested on the lesson's prices", () => {
  const tested = splits.filter(([c]) => c.prices.every((v, i) => v === w.PRICE[i])).map(([c]) => c.threshold);
  assert.deepEqual(tested, [null].concat(w.splitScan(w.AREA, w.PRICE).map((s) => s.threshold)));
});

splits.forEach(([c, want]) => {
  const name = `split at ${c.threshold === null ? "no split" : c.threshold}${c.preset ? " (" + c.preset + ")" : ""}, prices ${c.prices.join(",")}`;
  test(`${name}: code, printed line and live line`, () => {
    assert.deepEqual(w.splitCode(c.threshold, c.prices), c.code);
    assert.deepEqual(want.prices, c.prices, "the code strip's edits leave the prices on screen");
    assert.deepEqual(w.splitPrinted(c.threshold, c.prices), want.printed);
    const live = w.splitLive(c.threshold, c.prices);
    const total = Number(want.printed[0].split(": ")[1]).toLocaleString("en-US");
    assert.ok(live.includes("Total squared error " + total + " million"), live);
    const dollars = (v) => "$" + w.pyRound(v).toLocaleString("en-US");
    assert.ok(live.includes(dollars(want.left_mean)), live);
    if (want.right_mean !== null) assert.ok(live.includes(dollars(want.right_mean)), live);
    assert.equal(live.includes("This is the best cut."), c.threshold !== null && c.threshold === want.stump);
  });
  test(`${name}: averages and squares match pandas, and the squares sum to the split's error`, () => {
    const st = w.splitState(c.threshold, c.prices);
    assert.ok(close(st.leftMean, want.left_mean, 1e-12));
    if (want.right_mean === null) assert.equal(st.rightMean, null);
    else assert.ok(close(st.rightMean, want.right_mean, 1e-12));
    st.squares.forEach((v, i) => assert.ok(close(v, want.squares[i], 1e-9), `home ${i}: ${v} vs ${want.squares[i]}`));
    const area = st.squares.reduce((a, b) => a + b, 0);
    const total = c.threshold === null ? want.no_split : want.totals.find((t) => t[0] === c.threshold)[1];
    assert.ok(close(area, total, 1e-9), `squares ${area} vs squared error ${total}`);
    assert.ok(close(st.total, total, 1e-9));
    assert.ok(close(st.noSplit, want.no_split, 1e-9));
  });
  test(`${name}: the strip's totals match pandas, and its minimum is the stump's cut`, () => {
    const scan = w.splitScan(w.AREA, c.prices);
    assert.deepEqual(scan.map((s) => s.threshold), want.totals.map((t) => t[0]));
    scan.forEach((s, i) => assert.ok(close(s.sse, want.totals[i][1], 1e-9), `${s.threshold}: ${s.sse} vs ${want.totals[i][1]}`));
    assert.equal(w.bestCut(c.prices), want.stump);
    if (want.stump !== null) {
      const least = Math.min(...want.totals.map((t) => t[1]));
      assert.equal(want.totals.find((t) => t[1] === least)[0], want.stump, "the stump cuts at the strip's minimum");
    }
  });
});

test("the presets in DATA are the recorded fixtures, and the explainer computes the same", () => {
  const presets = splits.filter(([c]) => c.preset);
  assert.deepEqual(Object.keys(w.DATA.split).sort(), presets.map(([c]) => c.preset).sort());
  assert.deepEqual(w.SPLIT_PRESETS.map((p) => p.key).sort(), Object.keys(w.DATA.split).sort());
  presets.forEach(([c, want]) => {
    const d = w.DATA.split[c.preset];
    assert.equal(d.threshold, c.threshold);
    assert.deepEqual(d.price, want.prices);
    assert.deepEqual(d.printed, want.printed);
    assert.equal(d.best, want.stump);
    assert.deepEqual(w.splitPrinted(d.threshold, d.price), d.printed);
    assert.equal(w.bestCut(d.price), d.best);
  });
});

test("the lesson's numbers: 1,335 gives 16,841 million, no split 39,371, the best cut 1,537.5 at 13,580", () => {
  assert.deepEqual(w.DATA.split["cut-1335"].printed, ["Squared error (millions): 16841"]);
  assert.deepEqual(w.DATA.split["no-split"].printed, ["Squared error (millions): 39371"]);
  assert.deepEqual(w.splitPrinted(1537.5, w.PRICE), ["Squared error (millions): 13580"]);
});

test("the surprise: home 0's sale at $140,000 moves the best cut from 1,537.5 to 1,789.5", () => {
  assert.equal(w.DATA.split["odd-sale"].best, 1789.5);
  assert.equal(w.DATA.split["odd-sale"].threshold, 1537.5);
});

test("edits write .loc lines for up to two homes, the whole column past that", () => {
  const p = w.PRICE.slice(); p[3] = 1000;
  assert.deepEqual(w.editLines(p), ["homes.loc[3, 'sale_price'] = 1000"]);
  p[1] = 2000; p[2] = 3000;
  assert.equal(w.editLines(p).length, 1);
  assert.ok(w.editLines(p)[0].startsWith("homes['sale_price'] = [44000, 2000, 3000, 1000,"));
});

pairs.filter(([c]) => c.kind === "depth").forEach(([c, want]) => {
  test(`max_depth=${c.max_depth}: code and printed lines`, () => {
    assert.deepEqual(w.depthCode(c.max_depth), c.code);
    assert.deepEqual(w.depthPrinted(c.max_depth), want.printed);
  });
});

pairs.filter(([c]) => c.kind === "tree").forEach(([c, want], k) => {
  test(`tree ${k} (max_depth=${c.max_depth}, rows ${c.rows.join(",")}) matches DecisionTreeRegressor`, () => {
    const tree = w.fitTree(c.rows.map((i) => w.AREA[i]), c.rows.map((i) => w.PRICE[i]), c.max_depth);
    assert.equal(w.leaves(tree), want.leaves, "number of leaves");
    c.at.forEach((v, i) => {
      const got = w.predict(tree, v);
      assert.ok(Math.abs(got - want.predicted[i]) < 1e-6, `prediction at ${v}: ${got} vs ${want.predicted[i]}`);
    });
  });
});

test("the best split is the one the depth-1 tree makes", () => {
  const scan = w.splitScan(w.AREA, w.PRICE);
  const best = scan.reduce((a, b) => (b.sse < a.sse ? b : a));
  const tree = w.fitTree(w.AREA, w.PRICE, 1);
  assert.equal(tree.threshold, best.threshold);
  assert.equal(best.threshold, 1537.5);
});
