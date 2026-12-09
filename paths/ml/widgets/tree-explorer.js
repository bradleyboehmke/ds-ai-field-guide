// Tree explorer, for the Decision Trees and Random Forests lessons.
//
// Markup:
//   <div class="tree-explorer" data-mode="split"></div>     (data-preset: "cut-1335", the default, "no-split" or "odd-sale")
//   <div class="tree-explorer" data-mode="depth"></div>
//   <div class="tree-explorer" data-mode="forest"></div>    (data-preset: "empty", the default, "one-tree", "middle" or "priciest")
//
// All three modes use the ten Ames homes from the Decision Trees lesson, and one
// feature: living area. Each draws the homes as dots (living area across, sale price
// up) and what a tree does with them.
//
// - "split" is an Explainer mode (STYLE_GUIDE.md, "Explainers"): it draws a split's
//   squared error. The learner slides a cut point between the homes, or to "No split".
//   Each side's average price is drawn as a line, and each home's miss from its side's
//   average as a literal square, all on one scale, so a square's area is that home's
//   squared miss and the split's error is their total area. A strip below, on the same
//   living-area axis, plots each visited cut's total, so the curve traces itself out.
//   "Best split" plays the real split scan, every cut left to right, and settles on
//   the cut a tree would choose. The learner can drag a home's price up or down (or
//   Tab to it and press the up and down arrows) and watch the best cut move. The
//   presets' numbers come from tests/widgets/tree-explorer.expected.json through the
//   DATA line, which scripts/build_widget_data.py writes; edited prices are scored by
//   splitScan(), which the tests check against DecisionTreeRegressor(max_depth=1).
// - "depth": the learner sets max_depth (1 to 4, or None). The tree's predictions are
//   drawn as steps, and the code prints its number of leaves and its training error.
// - "forest" is an Explainer mode: a pile of bootstrap trees. "Grow one tree" draws a
//   bootstrap sample of the ten homes, homes.sample(frac=1, replace=True,
//   random_state=k): across the top, each home's column stacks one square per draw,
//   and a home never drawn is greyed out, here and in the plot. A counter tracks the
//   different homes per sample and their running average, which heads to 65% for ten
//   rows (1 - 0.9^10; 63% for a large table). The tree grown on the sample is drawn as
//   faint steps, the forest's average in bold, and the tree's price for the home being
//   priced slides into a pile on the right, on the same price axis, where a bold tick
//   is the pile's average: the forest's price. "Grow 100 trees" grows the rest at
//   once, and scikit-learn's own RandomForestRegressor appears beside the pile as
//   "scikit-learn's run". Ten buttons pick the home to price. Presets: one tree,
//   100 trees pricing a middle home, and 100 pricing the priciest home, where every
//   tree that misses misses low. No random numbers are made here: the 100 samples
//   are recorded by tests/widgets/tree_reference.py and written into DATA by
//   scripts/build_widget_data.py, and each tree is grown by fitTree(), which the
//   tests check against DecisionTreeRegressor at every home.
//
// fitTree(), predict(), splitScan(), bestCut(), splitState(), forestState(), the code each mode shows
// and its printed lines are exported and tested against pandas and scikit-learn in
// tests/widgets/tree-explorer.test.js.
(function () {
  const AREA = [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991];
  const PRICE = [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000];
  // The split mode's presets and the forest mode's bootstrap samples, recorded by
  // tests/widgets/tree_reference.py and written by scripts/build_widget_data.py
  // tree-explorer. Don't edit by hand.
  const DATA = {"split":{"no-split":{"threshold":null,"price":[44000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 39371"],"best":1537.5},"cut-1335":{"threshold":1335,"price":[44000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 16841"],"best":1537.5},"odd-sale":{"threshold":1537.5,"price":[140000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 7493"],"best":1789.5}},"forest":{"nPicks":20,"draws":["5033793524","5895001769","8862872154","8938805399","7518782977","3660984700","9340919141","4963377978","3419583805","5686164818","9401901890","9017172800","6123306145","2006249342","8679608976","8557075617","9951449008","1669064747","3851228821","5283428625","3946720685","9840083218","5404664842","3689687936","2307111443","4672849451","5601630421","3888058912","1956403703","5328091853","5547251397","2702766229","7568379359","4782299363","1965435298","9710988897","5281957640","5633585788","1534217901","9990463048","6758821723","0320139758","6374692674","4015031270","4313043877","3053498159","5843202807","7678830707","0314006620","8564255124","0014656652","9509505495","5767053313","9556408952","5271087196","7857516038","5402976497","6568288179","3079534915","1759030379","1638912178","3220217537","2819351451","4720102635","4676614350","5857866185","4735307602","3557993693","2740874633","6974169816","6280455547","7882106139","8355758085","6208316714","9949593385","8031806210","1770128728","7445809753","5678968443","7348281717","6323677315","3183111394","3236201133","2787008348","1985014195","0434351837","4038999178","6663090833","8014510502","3465821780","2374520302","2244525118","3267149002","5481504493","2053269836","6936524721","4641126692","3935735482","4914769272","1398982454"],"sklearn":[76572.5,138580.0,139643.02,122179.52,103928.88,102818.48,153224.04,181665.0,256840.0,236100.0]}};

  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }
  function sse(a) { if (!a.length) return 0; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return s; }

  // Every cut point between neighbouring distinct values, with each side's rows.
  // Cut points are midpoints, as scikit-learn uses.
  function splitScan(x, y) {
    const idx = x.map((_, i) => i).sort((a, b) => x[a] - x[b]);
    const out = [];
    for (let k = 1; k < idx.length; k++) {
      const lo = x[idx[k - 1]], hi = x[idx[k]];
      if (lo === hi) continue;
      const left = idx.slice(0, k).map((i) => y[i]), right = idx.slice(k).map((i) => y[i]);
      out.push({ threshold: (lo + hi) / 2, left: left, right: right, sse: sse(left) + sse(right) });
    }
    return out;
  }

  // CART for one feature, as DecisionTreeRegressor grows it: at each node, the cut
  // point with the smallest total squared error (the first one, on a tie), until
  // max_depth, or a node whose prices are all equal, or a node of one row.
  function fitTree(x, y, maxDepth, depth) {
    depth = depth || 0;
    const node = { value: mean(y), n: y.length };
    if ((maxDepth !== null && depth >= maxDepth) || y.length < 2 || sse(y) <= 1e-12 * Math.max(1, mean(y) ** 2)) return node;
    let best = null;
    for (const s of splitScan(x, y)) if (!best || s.sse < best.sse * (1 - 1e-12)) best = s;
    if (!best) return node;
    const li = [], ri = [];
    x.forEach((v, i) => (v <= best.threshold ? li : ri).push(i));
    node.threshold = best.threshold;
    node.left = fitTree(li.map((i) => x[i]), li.map((i) => y[i]), maxDepth, depth + 1);
    node.right = fitTree(ri.map((i) => x[i]), ri.map((i) => y[i]), maxDepth, depth + 1);
    return node;
  }
  function predict(node, v) {
    while (node.threshold !== undefined) node = v <= node.threshold ? node.left : node.right;
    return node.value;
  }
  function leaves(node) { return node.threshold === undefined ? 1 : leaves(node.left) + leaves(node.right); }
  function thresholds(node, out) {
    out = out || [];
    if (node.threshold !== undefined) { out.push(node.threshold); thresholds(node.left, out); thresholds(node.right, out); }
    return out;
  }

  // Python's str() of a float that round() returned, and of a whole number.
  function pyFloat(v) { const s = String(v); return /[.e]/.test(s) ? s : s + ".0"; }

  // The code each mode shows, which the tests run in Python.
  // The lines that set the edited prices, from the lesson's homes: one .loc line per
  // home for up to two edits, or the whole column past that.
  function editLines(prices) {
    const changed = [];
    prices.forEach((v, i) => { if (v !== PRICE[i]) changed.push(i); });
    if (!changed.length) return [];
    if (changed.length > 2) return ["homes['sale_price'] = [" + prices.join(", ") + "]"];
    return changed.map((i) => "homes.loc[" + i + ", 'sale_price'] = " + prices[i]);
  }
  // The split mode's code strip, for a cut point (null for no split) and the prices on screen.
  function splitCode(threshold, prices) {
    const pre = editLines(prices || PRICE);
    if (threshold === null) return pre.concat(["print('Squared error (millions):', round(squared_error(homes) / 1e6))"]);
    const t = pyFloat(threshold);
    return pre.concat([
      "left = homes[homes['living_area'] <= " + t + "]",
      "right = homes[homes['living_area'] > " + t + "]",
      "print('Squared error (millions):', round((squared_error(left) + squared_error(right)) / 1e6))"
    ]);
  }
  function depthCode(d) {
    return [
      "tree = DecisionTreeRegressor(max_depth=" + (d === null ? "None" : d) + ", random_state=0)",
      "tree.fit(homes[['living_area']], homes['sale_price'])",
      "print('Leaves:', tree.get_n_leaves())",
      "print('Training RMSE:', round(root_mean_squared_error(homes['sale_price'], tree.predict(homes[['living_area']]))))"
    ];
  }

  // Python's round() to a whole number: halves go to the even neighbour.
  function pyRound(v) {
    const f = Math.floor(v), diff = v - f;
    if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(v);
  }

  // Everything the split mode draws for a cut point (null for no split) and prices:
  // which side each home is on, each side's average, each home's miss and square, and
  // the total, which is the sum of the squares.
  function splitState(threshold, prices) {
    const side = AREA.map((a) => (threshold === null || a <= threshold ? "left" : "right"));
    const left = prices.filter((_, i) => side[i] === "left"), right = prices.filter((_, i) => side[i] === "right");
    const lm = mean(left), rm = right.length ? mean(right) : null;
    const avg = prices.map((_, i) => (side[i] === "left" ? lm : rm));
    const miss = prices.map((v, i) => v - avg[i]);
    const squares = miss.map((m) => m * m);
    return { threshold: threshold, side: side, nLeft: left.length, nRight: right.length, leftMean: lm, rightMean: rm,
             avg: avg, miss: miss, squares: squares, total: sse(left) + sse(right), noSplit: sse(prices) };
  }
  // The cut a depth-1 tree makes for these prices: the first cut point with the
  // smallest total, or null when every price is equal and there's nothing to split.
  function bestCut(prices) {
    const tree = fitTree(AREA, prices, 1);
    return tree.threshold === undefined ? null : tree.threshold;
  }
  // What the split mode's code prints.
  function splitPrinted(threshold, prices) {
    return ["Squared error (millions): " + pyRound(splitState(threshold, prices || PRICE).total / 1e6)];
  }
  const millions = (v) => pyRound(v / 1e6).toLocaleString("en-US");
  const dollars = (v) => "$" + pyRound(v).toLocaleString("en-US");
  const sqft = (t) => t.toLocaleString("en-US") + " sq ft";
  const homesN = (n) => n + (n === 1 ? " home" : " homes");
  // The polite live line, for a cut point and prices.
  function splitLive(threshold, prices) {
    const st = splitState(threshold, prices), best = bestCut(prices);
    if (threshold === null) {
      return "No split: one average for all ten homes, " + dollars(st.leftMean) + ". Total squared error " + millions(st.total) + " million.";
    }
    return "Cut at " + sqft(threshold) + ": " + homesN(st.nLeft) + " left averaging " + dollars(st.leftMean) + ", " +
      st.nRight + " right averaging " + dollars(st.rightMean) + ". Total squared error " + millions(st.total) +
      " million; no split " + millions(st.noSplit) + " million." + (threshold === best ? " This is the best cut." : "");
  }

  // What the lesson's depth code prints for a max_depth.
  function depthPrinted(maxDepth) {
    const tree = fitTree(AREA, PRICE, maxDepth);
    const pred = AREA.map((a) => predict(tree, a));
    let sq = 0; pred.forEach((p, i) => { sq += (PRICE[i] - p) ** 2; });
    return ["Leaves: " + leaves(tree), "Training RMSE: " + pyRound(Math.sqrt(sq / AREA.length))];
  }

  // ---- the forest Explainer: the logic ----
  // No random numbers are made here. Each bootstrap sample is a real pandas draw,
  // homes.sample(frac=1, replace=True, random_state=k) for k < 100, recorded by
  // tests/widgets/tree_reference.py as the ten row labels it drew (one digit each).
  const FOREST = DATA.forest;
  const N_TREES = FOREST.draws.length;
  function fitOnRows(rows) { return fitTree(rows.map((i) => AREA[i]), rows.map((i) => PRICE[i]), null); }
  // The rows sample k drew, in draw order; how many times each home was drawn; and
  // how many different homes it holds.
  function forestRows(k) { return FOREST.draws[k].split("").map(Number); }
  function forestCounts(k) { const c = AREA.map(() => 0); forestRows(k).forEach((r) => { c[r]++; }); return c; }
  function forestDistinct(k) { return forestCounts(k).filter((c) => c > 0).length; }
  // Tree k: grown to full depth on sample k, as DecisionTreeRegressor(random_state=42) grows it.
  const treeCache = [];
  function forestTree(k) { return treeCache[k] || (treeCache[k] = fitOnRows(forestRows(k))); }
  // Everything the forest canvas shows for `count` trees, pricing home `home`: each
  // tree's prediction, their average (the forest's price), how many trees priced the
  // home under or over its sale price, and the distinct homes per sample so far.
  function forestState(count, home) {
    const preds = [];
    for (let k = 0; k < count; k++) preds.push(predict(forestTree(k), AREA[home]));
    let distinct = 0;
    for (let k = 0; k < count; k++) distinct += forestDistinct(k);
    const sold = PRICE[home];
    return { count: count, home: home, preds: preds, mean: count ? mean(preds) : null,
             under: preds.filter((p) => p < sold).length, over: preds.filter((p) => p > sold).length,
             min: count ? Math.min(...preds) : null, max: count ? Math.max(...preds) : null,
             newest: count ? forestDistinct(count - 1) : null,
             // The share of the homes the samples so far held, on average, as a whole percent.
             share: count ? pyRound(100 * distinct / (AREA.length * count)) : null,
             sklearn: FOREST.sklearn[home] };
  }
  // The code strip: the home before any tree; the newest sample and its tree while
  // trees are added one at a time; the lesson's loop once the forest has 100.
  function forestCode(count, home) {
    const at = "homes.loc[[" + home + "], ['living_area']]";
    const fit = "DecisionTreeRegressor(random_state=42).fit(sample[['living_area']], sample['sale_price'])";
    if (count === 0) return ["print(homes.loc[" + home + ", 'living_area'], homes.loc[" + home + ", 'sale_price'])"];
    if (count < N_TREES) {
      return ["sample = homes.sample(frac=1, replace=True, random_state=" + (count - 1) + ")",
              "tree = " + fit,
              "print(sample.index.nunique(), round(tree.predict(" + at + ")[0]))"];
    }
    return ["predictions = []",
            "for k in range(" + count + "):",
            "    sample = homes.sample(frac=1, replace=True, random_state=k)",
            "    tree = " + fit,
            "    predictions.append(tree.predict(" + at + ")[0])",
            "print(round(np.mean(predictions)))"];
  }
  function forestPrinted(count, home) {
    if (count === 0) return [AREA[home] + " " + PRICE[home]];
    const st = forestState(count, home);
    if (count < N_TREES) return [st.newest + " " + pyRound(st.preds[count - 1])];
    return [String(pyRound(st.mean))];
  }
  const homeName = (i) => "home " + i + " (" + sqft(AREA[i]) + ", sold for " + dollars(PRICE[i]) + ")";
  // The polite live line.
  function forestLive(count, home) {
    const st = forestState(count, home);
    if (count === 0) return "No trees yet. Pricing " + homeName(home) + ".";
    const forest = "Forest of " + treesN(count) + ": " + dollars(st.mean) + ".";
    if (count < N_TREES) {
      return "Tree " + count + ", random_state=" + (count - 1) + ": " + st.newest + " of 10 homes drawn; " + st.share +
        "% on average so far. It prices " + homeName(home) + " at " + dollars(st.preds[count - 1]) + ". " + forest;
    }
    const sameWay = st.under === 0 || st.over === 0;
    return "Forest of " + treesN(count) + " prices " + homeName(home) + " at " + dollars(st.mean) + ". Single trees range from " +
      dollars(st.min) + " to " + dollars(st.max) + ": " + st.under + " under, " + st.over + " over" +
      (sameWay && st.under + st.over > 0 ? ", every miss the same way" : "") + ". scikit-learn's run: " + dollars(st.sklearn) + ".";
  }
  const treesN = (n) => n + (n === 1 ? " tree" : " trees");
  // The presets: a home to price and how many trees have grown.
  const FOREST_PRESETS = [
    { key: "one-tree", label: "One tree", home: 6, count: 1,
      note: "One tree, grown on sample 0. It never drew home 6, so home 6 lands in home 7's leaf and gets its price: $182,000, $32,100 too high." },
    { key: "middle", label: "100 trees, middle home", home: 6, count: 100,
      note: "Trees that drew home 6 price it exactly. The rest borrow a neighbor's price, some higher and some lower, so their misses partly cancel and the average lands close." },
    { key: "priciest", label: "100 trees, priciest home", home: 8, count: 100,
      note: "Home 8 sold for $281,000, the most of the ten. A tree that didn't draw it can only use a cheaper home's price, so every miss points down, and averaging can't cancel them." }
  ];
  const FOREST_START = { key: "empty", home: 6, count: 0,
    note: "Press Grow one tree. Each tree draws its own bootstrap sample of the ten homes and grows on it." };

  // ---- drawing ----
  const NS = "http://www.w3.org/2000/svg";
  const W = 640, H = 300, PAD = { l: 64, r: 16, t: 14, b: 40 };
  const XMIN = 700, XMAX = 2100, YMIN = 0, YMAX = 300000;
  const sx = (v) => PAD.l + (v - XMIN) / (XMAX - XMIN) * (W - PAD.l - PAD.r);
  const sy = (v) => H - PAD.b - (v - YMIN) / (YMAX - YMIN) * (H - PAD.t - PAD.b);

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const money = (v) => "$" + Math.round(v).toLocaleString("en-US");

  function axes(svg) {
    const g = el("g", { class: "te-axes" }, svg);
    el("line", { x1: PAD.l, y1: H - PAD.b, x2: W - PAD.r, y2: H - PAD.b }, g);
    el("line", { x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: H - PAD.b }, g);
    for (let v = 800; v <= 2000; v += 200) {
      el("line", { x1: sx(v), y1: H - PAD.b, x2: sx(v), y2: H - PAD.b + 4 }, g);
      el("text", { x: sx(v), y: H - PAD.b + 17, "text-anchor": "middle" }, g).textContent = v.toLocaleString("en-US");
    }
    for (let v = 0; v <= 300000; v += 100000) {
      el("text", { x: PAD.l - 6, y: sy(v) + 4, "text-anchor": "end" }, g).textContent = "$" + (v / 1000) + "k";
    }
    el("text", { x: (PAD.l + W - PAD.r) / 2, y: H - 4, "text-anchor": "middle" }, g).textContent = "Living area (sq ft)";
  }
  function dots(svg) {
    AREA.forEach((a, i) => { el("circle", { cx: sx(a), cy: sy(PRICE[i]), r: 6, class: "te-dot" }, svg); });
  }
  function steps(svg, tree, cls) {
    const cuts = thresholds(tree).sort((a, b) => a - b);
    const edges = [XMIN].concat(cuts, [XMAX]);
    let d = "";
    for (let k = 0; k < edges.length - 1; k++) {
      const v = predict(tree, (edges[k] + edges[k + 1]) / 2);
      d += (k === 0 ? "M" : "L") + sx(edges[k]) + " " + sy(v) + " L" + sx(edges[k + 1]) + " " + sy(v) + " ";
    }
    el("path", { d: d, class: cls }, svg);
  }
  function codeBlock(pre, lines, out) {
    pre.innerHTML = "";
    pre.appendChild(h("span", "te-in", lines.join("\n")));
    pre.appendChild(document.createTextNode("\n"));
    pre.appendChild(h("span", "te-out", out.join("\n")));
  }
  function newSvg(root, label) {
    const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": label, class: "te-plot" });
    root.appendChild(svg);
    return svg;
  }

  // ---- the split Explainer ----
  // Its presets: a cut point (null for no split) and the prices, from DATA.
  const SPLIT_PRESETS = [
    { key: "cut-1335", label: "Cut at 1,335",
      note: "The cut from the code above: six homes on the left, four on the right. Home 0's odd $44,000 sale makes the biggest square on the left. Before you press Best split: will the cut land between the two most expensive homes, or lower?" },
    { key: "no-split", label: "No split",
      note: "One average for all ten homes. The two priciest homes and the $44,000 sale make the biggest squares. Any cut can only shrink the total." },
    { key: "odd-sale", label: "Odd sale at $140k",
      note: "Home 0 now sold for $140,000, like its neighbors, and its huge square is gone. The cut is still 1,537.5, the best one for the lesson's prices. Press Best split: is it still the best?" }
  ];
  function splitPreset(key) {
    const d = DATA.split[key];
    return { key: key, cut: d.threshold, prices: d.price.slice() };
  }
  const CUTS = splitScan(AREA, PRICE).map((s) => s.threshold);
  const SPLIT_HINT = "Slide the cut, or press Best split to watch the tree try every cut. Drag a home's dot up or down to change its price, or Tab to it and use the up and down arrows: $5,000 a press, $25,000 with Shift.";

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let splitMounted = 0;

  function initSplit(root) {
    const id = ++splitMounted;
    // The canvas: homes on top, the strip of totals below, on one living-area axis.
    const SH = 432, MB = 262, ST = 318, SB = 396;
    const ys = (v) => MB - v / YMAX * (MB - PAD.t);
    const k = (MB - PAD.t) / YMAX;   // pixels per dollar, for a square's side
    const start = DATA.split && DATA.split[root.dataset.preset] ? root.dataset.preset : "cut-1335";
    let state = splitPreset(start), visited = new Set([String(state.cut)]), drawn = null, anim = 0, scanning = false;
    let dragging = null, focus = null, hover = null;

    const bar = h("div", "te-controls"); root.appendChild(bar);
    const presetButtons = SPLIT_PRESETS.map((p) => {
      const b = h("button", "te-chip", p.label); b.type = "button"; b.dataset.key = p.key;
      b.addEventListener("click", () => load(p.key));
      bar.appendChild(b);
      return b;
    });
    const resetButton = h("button", "te-chip", "Reset"); resetButton.type = "button"; bar.appendChild(resetButton);
    resetButton.addEventListener("click", () => load(start));

    const svg = el("svg", { viewBox: "0 0 " + W + " " + SH, class: "te-plot te-split", role: "group",
      "aria-label": "The ten homes, each side's average price, and each home's miss drawn as a square. Below, the total squared error for each cut point tried.",
      "aria-describedby": "te-split-live-" + id });
    root.appendChild(svg);
    const gAxes = el("g", { class: "te-axes", "aria-hidden": "true" }, svg);
    const gStripAxes = el("g", { class: "te-axes", "aria-hidden": "true" }, svg);
    const gSquares = el("g", { "aria-hidden": "true" }, svg);
    const gAvg = el("g", { "aria-hidden": "true" }, svg);
    const cutLine = el("line", { class: "te-cut", "aria-hidden": "true" }, svg);
    const gStrip = el("g", { "aria-hidden": "true" }, svg);
    const gDots = el("g", null, svg);
    const gLabels = el("g", { "aria-hidden": "true", class: "te-labels" }, svg);

    // Axes, drawn once.
    el("line", { x1: PAD.l, y1: MB, x2: W - PAD.r, y2: MB }, gAxes);
    el("line", { x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: MB }, gAxes);
    for (let v = 800; v <= 2000; v += 200) {
      el("line", { x1: sx(v), y1: MB, x2: sx(v), y2: MB + 4 }, gAxes);
      el("text", { x: sx(v), y: MB + 17, "text-anchor": "middle" }, gAxes).textContent = v.toLocaleString("en-US");
    }
    for (let v = 0; v <= YMAX; v += 100000) {
      el("text", { x: PAD.l - 6, y: ys(v) + 4, "text-anchor": "end" }, gAxes).textContent = "$" + (v / 1000) + "k";
    }
    el("text", { x: (PAD.l + W - PAD.r) / 2, y: MB + 33, "text-anchor": "middle" }, gAxes).textContent = "Living area (sq ft)";
    el("line", { x1: PAD.l, y1: SB, x2: W - PAD.r, y2: SB }, gStripAxes);
    el("line", { x1: PAD.l, y1: ST, x2: PAD.l, y2: SB }, gStripAxes);
    el("text", { x: PAD.l + 6, y: ST - 6 }, gStripAxes).textContent = "Total squared error (millions) at each cut you've tried";
    CUTS.forEach((t) => el("line", { x1: sx(t), y1: SB, x2: sx(t), y2: SB + 4 }, gStripAxes));
    const stripTop = el("text", { x: PAD.l - 6, y: ST + 4, "text-anchor": "end" }, gStripAxes);
    el("text", { x: PAD.l - 6, y: SB + 4, "text-anchor": "end" }, gStripAxes).textContent = "0";
    el("text", { x: (PAD.l + W - PAD.r) / 2, y: SB + 22, "text-anchor": "middle" }, gStripAxes).textContent = "Cut point (sq ft)";

    const squareEls = AREA.map(() => el("rect", { class: "te-square" }, gSquares));
    const leftLine = el("line", { class: "te-step" }, gAvg), rightLine = el("line", { class: "te-step" }, gAvg);
    const leftText = el("text", { class: "te-avg-label" }, gLabels), rightText = el("text", { class: "te-avg-label", "text-anchor": "end" }, gLabels);
    const dotEls = AREA.map((a, i) => {
      const g = el("g", { class: "te-home", tabindex: "0", role: "img", "aria-roledescription": "movable point",
        "aria-describedby": "te-split-hint-" + id }, gDots);
      g.dataset.i = i;
      el("circle", { r: 13, class: "te-hit" }, g);
      el("circle", { r: 6, class: "te-dot" }, g);
      return g;
    });

    const ctl = h("div", "te-controls");
    const lab = h("label", "te-slider");
    lab.appendChild(h("span", null, "Cut point"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: CUTS.length, step: 1 });
    lab.appendChild(input);
    const val = h("span", "te-val"); lab.appendChild(val);
    ctl.appendChild(lab);
    const bestButton = h("button", "te-chip", "Best split"); bestButton.type = "button"; ctl.appendChild(bestButton);
    root.appendChild(ctl);
    const gauge = h("p", "te-gauge"); root.appendChild(gauge);
    const info = h("p", "te-info"); root.appendChild(info);
    const pre = h("pre", "te-code"); root.appendChild(pre);
    const note = h("p", "te-note"); root.appendChild(note);
    const hint = h("p", "te-hint", SPLIT_HINT); hint.id = "te-split-hint-" + id; root.appendChild(hint);
    const live = h("p", "te-live"); live.id = "te-split-live-" + id; live.setAttribute("aria-live", "polite"); root.appendChild(live);

    // The geometry on screen: each home's price and the average it's measured from,
    // the two averages, and the cut's x (the right edge for no split).
    function target() {
      const st = splitState(state.cut, state.prices);
      return { price: state.prices.slice(), avg: st.avg.slice(), lm: st.leftMean,
               rm: st.rightMean === null ? st.leftMean : st.rightMean,
               cx: state.cut === null ? W - PAD.r : sx(state.cut) };
    }
    function paint(g) {
      AREA.forEach((a, i) => {
        const side = Math.abs(g.price[i] - g.avg[i]) * k, x = sx(a);
        const right = x + side <= W - PAD.r;
        Object.entries({ x: right ? x : x - side, y: ys(Math.max(g.price[i], g.avg[i])), width: side, height: side })
          .forEach(([n, v]) => squareEls[i].setAttribute(n, v));
        dotEls[i].setAttribute("transform", "translate(" + x + "," + ys(g.price[i]) + ")");
      });
      Object.entries({ x1: PAD.l, x2: g.cx, y1: ys(g.lm), y2: ys(g.lm) }).forEach(([n, v]) => leftLine.setAttribute(n, v));
      Object.entries({ x1: g.cx, x2: W - PAD.r, y1: ys(g.rm), y2: ys(g.rm) }).forEach(([n, v]) => rightLine.setAttribute(n, v));
      Object.entries({ x1: g.cx, x2: g.cx, y1: PAD.t, y2: MB }).forEach(([n, v]) => cutLine.setAttribute(n, v));
      const none = g.cx >= W - PAD.r - 0.5;
      cutLine.style.display = none ? "none" : "";
      rightLine.style.display = none ? "none" : "";
      rightText.style.display = none ? "none" : "";
      leftText.setAttribute("x", PAD.l + 4); leftText.setAttribute("y", ys(g.lm) - 6);
      rightText.setAttribute("x", W - PAD.r - 4); rightText.setAttribute("y", ys(g.rm) - 6);
    }

    // The strip: each visited cut's total, the no-split level dashed, the current cut ringed.
    function strip() {
      while (gStrip.firstChild) gStrip.removeChild(gStrip.firstChild);
      const scan = splitScan(AREA, state.prices), none = sse(state.prices);
      const top = Math.max(1e10, Math.ceil(Math.max(none, ...scan.map((s) => s.sse)) / 1e10) * 1e10);
      const yv = (v) => SB - v / top * (SB - ST);
      stripTop.textContent = (top / 1e6).toLocaleString("en-US");
      el("line", { x1: PAD.l, x2: W - PAD.r, y1: yv(none), y2: yv(none), class: "te-none" }, gStrip);
      el("text", { x: W - PAD.r - 2, y: yv(none) - 4, "text-anchor": "end", class: "te-strip-label" }, gStrip).textContent =
        "no split " + millions(none);
      const seen = scan.filter((s) => visited.has(String(s.threshold)));
      if (seen.length > 1) el("polyline", { points: seen.map((s) => sx(s.threshold) + "," + yv(s.sse)).join(" "), class: "te-trace" }, gStrip);
      const best = bestCut(state.prices), all = seen.length === scan.length;
      seen.forEach((s) => {
        const cur = s.threshold === state.cut, least = all && s.threshold === best;
        el("circle", { cx: sx(s.threshold), cy: yv(s.sse), r: cur ? 6 : 4, class: "te-pt" + (cur ? " te-cur" : "") + (least ? " te-least" : "") }, gStrip);
        if (cur || least) {
          el("text", { x: sx(s.threshold), y: yv(s.sse) - 10, "text-anchor": "middle", class: "te-strip-label" + (cur ? " te-strip-cur" : "") }, gStrip)
            .textContent = millions(s.sse) + (least ? " least" : "");
        }
      });
    }

    function isPreset() {
      const p = DATA.split[state.key];
      return p.threshold === state.cut && p.price.every((v, i) => v === state.prices[i]);
    }
    function homeLine(i, st) {
      return "Home " + i + " (" + sqft(AREA[i]) + ", " + dollars(state.prices[i]) + "): miss " + dollars(Math.abs(st.miss[i])) +
        " from the " + (state.cut === null ? "" : st.side[i] + " ") + "average, a square of " + millions(st.squares[i]) + " million";
    }
    function showInfo() {
      const st = splitState(state.cut, state.prices), i = hover !== null ? hover : focus;
      info.textContent = i === null ? "Hover or focus a home to see its square." : homeLine(i, st) + " of the " + millions(st.total) + " million total.";
      squareEls.forEach((r, j) => r.classList.toggle("te-hl", j === i));
    }

    function readout(announce) {
      const st = splitState(state.cut, state.prices), best = bestCut(state.prices), preset = isPreset();
      const edited = state.prices.some((v, i) => v !== DATA.split[state.key].price[i]);
      input.value = state.cut === null ? 0 : CUTS.indexOf(state.cut) + 1;
      val.textContent = state.cut === null ? "No split" : sqft(state.cut);
      input.setAttribute("aria-valuetext", val.textContent);
      leftText.textContent = (state.cut === null ? "average " : "left average ") + dollars(st.leftMean);
      rightText.textContent = st.rightMean === null ? "" : "right average " + dollars(st.rightMean);
      gauge.textContent = "Total squared error: " + millions(st.total) + " million, the area of the ten squares. No split: " + millions(st.noSplit) + " million.";
      pre.innerHTML = "";
      pre.appendChild(h("span", "te-in", splitCode(state.cut, state.prices).join("\n")));
      pre.appendChild(document.createTextNode("\n"));
      pre.appendChild(h("span", "te-out", (preset ? DATA.split[state.key].printed : splitPrinted(state.cut, state.prices)).join("\n")));
      if (best === null) note.textContent = "Every home has the same price, so every square is empty and no cut can help: a tree wouldn't split at all.";
      else if (state.cut === best) note.textContent = "This is the cut a tree would choose: no other cut point leaves less total area." +
        (edited || state.key === "odd-sale" ? "" : " One big miss makes one huge square, which outweighs several small ones.");
      else if (preset) note.textContent = SPLIT_PRESETS.find((p) => p.key === state.key).note;
      else if (edited) note.textContent = "Your edited prices, starting from " + SPLIT_PRESETS.find((p) => p.key === state.key).label +
        ". Every square and the strip are rescored; press Best split to see where the tree would cut now.";
      else note.textContent = state.cut === null ? "One average for all ten homes." :
        homesN(st.nLeft) + " on the left, " + st.nRight + " on the right. Each square's area is that home's squared miss.";
      AREA.forEach((a, i) => dotEls[i].setAttribute("aria-label", homeLine(i, st)));
      presetButtons.forEach((b) => { const on = b.dataset.key === state.key && preset; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      bestButton.setAttribute("aria-pressed", scanning);
      strip();
      showInfo();
      if (announce) live.textContent = splitLive(state.cut, state.prices);
    }

    function stop() { cancelAnimationFrame(anim); scanning = false; }
    // Ease from what's on screen to the state's geometry, then call done.
    function animate(dur, done) {
      cancelAnimationFrame(anim);
      const to = target(), from = drawn;
      if (!from || reduced() || !dur) { paint(to); drawn = to; if (done) done(); return; }
      const t0 = performance.now();
      const lerp = (a, b, t) => a + (b - a) * t;
      function frame(now) {
        const t = ease(Math.min(1, (now - t0) / dur));
        const g = { price: to.price.map((v, i) => lerp(from.price[i], v, t)), avg: to.avg.map((v, i) => lerp(from.avg[i], v, t)),
                    lm: lerp(from.lm, to.lm, t), rm: lerp(from.rm, to.rm, t), cx: lerp(from.cx, to.cx, t) };
        paint(g); drawn = t < 1 ? g : to;
        if (t < 1) anim = requestAnimationFrame(frame); else if (done) done();
      }
      anim = requestAnimationFrame(frame);
    }

    function load(key) {
      stop();
      state = splitPreset(key);
      visited = new Set([String(state.cut)]);
      readout(true);
      animate(700);
    }
    // The reader's own moves redraw at once: their hand is the motion.
    function change(announce) {
      stop();
      readout(announce);
      animate(0);
    }
    function setCut(c) { state.cut = c; visited.add(String(c)); }

    // Best split: the real scan, every cut left to right, then the best one.
    function playScan() {
      stop();
      const best = bestCut(state.prices);
      if (best === null) { readout(true); return; }
      if (reduced()) { CUTS.forEach((c) => visited.add(String(c))); setCut(best); readout(true); animate(0); return; }
      scanning = true;
      live.textContent = "Trying every cut point from left to right.";
      const order = CUTS.concat([best]);
      let j = 0;
      (function next() {
        if (!scanning) return;
        if (j === order.length) { scanning = false; readout(true); return; }
        setCut(order[j]);
        const last = j === order.length - 1;
        j++;
        readout(false);
        animate(last ? 500 : 170, next);
      })();
    }

    input.addEventListener("input", () => { const v = Number(input.value); setCut(v === 0 ? null : CUTS[v - 1]); change(true); });
    bestButton.addEventListener("click", playScan);

    function toSvg(evt) {
      const m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return p.matrixTransform(m);
    }
    const homeOf = (t) => { const g = t.closest && t.closest(".te-home"); return g ? Number(g.dataset.i) : null; };
    const clampPrice = (v) => Math.max(0, Math.min(YMAX, v));
    svg.addEventListener("pointerdown", (evt) => {
      if (!evt.isPrimary || evt.button !== 0) return;
      const i = homeOf(evt.target);
      if (i === null) return;
      evt.preventDefault();
      dragging = i;
      svg.setPointerCapture(evt.pointerId);
      dotEls[i].focus({ preventScroll: true });
    });
    svg.addEventListener("pointermove", (evt) => {
      if (dragging !== null) {
        state.prices[dragging] = clampPrice(Math.round((MB - toSvg(evt).y) / k / 1000) * 1000);
        change(false);
        return;
      }
      const i = homeOf(evt.target);
      if (i !== hover) { hover = i; showInfo(); }
    });
    svg.addEventListener("pointerleave", () => { if (hover !== null) { hover = null; showInfo(); } });
    const drop = () => { if (dragging === null) return; dragging = null; readout(true); };
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);
    svg.addEventListener("focusin", (evt) => { focus = homeOf(evt.target); showInfo(); });
    svg.addEventListener("focusout", () => { focus = null; showInfo(); });
    svg.addEventListener("keydown", (evt) => {
      const i = homeOf(evt.target);
      const dir = { ArrowUp: 1, ArrowDown: -1 }[evt.key];
      if (i === null || !dir) return;
      evt.preventDefault();
      // Step to the next multiple of $5,000 (or $25,000 with Shift), so $102,776 goes to $105,000 or $100,000.
      const by = evt.shiftKey ? 25000 : 5000, v = state.prices[i];
      state.prices[i] = clampPrice(dir > 0 ? Math.floor(v / by) * by + by : Math.ceil(v / by) * by - by);
      change(true);
    });

    load(start);
  }

  function initDepth(root) {
    const OPTIONS = [1, 2, 3, 4, null];
    let d = 1;
    const svg = newSvg(root, "The ten homes and a tree's predictions, drawn as steps.");
    const bar = h("div", "te-controls");
    bar.appendChild(h("span", "te-label", "max_depth"));
    OPTIONS.forEach((o) => {
      const b = h("button", "te-chip", o === null ? "None" : String(o)); b.type = "button";
      b.addEventListener("click", () => { d = o; render(); });
      b.dataset.key = String(o);
      bar.appendChild(b);
    });
    root.appendChild(bar);
    const pre = h("pre", "te-code"); root.appendChild(pre);
    const note = h("p", "te-note"); root.appendChild(note);

    function render() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      axes(svg);
      const tree = fitTree(AREA, PRICE, d);
      steps(svg, tree, "te-step");
      dots(svg);
      bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.key === String(d)));
      codeBlock(pre, depthCode(d), depthPrinted(d));
      const n = leaves(tree);
      note.textContent = n === AREA.length
        ? "One leaf per home: the tree predicts every training price exactly, including the one odd sale. That's memorizing, not learning."
        : n + " leaves, so " + n + " different predictions. Each step is the average price of the homes in that leaf.";
    }
    render();
  }

  let forestMounted = 0;
  function initForest(root) {
    const id = ++forestMounted;
    // The canvas: the samples' stacks on top, the homes and the trees below, and the
    // pile of single-tree predictions on the right, on the homes' price axis.
    const FH = 448, ST = 28, SB = 92, PT = 124, PB = 404, L = 64, R = 420;
    const PX0 = 452, PX1 = 592, SKX = 610;
    const fx = (v) => L + (v - XMIN) / (XMAX - XMIN) * (R - L);
    const fy = (v) => PB - v / YMAX * (PB - PT);
    const COLW = (R - L) / AREA.length, SQ = 11, SQGAP = 13;
    const colX = (i) => L + COLW * (i + 0.5);
    // Each sale price's row in the pile, nudged apart where two prices sit within 4.5 px.
    const ROWY = (function () {
      const order = AREA.map((_, i) => i).sort((a, b) => PRICE[a] - PRICE[b]), out = [];
      let last = Infinity;
      order.forEach((i) => { let y = fy(PRICE[i]); if (last - y < 4.5) y = last - 4.5; out[i] = y; last = y; });
      return out;
    })();
    const rowOf = (v) => PRICE.indexOf(v);
    const startKey = FOREST_PRESETS.some((p) => p.key === root.dataset.preset) ? root.dataset.preset : "empty";
    const presetOf = (key) => FOREST_PRESETS.find((p) => p.key === key) || FOREST_START;
    let state = { key: startKey, home: presetOf(startKey).home, count: presetOf(startKey).count };
    let anim = 0, finish = null;

    const bar = h("div", "te-controls"); root.appendChild(bar);
    const presetButtons = FOREST_PRESETS.map((p) => {
      const b = h("button", "te-chip", p.label); b.type = "button"; b.dataset.key = p.key;
      b.addEventListener("click", () => load(p.key));
      bar.appendChild(b);
      return b;
    });
    const resetButton = h("button", "te-chip", "Start over"); resetButton.type = "button"; bar.appendChild(resetButton);
    resetButton.addEventListener("click", () => load("empty"));

    const svg = el("svg", { viewBox: "0 0 " + W + " " + FH, class: "te-plot te-forest", role: "img",
      "aria-describedby": "te-forest-live-" + id });
    root.appendChild(svg);
    const gAxes = el("g", { class: "te-axes" }, svg);
    const gStack = el("g", null, svg), gTrees = el("g", null, svg), gAvg = el("g", null, svg), gDots = el("g", null, svg);
    const gTick = el("g", null, svg), gPile = el("g", null, svg), gOver = el("g", null, svg);

    // Axes and headings, drawn once.
    el("line", { x1: L, y1: SB, x2: R, y2: SB }, gAxes);
    AREA.forEach((a, i) => { el("text", { x: colX(i), y: SB + 13, "text-anchor": "middle" }, gAxes).textContent = String(i); });
    el("text", { x: PX0 - 8, y: 14, class: "te-head" }, gAxes).textContent = "Different homes per sample";
    el("line", { x1: L, y1: PB, x2: R, y2: PB }, gAxes);
    el("line", { x1: L, y1: PT, x2: L, y2: PB }, gAxes);
    for (let v = 800; v <= 2000; v += 400) {
      el("line", { x1: fx(v), y1: PB, x2: fx(v), y2: PB + 4 }, gAxes);
      el("text", { x: fx(v), y: PB + 17, "text-anchor": "middle" }, gAxes).textContent = v.toLocaleString("en-US");
    }
    for (let v = 0; v <= YMAX; v += 100000) {
      el("text", { x: L - 6, y: fy(v) + 4, "text-anchor": "end" }, gAxes).textContent = "$" + (v / 1000) + "k";
      el("line", { x1: L, y1: fy(v), x2: W - 4, y2: fy(v), class: "te-grid" }, gAxes);
    }
    el("text", { x: (L + R) / 2, y: PB + 33, "text-anchor": "middle" }, gAxes).textContent = "Living area (sq ft)";
    el("line", { x1: PX0, y1: PT, x2: PX0, y2: PB }, gAxes);
    el("text", { x: PX0, y: PT - 8, class: "te-head" }, gAxes).textContent = "Each tree's price";
    el("text", { x: (PX0 + PX1) / 2, y: PB + 17, "text-anchor": "middle" }, gAxes).textContent = "pile of trees";
    const skHead = el("text", { y: PB + 17, "text-anchor": "end", class: "te-sk-label" }, gAxes);
    el("tspan", { x: W - 2 }, skHead).textContent = "scikit-";
    el("tspan", { x: W - 2, dy: 12 }, skHead).textContent = "learn's run";

    // The distinct-homes counter: a 0 to 10 scale, the newest sample's count, the
    // running average, and 6.5 (1 - 0.9^10 of ten), where the average heads.
    const CX0 = PX0 - 8, CX1 = W - 12, cx = (v) => CX0 + v / 10 * (CX1 - CX0), CY = 62;
    el("line", { x1: CX0, x2: CX1, y1: CY, y2: CY }, gAxes);
    [0, 5, 10].forEach((v) => { el("text", { x: cx(v), y: CY + 15, "text-anchor": "middle" }, gAxes).textContent = String(v); });
    el("line", { x1: cx(6.513), x2: cx(6.513), y1: CY - 6, y2: CY + 17, class: "te-expect" }, gAxes);
    el("text", { x: cx(6.513), y: CY + 28, "text-anchor": "middle", class: "te-small" }, gAxes).textContent = "65% expected";
    const newestMark = el("circle", { r: 5, cy: CY, class: "te-newest" }, gStack);
    const avgMark = el("path", { class: "te-share" }, gStack);
    const counterText = el("text", { x: CX0, y: 34, class: "te-counter" }, gStack);

    // Stacks: one square per draw in each home's column, over a dashed slot that
    // fills grey when the home wasn't drawn.
    const slotEls = AREA.map((a, i) => el("rect", { x: colX(i) - SQ / 2, y: SB - 2 - SQ, width: SQ, height: SQ, class: "te-slot" }, gStack));
    const stackEls = AREA.map((a, i) => [0, 1, 2, 3, 4].map(() => el("rect", { class: "te-stack" }, gStack)));
    const stackHead = el("text", { x: L, y: 14, class: "te-head" }, gStack);

    // Homes, the priced home's marker, the trees, the average, the pile.
    const homeLine = el("line", { y1: PT, y2: PB, class: "te-priced" }, gDots);
    const dotEls = AREA.map((a, i) => el("circle", { cx: fx(a), cy: fy(PRICE[i]), r: 6, class: "te-dot" }, gDots));
    const soldMark = el("path", { class: "te-sold" }, gPile);
    const soldText = el("text", { x: PX0 - 13, "text-anchor": "end", class: "te-sold-label" }, gPile);
    soldText.textContent = "sold";
    const pileEls = [];
    const avgTick = el("line", { x1: PX0 - 2, x2: PX1 + 6, class: "te-forest-avg" }, gTick);
    const skTick = el("line", { x1: SKX, x2: SKX + 16, class: "te-sk" }, gTick);
    const flyer = el("circle", { r: 4, class: "te-flyer" }, gOver);

    const homeBar = h("div", "te-controls");
    homeBar.appendChild(h("span", "te-label", "Price the home at"));
    const homeButtons = AREA.map((a, i) => {
      const b = h("button", "te-chip te-home-chip", a.toLocaleString("en-US")); b.type = "button";
      b.setAttribute("aria-label", "Price home " + i + ", " + sqft(a));
      b.addEventListener("click", () => setHome(i));
      homeBar.appendChild(b);
      return b;
    });
    homeBar.appendChild(h("span", "te-label", "sq ft"));
    root.appendChild(homeBar);
    const growBar = h("div", "te-controls");
    const oneButton = h("button", "te-chip", "Grow one tree"); oneButton.type = "button"; growBar.appendChild(oneButton);
    const allButton = h("button", "te-chip", "Grow " + N_TREES + " trees"); allButton.type = "button"; growBar.appendChild(allButton);
    oneButton.addEventListener("click", growOne);
    allButton.addEventListener("click", growAll);
    root.appendChild(growBar);
    const gauge = h("p", "te-gauge"); root.appendChild(gauge);
    const pre = h("pre", "te-code"); root.appendChild(pre);
    const note = h("p", "te-note"); root.appendChild(note);
    const hint = h("p", "te-hint"); root.appendChild(hint);
    const live = h("p", "te-live"); live.id = "te-forest-live-" + id; live.setAttribute("aria-live", "polite"); root.appendChild(live);

    // How wide one tree is in the pile, fixed from the full forest for this home so
    // the pile never rescales as it grows.
    function unitFor(home) {
      const st = forestState(N_TREES, home), n = {};
      st.preds.forEach((p) => { n[p] = (n[p] || 0) + 1; });
      return Math.min(8, (PX1 - PX0 - 4) / Math.max(...Object.values(n)));
    }

    // Draw the stacks for sample k (null: none), each column's height eased from `from` counts by t.
    function paintStacks(counts, from, t) {
      stackEls.forEach((list, i) => {
        const to = counts ? counts[i] : 0, was = from ? from[i] : 0;
        list.forEach((r, j) => {
          const a = j < was ? 1 : 0, b = j < to ? 1 : 0, size = SQ * (a + (b - a) * t);
          r.style.display = size > 0.1 ? "" : "none";
          Object.entries({ x: colX(i) - size / 2, y: SB - 2 - j * SQGAP - (SQ + size) / 2, width: size, height: size })
            .forEach(([n, v]) => r.setAttribute(n, v));
        });
        slotEls[i].classList.toggle("te-none-drawn", !!counts && to === 0 && t >= 0.5);
      });
    }
    function paintCounter(st) {
      if (!st.count) { newestMark.style.display = "none"; avgMark.style.display = "none"; counterText.textContent = "No samples yet"; return; }
      newestMark.style.display = ""; avgMark.style.display = "";
      newestMark.setAttribute("cx", cx(st.newest));
      const ax = cx(st.share / 10);
      avgMark.setAttribute("d", "M" + ax + " " + (CY - 3) + " l-5 -9 h10 z");
      counterText.textContent = "Newest: " + st.newest + " of 10. Average: " + st.share + "%";
    }
    // The trees' steps: every tree faint, the newest dashed; and the forest's average.
    function paintTrees(count, newestOpacity) {
      while (gTrees.firstChild) gTrees.removeChild(gTrees.firstChild);
      while (gAvg.firstChild) gAvg.removeChild(gAvg.firstChild);
      for (let k = 0; k < count; k++) {
        const path = stepPath(forestTree(k));
        const e = el("path", { d: path, class: k === count - 1 && count < N_TREES ? "te-step te-latest" : "te-faint" }, gTrees);
        if (k === count - 1 && newestOpacity !== undefined) e.setAttribute("opacity", newestOpacity);
      }
      if (count > 1) el("path", { d: avgPath(count), class: "te-avg" }, gAvg);
    }
    function stepPath(tree) {
      const cuts = thresholds(tree).sort((a, b) => a - b), edges = [XMIN].concat(cuts, [XMAX]);
      let d = "";
      for (let k = 0; k < edges.length - 1; k++) {
        const v = predict(tree, (edges[k] + edges[k + 1]) / 2);
        d += (k === 0 ? "M" : "L") + fx(edges[k]) + " " + fy(v) + " L" + fx(edges[k + 1]) + " " + fy(v) + " ";
      }
      return d;
    }
    // The average of the first `count` trees is a step too: it changes only at a cut
    // point of one of them.
    function avgPath(count) {
      const cuts = new Set();
      for (let k = 0; k < count; k++) thresholds(forestTree(k)).forEach((c) => cuts.add(c));
      const edges = [XMIN].concat([...cuts].sort((a, b) => a - b), [XMAX]);
      let d = "";
      for (let j = 0; j < edges.length - 1; j++) {
        const at = (edges[j] + edges[j + 1]) / 2;
        let s = 0; for (let k = 0; k < count; k++) s += predict(forestTree(k), at);
        d += (j === 0 ? "M" : "L") + fx(edges[j]) + " " + fy(s / count) + " L" + fx(edges[j + 1]) + " " + fy(s / count) + " ";
      }
      return d;
    }
    // The pile: tree k's prediction as a mark in its price's row, in order of k.
    function paintPile(preds, m, unit) {
      while (pileEls.length < m) pileEls.push(el("rect", { height: 3.6, class: "te-pile" }, gPile));
      const seen = {};
      pileEls.forEach((r, k) => {
        if (k >= m) { r.style.display = "none"; return; }
        const row = rowOf(preds[k]), j = seen[row] = (seen[row] || 0) + 1;
        r.style.display = "";
        Object.entries({ x: PX0 + 2 + (j - 1) * unit, y: ROWY[row] - 1.8, width: Math.max(1, unit - 0.6) }).forEach(([n, v]) => r.setAttribute(n, v));
      });
    }
    // Where tree k's mark goes in the pile.
    function pileSpot(preds, k, unit) {
      const row = rowOf(preds[k]); let j = 0;
      for (let q = 0; q <= k; q++) if (preds[q] === preds[k]) j++;
      return [PX0 + 2 + (j - 1) * unit + unit / 2, ROWY[row]];
    }
    function paintAvg(v, opacity) {
      avgTick.setAttribute("y1", fy(v)); avgTick.setAttribute("y2", fy(v));
      avgTick.setAttribute("opacity", opacity);
    }
    function paintHome(home) {
      const a = fx(AREA[home]);
      homeLine.setAttribute("x1", a); homeLine.setAttribute("x2", a);
      const y = fy(PRICE[home]);
      soldMark.setAttribute("d", "M" + (PX0 - 1) + " " + y + " l-9 -5 v10 z");
      soldText.setAttribute("y", y + 4);
      dotEls.forEach((d, i) => d.classList.toggle("te-priced-dot", i === home));
    }

    // The whole picture for the state, with nothing in motion. Every animation ends
    // by calling it, so an interrupted one can always jump to its end.
    function still() {
      const st = forestState(state.count, state.home), unit = unitFor(state.home);
      const counts = state.count ? forestCounts(state.count - 1) : null;
      paintStacks(counts, counts, 1);
      AREA.forEach((a, i) => dotEls[i].classList.toggle("te-out", !!counts && counts[i] === 0));
      paintCounter(st);
      paintTrees(state.count);
      paintPile(st.preds, state.count, unit);
      paintHome(state.home);
      if (st.count) paintAvg(st.mean, 1); else paintAvg(0, 0);
      const done = state.count >= N_TREES;
      skTick.setAttribute("y1", fy(st.sklearn)); skTick.setAttribute("y2", fy(st.sklearn));
      skTick.setAttribute("opacity", done ? 1 : 0); skHead.setAttribute("opacity", done ? 1 : 0);
      flyer.setAttribute("opacity", 0);
      stackHead.textContent = sampleHead(state.count);
    }

    function readout() {
      const st = forestState(state.count, state.home), preset = presetOf(state.key);
      const isPreset = preset.home === state.home && preset.count === state.count;
      pre.innerHTML = "";
      pre.appendChild(h("span", "te-in", forestCode(state.count, state.home).join("\n")));
      pre.appendChild(document.createTextNode("\n"));
      pre.appendChild(h("span", "te-out", forestPrinted(state.count, state.home).join("\n")));
      gauge.textContent = state.count === 0
        ? "Pricing " + homeName(state.home) + "."
        : "Forest of " + treesN(state.count) + ": " + dollars(st.mean) + " for " + homeName(state.home) +
          (state.count >= N_TREES ? ". scikit-learn's run: " + dollars(st.sklearn) + "." : ".");
      if (isPreset) note.textContent = preset.note;
      else if (state.count >= N_TREES) {
        note.textContent = st.under === 0 || st.over === 0
          ? "Every tree that missed this home missed the same way, so the average can't cancel the misses."
          : st.under + " trees priced it under, " + st.over + " over: the misses point different ways, so they partly cancel.";
      } else if (state.count === 0) note.textContent = FOREST_START.note;
      else note.textContent = "The pile is the prices single trees gave this home. The bold tick is their average, the forest's price.";
      hint.textContent = state.count >= N_TREES
        ? "Pick another home to price. The pile and the average are redrawn from the same 100 trees."
        : state.count >= FOREST.nPicks
          ? "The first " + FOREST.nPicks + " trees grow one at a time. Grow " + N_TREES + " trees draws the rest."
          : "Each sample draws ten homes with replacement: a home drawn twice stacks two squares; one never drawn is greyed out, and so is its dot.";
      oneButton.disabled = state.count >= FOREST.nPicks;
      allButton.disabled = state.count >= N_TREES;
      presetButtons.forEach((b) => { const on = b.dataset.key === state.key && isPreset; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      homeButtons.forEach((b, i) => { const on = i === state.home; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      svg.setAttribute("aria-label", "The ten homes drawn into the newest bootstrap sample, each tree's predictions as faint steps with their average in bold, and a pile of each tree's price for home " + state.home + ".");
      live.textContent = forestLive(state.count, state.home);
    }

    // Run frames for `dur` ms; `frame` gets the elapsed ms. Reduced motion skips to the end.
    function play(dur, frame) {
      cancel();
      if (reduced()) { still(); return; }
      const t0 = performance.now();
      finish = still;
      function step(now) {
        const ms = now - t0;
        frame(Math.min(ms, dur));
        if (ms < dur) anim = requestAnimationFrame(step);
        else { finish = null; still(); }
      }
      anim = requestAnimationFrame(step);
    }
    function cancel() {
      cancelAnimationFrame(anim);
      if (finish) { const f = finish; finish = null; f(); }
    }
    const sampleHead = (n) => (n ? "Sample " + n + " (random_state=" + (n - 1) + "): squares are draws" : "Homes 0 to 9: no sample drawn yet");
    const clamp = (t) => Math.max(0, Math.min(1, t));
    const lerp = (a, b, t) => a + (b - a) * t;

    function load(key) {
      cancel();
      const from = state.count ? forestState(state.count, state.home).mean : null;
      const p = presetOf(key);
      state = { key: key, home: p.home, count: p.count };
      readout();
      easeAvg(from);
    }
    // Ease the average tick from `from` (null: nothing on screen) to the state's.
    function easeAvg(from) {
      const to = state.count ? forestState(state.count, state.home).mean : null;
      still();
      if (from === null || to === null) return;
      paintAvg(from, 1);
      play(700, (ms) => paintAvg(lerp(from, to, ease(clamp(ms / 700))), 1));
    }
    function setHome(i) {
      cancel();
      const from = state.count ? forestState(state.count, state.home).mean : null;
      state.home = i;
      readout();
      easeAvg(from);
    }
    // One tree: its sample stacks, its steps appear, and its price for the home slides into the pile.
    function growOne() {
      cancel();
      if (state.count >= FOREST.nPicks) return;
      const k = state.count, home = state.home;
      const before = forestState(k, home), after = forestState(k + 1, home), unit = unitFor(home);
      const fromCounts = k ? forestCounts(k - 1) : null, toCounts = forestCounts(k);
      state.count = k + 1;
      readout();
      const spot = pileSpot(after.preds, k, unit), p = after.preds[k];
      play(1500, (ms) => {
        const a = ease(clamp(ms / 500)), b = ease(clamp((ms - 450) / 400)), c = ease(clamp((ms - 900) / 450)), d = ease(clamp((ms - 1050) / 450));
        paintStacks(toCounts, fromCounts, a);
        AREA.forEach((_, i) => dotEls[i].classList.toggle("te-out", a >= 0.5 && toCounts[i] === 0));
        stackHead.textContent = sampleHead(k + 1);
        paintCounter(a >= 0.5 ? after : before);
        paintTrees(k + 1, b);
        paintPile(after.preds, c >= 1 ? k + 1 : k, unit);
        flyer.setAttribute("opacity", b >= 1 && c < 1 ? 1 : 0);
        flyer.setAttribute("cx", lerp(fx(AREA[home]), spot[0], c));
        flyer.setAttribute("cy", lerp(fy(p), spot[1], c));
        if (k === 0) paintAvg(after.mean, d); else paintAvg(lerp(before.mean, after.mean, d), 1);
      });
    }
    // The fast path: grow the rest of the 100 at once. The pile fills and the
    // average tick wanders, then settles; scikit-learn's run fades in beside it.
    function growAll() {
      cancel();
      const from = state.count, home = state.home;
      if (from >= N_TREES) return;
      const full = forestState(N_TREES, home), unit = unitFor(home);
      state.count = N_TREES;
      readout();
      let shown = -1;
      play(2200, (ms) => {
        const m = Math.max(1, Math.round(lerp(from, N_TREES, clamp(ms / 1500) ** 2))), e = ease(clamp((ms - 1600) / 500));
        if (m !== shown) {
          shown = m;
          const counts = forestCounts(m - 1);
          paintStacks(counts, counts, 1);
          AREA.forEach((_, i) => dotEls[i].classList.toggle("te-out", counts[i] === 0));
          paintCounter(forestState(m, home));
          stackHead.textContent = sampleHead(m);
          paintTrees(m);
          paintPile(full.preds, m, unit);
          paintAvg(mean(full.preds.slice(0, m)), 1);
        }
        skTick.setAttribute("opacity", e); skHead.setAttribute("opacity", e);
      });
    }

    readout();
    still();
  }

  function initAll() {
    document.querySelectorAll(".tree-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      const mode = root.dataset.mode;
      if (mode === "split") initSplit(root);
      else if (mode === "depth") initDepth(root);
      else if (mode === "forest") initForest(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      AREA: AREA, PRICE: PRICE, DATA: DATA, SPLIT_PRESETS: SPLIT_PRESETS, splitScan: splitScan, fitTree: fitTree, predict: predict, leaves: leaves,
      splitCode: splitCode, depthCode: depthCode, splitPrinted: splitPrinted, depthPrinted: depthPrinted, pyFloat: pyFloat,
      splitState: splitState, bestCut: bestCut, editLines: editLines, splitLive: splitLive, pyRound: pyRound,
      FOREST_PRESETS: FOREST_PRESETS, N_TREES: N_TREES, forestRows: forestRows, forestCounts: forestCounts, forestDistinct: forestDistinct,
      forestTree: forestTree, thresholds: thresholds, forestState: forestState, forestCode: forestCode, forestPrinted: forestPrinted, forestLive: forestLive
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
