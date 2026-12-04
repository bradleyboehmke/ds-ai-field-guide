// K-means explorer, for the Clustering with k-means lesson.
//
// Markup:
//   <div class="kmeans-explorer" data-mode="scale"></div>
//   <div class="kmeans-explorer" data-mode="steps"></div>
//   <div class="kmeans-explorer" data-mode="choose-k"></div>
//
// The nine households from the lesson (visits per month and average basket), drawn
// as a scatter plot with each household colored by its cluster.
//
// - "scale": k-means with k = 3 on the raw columns or on the scaled ones. The reader
//   toggles scaling and sees which households end up together, with the code and
//   the inertia Python prints.
// - "steps": k-means one step at a time from a chosen start (three households as the
//   first centroids). Each click either assigns every household to its nearest
//   centroid or moves each centroid to the average of its households, until nothing
//   changes. The code underneath is the same fit in scikit-learn, with what it prints.
// - "choose-k": the best clustering for k = 2 to 5, with inertia and silhouette score
//   for each, so the reader can see inertia always falls while silhouette peaks.
//
// The best clustering for a k is found by starting from every combination of k
// households and keeping the lowest inertia, which for nine points finds what
// KMeans(n_init=10, random_state=42) finds. standardize(), lloyd(), best(),
// silhouette() and printed() are exported and tested against scikit-learn in
// tests/widgets/kmeans-explorer.test.js.
(function () {
  const HOUSEHOLDS = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
  const VISITS = [14, 12, 15, 2, 3, 1, 4, 5, 4];
  const BASKET = [20, 45, 38, 42, 22, 26, 118, 135, 126];
  const STARTS = {
    good: { label: "Start at A, D, G", idx: [0, 3, 6],
      note: "One starting centroid in each group. After one round of assign and update, nothing changes." },
    crowded: { label: "Start at A, B, C", idx: [0, 1, 2],
      note: "All three starts are quick-trip households. The quick trips get split, and the stock-up and occasional shoppers end up sharing a centroid." },
    top: { label: "Start at G, H, I", idx: [6, 7, 8],
      note: "All three starts are stock-up households. K-means settles on a worse answer it can't climb out of." }
  };
  const START_ORDER = ["good", "crowded", "top"];
  const COLORS = ["#e8590c", "#198754", "#d6336c", "#0c8599", "#7048e8"];

  // StandardScaler: subtract the mean, divide by the population standard deviation.
  function standardize(cols) {
    const n = cols[0].length;
    const z = cols.map((c) => {
      let m = 0; for (const v of c) m += v; m /= n;
      let s = 0; for (const v of c) s += (v - m) ** 2; s = Math.sqrt(s / n);
      return c.map((v) => (v - m) / s);
    });
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(z.map((c) => c[i]));
    return pts;
  }
  function raw() {
    return VISITS.map((v, i) => [v, BASKET[i]]);
  }
  function sq(a, b) { let s = 0; for (let j = 0; j < a.length; j++) s += (a[j] - b[j]) ** 2; return s; }
  function assign(pts, centers) {
    return pts.map((p) => {
      let best = 0, bd = Infinity;
      centers.forEach((c, j) => { const d = sq(p, c); if (d < bd) { bd = d; best = j; } });
      return best;
    });
  }
  function update(pts, labels, k) {
    const out = [];
    for (let j = 0; j < k; j++) {
      const mine = pts.filter((_, i) => labels[i] === j);
      out.push(mine[0].map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length));
    }
    return out;
  }
  function inertia(pts, labels, centers) {
    return pts.reduce((s, p, i) => s + sq(p, centers[labels[i]]), 0);
  }

  // Lloyd's algorithm from the given starting centroids. Returns every step, so the
  // widget can replay it: an "assign" step sets the labels, an "update" step moves
  // the centroids. It stops when an assign step changes no label.
  function lloyd(pts, start) {
    const k = start.length;
    let centers = start.map((c) => c.slice()), labels = null;
    const steps = [{ phase: "start", centers: centers, labels: null }];
    for (let it = 0; it < 100; it++) {
      const next = assign(pts, centers);
      const same = labels && next.every((l, i) => l === labels[i]);
      if (same) break;
      labels = next;
      steps.push({ phase: "assign", centers: centers, labels: labels });
      if (new Set(labels).size < k) break;   // an empty cluster: the presets never reach this
      centers = update(pts, labels, k);
      steps.push({ phase: "update", centers: centers, labels: labels });
    }
    return { steps: steps, labels: labels, centers: centers, inertia: inertia(pts, labels, centers) };
  }

  function combos(n, k) {
    const out = [];
    (function go(startAt, acc) {
      if (acc.length === k) { out.push(acc.slice()); return; }
      for (let i = startAt; i < n; i++) { acc.push(i); go(i + 1, acc); acc.pop(); }
    })(0, []);
    return out;
  }
  // The lowest-inertia clustering for k, over every start of k distinct households.
  function best(pts, k) {
    let top = null;
    for (const c of combos(pts.length, k)) {
      const r = lloyd(pts, c.map((i) => pts[i]));
      if (new Set(r.labels).size < k) continue;
      if (!top || r.inertia < top.inertia - 1e-12) top = r;
    }
    return top;
  }

  // Mean silhouette score, as sklearn.metrics.silhouette_score with Euclidean distance.
  function silhouette(pts, labels) {
    const n = pts.length;
    const d = (i, j) => Math.sqrt(sq(pts[i], pts[j]));
    let total = 0;
    for (let i = 0; i < n; i++) {
      const sums = {}, counts = {};
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        sums[labels[j]] = (sums[labels[j]] || 0) + d(i, j);
        counts[labels[j]] = (counts[labels[j]] || 0) + 1;
      }
      const own = labels[i];
      if (!counts[own]) continue;   // a one-member cluster scores 0
      const a = sums[own] / counts[own];
      let b = Infinity;
      for (const l in sums) if (Number(l) !== own) b = Math.min(b, sums[l] / counts[l]);
      total += (b - a) / Math.max(a, b);
    }
    return total / n;
  }

  // The groups as sorted strings of household letters, whatever the cluster numbers.
  function groups(labels) {
    const by = {};
    labels.forEach((l, i) => { (by[l] = by[l] || []).push(HOUSEHOLDS[i]); });
    return Object.values(by).map((g) => g.join("")).sort();
  }

  // Python's round(x, 2), printed the way Python prints a float.
  function pyRound2(v) {
    const r = Math.round(v * 100) / 100;
    const s = String(r);
    return s.includes(".") ? s : s + ".0";
  }
  // What the lesson's code prints in each mode.
  function printed(mode, opts) {
    if (mode === "scale") {
      const pts = opts.scaled ? standardize([VISITS, BASKET]) : raw();
      return [pyRound2(best(pts, 3).inertia)];
    }
    if (mode === "steps") {
      const pts = standardize([VISITS, BASKET]);
      const r = lloyd(pts, opts.start.map((i) => pts[i]));
      return ["[" + r.labels.join(" ") + "]", pyRound2(r.inertia)];
    }
    if (mode === "choose-k") {
      const pts = standardize([VISITS, BASKET]);
      const r = best(pts, opts.k);
      return [pyRound2(r.inertia), pyRound2(silhouette(pts, r.labels))];
    }
    throw new Error(mode);
  }

  // ---- drawing ----------------------------------------------------------------

  const NS = "http://www.w3.org/2000/svg";
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function s(tag, attrs, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const W = 420, H = 260, PAD = { l: 44, r: 14, t: 12, b: 36 };
  const XR = [0, 16], YR = [0, 150];
  const px = (v) => PAD.l + (v - XR[0]) / (XR[1] - XR[0]) * (W - PAD.l - PAD.r);
  const py = (v) => H - PAD.b - (v - YR[0]) / (YR[1] - YR[0]) * (H - PAD.t - PAD.b);

  // Centroids are computed in whichever space k-means ran in; map them back to
  // visits and dollars to draw them on the same axes.
  function toRaw(c, scaled) {
    if (!scaled) return c;
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
    return [c[0] * sd(VISITS) + mean(VISITS), c[1] * sd(BASKET) + mean(BASKET)];
  }

  function plot(labels, centers, scaled, ring) {
    const svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "km-plot", role: "img" });
    svg.appendChild(s("title", {}, "The nine households, visits per month across and average basket in dollars up, colored by cluster."));
    const axis = { stroke: "#868e96", "stroke-width": 1 };
    svg.appendChild(s("line", Object.assign({ x1: PAD.l, y1: H - PAD.b, x2: W - PAD.r, y2: H - PAD.b }, axis)));
    svg.appendChild(s("line", Object.assign({ x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: H - PAD.b }, axis)));
    [0, 5, 10, 15].forEach((v) => svg.appendChild(s("text", { x: px(v), y: H - PAD.b + 14, class: "km-tick", "text-anchor": "middle" }, String(v))));
    [0, 50, 100, 150].forEach((v) => svg.appendChild(s("text", { x: PAD.l - 6, y: py(v) + 4, class: "km-tick", "text-anchor": "end" }, "$" + v)));
    svg.appendChild(s("text", { x: (PAD.l + W - PAD.r) / 2, y: H - 4, class: "km-tick", "text-anchor": "middle" }, "visits per month"));
    HOUSEHOLDS.forEach((name, i) => {
      const x = px(VISITS[i]), y = py(BASKET[i]);
      const fill = labels ? COLORS[labels[i]] : "#868e96";
      if (ring && ring.includes(i)) svg.appendChild(s("circle", { cx: x, cy: y, r: 14, fill: "none", stroke: "#868e96", "stroke-width": 1.5, "stroke-dasharray": "3 2" }));
      svg.appendChild(s("circle", { cx: x, cy: y, r: 10, fill: fill }));
      svg.appendChild(s("text", { x: x, y: y + 4, class: "km-label", "text-anchor": "middle" }, name));
    });
    if (centers) {
      centers.forEach((c, j) => {
        const r = toRaw(c, scaled), x = px(r[0]), y = py(r[1]);
        svg.appendChild(s("path", { d: "M" + (x - 7) + " " + (y - 7) + "L" + (x + 7) + " " + (y + 7) + "M" + (x + 7) + " " + (y - 7) + "L" + (x - 7) + " " + (y + 7),
          stroke: COLORS[j], "stroke-width": 3.5, "stroke-linecap": "round" }));
      });
    }
    return svg;
  }

  function codeBlock(pre, input, output) {
    pre.innerHTML = "";
    pre.appendChild(h("span", "km-in", input));
    pre.appendChild(document.createTextNode("\n"));
    pre.appendChild(h("span", "km-out", output.join("\n")));
  }
  function chip(bar, label, on, fn) {
    const b = h("button", "km-chip" + (on ? " on" : ""), label);
    b.type = "button";
    b.addEventListener("click", fn);
    bar.appendChild(b);
  }

  function initScale(root) {
    let scaled = false;
    const bar = h("div", "km-bar"), fig = h("div", "km-fig"), groupsLine = h("p", "km-groups"),
      code = h("pre", "km-code"), note = h("p", "km-note");
    [bar, fig, groupsLine, code, note].forEach((n) => root.appendChild(n));
    function render() {
      bar.innerHTML = "";
      chip(bar, "Raw columns", !scaled, () => { scaled = false; render(); });
      chip(bar, "Scaled columns", scaled, () => { scaled = true; render(); });
      const pts = scaled ? standardize([VISITS, BASKET]) : raw();
      const r = best(pts, 3);
      fig.innerHTML = "";
      fig.appendChild(plot(r.labels, r.centers, scaled));
      groupsLine.textContent = "Clusters: " + groups(r.labels).join(", ");
      codeBlock(code,
        (scaled ? "X = StandardScaler().fit_transform(shoppers[['visits', 'avg_basket']])\n"
                : "X = shoppers[['visits', 'avg_basket']]\n") +
        "kmeans = KMeans(n_clusters=3, n_init=10, random_state=42).fit(X)\n" +
        "print(round(kmeans.inertia_, 2))",
        printed("scale", { scaled: scaled }));
      note.textContent = scaled
        ? "Scaled, a visit and a dollar count the same, in standard deviations. The quick trips (A, B, C), occasional shoppers (D, E, F) and stock-ups (G, H, I) come out as three groups."
        : "Raw, A is $25 from B but 11 visits from E, and the dollars win: A lands with the occasional shoppers E and F, and B and C with D. Visits barely count.";
    }
    render();
  }

  function initSteps(root) {
    const pts = standardize([VISITS, BASKET]);
    let key = "good", run = null, at = 0;
    const bar = h("div", "km-bar"), fig = h("div", "km-fig"), phase = h("p", "km-phase"),
      ctl = h("div", "km-bar"), code = h("pre", "km-code"), note = h("p", "km-note");
    [bar, fig, phase, ctl, code, note].forEach((n) => root.appendChild(n));
    function load(k) { key = k; run = lloyd(pts, STARTS[k].idx.map((i) => pts[i])); at = 0; render(); }
    function render() {
      bar.innerHTML = "";
      START_ORDER.forEach((k) => chip(bar, STARTS[k].label, k === key, () => load(k)));
      const step = run.steps[at], done = at === run.steps.length - 1;
      fig.innerHTML = "";
      fig.appendChild(plot(step.labels, step.centers, true, at === 0 ? STARTS[key].idx : null));
      const round = Math.ceil(at / 2);
      phase.textContent = step.phase === "start"
        ? "Start: the circled households are the first centroids (the X marks)."
        : step.phase === "assign"
          ? "Round " + round + ", assign: each household joins its nearest centroid."
          : "Round " + round + ", update: each centroid moves to the average of its households.";
      if (done) phase.textContent += " Nothing changes on the next assign, so k-means stops.";
      ctl.innerHTML = "";
      const next = h("button", "km-btn", "Next step"); next.type = "button"; next.disabled = done;
      next.addEventListener("click", () => { at = Math.min(at + 1, run.steps.length - 1); render(); });
      const end = h("button", "km-btn", "Run to the end"); end.type = "button"; end.disabled = done;
      end.addEventListener("click", () => { at = run.steps.length - 1; render(); });
      const reset = h("button", "km-btn", "Reset"); reset.type = "button"; reset.disabled = at === 0;
      reset.addEventListener("click", () => { at = 0; render(); });
      [next, end, reset].forEach((b) => ctl.appendChild(b));
      codeBlock(code,
        "start = X[[" + STARTS[key].idx.join(", ") + "]]   # households " + STARTS[key].idx.map((i) => HOUSEHOLDS[i]).join(", ") + "\n" +
        "kmeans = KMeans(n_clusters=3, init=start, n_init=1).fit(X)\n" +
        "print(kmeans.labels_)\n" +
        "print(round(kmeans.inertia_, 2))",
        printed("steps", { start: STARTS[key].idx }));
      note.textContent = done ? STARTS[key].note : "Predict where each X moves before you click.";
    }
    load("good");
  }

  function initChooseK(root) {
    const pts = standardize([VISITS, BASKET]);
    const ks = [2, 3, 4, 5], results = {};
    ks.forEach((k) => { const r = best(pts, k); results[k] = { r: r, sil: silhouette(pts, r.labels) }; });
    const maxIn = Math.max(...ks.map((k) => results[k].r.inertia));
    let k = 2;
    const bar = h("div", "km-bar"), fig = h("div", "km-fig"), scores = h("div", "km-scores"),
      code = h("pre", "km-code"), note = h("p", "km-note");
    [bar, fig, scores, code, note].forEach((n) => root.appendChild(n));
    function render() {
      bar.innerHTML = "";
      ks.forEach((v) => chip(bar, "k = " + v, v === k, () => { k = v; render(); }));
      fig.innerHTML = "";
      fig.appendChild(plot(results[k].r.labels, results[k].r.centers, true));
      scores.innerHTML = "";
      const head = h("div", "km-srow km-shead");
      ["k", "Inertia", "Silhouette"].forEach((t) => head.appendChild(h("span", null, t)));
      scores.appendChild(head);
      ks.forEach((v) => {
        const row = h("div", "km-srow" + (v === k ? " on" : ""));
        row.appendChild(h("span", null, String(v)));
        const ic = h("span", "km-cell"), ib = h("span", "km-sbar km-in-bar");
        ib.style.width = (results[v].r.inertia / maxIn * 70) + "%";
        ic.appendChild(ib); ic.appendChild(h("span", "km-sval", pyRound2(results[v].r.inertia)));
        const sc = h("span", "km-cell"), sb = h("span", "km-sbar km-sil-bar");
        sb.style.width = (Math.max(results[v].sil, 0) * 70) + "%";
        sc.appendChild(sb); sc.appendChild(h("span", "km-sval", pyRound2(results[v].sil)));
        row.appendChild(ic); row.appendChild(sc);
        scores.appendChild(row);
      });
      codeBlock(code,
        "kmeans = KMeans(n_clusters=" + k + ", n_init=10, random_state=42).fit(X)\n" +
        "print(round(kmeans.inertia_, 2))\n" +
        "print(round(silhouette_score(X, kmeans.labels_), 2))",
        printed("choose-k", { k: k }));
      note.textContent = k === 3
        ? "Silhouette peaks here: every household is much closer to its own group than to the next one."
        : k < 3
          ? "Too few: two real groups are forced to share a cluster, so silhouette is lower."
          : "Too many: a real group is split in two. Inertia still falls, but silhouette drops.";
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".kmeans-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      const mode = root.dataset.mode || "steps";
      if (mode === "scale") initScale(root);
      else if (mode === "choose-k") initChooseK(root);
      else initSteps(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { HOUSEHOLDS, VISITS, BASKET, STARTS, START_ORDER, standardize, raw, lloyd, best, silhouette, groups, printed };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
