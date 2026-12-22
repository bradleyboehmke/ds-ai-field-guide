// Penalty explorer, for the Regularized Regression lesson.
//
// Markup:
//   <div class="penalty-explorer" data-mode="ridge"></div>   (or data-mode="lasso")
//   <div class="penalty-explorer" data-mode="geometry" data-penalty="lasso"></div>
//   <div class="penalty-explorer" data-mode="geometry" data-view="trough"></div>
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
// The geometry mode is an Explainer (STYLE_GUIDE.md, "Explainers"): it draws why lasso
// lands a coefficient on exactly 0 and ridge doesn't. Its plane holds the two scaled
// garage coefficients, with the contour ellipses of the training squared misses (the other
// three coefficients held at their fitted values for the current alpha), the penalty's
// circle or diamond through the fitted point, and the coefficient path as a faint trail.
// A ridge/lasso toggle, presets and an alpha slider drive it; a change of alpha eases on a
// log scale with every frame a real fit. data-penalty picks the opening penalty.
// data-view="trough" is the lesson's second embed: alpha 0, only the ellipses, labelled by
// training RMSE, and no controls.
//
// fit(), rmse(), restRmse(), printed() and the geometry mode's geoSlice() and friends are
// exported and tested against scikit-learn in tests/widgets/penalty-explorer.test.js.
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

  // ---- Geometry mode: why lasso lands on exactly 0 and ridge doesn't ----------------
  //
  // The plane of the two scaled garage coefficients (coef_[2:4], dollars per standard
  // deviation). The other three coefficients are held at their fitted values for the
  // current alpha, which makes an exact slice: the fitted garage pair is the best pair in
  // it. In the slice the training squared misses are a bowl whose contours are ellipses,
  // centred on the slice's own least-squares pair. The penalty's level set through the
  // fitted pair (a circle for ridge, a diamond for lasso) touches the smallest ellipse
  // it can reach at exactly that pair.
  const GARAGE = [2, 3], OTHERS = [0, 1, 4];
  const GEO_STOPS = {
    ridge: [0, 0.1, 0.3, 1, 2, 3, 5, 10, 30, 100, 300],
    lasso: [0, 100, 300, 1000, 1500, 2000, 2500, 3000, 5000, 10000, 50000]
  };
  // What the code strip prints at each stop, recorded by tests/widgets/penalty_reference.py
  // (scikit-learn's default tolerance, so lasso's can differ from the exact fit the canvas
  // draws by a dollar or so).
  const GEO_PRINTED = {
    ridge: ["[-116399   96521]", "[-81425  68956]", "[-49799  44565]", "[-17189  21795]", "[-4093 15180]", "[ 1569 13394]", "[ 6752 12568]", "[10558 12336]", "[10402 10401]", "[5982 5842]", "[2605 2535]"],
    lasso: ["[-116399   96521]", "[-111226   92315]", "[-101026   84008]", "[-65358  54959]", "[-39878  34208]", "[-14398  13457]", "[   0 1081]", "[0 0]", "[0 0]", "[0 0]", "[0 0]"]
  };
  const GEO_PRESETS = [
    { label: "No penalty", mode: null, alpha: 0,
      note: "Least squares sits at the bottom of the trough, the centre of the ellipses. They're long and thin because the garage columns correlate 0.96: one coefficient up and the other down barely changes the misses." },
    { label: "Ridge, alpha 3", mode: "ridge", alpha: 3,
      note: "The circle touches the ellipse off both axes. Follow the trail: Garage Cars came up from −$116,399, crossed 0 between alpha 2 and 3, and kept going. A circle has no corner to stop it on 0." },
    { label: "Lasso, alpha 2,500", mode: "lasso", alpha: 2500,
      note: "The diamond's corners stick out toward the ellipses, so a corner is what they touch first: Garage Cars is exactly 0, and only Garage Area is left." },
    { label: "Lasso, alpha 3,000", mode: "lasso", alpha: 3000,
      note: "The diamond has shrunk to a point at the origin: both garage coefficients are exactly 0, as in the lasso explorer above." }
  ];
  // The trough view labels three contours by the training RMSE they stand for.
  const TROUGH_RMSE = [25000, 30000, 40000];

  // The slice through the fit at one alpha: the garage pair g, the slice's least-squares
  // centre c, the garage columns' cross-product matrix H (so the squared misses in the
  // slice are rssMin + (b - c)'H(b - c)), and the training RMSE at g.
  function geoSlice(mode, alpha) {
    const s = scaler(), w = fitScaled(mode, alpha, s), { Z, n } = s, ym = mean(Y);
    const r = Y.map((v, i) => v - ym - OTHERS.reduce((t, j) => t + Z[i][j] * w[j], 0));
    const H = GARAGE.map((a) => GARAGE.map((b) => { let t = 0; for (let i = 0; i < n; i++) t += Z[i][a] * Z[i][b]; return t; }));
    const zr = GARAGE.map((a) => { let t = 0; for (let i = 0; i < n; i++) t += Z[i][a] * r[i]; return t; });
    const c = solve(H, zr), g = GARAGE.map((j) => w[j]);
    const rss = Y.reduce((t, v, i) => t + (r[i] - g[0] * Z[i][2] - g[1] * Z[i][3]) ** 2, 0);
    return { g: g, c: c, H: H, rss: rss, rssMin: rss - quad(H, g, c), trainRmse: Math.sqrt(rss / n) };
  }
  function quad(H, b, c) {
    const d0 = b[0] - c[0], d1 = b[1] - c[1];
    return H[0][0] * d0 * d0 + 2 * H[0][1] * d0 * d1 + H[1][1] * d1 * d1;
  }
  // The squared misses in the slice at any garage pair b.
  function sliceRss(sl, b) { return sl.rssMin + quad(sl.H, b, sl.c); }
  // The penalty's size at a pair: the circle's radius (ridge) or the diamond's (lasso).
  function penaltySize(mode, b) { return mode === "ridge" ? Math.hypot(b[0], b[1]) : Math.abs(b[0]) + Math.abs(b[1]); }
  // An ellipse {rssMin + (b - c)'H(b - c) = level}: its semi-axes and the long axis's angle.
  function ellipseAxes(H, level) {
    const a = H[0][0], b = H[0][1], d = H[1][1];
    const m = (a + d) / 2, q = Math.sqrt(((a - d) / 2) ** 2 + b * b);
    const small = m - q, big = m + q;
    const angle = Math.abs(b) < 1e-15 ? (a <= d ? 0 : Math.PI / 2) : Math.atan2(small - a, b);
    return { long: Math.sqrt(level / small), short: Math.sqrt(level / big), angle: angle };
  }

  function geoModelName(mode, alpha) { return alpha === 0 ? "model" : mode; }
  function geoCode(mode, alpha) {
    const name = geoModelName(mode, alpha);
    const last = alpha === 0 ? "LinearRegression()" : (mode === "ridge" ? "Ridge" : "Lasso") + "(alpha=" + pyNum(alpha) + ")";
    return [name + " = make_pipeline(StandardScaler(), " + last + ").fit(sample[features], sample['SalePrice'])",
      "print(" + name + "[-1].coef_[2:4].round().astype(int))"];
  }
  function geoPrinted(mode, alpha) {
    const i = GEO_STOPS[mode].indexOf(alpha);
    return i < 0 ? null : GEO_PRINTED[mode][i];
  }

  // Round half to even, as Python's round() does.
  function pyRound(v) {
    const f = Math.floor(v), d = v - f;
    if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(v);
  }
  const dollars = (v) => (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US");
  const commas = (v) => v.toLocaleString("en-US");

  // The live line, from the printed pair and the exact training RMSE.
  function geoLive(mode, alpha, view) {
    const shown = geoPrinted(mode, alpha), pair = shown.slice(1, -1).trim().split(/\s+/).map(Number);
    const rmseText = "Training RMSE " + dollars(pyRound(geoSlice(mode, alpha).trainRmse)) + ".";
    const coefs = pair[0] === 0 && pair[1] === 0 ? "Both garage coefficients exactly 0." :
      "Garage Cars " + (pair[0] === 0 ? "exactly 0" : dollars(pair[0])) + ", Garage Area " +
      (pair[1] === 0 ? "exactly 0" : dollars(pair[1])) + " per standard deviation.";
    if (alpha === 0) {
      const lead = view === "trough" ? "Least squares: the point sits" : "No penalty: the point sits";
      return lead + " at the bottom of the trough. " + coefs + " " + rmseText;
    }
    const name = (mode === "ridge" ? "Ridge" : "Lasso") + ", alpha " + commas(alpha) + ": ";
    let how;
    if (mode === "ridge") how = "the circle touches the ellipse off both axes.";
    else if (pair[0] === 0 && pair[1] === 0) how = "the diamond has shrunk to the origin.";
    else if (pair[0] === 0 || pair[1] === 0) how = "the diamond's corner touches the ellipse.";
    else how = "an edge of the diamond touches the ellipse.";
    return name + how + " " + coefs + " " + rmseText;
  }

  // Tick marks for a span: steps of 1, 2 or 5 times a power of 10, four to six across.
  function ticks(lo, hi) {
    const raw = (hi - lo) / 6, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw);
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : v);
    return out;
  }
  function tickLabel(v) {
    if (v === 0) return "0";
    const a = Math.abs(v), sign = v < 0 ? "−" : "";
    return sign + (a >= 1000 ? String(+(a / 1000).toFixed(2)) + "k" : String(+a.toFixed(2)));
  }

  const SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, text) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reducedMotion = () => typeof window !== "undefined" && window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let geoCount = 0;

  function initGeometry(root) {
    const trough = root.dataset.view === "trough";
    let mode = root.dataset.penalty === "ridge" ? "ridge" : "lasso";
    let idx = 0, note = trough
      ? "The other three coefficients are held at least squares' values. Each grey ellipse is every garage pair with the same training RMSE."
      : GEO_PRESETS[0].note;
    const uid = "pe-geo-" + (++geoCount);
    root.classList.add("pe-geometry");

    // Controls: the penalty toggle, presets and the alpha slider (not in the trough view).
    let toggles = [], chips = [], input = null, val = null;
    if (!trough) {
      const tg = h("div", "pe-presets pe-toggle");
      [["ridge", "Ridge: circle"], ["lasso", "Lasso: diamond"]].forEach(([m, label]) => {
        const b = h("button", "pe-chip", label); b.type = "button"; b.dataset.penalty = m;
        b.addEventListener("click", () => { if (m !== mode) { mode = m; note = null; go(GEO_STOPS[mode][idx], true); } });
        toggles.push(b); tg.appendChild(b);
      });
      root.appendChild(tg);
      const bar = h("div", "pe-presets");
      GEO_PRESETS.forEach((p) => {
        const b = h("button", "pe-chip", p.label); b.type = "button";
        b.addEventListener("click", () => {
          const switched = p.mode && p.mode !== mode;
          if (p.mode) mode = p.mode;
          idx = GEO_STOPS[mode].indexOf(p.alpha); note = p.note;
          go(p.alpha, switched);
        });
        chips.push(b); bar.appendChild(b);
      });
      root.appendChild(bar);
      const ctl = h("label", "pe-slider");
      ctl.appendChild(h("span", "pe-slabel", "alpha"));
      input = document.createElement("input");
      Object.assign(input, { type: "range", min: 0, max: GEO_STOPS.ridge.length - 1, step: 1, value: 0 });
      input.setAttribute("aria-label", "Penalty strength, alpha");
      val = h("span", "pe-val");
      ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
      input.addEventListener("input", () => {
        idx = Number(input.value); note = null;
        go(GEO_STOPS[mode][idx], false);
      });
    }

    // The plane. The plot is square, so a circle is drawn as a circle.
    const L = 50, T = 10, P = 300, W = L + P + 12, Hh = T + P + 40;
    const live = h("p", "pe-live"); live.id = uid + "-live"; live.setAttribute("aria-live", "polite");
    const svg = sv("svg", { viewBox: "0 0 " + W + " " + Hh, class: "pe-plane", role: "img", "aria-describedby": live.id,
      "aria-label": "The plane of the two scaled garage coefficients: contour ellipses of the training squared misses" +
        (trough ? "" : ", the penalty's shape through the fitted point, and the fitted point") });
    const clip = sv("clipPath", { id: uid + "-clip" }); clip.appendChild(sv("rect", { x: L, y: T, width: P, height: P }));
    const defs = sv("defs"); defs.appendChild(clip); svg.appendChild(defs);
    svg.appendChild(sv("rect", { x: L, y: T, width: P, height: P, class: "pe-frame" }));
    const gTicks = sv("g", { class: "pe-ticks" }); svg.appendChild(gTicks);
    const gIn = sv("g", { "clip-path": "url(#" + uid + "-clip)" }); svg.appendChild(gIn);
    const gOut = sv("g"); svg.appendChild(gOut);
    svg.appendChild(sv("text", { x: L + P / 2, y: T + P + 34, class: "pe-axis-title", "text-anchor": "middle" }, "Garage Cars coefficient ($ per SD)"));
    svg.appendChild(sv("text", { x: 12, y: T + P / 2, class: "pe-axis-title", "text-anchor": "middle",
      transform: "rotate(-90 12 " + (T + P / 2) + ")" }, "Garage Area coefficient ($ per SD)"));
    const wrap = h("div", "pe-plane-wrap"); wrap.appendChild(svg); root.appendChild(wrap);
    const legend = h("p", "pe-legend"); root.appendChild(legend);
    root.appendChild(live);
    const code = h("pre", "pe-code"); root.appendChild(code);
    const noteEl = h("p", "pe-note"); root.appendChild(noteEl);

    // The ends of the long axis of each labelled RMSE ellipse at alpha 0: the first one
    // whole, and the lower-right end of the others, where their labels go.
    function troughEnds(sl) {
      return TROUGH_RMSE.map((R, i) => {
        const e = ellipseAxes(sl.H, X.length * R * R - sl.rssMin), ux = Math.cos(e.angle), uy = Math.sin(e.angle);
        const a = [sl.c[0] + e.long * ux, sl.c[1] + e.long * uy], b = [sl.c[0] - e.long * ux, sl.c[1] - e.long * uy];
        const lowRight = a[0] > b[0] ? a : b;
        return i === 0 ? [a, b] : [lowRight];
      });
    }

    // The faint trail of the coefficient path, every point a real fit.
    const trails = {};
    function trail(m) {
      if (trails[m]) return trails[m];
      const stops = GEO_STOPS[m], lo = Math.log(stops[1] / 10), hi = Math.log(stops[stops.length - 1]), pts = [];
      pts.push(geoSlice(m, 0).g);
      for (let k = 0; k <= 80; k++) pts.push(geoSlice(m, Math.exp(lo + (hi - lo) * k / 80)).g);
      return (trails[m] = pts);
    }

    // What the view frames: the penalty's shape (centred on the origin) and the point, or
    // at alpha 0 the origin and the labelled ellipses' ends (troughEnds).
    function frame(sl, alpha) {
      if (alpha === 0) {
        const pts = [[0, 0]].concat(...troughEnds(sl));
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const span = Math.max(x1 - x0, y1 - y0);   // room below for the lowest label
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 0.05 * span, v: 0.58 * span };
      }
      return { x: 0, y: 0, v: Math.max(1.3 * Math.max(penaltySize(mode, sl.g), Math.abs(sl.g[0]), Math.abs(sl.g[1])), 2500) };
    }

    function paint(alpha, view, final) {
      const sl = geoSlice(mode, alpha);
      const k = P / (2 * view.v);
      const px = (x) => L + (x - view.x + view.v) * k, py = (y) => T + (view.y + view.v - y) * k;
      gIn.innerHTML = ""; gOut.innerHTML = ""; gTicks.innerHTML = "";
      // Grid and tick labels.
      ticks(view.x - view.v, view.x + view.v).forEach((t) => {
        gTicks.appendChild(sv("line", { x1: px(t), x2: px(t), y1: T, y2: T + P, class: "pe-grid" }));
        gTicks.appendChild(sv("text", { x: px(t), y: T + P + 14, "text-anchor": "middle", class: "pe-tick" }, tickLabel(t)));
      });
      ticks(view.y - view.v, view.y + view.v).forEach((t) => {
        gTicks.appendChild(sv("line", { x1: L, x2: L + P, y1: py(t), y2: py(t), class: "pe-grid" }));
        gTicks.appendChild(sv("text", { x: L - 4, y: py(t) + 3.5, "text-anchor": "end", class: "pe-tick" }, tickLabel(t)));
      });
      // The two axes: where each coefficient is exactly 0.
      gIn.appendChild(sv("line", { x1: px(0), x2: px(0), y1: T, y2: T + P, class: "pe-axis0" }));
      gIn.appendChild(sv("line", { x1: L, x2: L + P, y1: py(0), y2: py(0), class: "pe-axis0" }));
      if (px(0) > L + 4 && px(0) < L + P - 4) {
        const right = px(0) < L + P - 90;
        gIn.appendChild(sv("text", { x: px(0) + (right ? 4 : -4), y: T + 12, "text-anchor": right ? "start" : "end", class: "pe-axis0-label" }, "Garage Cars = 0"));
      }
      if (py(0) > T + 14 && py(0) < T + P - 4) {
        const left = alpha === 0;
        gIn.appendChild(sv("text", { x: left ? L + 4 : L + P - 4, y: py(0) - 4, "text-anchor": left ? "start" : "end", class: "pe-axis0-label" }, "Garage Area = 0"));
      }
      // Contour ellipses.
      const ell = (level, cls) => {
        const e = ellipseAxes(sl.H, level);
        return sv("ellipse", { cx: px(sl.c[0]), cy: py(sl.c[1]), rx: e.long * k, ry: e.short * k,
          transform: "rotate(" + (-e.angle * 180 / Math.PI) + " " + px(sl.c[0]) + " " + py(sl.c[1]) + ")", class: cls });
      };
      const touch = sl.rss - sl.rssMin;
      if (alpha === 0) {
        const ends = troughEnds(sl);
        TROUGH_RMSE.forEach((R, i) => {
          gIn.appendChild(ell(X.length * R * R - sl.rssMin, "pe-contour"));
          const tip = ends[i].reduce((m, p) => (p[0] > m[0] ? p : m));
          gIn.appendChild(sv("text", { x: px(tip[0]) - 4, y: py(tip[1]) + 13, "text-anchor": "end", class: "pe-contour-label" }, "RMSE $" + R / 1000 + "k"));
        });
      } else {
        [0.4, 0.7, 1.3, 1.7, 2.2, 3].forEach((f) => gIn.appendChild(ell(touch * f * f, "pe-contour")));
        gIn.appendChild(ell(touch, "pe-contour pe-touch"));
      }
      // The penalty's shape through the point.
      if (alpha > 0) {
        const size = penaltySize(mode, sl.g) * k;
        const shape = mode === "ridge"
          ? sv("circle", { cx: px(0), cy: py(0), r: size, class: "pe-shape" })
          : sv("polygon", { points: [[size, 0], [0, -size], [-size, 0], [0, size]].map(([a, b]) => (px(0) + a) + "," + (py(0) + b)).join(" "), class: "pe-shape" });
        gIn.appendChild(shape);
      }
      // The trail, the slice's centre, and the point.
      if (!trough) gIn.appendChild(sv("polyline", { points: trail(mode).map((b) => px(b[0]) + "," + py(b[1])).join(" "), class: "pe-trail" }));
      const cx = px(sl.c[0]), cy = py(sl.c[1]);
      if (alpha > 0) {
        if (cx >= L && cx <= L + P && cy >= T && cy <= T + P) {
          gIn.appendChild(sv("path", { d: "M" + (cx - 4) + " " + (cy - 4) + "l8 8m0 -8l-8 8", class: "pe-centre" }));
        } else {
          // An arrow at the edge, pointing toward the slice's least-squares centre.
          const mx = L + P / 2, my = T + P / 2, dx = cx - mx, dy = cy - my;
          const t = (P / 2 - 10) / Math.max(Math.abs(dx), Math.abs(dy)), ax = mx + dx * t, ay = my + dy * t;
          const ang = Math.atan2(dy, dx) * 180 / Math.PI;
          gOut.appendChild(sv("path", { d: "M-9 -4.5L0 0L-9 4.5", class: "pe-centre", transform: "translate(" + ax + " " + ay + ") rotate(" + ang + ")" }));
          gOut.appendChild(sv("text", { x: ax + (dx > 0 ? -12 : 12), y: ay + (dy > 0 ? -8 : 14), "text-anchor": dx > 0 ? "end" : "start", class: "pe-centre-label" }, "least squares"));
        }
      }
      gIn.appendChild(sv("circle", { cx: px(sl.g[0]), cy: py(sl.g[1]), r: 5, class: "pe-point" }));

      if (!final) return;
      // Text, at the stop only: the code strip, the live line, the legend and the note.
      legend.textContent = alpha === 0
        ? "Each ellipse joins the garage pairs with one training RMSE, with the other three coefficients held. The dot is least squares: RMSE " + dollars(pyRound(sl.trainRmse)) + "."
        : "Blue ellipse: the garage pairs with this fit's training RMSE, " + dollars(pyRound(sl.trainRmse)) +
          ", holding the other three coefficients. Orange: every pair with the same " + (mode === "ridge" ? "ridge penalty (a circle)." : "lasso penalty (a diamond).") +
          " ✕: the best pair with no penalty in this slice.";
      live.textContent = geoLive(mode, alpha, trough ? "trough" : "plane");
      code.innerHTML = "";
      code.appendChild(h("span", "pe-in", geoCode(mode, alpha).join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "pe-out", geoPrinted(mode, alpha)));
      const preset = GEO_PRESETS.find((p) => p.alpha === alpha && (p.mode === mode || (p.mode === null)));
      noteEl.textContent = note || (preset ? preset.note : "Each frame is a real fit. The other three coefficients are held at their fitted values for this alpha, so the ellipses move as alpha changes.");
      if (!trough) {
        val.textContent = commas(alpha); input.value = idx;
        input.setAttribute("aria-valuetext", (mode === "ridge" ? "Ridge" : "Lasso") + " alpha " + commas(alpha));
        toggles.forEach((b) => b.setAttribute("aria-pressed", b.dataset.penalty === mode ? "true" : "false"));
        chips.forEach((b, i) => {
          const p = GEO_PRESETS[i], on = p.alpha === alpha && (p.mode === null || p.mode === mode);
          b.setAttribute("aria-pressed", on ? "true" : "false"); b.classList.toggle("on", on);
        });
      }
    }

    // Motion: alpha moves on a log scale and every frame is a real fit; the view eases.
    let shownAlpha = 0, shownView = null, anim = null;
    function go(target, fade) {
      if (anim) cancelAnimationFrame(anim);
      const end = frame(geoSlice(mode, target), target);
      const fromAlpha = shownAlpha, fromView = shownView;
      root.classList.remove("pe-fade");
      if (fade && !reducedMotion()) { void root.offsetWidth; root.classList.add("pe-fade"); }
      if (!fromView || reducedMotion() || fade || fromAlpha === target) {
        shownAlpha = target; shownView = end; paint(target, end, true); return;
      }
      const a0 = GEO_STOPS[mode][1] / 10, u0 = Math.log(fromAlpha + a0), u1 = Math.log(target + a0);
      const t0 = performance.now(), dur = 700;
      const step = (now) => {
        const t = Math.min((now - t0) / dur, 1), e = easeIO(t);
        const alpha = t < 1 ? Math.max(Math.exp(u0 + (u1 - u0) * e) - a0, 0) : target;
        const view = t < 1 ? { x: fromView.x + (end.x - fromView.x) * e, y: fromView.y + (end.y - fromView.y) * e,
          v: Math.exp(Math.log(fromView.v) + (Math.log(end.v) - Math.log(fromView.v)) * e) } : end;
        shownAlpha = alpha; shownView = view;
        paint(alpha, view, t >= 1);
        anim = t < 1 ? requestAnimationFrame(step) : null;
      };
      anim = requestAnimationFrame(step);
    }
    go(0, false);
  }

  function initAll() {
    document.querySelectorAll(".penalty-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      if (root.dataset.mode === "geometry") initGeometry(root);
      else init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { FEATURES: FEATURES, X: X, Y: Y, REST_N: REST_N, REST_MEAN: REST_MEAN, REST_COV: REST_COV,
      STOPS: STOPS, PRESETS: PRESETS, fit: fit, rmse: rmse, restRmse: restRmse, printed: printed, modelLine: modelLine,
      GEO_STOPS: GEO_STOPS, GEO_PRINTED: GEO_PRINTED, GEO_PRESETS: GEO_PRESETS, TROUGH_RMSE: TROUGH_RMSE,
      geoSlice: geoSlice, sliceRss: sliceRss, penaltySize: penaltySize, ellipseAxes: ellipseAxes,
      geoCode: geoCode, geoPrinted: geoPrinted, geoLive: geoLive, pyRound: pyRound, ticks: ticks, tickLabel: tickLabel };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
