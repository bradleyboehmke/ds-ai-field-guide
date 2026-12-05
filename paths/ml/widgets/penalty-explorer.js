// Penalty explorer, for the Regularized Regression lesson.
//
// Markup:
//   <div class="penalty-explorer" data-mode="ridge"></div>   (or data-mode="lasso")
//
// The lesson's 12 Ames homes, fitted with make_pipeline(StandardScaler(), Ridge(alpha))
// or Lasso(alpha), for a slider of alpha values from 0 (plain LinearRegression) up.
// Each feature shows its coefficient as a bar, sized in standard deviations so the
// five can be compared, and labelled in its own units ("$71 per sq ft"). In lasso
// mode a coefficient of exactly 0 is marked as dropped. Underneath is the lesson's
// code for the current alpha, with what its two print lines show: RMSE on the 12
// homes, and on the other 2,917 homes in the file.
//
// The other homes aren't stored row by row. A linear model's RMSE on them needs only
// their column means and covariance (REST_MEAN, REST_COV), which
// tests/widgets/penalty_reference.py computes from data/ames_raw.csv.
//
// fit(), rmse(), restRmse() and printed() are exported and tested against
// scikit-learn in tests/widgets/penalty-explorer.test.js.
(function () {
  const FEATURES = ["Gr Liv Area", "TotRms AbvGrd", "Garage Cars", "Garage Area", "Overall Qual"];
  const UNITS = ["per sq ft", "per room", "per car space", "per sq ft", "per quality point"];
  const X = [[1668, 7, 3, 702, 9], [1716, 7, 2, 615, 6], [1474, 7, 2, 400, 7], [912, 5, 1, 288, 6], [1092, 6, 1, 286, 4], [630, 3, 0, 0, 4], [1776, 9, 3, 888, 5], [1949, 8, 2, 574, 7], [1223, 4, 2, 480, 7], [2758, 9, 3, 814, 9], [1670, 6, 3, 928, 8], [1337, 5, 1, 263, 4]];
  const Y = [285000, 200825, 168500, 142000, 71000, 73000, 110000, 236000, 149900, 418000, 336820, 108000];
  const REST_N = 2917;
  const REST_MEAN = [1499.5063421323277, 6.443606444977717, 1.7661981487829963, 472.6263284196092, 6.094274940006857, 180761.91360987315];
  const REST_COV = [
    [255409.3942861401, 641.6711667057826, 187.01656679267995, 52447.19434793425, 406.24674525663676, 28479847.51888866],
    [641.6711667057826, 2.4710227151864403, 0.4218510783252669, 109.6604494429296, 0.8426493752592135, 62114.38936881183],
    [187.01656679267995, 0.4218510783252669, 0.576807383431609, 144.99902501960017, 0.6404852619419532, 39212.22868767004],
    [52447.19434793425, 109.6604494429296, 144.99902501960017, 46103.655364407736, 170.2971407900608, 10959253.897783607],
    [406.24674525663676, 0.8426493752592135, 0.6404852619419532, 170.2971407900608, 1.9859699662317813, 89772.57242279222],
    [28479847.51888866, 62114.38936881183, 39212.22868767004, 10959253.897783607, 89772.57242279222, 6362744871.993906]
  ];
  const STOPS = {
    ridge: [0, 0.1, 0.3, 1, 2, 3, 5, 10, 30, 100, 300],
    lasso: [0, 100, 300, 1000, 3000, 5000, 10000, 20000, 30000, 50000]
  };
  const PRESETS = {
    ridge: [
      { label: "No penalty", alpha: 0, note: "Plain least squares. Each extra garage space lowers the price by $122,038, and each square foot of garage adds $354: the two garage columns are fighting." },
      { label: "Best on new homes", alpha: 3, note: "Worse on the 12 homes, much better on the other 2,917. The garage coefficients have calmed down." },
      { label: "Too much", alpha: 300, note: "Every coefficient squeezed toward 0. The model barely uses the features, so it misses on every home." }
    ],
    lasso: [
      { label: "No penalty", alpha: 0, note: "The same fit as plain least squares: every column gets a coefficient." },
      { label: "Garage drops out", alpha: 3000, note: "Both garage columns are exactly 0. Living area and quality carry what they knew." },
      { label: "Two features left", alpha: 10000, note: "Only living area and quality are left, and the score on new homes is far better than no penalty." },
      { label: "Too much", alpha: 50000, note: "Two features left, both shrunk hard: the misses grow on both sets of homes." }
    ]
  };

  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }

  // StandardScaler: each column's mean and its standard deviation (dividing by n).
  function scaler() {
    const p = FEATURES.length, n = X.length;
    const mu = [], sd = [];
    for (let j = 0; j < p; j++) {
      const col = X.map((r) => r[j]), m = mean(col);
      mu.push(m);
      sd.push(Math.sqrt(mean(col.map((v) => (v - m) ** 2))));
    }
    const Z = X.map((r) => r.map((v, j) => (v - mu[j]) / sd[j]));
    return { mu: mu, sd: sd, Z: Z, n: n, p: p };
  }

  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      [M[c], M[piv]] = [M[piv], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((r, i) => r[n] / r[i]);
  }

  // Coefficients on the scaled columns, as scikit-learn fits them (both center y first):
  //   Ridge minimizes  ||y - Zw||² + alpha·||w||²
  //   Lasso minimizes  ||y - Zw||² / (2n) + alpha·||w||₁   (coordinate descent)
  // alpha 0 is plain least squares, LinearRegression.
  function fitScaled(mode, alpha, s) {
    const { Z, n, p } = s, ym = mean(Y), yc = Y.map((v) => v - ym);
    if (mode === "ridge" || alpha === 0) {
      const A = [], b = [];
      for (let j = 0; j < p; j++) {
        A.push([]);
        for (let k = 0; k < p; k++) {
          let t = 0; for (let i = 0; i < n; i++) t += Z[i][j] * Z[i][k];
          A[j].push(t + (j === k ? alpha : 0));
        }
        let t = 0; for (let i = 0; i < n; i++) t += Z[i][j] * yc[i];
        b.push(t);
      }
      return solve(A, b);
    }
    const w = new Array(p).fill(0), r = yc.slice();
    for (let sweep = 0; sweep < 100000; sweep++) {
      let biggest = 0;
      for (let j = 0; j < p; j++) {
        let rho = 0; for (let i = 0; i < n; i++) rho += Z[i][j] * (r[i] + Z[i][j] * w[j]);
        rho /= n;   // each scaled column's squares average to 1
        const next = Math.abs(rho) <= alpha ? 0 : Math.sign(rho) * (Math.abs(rho) - alpha);
        const d = next - w[j];
        if (d !== 0) { for (let i = 0; i < n; i++) r[i] -= Z[i][j] * d; w[j] = next; }
        biggest = Math.max(biggest, Math.abs(d));
      }
      if (biggest < 1e-9) break;
    }
    return w;
  }

  // The fitted pipeline, with each coefficient put back in its column's units (coef_ / scale_).
  function fit(mode, alpha) {
    const s = scaler(), w = fitScaled(mode, alpha, s);
    const coef = w.map((v, j) => v / s.sd[j]);
    let intercept = mean(Y);
    coef.forEach((c, j) => { intercept -= c * s.mu[j]; });
    return { coef: coef, scaled: w, intercept: intercept };
  }

  function predict(m, row) { let t = m.intercept; row.forEach((v, j) => { t += m.coef[j] * v; }); return t; }

  function rmse(m) {
    let sq = 0;
    X.forEach((row, i) => { sq += (Y[i] - predict(m, row)) ** 2; });
    return Math.sqrt(sq / X.length);
  }

  // RMSE on the other homes, from their means and covariance:
  // mean squared miss = (average miss)² + variance of the misses.
  function restRmse(m) {
    const p = FEATURES.length, v = m.coef.map((c) => -c).concat([1]);
    let bias = REST_MEAN[p] - m.intercept;
    for (let j = 0; j < p; j++) bias -= m.coef[j] * REST_MEAN[j];
    let varPart = 0;
    for (let a = 0; a <= p; a++) for (let b = 0; b <= p; b++) varPart += v[a] * REST_COV[a][b] * v[b];
    return Math.sqrt(bias * bias + varPart);
  }

  function pyNum(a) { return String(a); }
  function modelLine(mode, alpha) {
    if (alpha === 0) return "model = make_pipeline(StandardScaler(), LinearRegression())";
    return "model = make_pipeline(StandardScaler(), " + (mode === "ridge" ? "Ridge" : "Lasso") + "(alpha=" + pyNum(alpha) + "))";
  }
  function printed(mode, alpha) {
    const m = fit(mode, alpha);
    return ["Training RMSE: " + Math.round(rmse(m)), "Test RMSE:     " + Math.round(restRmse(m))];
  }

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const money = (v) => (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 10 ? 2 : 0 });

  function homesTable() {
    const d = h("details", "pe-homes");
    d.appendChild(h("summary", null, "The 12 homes the model is fitted to"));
    const t = h("table", "pe-table");
    const head = h("tr");
    FEATURES.concat(["SalePrice"]).forEach((f) => head.appendChild(h("th", null, f)));
    t.appendChild(head);
    X.forEach((row, i) => {
      const tr = h("tr");
      row.forEach((v) => tr.appendChild(h("td", null, String(v))));
      tr.appendChild(h("td", null, money(Y[i])));
      t.appendChild(tr);
    });
    d.appendChild(t);
    return d;
  }

  function init(root) {
    const mode = root.dataset.mode === "lasso" ? "lasso" : "ridge";
    const stops = STOPS[mode], presets = PRESETS[mode];
    const base = fit(mode, 0), scale = Math.max(...base.scaled.map(Math.abs));
    let idx = 0, note = presets[0].note;

    root.appendChild(homesTable());
    const bar = h("div", "pe-presets"); root.appendChild(bar);
    const ctl = h("label", "pe-slider");
    ctl.appendChild(h("span", "pe-slabel", "alpha"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: stops.length - 1, step: 1, value: 0 });
    input.setAttribute("aria-label", "Penalty strength, alpha");
    const val = h("span", "pe-val");
    ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
    const coefs = h("div", "pe-coefs"); root.appendChild(coefs);
    const code = h("pre", "pe-code"); root.appendChild(code);
    const noteEl = h("p", "pe-note"); root.appendChild(noteEl);

    function render() {
      const alpha = stops[idx], m = fit(mode, alpha);
      val.textContent = String(alpha);
      input.value = idx;
      coefs.innerHTML = "";
      FEATURES.forEach((f, j) => {
        const row = h("div", "pe-row");
        row.appendChild(h("span", "pe-name", f));
        const track = h("span", "pe-track");
        const w = m.scaled[j], frac = Math.min(Math.abs(w) / scale, 1) * 50;
        const b = h("span", "pe-bar " + (w < 0 ? "pe-neg" : "pe-pos"));
        b.style.width = frac + "%";
        b.style.left = (w < 0 ? 50 - frac : 50) + "%";
        track.appendChild(h("span", "pe-zero"));
        track.appendChild(b);
        row.appendChild(track);
        const dropped = mode === "lasso" && w === 0;
        row.appendChild(h("span", "pe-label" + (dropped ? " pe-dropped" : ""),
          dropped ? "0, dropped" : money(m.coef[j]) + " " + UNITS[j]));
        coefs.appendChild(row);
      });
      code.innerHTML = "";
      code.appendChild(h("span", "pe-in",
        modelLine(mode, alpha) + "\n" +
        "model.fit(sample[features], sample['SalePrice'])\n" +
        "print('Training RMSE:', round(root_mean_squared_error(sample['SalePrice'], model.predict(sample[features]))))\n" +
        "print('Test RMSE:    ', round(root_mean_squared_error(rest['SalePrice'], model.predict(rest[features]))))"));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "pe-out", printed(mode, alpha).join("\n")));
      const preset = presets.find((p) => p.alpha === alpha);
      noteEl.textContent = preset ? preset.note : note;
      bar.querySelectorAll("button").forEach((btn) => btn.classList.toggle("on", Number(btn.dataset.alpha) === alpha));
    }
    presets.forEach((p) => {
      const b = h("button", "pe-chip", p.label); b.type = "button"; b.dataset.alpha = p.alpha;
      b.addEventListener("click", () => { idx = stops.indexOf(p.alpha); render(); });
      bar.appendChild(b);
    });
    input.addEventListener("input", () => {
      idx = Number(input.value);
      note = "Bars show each coefficient in standard deviations, so the five can be compared. Watch the score on the other homes, not the 12.";
      render();
    });
    render();
  }

  function initAll() {
    document.querySelectorAll(".penalty-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { FEATURES: FEATURES, X: X, Y: Y, REST_N: REST_N, REST_MEAN: REST_MEAN, REST_COV: REST_COV,
      STOPS: STOPS, PRESETS: PRESETS, fit: fit, rmse: rmse, restRmse: restRmse, printed: printed, modelLine: modelLine };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
