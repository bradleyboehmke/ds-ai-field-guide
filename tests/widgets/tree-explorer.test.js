// The tree explorer (paths/ml/widgets/tree-explorer.js) against scikit-learn.
// The cases in tree-explorer.cases.json are the widget's cut points, its max_depth
// options, trees grown on all ten homes, the forest Explainer's 100 bootstrap samples
// and its code strips, and the split-luck Explainer's noise draws and code strips. Their expected output in tree-explorer.expected.json comes from tests/widgets/tree_reference.py.
// After adding cases, regenerate the expected output with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const w = require("../../paths/ml/widgets/tree-explorer.js");
const cases = require("./tree-explorer.cases.json");
const expected = require("./tree-explorer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);

test("the cases use the widget's homes", () => {
  for (const [c] of pairs.filter(([c]) => !c.kind.startsWith("luck"))) {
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

// ---- the split-luck Explainer (Feature Importance) ----
const luckSets = pairs.filter(([c]) => c.kind === "luck");
const luckCodes = pairs.filter(([c]) => c.kind === "luck-code");

test("the split-luck sets cover every noise column and node size, 20 draws each, on the lesson's 586 test homes", () => {
  assert.deepEqual(w.LUCK_COLUMNS, ["coin_flip", "digit", "random_number"]);
  assert.deepEqual(w.LUCK_SIZES, [2000, 200, 20]);
  assert.equal(w.LUCK_DRAWS, 20);
  assert.deepEqual(luckSets.map(([c]) => c.column + " " + c.n).sort(),
    w.LUCK_COLUMNS.flatMap((c) => w.LUCK_SIZES.map((n) => c + " " + n)).sort());
  luckSets.forEach(([c, want]) => {
    assert.equal(c.n_draws, w.LUCK_DRAWS);
    want.draws.forEach((d) => { assert.equal(d.n_test, w.DATA.luck.nTest); assert.equal(d.n_train, 2342); });
  });
  assert.equal(w.DATA.luck.nTest, 586);
});

luckSets.forEach(([c, want]) => {
  const name = `split luck, ${c.column} on ${c.n} homes`;
  test(`${name}: DATA holds the recorded bars, best cuts and scikit-learn's scores`, () => {
    const s = w.DATA.luck.sets[c.column + " " + c.n];
    assert.deepEqual(s.bars, want.draws.map((d) => d.bars));
    assert.deepEqual(s.best, want.draws.map((d) => d.best));
    assert.deepEqual(s.cut, want.draws.map((d) => d.threshold));
    assert.deepEqual(s.train, want.draws.map((d) => d.train));
    assert.deepEqual(s.test, want.draws.map((d) => d.test));
  });
  test(`${name}: one bar per cut point, the tallest is the stump's cut, and its height is the stump's R² on the node`, () => {
    want.draws.forEach((d, k) => {
      const st = w.luckState(c.column, c.n, k + 1), bars = w.luckBars(c.column, c.n, k);
      assert.equal(bars.length, st.nCuts);
      if (c.column === "coin_flip") assert.equal(st.nCuts, 1);
      else if (c.column === "digit") assert.ok(st.nCuts <= 9);
      else assert.ok(st.nCuts >= c.n - 2 && st.nCuts <= c.n - 1, `${st.nCuts} cut points`);
      assert.equal(st.best, d.best);
      assert.equal(bars[d.best], d.train, `draw ${k}`);
      bars.forEach((v, i) => assert.ok(v <= d.train, `draw ${k}, cut ${i}`));
      // Where every cut's share was recorded, each bar is within half a level of it.
      if (d.shares) {
        assert.equal(d.shares.length, bars.length);
        d.shares.forEach((v, i) => assert.ok(Math.abs(bars[i] - v) <= d.train / 126 + 1e-15, `draw ${k}, cut ${i}: ${bars[i]} vs ${v}`));
      }
    });
  });
  test(`${name}: the piles' averages match NumPy's mean of the 20 draws`, () => {
    const st = w.luckState(c.column, c.n, w.LUCK_DRAWS);
    assert.ok(Math.abs(st.meanTrain - want.mean_train) <= 1e-15, `${st.meanTrain} vs ${want.mean_train}`);
    assert.ok(Math.abs(st.meanTest - want.mean_test) <= 1e-15, `${st.meanTest} vs ${want.mean_test}`);
    assert.deepEqual(st.trains, want.draws.map((d) => d.train));
    assert.deepEqual(st.tests, want.draws.map((d) => d.test));
  });
});

luckCodes.forEach(([c, want]) => {
  test(`split luck code strip, ${c.column} on ${c.n} homes, draw ${c.k}: code, printed line and live line`, () => {
    assert.deepEqual(w.luckCode(c.column, c.n, c.k), c.code);
    assert.deepEqual(w.luckPrinted(c.column, c.n, c.k), want.printed);
    const [train, testScore] = want.printed[0].split(" ");
    const live = w.luckLive(c.column, c.n, c.k + 1);
    assert.ok(live.includes("removes " + train + " of the node's squared error"), live);
    assert.ok(live.includes("scores " + testScore + " on the 586 test homes"), live);
    assert.ok(live.includes("default_rng(" + c.k + ")"), live);
  });
});

test("every draw of every set has its code strip run in Python", () => {
  const run = new Set(luckCodes.map(([c]) => c.column + " " + c.n + " " + c.k));
  w.LUCK_COLUMNS.forEach((col) => w.LUCK_SIZES.forEach((n) => {
    for (let k = 0; k < w.LUCK_DRAWS; k++) assert.ok(run.has(col + " " + n + " " + k), `${col} ${n} ${k}`);
  }));
});

test("round3 prints what Python's round(v, 3) prints", () => {
  assert.equal(w.round3(0.0625), "0.062");
  assert.equal(w.round3(0.0635), "0.064");
  assert.equal(w.round3(-0.0004), "-0.0");
  assert.equal(w.round3(0.0004), "0.0");
  assert.equal(w.round3(0.1), "0.1");
  assert.equal(w.round3(1), "1.0");
  assert.equal(w.round3(6.5), "6.5");
  assert.equal(w.round3(-0.0789), "-0.079");
});

test("the split-luck presets: coin_flip's one cut, random_number's luckier best of 19, and 2,000 homes where luck nearly vanishes", () => {
  assert.deepEqual(w.LUCK_PRESETS.map((p) => p.key), ["coin-20", "number-20", "number-2000"]);
  const coin = w.luckState("coin_flip", 20, 1), num = w.luckState("random_number", 20, 1);
  assert.equal(coin.nCuts, 1);
  assert.deepEqual([w.round3(coin.train), w.round3(coin.test)], ["0.028", "-0.05"]);
  assert.equal(num.nCuts, 19);
  assert.deepEqual([w.round3(num.train), w.round3(num.test), w.round3(num.cut)], ["0.134", "-0.079", "0.053"]);
  const big = w.luckState("random_number", 2000, 20);
  assert.deepEqual([w.round3(big.meanTrain), w.round3(big.meanTest)], ["0.003", "-0.004"]);
  // At 20 homes, every stump does worse on the test homes than their own average.
  w.LUCK_COLUMNS.forEach((col) => w.luckState(col, 20, 20).tests.forEach((v) => assert.ok(v < 0)));
  const piles = w.LUCK_COLUMNS.map((col) => w.round3(w.luckState(col, 20, 20).meanTrain));
  assert.deepEqual(piles, ["0.056", "0.133", "0.205"]);
});
