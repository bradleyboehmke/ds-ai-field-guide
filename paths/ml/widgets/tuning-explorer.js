// Tuning explorer, for the Hyperparameter Tuning lesson.
//
// Markup:
//   <div class="tuning-explorer" data-mode="k"></div>
//   <div class="tuning-explorer" data-mode="grid"></div>
//
// Both modes use the lesson's Ames setup: four columns of ames_raw.csv ('Gr Liv Area',
// 'Lot Area', 'Year Built', 'Overall Qual'), split with test_size=0.2 and
// random_state=42. Nothing is fitted in the browser: every number was recorded from
// scikit-learn by tests/widgets/tuning_reference.py and is held in DATA below.
//
// - "k": the learner slides n_neighbors for a KNN pipeline and switches the scaler on
//   or off. The plot draws training RMSE and 5-fold CV RMSE against k (the validation
//   curve), with the other choice's CV RMSE faint for comparison. The code shows the
//   pipeline and what it prints.
// - "grid": the forest grid search from the lesson, max_depth by min_samples_leaf. The
//   learner clicks cells to reveal each one's CV RMSE, then shows the best, or runs a
//   random search of 6 draws over the same grid and sees which cells it tried.
//
// DATA, the printed lines and the best-cell logic are exported and tested against
// scikit-learn in tests/widgets/tuning-explorer.test.js.
(function () {
  const K_VALUES = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100, 150, 200];
  const DEPTHS = [3, 6, 10, null];
  const LEAVES = [1, 5, 20, 50];
  // Recorded from scikit-learn 1.7.1 by tests/widgets/tuning_reference.py.
  const DATA = {"scaled":{"train":[1109,20668,24017,27298,28866,29823,30958,31481,32270,33462,34561,35432,37018,38475],"cv":[40976,35600,33849,33818,33229,32920,33114,33084,33259,33959,34871,35648,37090,38529]},"unscaled":{"train":[1089,33540,38966,43812,46300,48390,50258,51655,53143,55206,56999,58537,60727,62324],"cv":[68490,60066,57911,55879,55093,54622,54695,54768,55238,56550,57824,59103,61101,62589]},"grid":{"cv":[37032,36900,36893,38281,30930,31819,32839,36139,30128,31316,32596,35967,30498,31392,32603,35967],"train":[35615,35673,35855,37472,25033,28044,30985,35075,16708,25414,30696,34927,11717,25218,30694,34927]},"random":[[0,0],[0,1],[1,1],[3,2],[3,1],[2,3]]};

  // Python's str() of a value in a printed dict.
  function pyValue(v) { return v === null ? "None" : String(v); }
  // GridSearchCV's best_params_ lists max_depth first; RandomizedSearchCV's, as it
  // samples them, lists min_samples_leaf first.
  function pyDict(depth, leaf, leafFirst) {
    const d = "'max_depth': " + pyValue(depth), l = "'min_samples_leaf': " + leaf;
    return "{" + (leafFirst ? l + ", " + d : d + ", " + l) + "}";
  }

  // The code each mode shows, which the tests run in Python.
  function kCode(k, scaled) {
    const steps = scaled ? "('scale', StandardScaler()), ('knn', KNeighborsRegressor(n_neighbors=" + k + "))"
      : "('knn', KNeighborsRegressor(n_neighbors=" + k + "))";
    return [
      "knn = Pipeline([" + steps + "])",
      "scores = cross_validate(knn, X_train, y_train, cv=5, scoring='neg_root_mean_squared_error', return_train_score=True)",
      "print('Training RMSE:', round(-scores['train_score'].mean()))",
      "print('CV RMSE:', round(-scores['test_score'].mean()))"
    ];
  }
  const FOREST = "forest = RandomForestRegressor(n_estimators=100, max_features=0.5, random_state=42, n_jobs=-1)";
  const GRID = "grid = {'max_depth': [3, 6, 10, None], 'min_samples_leaf': [1, 5, 20, 50]}";
  function gridCode() {
    return [FOREST, GRID,
      "search = GridSearchCV(forest, grid, cv=5, scoring='neg_root_mean_squared_error', return_train_score=True)",
      "search.fit(X_train, y_train)",
      "print(search.best_params_)",
      "print('CV RMSE:', round(-search.best_score_))"];
  }
  function randomCode() {
    return [FOREST, GRID,
      "search = RandomizedSearchCV(forest, grid, n_iter=6, cv=5, scoring='neg_root_mean_squared_error', random_state=42)",
      "search.fit(X_train, y_train)",
      "print(search.best_params_)",
      "print('CV RMSE:', round(-search.best_score_))"];
  }

  // What the k code prints.
  function kPrinted(k, scaled) {
    const d = scaled ? DATA.scaled : DATA.unscaled, i = K_VALUES.indexOf(k);
    return ["Training RMSE: " + d.train[i], "CV RMSE: " + d.cv[i]];
  }
  // Grid cells are in cv_results_ order: max_depth outer, min_samples_leaf inner.
  function cellIndex(r, c) { return r * LEAVES.length + c; }
  // The cell scikit-learn picks among some cells: the lowest CV RMSE, the first on a tie.
  function bestOf(cells) {
    let best = cells[0];
    for (const cell of cells) if (DATA.grid.cv[cellIndex(cell[0], cell[1])] < DATA.grid.cv[cellIndex(best[0], best[1])]) best = cell;
    return best;
  }
  function allCells() { const out = []; DEPTHS.forEach((_, r) => LEAVES.forEach((_, c) => out.push([r, c]))); return out; }
  function searchPrinted(cells, leafFirst) {
    const b = bestOf(cells);
    return [pyDict(DEPTHS[b[0]], LEAVES[b[1]], leafFirst), "CV RMSE: " + DATA.grid.cv[cellIndex(b[0], b[1])]];
  }
  function gridPrinted() { return searchPrinted(allCells(), false); }
  function randomPrinted() { return searchPrinted(DATA.random, true); }

  // ---- drawing ----
  const NS = "http://www.w3.org/2000/svg";
  const W = 640, H = 300, PAD = { l: 64, r: 70, t: 14, b: 42 };
  const YMAX = 70000;
  const lx = (k) => PAD.l + Math.log(k) / Math.log(200) * (W - PAD.l - PAD.r);
  const sy = (v) => H - PAD.b - v / YMAX * (H - PAD.t - PAD.b);
  const money = (v) => "$" + Math.round(v).toLocaleString("en-US");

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
  function chip(text) { const b = h("button", "tx-chip", text); b.type = "button"; return b; }
  function codeBlock(pre, lines, out) {
    pre.innerHTML = "";
    pre.appendChild(h("span", "tx-in", lines.join("\n")));
    if (out.length) {
      pre.appendChild(document.createTextNode("\n"));
      pre.appendChild(h("span", "tx-out", out.join("\n")));
    }
  }

  function axes(svg) {
    const g = el("g", { class: "tx-axes" }, svg);
    el("line", { x1: PAD.l, y1: H - PAD.b, x2: W - PAD.r, y2: H - PAD.b }, g);
    el("line", { x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: H - PAD.b }, g);
    [1, 2, 5, 10, 20, 50, 100, 200].forEach((k) => {
      el("line", { x1: lx(k), y1: H - PAD.b, x2: lx(k), y2: H - PAD.b + 4 }, g);
      el("text", { x: lx(k), y: H - PAD.b + 17, "text-anchor": "middle" }, g).textContent = k;
    });
    for (let v = 0; v <= YMAX; v += 10000) {
      el("text", { x: PAD.l - 6, y: sy(v) + 4, "text-anchor": "end" }, g).textContent = "$" + (v / 1000) + "k";
    }
    el("text", { x: (PAD.l + W - PAD.r) / 2, y: H - 4, "text-anchor": "middle" }, g).textContent = "k, the number of neighbors (log scale)";
  }
  function line(svg, values, cls) {
    el("path", { d: K_VALUES.map((k, i) => (i ? "L" : "M") + lx(k) + " " + sy(values[i])).join(" "), class: cls }, svg);
  }

  function initK(root) {
    let i = K_VALUES.indexOf(10), scaled = true;
    const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", class: "tx-plot",
      "aria-label": "Training RMSE and cross-validated RMSE against k for a KNN pipeline." });
    root.appendChild(svg);
    const ctl = h("div", "tx-controls");
    const lab = h("label", "tx-slider");
    lab.appendChild(h("span", null, "n_neighbors"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: K_VALUES.length - 1, step: 1, value: i });
    lab.appendChild(input);
    const val = h("span", "tx-val"); lab.appendChild(val);
    ctl.appendChild(lab);
    const on = chip("Scaled"), off = chip("Not scaled");
    on.addEventListener("click", () => { scaled = true; render(); });
    off.addEventListener("click", () => { scaled = false; render(); });
    ctl.appendChild(on); ctl.appendChild(off);
    root.appendChild(ctl);
    const pre = h("pre", "tx-code"); root.appendChild(pre);
    const note = h("p", "tx-note"); root.appendChild(note);

    function render() {
      const d = scaled ? DATA.scaled : DATA.unscaled, other = scaled ? DATA.unscaled : DATA.scaled;
      const k = K_VALUES[i];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      axes(svg);
      line(svg, other.cv, "tx-other");
      line(svg, d.train, "tx-train");
      line(svg, d.cv, "tx-cv");
      el("line", { x1: lx(k), y1: PAD.t, x2: lx(k), y2: H - PAD.b, class: "tx-mark" }, svg);
      el("circle", { cx: lx(k), cy: sy(d.train[i]), r: 5, class: "tx-dot-train" }, svg);
      el("circle", { cx: lx(k), cy: sy(d.cv[i]), r: 5, class: "tx-dot-cv" }, svg);
      const end = K_VALUES.length - 1;
      el("text", { x: W - PAD.r + 6, y: sy(d.cv[end]) - 4, class: "tx-lab-cv" }, svg).textContent = "CV";
      el("text", { x: W - PAD.r + 6, y: sy(d.train[end]) + 14, class: "tx-lab-train" }, svg).textContent = "Training";
      el("text", { x: W - PAD.r + 6, y: sy(other.cv[end]) + (scaled ? 4 : -6), class: "tx-lab-other" }, svg).textContent = scaled ? "CV, unscaled" : "CV, scaled";
      input.value = i;
      val.textContent = "k = " + k;
      on.classList.toggle("on", scaled); off.classList.toggle("on", !scaled);
      codeBlock(pre, kCode(k, scaled), kPrinted(k, scaled));
      const bestI = d.cv.indexOf(Math.min.apply(null, d.cv));
      const gap = d.cv[i] - d.train[i];
      if (!scaled) note.textContent = "Without the scaler, Lot Area (in the thousands of square feet) decides who counts as a neighbor. CV RMSE never gets below " + money(Math.min.apply(null, d.cv)) + ".";
      else if (i === bestI) note.textContent = "The lowest CV RMSE of these k values. Training RMSE is " + money(gap) + " lower: some gap is normal.";
      else if (k <= 3) note.textContent = "Overfitting: training RMSE is tiny, but CV RMSE is " + money(gap) + " higher. Each home is priced from one or two neighbors, noise and all.";
      else if (k >= 100) note.textContent = "Underfitting: training and CV RMSE are both high and close together. Averaging " + k + " homes blurs real differences.";
      else note.textContent = "Training RMSE " + money(d.train[i]) + ", CV RMSE " + money(d.cv[i]) + ". Move k to find the lowest CV RMSE.";
    }
    input.addEventListener("input", () => { i = Number(input.value); render(); });
    render();
  }

  function initGrid(root) {
    const shown = new Set();
    let mode = null; // null, "grid" or "random"
    root.appendChild(h("p", "tx-info", "Rows are max_depth, columns are min_samples_leaf. Pick the cell you think wins, then click cells to reveal their 5-fold CV RMSE."));
    const table = h("table", "tx-grid");
    const head = h("tr");
    head.appendChild(h("th", "tx-corner", "max_depth \\ leaf"));
    LEAVES.forEach((l) => head.appendChild(h("th", null, String(l))));
    table.appendChild(head);
    const cells = [];
    DEPTHS.forEach((d, r) => {
      const tr = h("tr");
      tr.appendChild(h("th", null, pyValue(d)));
      LEAVES.forEach((_, c) => {
        const td = h("td");
        const b = h("button", "tx-cell"); b.type = "button";
        b.addEventListener("click", () => { shown.add(cellIndex(r, c)); render(); });
        td.appendChild(b); tr.appendChild(td);
        cells.push(b);
      });
      table.appendChild(tr);
    });
    root.appendChild(table);
    const bar = h("div", "tx-controls");
    const all = chip("Reveal all"), best = chip("Show the best"), rand = chip("Random search: 6 draws"), reset = chip("Start over");
    all.addEventListener("click", () => { allCells().forEach((c) => shown.add(cellIndex(c[0], c[1]))); render(); });
    best.addEventListener("click", () => { mode = "grid"; allCells().forEach((c) => shown.add(cellIndex(c[0], c[1]))); render(); });
    rand.addEventListener("click", () => { mode = "random"; DATA.random.forEach((c) => shown.add(cellIndex(c[0], c[1]))); render(); });
    reset.addEventListener("click", () => { mode = null; shown.clear(); render(); });
    [all, best, rand, reset].forEach((b) => bar.appendChild(b));
    root.appendChild(bar);
    const pre = h("pre", "tx-code"); root.appendChild(pre);
    const note = h("p", "tx-note"); root.appendChild(note);

    const lo = Math.min.apply(null, DATA.grid.cv), hi = Math.max.apply(null, DATA.grid.cv);
    function render() {
      const drawn = DATA.random.map((c) => cellIndex(c[0], c[1]));
      const winner = mode === "grid" ? bestOf(allCells()) : mode === "random" ? bestOf(DATA.random) : null;
      cells.forEach((b, idx) => {
        const r = Math.floor(idx / LEAVES.length), c = idx % LEAVES.length;
        const v = DATA.grid.cv[idx];
        const open = shown.has(idx);
        b.innerHTML = "";
        b.appendChild(h("span", "tx-cv-val", open ? money(v) : "?"));
        if (open) b.appendChild(h("span", "tx-train-val", "train " + money(DATA.grid.train[idx])));
        b.style.background = open ? "rgba(25, 135, 84, " + (0.08 + 0.5 * (hi - v) / (hi - lo)).toFixed(2) + ")" : "";
        b.classList.toggle("tx-drawn", mode === "random" && drawn.includes(idx));
        b.classList.toggle("tx-faded", mode === "random" && !drawn.includes(idx));
        b.classList.toggle("tx-best", !!winner && winner[0] === r && winner[1] === c);
        b.setAttribute("aria-label", "max_depth " + pyValue(DEPTHS[r]) + ", min_samples_leaf " + LEAVES[c] + (open ? ": CV RMSE " + money(v) : ": hidden"));
      });
      best.classList.toggle("on", mode === "grid"); rand.classList.toggle("on", mode === "random");
      if (mode === "grid") codeBlock(pre, gridCode(), gridPrinted());
      else if (mode === "random") codeBlock(pre, randomCode(), randomPrinted());
      else codeBlock(pre, gridCode(), []);
      const g = bestOf(allCells()), rb = bestOf(DATA.random);
      if (mode === "grid") note.textContent = "The grid search tried all 16 cells, 80 fits with 5 folds, and kept the lowest CV RMSE. The deepest trees with the smallest leaves have the lowest training RMSE, but not the lowest CV RMSE.";
      else if (mode === "random") note.textContent = "6 random draws, 30 fits. The best of them is " + money(DATA.grid.cv[cellIndex(rb[0], rb[1])]) + ", " + money(DATA.grid.cv[cellIndex(rb[0], rb[1])] - DATA.grid.cv[cellIndex(g[0], g[1])]) + " behind the full grid's best, for less than half the work.";
      else note.textContent = shown.size ? shown.size + " of 16 cells revealed." : "";
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".tuning-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      if (root.dataset.mode === "k") initK(root);
      else if (root.dataset.mode === "grid") initGrid(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      K_VALUES: K_VALUES, DEPTHS: DEPTHS, LEAVES: LEAVES, DATA: DATA,
      kCode: kCode, gridCode: gridCode, randomCode: randomCode,
      kPrinted: kPrinted, gridPrinted: gridPrinted, randomPrinted: randomPrinted,
      bestOf: bestOf, allCells: allCells, cellIndex: cellIndex
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
