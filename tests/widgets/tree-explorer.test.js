// The tree explorer (paths/ml/widgets/tree-explorer.js) against scikit-learn.
// The cases in tree-explorer.cases.json are the widget's cut points, its max_depth
// options, trees grown on all ten homes, the forest Explainer's 100 bootstrap samples
// and its code strips. Their expected output in tree-explorer.expected.json comes from tests/widgets/tree_reference.py.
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

// ---- the forest Explainer ----
const [forestCase, forest] = pairs.find(([c]) => c.kind === "forest");

test("the stored draws are pandas' homes.sample(frac=1, replace=True, random_state=k), k < 100", () => {
  assert.equal(w.N_TREES, forestCase.n_trees);
  assert.equal(w.DATA.forest.nPicks, forestCase.n_picks);
  assert.equal(forest.draws.length, w.N_TREES);
  forest.draws.forEach((rows, k) => {
    assert.deepEqual(w.forestRows(k), rows, `sample ${k}`);
    assert.equal(w.forestDistinct(k), forest.distinct[k], `sample ${k}: different homes`);
    const counts = w.forestCounts(k);
    assert.equal(counts.reduce((a, b) => a + b, 0), 10);
    counts.forEach((c, i) => assert.equal(c, rows.filter((r) => r === i).length));
  });
});

test("each tree matches DecisionTreeRegressor(random_state=42) on its sample: cut points and every home's price", () => {
  forest.trees.forEach((t, k) => {
    const tree = w.forestTree(k);
    assert.deepEqual(w.thresholds(tree).sort((a, b) => a - b), t.thresholds, `tree ${k}: cut points`);
    w.AREA.forEach((a, i) => assert.equal(w.predict(tree, a), t.predicted[i], `tree ${k}, home ${i}`));
  });
});

test("the pile's average for every home matches NumPy's mean of the recorded predictions", () => {
  w.AREA.forEach((a, i) => {
    const st = w.forestState(w.N_TREES, i);
    assert.deepEqual(st.preds, forest.trees.map((t) => t.predicted[i]));
    assert.equal(st.mean, forest.means[i], `home ${i}`);
    assert.equal(st.under + st.over + st.preds.filter((p) => p === w.PRICE[i]).length, w.N_TREES);
  });
});

test("scikit-learn's run in DATA is the recorded RandomForestRegressor", () => {
  assert.deepEqual(w.DATA.forest.sklearn, forest.sklearn);
  w.AREA.forEach((a, i) => assert.equal(w.forestState(w.N_TREES, i).sklearn, forest.sklearn[i]));
});

test("the counter's running share is the recorded distinct counts over ten homes", () => {
  [1, 2, 7, 20, 100].forEach((n) => {
    const st = w.forestState(n, 6);
    const share = (100 * forest.distinct.slice(0, n).reduce((a, b) => a + b, 0)) / (10 * n);
    assert.equal(st.share, w.pyRound(share), `${n} samples`);
    assert.equal(st.newest, forest.distinct[n - 1]);
  });
});

pairs.filter(([c]) => c.kind === "forest-code").forEach(([c, want]) => {
  test(`forest code strip, ${c.count} trees pricing home ${c.home}: code, printed line and live line`, () => {
    assert.deepEqual(w.forestCode(c.count, c.home), c.code);
    assert.deepEqual(w.forestPrinted(c.count, c.home), want.printed);
    const live = w.forestLive(c.count, c.home), money = (v) => "$" + Number(v).toLocaleString("en-US");
    const out = want.printed[0].split(" ");
    if (c.count === 0) assert.ok(live.includes(money(out[1])), live);
    else if (c.count < w.N_TREES) {
      assert.ok(live.includes(out[0] + " of 10 homes drawn"), live);
      assert.ok(live.includes("at " + money(out[1])), live);
      assert.ok(live.includes("random_state=" + (c.count - 1)), live);
    } else {
      assert.ok(live.includes("at " + money(out[0])), live);
      assert.ok(live.includes("scikit-learn's run: $" + w.pyRound(forest.sklearn[c.home]).toLocaleString("en-US")), live);
    }
  });
});

test("every state the forest offers has its code strip run in Python", () => {
  const run = new Set(pairs.filter(([c]) => c.kind === "forest-code").map(([c]) => c.count + ":" + c.home));
  for (let i = 0; i < 10; i++) [0, w.N_TREES].forEach((n) => assert.ok(run.has(n + ":" + i), `${n} trees, home ${i}`));
  for (let n = 1; n <= w.DATA.forest.nPicks; n++) assert.ok(run.has(n + ":6"), `${n} trees, home 6`);
  w.FOREST_PRESETS.forEach((p) => assert.ok(run.has(p.count + ":" + p.home), p.key));
});

test("the lesson's sample: random_state=1 draws homes 0, 5 and 9 twice and 2, 3 and 4 never, seven in all", () => {
  assert.deepEqual(w.forestRows(1), [5, 8, 9, 5, 0, 0, 1, 7, 6, 9]);
  assert.equal(w.forestDistinct(1), 7);
});

test("the presets: one tree overprices home 6 at $182,000; the middle home's misses point both ways; the priciest home's all point down", () => {
  assert.deepEqual(w.FOREST_PRESETS.map((p) => p.key), ["one-tree", "middle", "priciest"]);
  const one = w.forestState(1, 6);
  assert.deepEqual(one.preds, [182000]);
  assert.equal(w.forestCounts(0)[6], 0, "sample 0 never drew home 6");
  const mid = w.forestState(100, 6);
  assert.equal(w.pyRound(mid.mean), 147913);
  assert.deepEqual([mid.under, mid.over], [19, 23]);
  assert.equal(w.pyRound(mid.sklearn), 153224);
  const top = w.forestState(100, 8);
  assert.equal(w.pyRound(top.mean), 254555);
  assert.deepEqual([top.under, top.over], [32, 0]);
  assert.ok(w.forestLive(100, 8).includes("every miss the same way"));
  assert.ok(!w.forestLive(100, 6).includes("every miss the same way"));
  assert.equal(w.forestState(100, 6).share, 64, "6.43 different homes a sample over the first 100");
});

test("the forest makes no random numbers of its own", () => {
  const src = require("node:fs").readFileSync(require.resolve("../../paths/ml/widgets/tree-explorer.js"), "utf8");
  assert.ok(!/Math\.random/.test(src));
});
