// Tree explorer, for the Decision Trees and Random Forests lessons.
//
// Markup:
//   <div class="tree-explorer" data-mode="split"></div>
//   <div class="tree-explorer" data-mode="depth"></div>
//   <div class="tree-explorer" data-mode="forest"></div>
//
// All three modes use the ten Ames homes from the Decision Trees lesson, and one
// feature: living area. Each draws the homes as dots (living area across, sale price
// up) and what a tree does with them.
//
// - "split": the learner slides a cut point between the homes. Each side's average
//   price is drawn as a line, each home's miss from its side's average as a dashed
//   line, and the code prints the two averages and the total squared error. "Best
//   split" jumps to the cut point a tree would choose.
// - "depth": the learner sets max_depth (1 to 4, or None). The tree's predictions are
//   drawn as steps, and the code prints its number of leaves and its training error.
// - "forest": the learner adds trees, each grown to full depth on a bootstrap sample
//   (rows drawn with replacement). Each tree's steps are drawn faintly and their
//   average in bold. The draws come from the widget's own random numbers, so they
//   won't match Python's.
//
// fitTree(), predict(), splitScan(), squaredError() and printed lines are exported
// and tested against scikit-learn in tests/widgets/tree-explorer.test.js.
(function () {
  const AREA = [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991];
  const PRICE = [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000];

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
  function splitCode(threshold) {
    const t = pyFloat(threshold);
    return [
      "left = homes[homes['living_area'] <= " + t + "]",
      "right = homes[homes['living_area'] > " + t + "]",
      "print('Left average:', round(left['sale_price'].mean()))",
      "print('Right average:', round(right['sale_price'].mean()))",
      "print('Squared error (millions):', round((squared_error(left) + squared_error(right)) / 1e6))"
    ];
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

  // What the lesson's split code prints for a cut point.
  function splitPrinted(threshold) {
    const left = [], right = [];
    AREA.forEach((a, i) => (a <= threshold ? left : right).push(PRICE[i]));
    return [
      "Left average: " + pyRound(mean(left)),
      "Right average: " + pyRound(mean(right)),
      "Squared error (millions): " + pyRound((sse(left) + sse(right)) / 1e6)
    ];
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

  function initSplit(root) {
    const scan = splitScan(AREA, PRICE);
    let best = 0; scan.forEach((s, k) => { if (s.sse < scan[best].sse) best = k; });
    let k = 0;
    const svg = newSvg(root, "The ten homes, a cut point, and each side's average price.");
    const ctl = h("div", "te-controls");
    const lab = h("label", "te-slider");
    lab.appendChild(h("span", null, "Cut point"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: scan.length - 1, step: 1, value: 0 });
    lab.appendChild(input);
    const val = h("span", "te-val"); lab.appendChild(val);
    ctl.appendChild(lab);
    const btn = h("button", "te-chip", "Best split"); btn.type = "button"; ctl.appendChild(btn);
    root.appendChild(ctl);
    const pre = h("pre", "te-code"); root.appendChild(pre);
    const note = h("p", "te-note"); root.appendChild(note);

    function render() {
      const s = scan[k];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      axes(svg);
      const lm = mean(s.left), rm = mean(s.right);
      AREA.forEach((a, i) => {
        const m = a <= s.threshold ? lm : rm;
        el("line", { x1: sx(a), y1: sy(PRICE[i]), x2: sx(a), y2: sy(m), class: "te-miss" }, svg);
      });
      el("line", { x1: sx(XMIN), y1: sy(lm), x2: sx(s.threshold), y2: sy(lm), class: "te-step" }, svg);
      el("line", { x1: sx(s.threshold), y1: sy(rm), x2: sx(XMAX), y2: sy(rm), class: "te-step" }, svg);
      el("line", { x1: sx(s.threshold), y1: PAD.t, x2: sx(s.threshold), y2: H - PAD.b, class: "te-cut" }, svg);
      dots(svg);
      input.value = k;
      val.textContent = s.threshold.toLocaleString("en-US") + " sq ft";
      codeBlock(pre, splitCode(s.threshold), splitPrinted(s.threshold));
      note.textContent = k === best
        ? "This is the split a tree would choose: no other cut point has a smaller total squared error."
        : s.left.length + " homes on the left, " + s.right.length + " on the right. The dashed lines are each home's miss from its side's average.";
    }
    input.addEventListener("input", () => { k = Number(input.value); render(); });
    btn.addEventListener("click", () => { k = best; render(); });
    render();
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
      AREA: AREA, PRICE: PRICE, splitScan: splitScan, fitTree: fitTree, predict: predict, leaves: leaves,
      splitCode: splitCode, depthCode: depthCode, splitPrinted: splitPrinted, depthPrinted: depthPrinted, rng: rng, bootstrap: bootstrap, pyFloat: pyFloat
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
