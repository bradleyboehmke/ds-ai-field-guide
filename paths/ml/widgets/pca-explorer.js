// PCA explorer, for the Dimension Reduction with PCA lesson.
//
// Markup:
//   <div class="pca-explorer" data-mode="direction"></div>
//   <div class="pca-explorer" data-mode="keep"></div>
//
// - "direction": eight Ames homes, living area across and rooms up, both scaled. The
//   reader turns a line through the middle of the cloud and sees each home's
//   shadow on it, and what share of the total spread the line captures. The best
//   line is the first principal component. Presets swap in homes whose two
//   columns are more or less related, so the reader can see that the more two
//   columns overlap, the more one component captures. Underneath is the PCA code
//   and what Python prints for the current homes.
// - "keep": the share of spread each of the ten components of the lesson's Ames size
//   columns captures, with a slider for how many to keep and the running total.
//
// standardize(), pca2(), captured(), npArray() and printed() are exported and tested
// against scikit-learn in tests/widgets/pca-explorer.test.js.
(function () {
  const SETS = {
    lesson: { label: "The eight homes", area: [1040, 1845, 1456, 1276, 894, 1734, 1141, 932], rooms: [6, 8, 8, 5, 6, 7, 6, 4],
      note: "The lesson's homes. One line through the cloud captures most of the spread; the second direction gets the rest." },
    close: { label: "Closely related", area: [1068, 2622, 1028, 1664, 1620, 630, 1954, 1456], rooms: [6, 9, 5, 7, 6, 3, 8, 7],
      note: "Rooms track living area closely, so the points hug one line and PC1 captures almost everything." },
    loose: { label: "Loosely related", area: [864, 864, 1668, 2601, 2132, 796, 1251, 1484], rooms: [5, 5, 8, 8, 5, 5, 6, 9],
      note: "Rooms and living area disagree for several homes. The cloud is rounder, and the second component matters more." }
  };
  const SET_ORDER = ["lesson", "close", "loose"];
  // explained_variance_ratio_ for the ten scaled Ames size columns in the lesson,
  // from scikit-learn (checked in the tests).
  const AMES_RATIOS = [0.4459492841641074, 0.21178905489450522, 0.11162718646525438, 0.08345403633841109,
    0.05268788452939279, 0.045082729141394016, 0.023293939196652763, 0.014882349594035721,
    0.010867578136055977, 0.00036595754019064746];

  function standardize(a) {
    const n = a.length, m = a.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / n);
    return a.map((v) => (v - m) / sd);
  }
  function cov(x, y) {
    const n = x.length;
    const mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
    return [sxx / (n - 1), sxy / (n - 1), syy / (n - 1)];
  }
  // PCA of two columns: the explained variance ratios and the two components, with
  // scikit-learn's sign rule (each component's largest entry is positive).
  function pca2(x, y) {
    const [a, b, c] = cov(x, y);
    const mid = (a + c) / 2, rad = Math.sqrt(((a - c) / 2) ** 2 + b * b);
    const l1 = mid + rad, l2 = mid - rad;
    let v = Math.abs(b) > 1e-15 ? [l1 - c, b] : (a >= c ? [1, 0] : [0, 1]);
    const len = Math.hypot(v[0], v[1]);
    v = [v[0] / len, v[1] / len];
    const flip = (u) => (Math.abs(u[1]) > Math.abs(u[0]) + 1e-12 ? u[1] : u[0]) < 0 ? [-u[0], -u[1]] : u;
    return { ratios: [l1 / (l1 + l2), l2 / (l1 + l2)], components: [flip(v), flip([-v[1], v[0]])] };
  }
  // The share of the total spread along a line at this angle (degrees).
  function captured(x, y, deg) {
    const [a, b, c] = cov(x, y), t = deg * Math.PI / 180, u = [Math.cos(t), Math.sin(t)];
    return (u[0] * u[0] * a + 2 * u[0] * u[1] * b + u[1] * u[1] * c) / (a + c);
  }

  // How numpy prints a 1-D float array after .round(3): shortest repr of each value,
  // padded so the decimal points line up, separated by spaces.
  function npArray(vals) {
    const reprs = vals.map((v) => {
      const r = Math.round(v * 1000) / 1000;
      let s = String(r === 0 ? 0 : r);
      if (!s.includes(".")) s += ".";
      return s;
    });
    const ints = reprs.map((s) => s.split(".")[0]), fracs = reprs.map((s) => s.split(".")[1]);
    const wi = Math.max(...ints.map((s) => s.length)), wf = Math.max(...fracs.map((s) => s.length));
    return "[" + reprs.map((_, i) => ints[i].padStart(wi) + "." + fracs[i].padEnd(wf)).join(" ") + "]";
  }
  // Python's print() of a numpy float after .round(3).
  function npFloat(v) {
    const r = Math.round(v * 1000) / 1000;
    const s = String(r);
    return s.includes(".") ? s : s + ".0";
  }
  function printed(mode, opts) {
    if (mode === "direction") {
      const set = SETS[opts.set];
      const p = pca2(standardize(set.area), standardize(set.rooms));
      return [npArray(p.ratios), npArray(p.components[0])];
    }
    if (mode === "keep") {
      return [npFloat(AMES_RATIOS.slice(0, opts.n).reduce((s, v) => s + v, 0))];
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
  function codeBlock(pre, input, output) {
    pre.innerHTML = "";
    pre.appendChild(h("span", "pc-in", input));
    pre.appendChild(document.createTextNode("\n"));
    pre.appendChild(h("span", "pc-out", output.join("\n")));
  }
  const pct = (v) => Math.round(v * 1000) / 10 + "%";

  function initDirection(root) {
    let key = "lesson", deg = 0;
    const bar = h("div", "pc-bar"), fig = h("div", "pc-fig"), ctl = h("label", "pc-slider"),
      readout = h("p", "pc-readout"), code = h("pre", "pc-code"), note = h("p", "pc-note");
    ctl.appendChild(h("span", null, "Angle of the line"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: 179, step: 1 });
    input.setAttribute("aria-label", "Angle of the line, in degrees");
    const val = h("span", "pc-val");
    ctl.appendChild(input); ctl.appendChild(val);
    const snap = h("button", "pc-btn", "Snap to PC1"); snap.type = "button";
    [bar, fig, ctl, snap, readout, code, note].forEach((n) => root.appendChild(n));

    const W = 300, C = W / 2, R = 2.6, sc = (W / 2 - 14) / R;
    function render() {
      const set = SETS[key], x = standardize(set.area), y = standardize(set.rooms);
      const p = pca2(x, y), pc1deg = (Math.atan2(p.components[0][1], p.components[0][0]) * 180 / Math.PI + 180) % 180;
      bar.innerHTML = "";
      SET_ORDER.forEach((k) => {
        const b = h("button", "pc-chip" + (k === key ? " on" : ""), SETS[k].label); b.type = "button";
        b.addEventListener("click", () => { key = k; render(); });
        bar.appendChild(b);
      });
      const t = deg * Math.PI / 180, u = [Math.cos(t), Math.sin(t)];
      const svg = s("svg", { viewBox: "0 0 " + W + " " + W, class: "pc-plot", role: "img" });
      svg.appendChild(s("title", {}, "Eight homes, scaled living area across and scaled rooms up, with a line through the middle at " + deg + " degrees and each home's shadow on it."));
      const axis = { stroke: "#868e96", "stroke-width": 1, "stroke-dasharray": "2 3" };
      svg.appendChild(s("line", Object.assign({ x1: 8, y1: C, x2: W - 8, y2: C }, axis)));
      svg.appendChild(s("line", Object.assign({ x1: C, y1: 8, x2: C, y2: W - 8 }, axis)));
      svg.appendChild(s("text", { x: W - 8, y: C - 6, class: "pc-tick", "text-anchor": "end" }, "living area (scaled)"));
      svg.appendChild(s("text", { x: C + 6, y: 16, class: "pc-tick" }, "rooms (scaled)"));
      svg.appendChild(s("line", { x1: C - u[0] * R * sc, y1: C + u[1] * R * sc, x2: C + u[0] * R * sc, y2: C - u[1] * R * sc,
        stroke: "#e8590c", "stroke-width": 3, "stroke-linecap": "round" }));
      x.forEach((xi, i) => {
        const d = xi * u[0] + y[i] * u[1], fx = d * u[0], fy = d * u[1];
        svg.appendChild(s("line", { x1: C + xi * sc, y1: C - y[i] * sc, x2: C + fx * sc, y2: C - fy * sc, stroke: "#868e96", "stroke-width": 1 }));
        svg.appendChild(s("circle", { cx: C + fx * sc, cy: C - fy * sc, r: 3.5, fill: "#e8590c" }));
        svg.appendChild(s("circle", { cx: C + xi * sc, cy: C - y[i] * sc, r: 6, fill: "#1c7ed6" }));
      });
      fig.innerHTML = "";
      fig.appendChild(svg);
      input.value = deg;
      val.textContent = deg + "°";
      const cap = captured(x, y, deg);
      readout.textContent = "This line captures " + pct(cap) + " of the spread. The best line, PC1 at " + Math.round(pc1deg) +
        "°, captures " + pct(p.ratios[0]) + ".";
      codeBlock(code,
        "X = StandardScaler().fit_transform(homes[['living_area', 'rooms']])\n" +
        "pca = PCA().fit(X)\n" +
        "print(pca.explained_variance_ratio_.round(3))\n" +
        "print(pca.components_[0].round(3))",
        printed("direction", { set: key }));
      note.textContent = Math.abs(deg - pc1deg) < 0.5 ? set.note : "Turn the line until the orange shadows spread out as far as they can. Predict the angle first.";
      snap.onclick = () => { deg = Math.round(pc1deg); render(); };
    }
    input.addEventListener("input", () => { deg = Number(input.value); render(); });
    render();
  }

  function initKeep(root) {
    let n = 2;
    const ctl = h("label", "pc-slider"), bars = h("div", "pc-bars"), readout = h("p", "pc-readout"),
      code = h("pre", "pc-code"), note = h("p", "pc-note");
    ctl.appendChild(h("span", null, "Components kept"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 1, max: AMES_RATIOS.length, step: 1 });
    input.setAttribute("aria-label", "Number of components kept");
    const val = h("span", "pc-val");
    ctl.appendChild(input); ctl.appendChild(val);
    [ctl, bars, readout, code, note].forEach((x) => root.appendChild(x));
    function render() {
      input.value = n; val.textContent = String(n);
      bars.innerHTML = "";
      let run = 0;
      AMES_RATIOS.forEach((r, i) => {
        run += r;
        const row = h("div", "pc-brow" + (i < n ? " kept" : ""));
        row.appendChild(h("span", "pc-bname", "PC" + (i + 1)));
        const cell = h("span", "pc-bcell"), b = h("span", "pc-b");
        b.style.width = (r / AMES_RATIOS[0] * 70) + "%";
        cell.appendChild(b); cell.appendChild(h("span", "pc-bval", pct(r)));
        row.appendChild(cell);
        row.appendChild(h("span", "pc-brun", pct(run)));
        bars.appendChild(row);
      });
      const kept = AMES_RATIOS.slice(0, n).reduce((a, v) => a + v, 0);
      readout.textContent = n + " of 10 columns' worth of components keep " + pct(kept) + " of the spread.";
      codeBlock(code, "print(pca.explained_variance_ratio_[:" + n + "].sum().round(3))", printed("keep", { n: n }));
      note.textContent = kept >= 0.9
        ? "At or past 90%. Each extra component now adds only a few percent."
        : "Below 90%. The next component still adds a noticeable share.";
    }
    input.addEventListener("input", () => { n = Number(input.value); render(); });
    render();
  }

  function initAll() {
    document.querySelectorAll(".pca-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      if (root.dataset.mode === "keep") initKeep(root);
      else initDirection(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { SETS, SET_ORDER, AMES_RATIOS, standardize, pca2, captured, npArray, printed };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
