// Fold explorer, for the Cross-validation lesson.
//
// Markup:
//   <div class="fold-explorer" data-mode="folds"></div>
//   <div class="fold-explorer" data-mode="compare"></div>
//
// Both modes use the ten Ames homes from the Decision Trees lesson and k-fold
// cross-validation of a linear regression that predicts sale price.
//
// - "folds": the learner picks k (2, 5 or 10), whether to shuffle (off, or
//   random_state 42 or 0), and the features (living area, or living area and overall
//   quality). One row per round: the ten homes, with that round's validation homes
//   marked, and a bar for the round's RMSE. A line marks the mean. The code and what
//   it prints sit underneath.
// - "compare": the same folds for both feature sets, side by side, with how many
//   rounds each one wins.
//
// KFold with shuffle=True shuffles the row numbers once with NumPy's random numbers
// and cuts them into k runs. PERMS holds those shuffles for the two random_state
// values offered, recorded from NumPy, so the folds match scikit-learn's exactly.
//
// splits(), foldScores(), the code lines and the printed lines are exported and
// tested against scikit-learn in tests/widgets/fold-explorer.test.js.
(function () {
  const AREA = [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991];
  const QUAL = [3, 6, 5, 5, 4, 4, 5, 6, 8, 6];
  const PRICE = [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000];
  const N = AREA.length;
  const PERMS = { 0: [2, 8, 4, 9, 1, 6, 7, 3, 0, 5], 42: [8, 1, 5, 0, 7, 2, 9, 4, 3, 6] };
  const KS = [2, 5, 10];
  const SEEDS = [null, 42, 0];
  const MODELS = {
    area: { cols: ["living_area"], label: "Living area" },
    both: { cols: ["living_area", "overall_qual"], label: "Area + quality" }
  };

  // The validation rows of each round, as KFold(n_splits=k, shuffle, random_state)
  // gives them: in order (or shuffled once), cut into k runs, each run sorted.
  function splits(k, seed) {
    const order = seed === null ? AREA.map((_, i) => i) : PERMS[seed].slice();
    const out = [];
    let start = 0;
    for (let f = 0; f < k; f++) {
      const size = Math.floor(N / k) + (f < N % k ? 1 : 0);
      out.push(order.slice(start, start + size).sort((a, b) => a - b));
      start += size;
    }
    return out;
  }

  function features(i, model) { return model === "both" ? [1, AREA[i], QUAL[i]] : [1, AREA[i]]; }

  // Least squares with an intercept, by solving the normal equations.
  function fitLinear(rows, model) {
    const p = features(0, model).length;
    const A = [], b = [];
    for (let r = 0; r < p; r++) { A.push(new Array(p).fill(0)); b.push(0); }
    rows.forEach((i) => {
      const x = features(i, model);
      for (let r = 0; r < p; r++) {
        b[r] += x[r] * PRICE[i];
        for (let c = 0; c < p; c++) A[r][c] += x[r] * x[c];
      }
    });
    for (let c = 0; c < p; c++) {
      let piv = c;
      for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
      for (let r = c + 1; r < p; r++) {
        const m = A[r][c] / A[c][c];
        for (let j = c; j < p; j++) A[r][j] -= m * A[c][j];
        b[r] -= m * b[c];
      }
    }
    const w = new Array(p).fill(0);
    for (let r = p - 1; r >= 0; r--) {
      let s = b[r];
      for (let j = r + 1; j < p; j++) s -= A[r][j] * w[j];
      w[r] = s / A[r][r];
    }
    return w;
  }
  function predict(w, i, model) { const x = features(i, model); let s = 0; x.forEach((v, j) => { s += v * w[j]; }); return s; }

  // One RMSE per round: fit on the other rounds' homes, score on this round's.
  function foldScores(k, seed, model) {
    return splits(k, seed).map((val) => {
      const train = AREA.map((_, i) => i).filter((i) => !val.includes(i));
      const w = fitLinear(train, model);
      let sq = 0;
      val.forEach((i) => { sq += (PRICE[i] - predict(w, i, model)) ** 2; });
      return Math.sqrt(sq / val.length);
    });
  }
  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }
  function std(a) { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / a.length); }

  // Python's round() to a whole number: halves go to the even neighbour.
  function pyRound(v) {
    const f = Math.floor(v), diff = v - f;
    if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(v);
  }
  const pyList = (a) => "[" + a.map(pyRound).join(", ") + "]";

  function kfoldLine(k, seed) {
    return seed === null
      ? "kf = KFold(n_splits=" + k + ")"
      : "kf = KFold(n_splits=" + k + ", shuffle=True, random_state=" + seed + ")";
  }
  function scoreLine(name, model) {
    const cols = MODELS[model].cols.map((c) => "'" + c + "'").join(", ");
    return name + " = -cross_val_score(LinearRegression(), homes[[" + cols + "]], homes['sale_price'], cv=kf, scoring='neg_root_mean_squared_error')";
  }

  // The code each mode shows, which the tests run in Python, and what it prints.
  function foldsCode(k, seed, model) {
    return [
      kfoldLine(k, seed),
      scoreLine("scores", model),
      "print('Fold RMSEs:', [round(s) for s in scores])",
      "print('Mean:', round(scores.mean()))",
      "print('Std:', round(scores.std()))"
    ];
  }
  function foldsPrinted(k, seed, model) {
    const s = foldScores(k, seed, model);
    return ["Fold RMSEs: " + pyList(s), "Mean: " + pyRound(mean(s)), "Std: " + pyRound(std(s))];
  }
  function compareCode(k, seed) {
    return [
      kfoldLine(k, seed),
      scoreLine("area", "area"),
      scoreLine("both", "both"),
      "print('Area only:', [round(s) for s in area], 'mean', round(area.mean()))",
      "print('Area + quality:', [round(s) for s in both], 'mean', round(both.mean()))",
      "print('Rounds area + quality wins:', (both < area).sum(), 'of', len(area))"
    ];
  }
  function comparePrinted(k, seed) {
    const a = foldScores(k, seed, "area"), b = foldScores(k, seed, "both");
    const wins = b.filter((v, i) => v < a[i]).length;
    return [
      "Area only: " + pyList(a) + " mean " + pyRound(mean(a)),
      "Area + quality: " + pyList(b) + " mean " + pyRound(mean(b)),
      "Rounds area + quality wins: " + wins + " of " + k
    ];
  }

  // ---- drawing ----
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const money = (v) => "$" + pyRound(v).toLocaleString("en-US");

  function chips(bar, label, options, get, set) {
    bar.appendChild(h("span", "fe-label", label));
    const buttons = options.map(([text, value]) => {
      const b = h("button", "fe-chip", text); b.type = "button";
      b.addEventListener("click", () => set(value));
      bar.appendChild(b);
      return [b, value];
    });
    return () => buttons.forEach(([b, v]) => b.classList.toggle("on", v === get()));
  }

  // One row per round: ten home tiles, then one bar per feature set.
  function rounds(box, k, seed, models) {
    box.innerHTML = "";
    const folds = splits(k, seed);
    const scores = models.map((m) => foldScores(k, seed, m));
    const top = Math.max(...scores.flat(), 1);
    const head = h("div", "fe-row fe-head");
    head.appendChild(h("span", "fe-round", "Home"));
    const tiles = h("span", "fe-tiles");
    AREA.forEach((_, i) => tiles.appendChild(h("span", "fe-idx", String(i))));
    head.appendChild(tiles);
    head.appendChild(h("span", "fe-bars", models.length > 1 ? "RMSE: area only, then area + quality" : "Validation RMSE"));
    box.appendChild(head);
    folds.forEach((val, f) => {
      const row = h("div", "fe-row");
      row.appendChild(h("span", "fe-round", "Round " + (f + 1)));
      const t = h("span", "fe-tiles");
      AREA.forEach((_, i) => {
        const on = val.includes(i);
        const tile = h("span", "fe-tile " + (on ? "fe-val" : "fe-train"), String(i));
        tile.title = "Home " + i + ": " + AREA[i] + " sq ft, sold for " + money(PRICE[i]) + (on ? " (validation)" : " (training)");
        t.appendChild(tile);
      });
      row.appendChild(t);
      const bars = h("span", "fe-bars");
      models.forEach((m, j) => {
        const line = h("span", "fe-barline");
        const track = h("span", "fe-track");
        const bar = h("span", "fe-bar fe-bar-" + m);
        bar.style.width = (100 * scores[j][f] / top).toFixed(1) + "%";
        track.appendChild(bar);
        line.appendChild(track);
        line.appendChild(h("span", "fe-num", money(scores[j][f])));
        bars.appendChild(line);
      });
      row.appendChild(bars);
      box.appendChild(row);
    });
    const foot = h("div", "fe-row fe-foot");
    foot.appendChild(h("span", "fe-round", "Mean"));
    const legend = h("span", "fe-tiles fe-legend");
    legend.appendChild(h("span", "fe-key fe-val"));
    legend.appendChild(h("span", null, "validation"));
    legend.appendChild(h("span", "fe-key fe-train"));
    legend.appendChild(h("span", null, "training"));
    foot.appendChild(legend);
    const fb = h("span", "fe-bars");
    models.forEach((m, j) => fb.appendChild(h("span", "fe-mean fe-mean-" + m, MODELS[m].label + ": " + money(mean(scores[j])) + " (std " + money(std(scores[j])) + ")")));
    foot.appendChild(fb);
    box.appendChild(foot);
    return scores;
  }

  function codeBlock(pre, lines, out) {
    pre.innerHTML = "";
    pre.appendChild(h("span", "fe-in", lines.join("\n")));
    pre.appendChild(document.createTextNode("\n"));
    pre.appendChild(h("span", "fe-out", out.join("\n")));
  }

  function init(root, compare) {
    const state = { k: 5, seed: null, model: "area" };
    if (compare) root.classList.add("fe-compare");
    const bar = h("div", "fe-controls");
    const updates = [];
    const set = (key) => (v) => { state[key] = v; render(); };
    updates.push(chips(bar, "k", KS.map((k) => [String(k), k]), () => state.k, set("k")));
    const bar2 = h("div", "fe-controls");
    updates.push(chips(bar2, "Shuffle", [["off", null], ["random_state=42", 42], ["random_state=0", 0]], () => state.seed, set("seed")));
    root.appendChild(bar); root.appendChild(bar2);
    if (!compare) {
      const bar3 = h("div", "fe-controls");
      updates.push(chips(bar3, "Features", [["living area", "area"], ["area + quality", "both"]], () => state.model, set("model")));
      root.appendChild(bar3);
    }
    const box = h("div", "fe-grid"); root.appendChild(box);
    const pre = h("pre", "fe-code"); root.appendChild(pre);
    const note = h("p", "fe-note"); root.appendChild(note);

    function render() {
      updates.forEach((u) => u());
      if (compare) {
        const [a, b] = rounds(box, state.k, state.seed, ["area", "both"]);
        codeBlock(pre, compareCode(state.k, state.seed), comparePrinted(state.k, state.seed));
        const wins = b.filter((v, i) => v < a[i]).length;
        note.textContent = "Both feature sets are scored on the same rounds, so you can compare them round by round. Area + quality wins " + wins + " of " + state.k + ".";
      } else {
        const [s] = rounds(box, state.k, state.seed, [state.model]);
        codeBlock(pre, foldsCode(state.k, state.seed, state.model), foldsPrinted(state.k, state.seed, state.model));
        const lo = Math.min(...s), hi = Math.max(...s);
        note.textContent = "Every home is a validation home exactly once. The rounds' RMSEs run from " + money(lo) + " to " + money(hi) +
          (state.k === 10 ? ": with one home per round, each score is one home's miss." : ", only because different homes were held out.");
      }
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".fold-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root, root.dataset.mode === "compare");
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      AREA: AREA, QUAL: QUAL, PRICE: PRICE, PERMS: PERMS, KS: KS, SEEDS: SEEDS,
      splits: splits, fitLinear: fitLinear, foldScores: foldScores, mean: mean, std: std, pyRound: pyRound,
      foldsCode: foldsCode, foldsPrinted: foldsPrinted, compareCode: compareCode, comparePrinted: comparePrinted
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
