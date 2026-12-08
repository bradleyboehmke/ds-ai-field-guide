// Line fitter, for the Correlation and Linear Regression lesson.
//
// Markup:
//   <div class="line-fitter" data-mode="correlation"></div>   guess r for a dataset, then reveal it
//
// Correlation mode draws one small dataset at a time as a scatter plot, with the
// line of pandas that measures it. The learner guesses, then reveals r (as
// print(round(r, 2)) shows it), the straight line that r describes, and a note on what the
// example teaches. Two presets are there to surprise: a U-shaped curve with r near
// 0, and a tight line spoiled by one outlier.
//
// Fitting a line by hand, its old line mode, is now the squares Explainer's "Your
// line" (widgets/squares-explainer.js), which draws each miss as a square.
//
// pearson(), leastSquares() and pyRound2() are exported and tested against pandas
// and scikit-learn in tests/widgets/line-fitter.test.js.
(function () {
  const PRESETS = {
    weeks: {
      label: "Ad weeks",
      x: [500, 800, 1000, 1200, 1500, 1800, 2000, 2300],
      y: [4400, 5600, 4900, 5300, 6300, 5800, 7100, 7800],
      xName: "ad_spend", yName: "weekly_sales", df: "weeks",
      note: "The eight weeks from the lesson. The dots zigzag, but they stay close to a rising line."
    },
    strong: {
      label: "Strong rise",
      x: [0.3, 1.3, 1.4, 2.0, 2.6, 3.0, 3.1, 3.3, 4.0, 4.1, 4.2, 4.5, 5.1, 5.4, 5.5, 7.5, 7.9, 8.3, 9.5, 9.5],
      y: [2.2, 2.8, 4.3, 4.5, 1.6, 2.7, 4.3, 4.3, 5.4, 5.5, 7.3, 4.6, 5.7, 8.2, 7.0, 8.6, 7.9, 7.2, 9.8, 9.7],
      note: "Close to 1: the dots rise together and stay near one line."
    },
    weak: {
      label: "Weak rise",
      x: [0.6, 0.9, 1.5, 1.9, 1.9, 2.6, 2.7, 3.0, 3.9, 4.2, 4.3, 5.6, 6.0, 6.3, 6.6, 6.7, 6.8, 7.3, 8.1, 9.7],
      y: [6.0, 4.7, 5.2, 5.5, 2.3, 6.5, 9.3, 1.3, 1.4, 1.9, 7.1, 6.0, 8.2, 7.5, 6.4, 6.6, 5.7, 8.1, 3.9, 6.0],
      note: "Positive but weak: a slight upward tilt in a wide cloud. Most people guess higher."
    },
    none: {
      label: "No pattern",
      x: [0.5, 0.5, 0.9, 1.0, 2.0, 2.2, 3.3, 3.7, 3.7, 4.2, 4.6, 4.8, 5.6, 6.1, 6.5, 8.0, 8.4, 8.5, 9.1, 9.9],
      y: [5.4, 2.4, 6.6, 4.8, 3.7, 3.5, 9.0, 5.3, 3.2, 3.1, 8.7, 3.8, 7.4, 7.8, 0.4, 7.7, 4.6, 2.8, 3.9, 6.1],
      note: "Near 0, and the plot agrees: knowing x tells you nothing about y."
    },
    falling: {
      label: "Falling",
      x: [0.8, 1.7, 1.8, 3.7, 3.8, 4.3, 4.8, 5.1, 5.4, 6.1, 6.1, 7.9, 8.0, 8.7, 9.0, 9.3, 9.4, 9.7, 9.8, 9.8],
      y: [7.7, 7.1, 8.2, 6.3, 8.0, 4.0, 5.6, 4.4, 6.1, 2.4, 4.4, 3.7, 1.8, 4.0, 2.9, 3.6, 3.5, 1.1, 1.3, 1.9],
      note: "Strong and negative: as x rises, y falls, and the dots stay near the line."
    },
    curve: {
      label: "A curve",
      x: [0.5, 0.5, 0.5, 0.6, 2.3, 2.9, 3.8, 3.9, 4.1, 4.3, 4.9, 5.2, 6.5, 6.8, 8.1, 8.1, 8.4, 9.0, 9.7, 10.0],
      y: [7.7, 8.4, 8.0, 7.4, 3.8, 3.0, 0.5, 1.3, 0.7, 1.1, 0.2, 1.0, 1.8, 2.0, 3.7, 4.1, 4.4, 5.8, 8.9, 9.1],
      note: "A strong pattern, and r is near 0. r only measures straight lines, and the best straight line through a U is flat."
    },
    outlier: {
      label: "One outlier",
      x: [0.1, 0.5, 0.5, 1.2, 2.1, 3.3, 3.4, 3.7, 3.7, 5.4, 6.3, 6.7, 6.8, 7.9, 8.3, 8.5, 8.5, 9.8, 9.9, 9.5],
      y: [2.0, 1.4, 2.1, 1.5, 2.3, 3.7, 3.9, 3.2, 3.1, 5.5, 5.6, 7.0, 6.6, 7.5, 7.7, 8.2, 7.7, 9.4, 8.7, 0.5],
      note: "Nineteen dots sit almost on a line, and one point at the bottom right pulls r down. Without it, r would be about 0.98."
    }
  };
  const ORDER = ["weeks", "strong", "weak", "none", "falling", "curve", "outlier"];

  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }

  // Pearson's r, the number pandas' .corr() gives.
  function pearson(x, y) {
    const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < x.length; i++) {
      const dx = x[i] - mx, dy = y[i] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    return sxy / Math.sqrt(sxx * syy);
  }

  // The line LinearRegression fits with one feature.
  function leastSquares(x, y) {
    const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
    const slope = sxy / sxx;
    return { intercept: my - slope * mx, slope: slope };
  }

  // How print(round(v, 2)) shows a float: always a decimal point, and -0.0 for a tiny negative.
  function pyRound2(v) {
    const r = Math.round(v * 100) / 100;
    if (r === 0) return v < 0 ? "-0.0" : "0.0";
    const s = String(r);
    return s.includes(".") ? s : s + ".0";
  }

  // ---------- drawing ----------
  const W = 520, H = 300, PAD = { l: 52, r: 14, t: 14, b: 38 };
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function niceTicks(lo, hi, n) {
    const step0 = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0);
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
    return out;
  }
  function plot(svg, opt) {
    svg.innerHTML = "";
    const [x0, x1] = opt.xr, [y0, y1] = opt.yr;
    const sx = (v) => PAD.l + (v - x0) / (x1 - x0) * (W - PAD.l - PAD.r);
    const sy = (v) => H - PAD.b - (v - y0) / (y1 - y0) * (H - PAD.t - PAD.b);
    const axis = el("g", { class: "lf-axis" }, svg);
    for (const t of niceTicks(x0, x1, 5)) {
      el("line", { x1: sx(t), x2: sx(t), y1: PAD.t, y2: H - PAD.b, class: "lf-grid" }, axis);
      el("text", { x: sx(t), y: H - PAD.b + 16, "text-anchor": "middle" }, axis).textContent = t.toLocaleString("en-US");
    }
    for (const t of niceTicks(y0, y1, 4)) {
      el("line", { x1: PAD.l, x2: W - PAD.r, y1: sy(t), y2: sy(t), class: "lf-grid" }, axis);
      el("text", { x: PAD.l - 6, y: sy(t) + 4, "text-anchor": "end" }, axis).textContent = t.toLocaleString("en-US");
    }
    el("text", { x: (W + PAD.l) / 2, y: H - 4, "text-anchor": "middle", class: "lf-label" }, axis).textContent = opt.xLabel;
    if (opt.line) {
      const { intercept, slope } = opt.line;
      el("line", { x1: sx(x0), y1: sy(intercept + slope * x0), x2: sx(x1), y2: sy(intercept + slope * x1), class: "lf-line" }, svg);
    }
    opt.x.forEach((xv, i) => el("circle", { cx: sx(xv), cy: sy(opt.y[i]), r: 4.5, class: "lf-dot" }, svg));
  }
  function svgBox(root) {
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "lf-plot", role: "img" });
    root.appendChild(svg);
    return svg;
  }
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function rangeOf(a, pad) {
    const lo = Math.min(...a), hi = Math.max(...a), p = (hi - lo) * pad;
    return [lo - p, hi + p];
  }

  // ---------- correlation mode ----------
  function initCorrelation(root) {
    const bar = h("div", "lf-presets"); root.appendChild(bar);
    const svg = svgBox(root);
    const code = h("pre", "lf-code"); root.appendChild(code);
    const actions = h("div", "lf-actions"); root.appendChild(actions);
    const reveal = h("button", "lf-btn", "Show r"); reveal.type = "button"; actions.appendChild(reveal);
    const note = h("p", "lf-note"); root.appendChild(note);
    let current = "weeks", shown = false;

    function render() {
      const p = PRESETS[current];
      const df = p.df || "df", xn = p.xName || "x", yn = p.yName || "y";
      plot(svg, {
        x: p.x, y: p.y, xr: rangeOf(p.x, 0.06), yr: rangeOf(p.y, 0.1),
        xLabel: xn, line: shown ? leastSquares(p.x, p.y) : null
      });
      svg.setAttribute("aria-label", "Scatter plot of " + p.label.toLowerCase() + (shown ? ", with r = " + pyRound2(pearson(p.x, p.y)) : ""));
      code.innerHTML = "";
      code.appendChild(h("span", "lf-in", `print(round(${df}['${xn}'].corr(${df}['${yn}']), 2))`));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "lf-out", shown ? pyRound2(pearson(p.x, p.y)) : "?   (guess first)"));
      reveal.disabled = shown;
      note.textContent = shown ? p.note : "Guess r between -1 and 1, then click Show r.";
      bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.key === current));
    }
    ORDER.forEach((k) => {
      const b = h("button", "lf-chip", PRESETS[k].label); b.type = "button"; b.dataset.key = k;
      b.addEventListener("click", () => { current = k; shown = false; render(); });
      bar.appendChild(b);
    });
    reveal.addEventListener("click", () => { shown = true; render(); });
    render();
  }

  function initAll() {
    document.querySelectorAll(".line-fitter").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      initCorrelation(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { PRESETS: PRESETS, ORDER: ORDER, pearson: pearson, leastSquares: leastSquares, pyRound2: pyRound2 };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
