// Tree explorer, for the Decision Trees and Random Forests lessons.
//
// Markup:
//   <div class="tree-explorer" data-mode="split"></div>     (data-preset: "cut-1335", the default, "no-split" or "odd-sale")
//   <div class="tree-explorer" data-mode="depth"></div>
//   <div class="tree-explorer" data-mode="forest"></div>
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
// - "forest": the learner adds trees, each grown to full depth on a bootstrap sample
//   (rows drawn with replacement). Each tree's steps are drawn faintly and their
//   average in bold. The draws come from the widget's own random numbers, so they
//   won't match Python's.
//
// fitTree(), predict(), splitScan(), bestCut(), splitState(), the code each mode shows
// and its printed lines are exported and tested against pandas and scikit-learn in
// tests/widgets/tree-explorer.test.js.
(function () {
  const AREA = [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991];
  const PRICE = [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000];
  // The split mode's presets, recorded by tests/widgets/tree_reference.py and written by
  // scripts/build_widget_data.py tree-explorer. Don't edit by hand.
  const DATA = {"split":{"no-split":{"threshold":null,"price":[44000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 39371"],"best":1537.5},"cut-1335":{"threshold":1335,"price":[44000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 16841"],"best":1537.5},"odd-sale":{"threshold":1537.5,"price":[140000,143250,143000,135000,102776,100000,149900,182000,281000,220000],"printed":["Squared error (millions): 7493"],"best":1789.5}}};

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

  // A small seeded random number generator (mulberry32), so a page shows the same
  // forest each time it loads.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function bootstrap(n, rand) { const out = []; for (let i = 0; i < n; i++) out.push(Math.floor(rand() * n)); return out; }
  function fitOnRows(rows) { return fitTree(rows.map((i) => AREA[i]), rows.map((i) => PRICE[i]), null); }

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
  function dots(svg, counts) {
    AREA.forEach((a, i) => {
      const c = counts ? counts[i] : 1;
      el("circle", { cx: sx(a), cy: sy(PRICE[i]), r: 6, class: "te-dot" + (c === 0 ? " te-out" : "") }, svg);
      if (counts && c > 1) el("text", { x: sx(a) + 9, y: sy(PRICE[i]) - 7, class: "te-count" }, svg).textContent = "×" + c;
    });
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
  function avgSteps(svg, trees) {
    const pts = [];
    for (let v = XMIN; v <= XMAX; v += 2) pts.push([v, mean(trees.map((t) => predict(t, v)))]);
    el("path", { d: pts.map((p, k) => (k ? "L" : "M") + sx(p[0]) + " " + sy(p[1])).join(" "), class: "te-avg" }, svg);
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

  function initForest(root) {
    let seed = 7, rand = rng(seed);
    const samples = [], trees = [];
    function add(n) { for (let i = 0; i < n; i++) { const s = bootstrap(AREA.length, rand); samples.push(s); trees.push(fitOnRows(s)); } }
    add(1);
    const svg = newSvg(root, "The ten homes, each tree's predictions drawn faintly, and their average in bold.");
    const bar = h("div", "te-controls");
    [["Add 1 tree", 1], ["Add 10 trees", 10]].forEach(([t, n]) => {
      const b = h("button", "te-chip", t); b.type = "button";
      b.addEventListener("click", () => { if (trees.length < 200) add(n); render(); });
      bar.appendChild(b);
    });
    const reset = h("button", "te-chip", "Start over"); reset.type = "button";
    reset.addEventListener("click", () => { seed += 1; rand = rng(seed); samples.length = 0; trees.length = 0; add(1); render(); });
    bar.appendChild(reset);
    root.appendChild(bar);
    const info = h("p", "te-info"); root.appendChild(info);
    const note = h("p", "te-note"); root.appendChild(note);

    function render() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      axes(svg);
      trees.forEach((t, i) => steps(svg, t, i === trees.length - 1 ? "te-step te-latest" : "te-faint"));
      if (trees.length > 1) avgSteps(svg, trees);
      const last = samples[samples.length - 1];
      const counts = AREA.map((_, i) => last.filter((r) => r === i).length);
      dots(svg, counts);
      const out = counts.filter((c) => c === 0).length;
      info.textContent = trees.length + (trees.length === 1 ? " tree" : " trees") + ". The newest tree's sample repeats some homes (×2, ×3) and leaves out " + out + " (hollow dots).";
      note.textContent = trees.length === 1
        ? "One tree grown to full depth on its sample: it jumps to hit every home it saw."
        : "The bold line is the forest: the average of every tree's prediction. Watch it settle as you add trees.";
    }
    render();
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
      splitCode: splitCode, depthCode: depthCode, splitPrinted: splitPrinted, depthPrinted: depthPrinted, rng: rng, bootstrap: bootstrap, pyFloat: pyFloat,
      splitState: splitState, bestCut: bestCut, editLines: editLines, splitLive: splitLive, pyRound: pyRound
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
