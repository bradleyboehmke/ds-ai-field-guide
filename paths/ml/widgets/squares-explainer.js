// Squares Explainer, for the Correlation and Linear Regression lesson (fit mode)
// and Evaluating Regression Models (r2 mode).
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="squares-explainer" data-mode="fit" data-preset="lesson"></div>
//   <div class="squares-explainer" data-mode="r2" data-preset="lesson"></div>
//
// data-mode is the lesson's idea. "fit" (Correlation and Linear Regression) draws
// least squares: the eight ad weeks, the line LinearRegression fits, and each
// week's miss from the line as a literal square whose side is the miss. A bar
// beside the plot stacks the squares' areas into the total, the sum of squared
// misses the line makes as small as it can be. data-preset is the state it opens
// on: "lesson" (the eight weeks), "week8-4000" (the notebook's Try it: week 8's
// sales at 4,000), "big-miss" (one $1,000 miss against two $500 misses, on weeks
// made up to sit on a line) or "far-right" (week 8 moved to $4,500 of ad spend).
//
// Readers drag a week's dot (or Tab to it and use the arrow keys) and the line
// refits. "Your line" swaps the fitted line for one they set with two handles,
// the intercept at $0 of ad spend and the slope at the right end, and the bar
// shows its total against the fitted line's, which it can never beat. Below the
// canvas are the lines of pandas and scikit-learn for the state on screen, what
// they print, and a live text line that restates the state.
//
// It isn't scikit-learn. A preset's fit comes from DATA, which
// scripts/build_widget_data.py writes from tests/widgets/squares-explainer.expected.json,
// recorded from LinearRegression by tests/widgets/squares_reference.py (`make
// widget-fixtures`). A dragged state is refit by leastSquares(), the closed form
// the tests check against LinearRegression on edited weeks. preset(), fit(),
// squares(), total(), code(), printed() and live() are exported and tested in
// tests/widgets/squares-explainer.test.js.
//
// "r2" (Evaluating Regression Models) draws R² as two piles of squares: each week's
// miss from the lesson's line as a primary square, and its miss from the weeks'
// average, the baseline r2_score compares with, as a grey one. Two bars stack the
// piles, and a gauge line reads R² = 1 − line pile ÷ average pile. data-preset is
// "lesson", "big-surprise" (week 4 at $8,300, the error explorer's preset) or
// "worse-than-average" (weeks 1 and 8 swap sales: the average's pile stays put and
// the line's outgrows it, so R² drops below 0). Readers drag a week's sales; the line
// stays where the lesson fit it, as in the error explorer, until "Refit" fits it to
// the weeks on screen, which makes R² equal r². Its logic is exported as `r2` and
// tested in the same file: a preset's piles and R² come from DATA.r2, recorded with
// r2_score, and a dragged state's from r2Piles(), checked against r2_score.
(function () {
  const DATA = {"fit":{"base":{"x":[500,800,1000,1200,1500,1800,2000,2300],"y":[4400,5600,4900,5300,6300,5800,7100,7800]},"presets":{"lesson":{"x":[500,800,1000,1200,1500,1800,2000,2300],"y":[4400,5600,4900,5300,6300,5800,7100,7800],"intercept":3605.2145823719434,"slope":1.653899400092293},"week8-4000":{"x":[500,800,1000,1200,1500,1800,2000,2300],"y":[4400,5600,4900,5300,6300,5800,7100,4000],"intercept":4906.368251038302,"slope":0.3737886479003228},"big-miss":{"x":[500,800,1000,1200,1500,1800,2000,2300],"y":[4750,5200,5000,5800,7250,6700,6500,7450],"intercept":4000.0000000000005,"slope":1.4999999999999996},"far-right":{"x":[500,800,1000,1200,1500,1800,2000,4500],"y":[4400,5600,4900,5300,6300,5800,7100,5500],"intercept":5288.798904984601,"slope":0.19470742557317222}}},"r2":{"x":[500,800,1000,1200,1500,1800,2000,2300],"line":{"intercept":3605.2145823719434,"slope":1.653899400092293},"presets":{"lesson":{"y":[4400,5600,4900,5300,6300,5800,7100,7800],"line_pile":1510530.6875865243,"average_pile":8920000.0,"r2":0.8306579946651879},"big-surprise":{"y":[4400,5600,4900,8300,6300,5800,7100,7800],"line_pile":8771167.512690354,"average_pile":13195000.0,"r2":0.3352658194247553},"worse-than-average":{"y":[7800,5600,4900,5300,6300,5800,7100,4400],"line_pile":21754259.3447162,"average_pile":8920000.0,"r2":-1.4388183121879146}}}};

  const PRESETS = [
    ["lesson", "the eight weeks"],
    ["week8-4000", "week 8 at $4,000"],
    ["big-miss", "one big miss, two small"],
    ["far-right", "a far-right week"],
  ];
  const NOTES = {
    "lesson": "The lesson's eight weeks. Week 6's square is the biggest: its sales sit $782 below the line.",
    "week8-4000": "Week 8's sales dropped from $7,800 to $4,000, as in the notebook's Try it. The line tilts nearly flat to share the miss, so the total rises by much less than week 8's square would have been on the old line.",
    "big-miss": "Made-up weeks on the line 4,000 + 1.5 × ad spend, with week 5 moved up $1,000 and weeks 3 and 7 down $500. The one big square is twice the two small ones together.",
    "far-right": "Week 8 moved to $4,500 of ad spend, far from the others, with $5,500 of sales. One week at the edge pivots the whole line.",
  };
  // The line fitter's starting line, carried over as "Your line".
  const YOURS = { intercept: 4000, slope: 1.0 };
  const COLS = ["ad_spend", "weekly_sales"];

  function preset(key) {
    const p = DATA.fit.presets[key];
    return { x: p.x.slice(), y: p.y.slice() };
  }

  function mean(v) { let s = 0; for (let i = 0; i < v.length; i++) s += v[i]; return s / v.length; }

  // The line LinearRegression fits with one feature: slope = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)².
  // When every week has the same ad spend there's no slope to find, and
  // scikit-learn's least-squares solver returns 0, so the line is flat at ȳ.
  function leastSquares(x, y) {
    const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); }
    const slope = sxx === 0 ? 0 : sxy / sxx;
    return { intercept: my - slope * mx, slope: slope };
  }

  function same(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }

  // The fitted line for a state: the recorded fit for an unedited preset, the
  // closed form for anything the reader dragged.
  function fit(s) {
    const p = DATA.fit.presets[s.key];
    if (p && same(p.x, s.pts.x) && same(p.y, s.pts.y)) return { intercept: p.intercept, slope: p.slope };
    return leastSquares(s.pts.x, s.pts.y);
  }

  // The line the squares are measured to: the reader's, when "Your line" is on.
  function line(s) { return s.yours ? s.yours : fit(s); }

  // Each week's miss and its square, in the order Python computes them:
  // model.predict gives x × slope + intercept; a hand-set line, intercept + slope × x.
  function squares(s) {
    const l = line(s);
    return s.pts.x.map(function (x, i) {
      const predicted = s.yours ? l.intercept + l.slope * x : x * l.slope + l.intercept;
      const miss = s.pts.y[i] - predicted;
      return { week: i + 1, predicted: predicted, miss: miss, area: miss ** 2 };
    });
  }

  // NumPy's pairwise sum, which pandas' .sum() uses: under 8 values a plain
  // loop; from 8 to 128, eight running sums combined in pairs, then the rest.
  function npSum(v) {
    const n = v.length;
    if (n < 8) { let s = 0; for (let i = 0; i < n; i++) s += v[i]; return s; }
    const r = v.slice(0, 8);
    let i = 8;
    for (; i < n - (n % 8); i += 8) for (let j = 0; j < 8; j++) r[j] += v[i + j];
    let res = ((r[0] + r[1]) + (r[2] + r[3])) + ((r[4] + r[5]) + (r[6] + r[7]));
    for (; i < n; i++) res += v[i];
    return res;
  }

  function total(s) { return npSum(squares(s).map(function (q) { return q.area; })); }
  function bestTotal(s) { return total({ key: s.key, pts: s.pts, yours: null }); }

  // Python's round(v) to a whole number: ties go to the even neighbour.
  function pyRound(v) {
    const f = Math.floor(v), d = v - f;
    if (d === 0.5) return f % 2 === 0 ? f : f + 1;
    return Math.round(v);
  }

  // How Python prints a float the reader set (1.0, 1.65, -0.25).
  function pyFloat(v) {
    if (v === 0) return "0.0";
    const s = String(v);
    return /[.e]/.test(s) ? s : s + ".0";
  }

  // v to d decimals as Python's format rounds it (ties to even), as in the
  // correlation Explainer.
  function fixed(v, d) {
    const s = v.toFixed(d);
    const e = Math.abs(v).toFixed(100), cut = e.indexOf(".") + 1 + d;
    if (!/^50*$/.test(e.slice(cut))) return s;
    const down = e.slice(0, cut);
    const last = down[down.length - 1] === "." ? down[down.length - 2] : down[down.length - 1];
    return Number(last) % 2 === 0 ? (v < 0 ? "-" : "") + down.replace(/\.$/, "") : s;
  }
  function commas(s) {
    const parts = String(s).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }
  function money(v) { const s = commas(fixed(Math.abs(v), 0)); return (v < 0 && s !== "0" ? "−$" : "$") + s; }

  // The lines that turn the lesson's weeks into the ones on screen. One to three
  // changed weeks are set with .loc; more, and the table is written out.
  function setup(pts) { return setupFrom(DATA.fit.base, pts); }
  function setupFrom(base, pts) {
    const out = [];
    const changed = [];
    for (let i = 0; i < pts.x.length; i++) if (pts.x[i] !== base.x[i] || pts.y[i] !== base.y[i]) changed.push(i);
    if (!changed.length) return out;
    if (changed.length > 3) {
      return ["weeks = pd.DataFrame({'ad_spend': [" + pts.x.join(", ") + "], 'weekly_sales': [" + pts.y.join(", ") + "]})"];
    }
    changed.forEach(function (i) {
      const dx = pts.x[i] !== base.x[i], dy = pts.y[i] !== base.y[i];
      if (dx && dy) out.push("weeks.loc[" + i + ", ['ad_spend', 'weekly_sales']] = [" + pts.x[i] + ", " + pts.y[i] + "]");
      else if (dx) out.push("weeks.loc[" + i + ", 'ad_spend'] = " + pts.x[i]);
      else out.push("weeks.loc[" + i + ", 'weekly_sales'] = " + pts.y[i]);
    });
    return out;
  }

  // The code strip: the setup lines, then the fit and the sum of squared
  // misses, or the line fitter's hand-set line.
  function code(s) {
    const lines = setup(s.pts);
    if (s.yours) {
      return lines.concat([
        "intercept = " + s.yours.intercept,
        "slope = " + pyFloat(s.yours.slope),
        "predicted = intercept + slope * weeks['ad_spend']",
        "print(round(((weeks['weekly_sales'] - predicted) ** 2).sum()))",
      ]);
    }
    return lines.concat([
      "model = LinearRegression().fit(weeks[['ad_spend']], weeks['weekly_sales'])",
      "print(round(((weeks['weekly_sales'] - model.predict(weeks[['ad_spend']])) ** 2).sum()))",
    ]);
  }

  function printed(s) { return [String(pyRound(total(s)))]; }

  function equation(l) {
    const sign = l.slope < 0 ? " − " : " + ";
    return commas(fixed(l.intercept, 0)) + sign + fixed(Math.abs(l.slope), 2) + " × ad spend";
  }

  function live(s) {
    const q = squares(s), t = total(s);
    let big = q[0];
    q.forEach(function (v) { if (v.area > big.area) big = v; });
    const biggest = "Biggest square: week " + big.week + ", a " + money(Math.abs(big.miss)) + " miss, area " + commas(pyRound(big.area)) + ".";
    if (s.yours) {
      const best = bestTotal(s), gap = t - best;
      const vs = pyRound(gap) < 1 ? "the same as the fitted line's: you found it."
        : commas(pyRound(gap)) + " more than the fitted line's " + commas(pyRound(best)) + ".";
      return "Your line: sales = " + equation(s.yours) + ". Total area " + commas(pyRound(t)) + ", " + vs + " " + biggest;
    }
    return "Fitted line: sales = " + equation(fit(s)) + ". Total area " + commas(pyRound(t)) + ", the least any line can make. " + biggest;
  }

  // ---------- r2 mode ----------
  const R2_PRESETS = [
    ["lesson", "as recorded"],
    ["big-surprise", "one big surprise"],
    ["worse-than-average", "line worse than the average"],
  ];
  const R2_NOTES = {
    "lesson": "The lesson's eight weeks. The line's pile is about a sixth of the average's: the line removed 83% of the baseline's squared misses.",
    "big-surprise": "Week 4's sales jump to $8,300, as in the error explorer below. Its square to the line, $2,710 on a side, is most of the line's pile. The average rises to $6,275 to meet it, so the grey pile grows too, but by less.",
    "worse-than-average": "Weeks 1 and 8 swap sales. The same eight sales around the same $5,900 average, so the grey pile hasn't changed. The line still climbs, so its squares at both ends balloon, and its pile outgrows the grey one.",
  };
  const R2_PRINT = "print(round(r2_score(weeks['weekly_sales'], predicted), 2))";
  const R2_FIT = ["model = LinearRegression().fit(weeks[['ad_spend']], weeks['weekly_sales'])",
                  "predicted = model.predict(weeks[['ad_spend']])"];

  // A state is { key, y, fitY }: the preset, the weeks' sales on screen, and the
  // sales the line was refit to (null for the lesson's line).
  function r2Preset(key) { return { key: key, y: DATA.r2.presets[key].y.slice(), fitY: null }; }
  function r2Line(s) { return s.fitY ? leastSquares(DATA.r2.x, s.fitY) : DATA.r2.line; }
  // model.predict: x × slope + intercept.
  function r2Predicted(s) { const l = r2Line(s); return DATA.r2.x.map(function (x) { return x * l.slope + l.intercept; }); }

  // The two piles and R² as r2_score computes them: the squared misses from the
  // predictions, over the squared misses from the average (np.average), each
  // summed with NumPy's pairwise sum. When every week has the same sales the
  // average misses nothing, and r2_score gives 1.0 if the line misses nothing
  // either, 0.0 otherwise.
  function r2Piles(y, predicted) {
    const avg = npSum(y) / y.length;
    const line = npSum(y.map(function (v, i) { return (v - predicted[i]) ** 2; }));
    const average = npSum(y.map(function (v) { return (v - avg) ** 2; }));
    const r2 = average === 0 ? (line === 0 ? 1 : 0) : 1 - line / average;
    return { line: line, average: average, r2: r2, mean: avg };
  }

  // A preset as loaded uses its recorded numbers; anything dragged or refit is computed.
  function r2Of(s) {
    const p = DATA.r2.presets[s.key];
    const y = s.y, piles = r2Piles(y, r2Predicted(s));
    if (p && !s.fitY && same(p.y, y)) return { line: p.line_pile, average: p.average_pile, r2: p.r2, mean: piles.mean };
    return piles;
  }

  // Each week's two squares: its miss from the line, and from the average.
  function r2Squares(s) {
    const pred = r2Predicted(s), avg = r2Of(s).mean;
    return s.y.map(function (v, i) {
      return { week: i + 1, line: v - pred[i], average: v - avg, lineArea: (v - pred[i]) ** 2, averageArea: (v - avg) ** 2 };
    });
  }

  // Pearson's r between ad spend and sales, as weeks['ad_spend'].corr() gives it;
  // null when every week has the same sales.
  function r2Corr(y) {
    const x = DATA.r2.x, mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    return syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
  }

  function r2Code(s) {
    const base = { x: DATA.r2.x, y: DATA.fit.base.y }, now = { x: DATA.r2.x, y: s.y };
    if (!s.fitY) return setupFrom(base, now).concat([R2_PRINT]);
    const fitted = { x: DATA.r2.x, y: s.fitY };
    return setupFrom(base, fitted).concat(R2_FIT, setupFrom(fitted, now), [R2_PRINT]);
  }

  // How Python prints round(v, 2): 0.83, -1.44, 0.0, -0.0.
  function pyRound2(v) {
    const t = fixed(v, 2), n = Number(t);
    if (n === 0) return t.charAt(0) === "-" ? "-0.0" : "0.0";
    return pyFloat(n);
  }
  function r2Printed(s) { return [pyRound2(r2Of(s).r2)]; }
  function minus(t) { return t.replace(/^-/, "−"); }
  function r2Text(v) { return minus(fixed(v, 2)); }

  function r2Gauge(s) {
    const q = r2Of(s);
    if (q.average === 0) return "Every week sold the same, so the average misses nothing and R² = 1 − a ÷ 0 is undefined. scikit-learn reports " + r2Printed(s)[0] + ".";
    return "R² = 1 − " + commas(pyRound(q.line)) + " ÷ " + commas(pyRound(q.average)) + " = " + r2Text(q.r2);
  }

  function r2Live(s) {
    const q = r2Of(s);
    if (q.average === 0) {
      return "Every week sold " + money(s.y[0]) + ", so the average misses nothing. " +
        (q.line === 0 ? "The line misses nothing either, and r2_score reports 1.0." : "The line's squares total " + commas(pyRound(q.line)) + ", and r2_score reports 0.0.");
    }
    let out = r2Gauge(s) + ": the line's squares over the average's, around ȳ = " + money(q.mean) + ".";
    if (q.line > q.average) out += " The line's pile is bigger, so R² is below 0: predicting " + money(q.mean) + " every week would miss less.";
    if (s.fitY && same(s.fitY, s.y)) out += " The line is refit to these weeks, so R² is r squared: r = " + r2Text(r2Corr(s.y)) + ".";
    else if (s.fitY) out += " The line was refit to earlier weeks and held there.";
    return out;
  }

  const R2 = { PRESETS: R2_PRESETS, preset: r2Preset, line: r2Line, predicted: r2Predicted, piles: r2Piles, of: r2Of,
               squares: r2Squares, corr: r2Corr, code: r2Code, printed: r2Printed, pyRound2: pyRound2,
               gauge: r2Gauge, live: r2Live };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, PRESETS: PRESETS, YOURS: YOURS, preset: preset, leastSquares: leastSquares,
                       fit: fit, line: line, squares: squares, npSum: npSum, total: total, pyRound: pyRound,
                       pyFloat: pyFloat, fixed: fixed, setup: setup, code: code, printed: printed, live: live, r2: R2 };
    return;
  }

  // ---------- page ----------
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function svg(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(text, onClick) {
    const b = el("button", "", text);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  const W = 600, H = 360, L = 56, R = 488, R_FIT = R, T = 14, B = 318, BAR_X = 528, BAR_W = 34;
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function niceTicks(lo, hi, n) {
    const step0 = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).find(function (s) { return s >= step0; });
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(v);
    return out;
  }

  // The axes for a preset, fixed while the reader drags. Ad spend always starts
  // at $0, where the intercept handle sits. The r2 mode's plot is narrower, to fit two bars.
  function frame(pts, right) {
    const R = right || R_FIT;
    const x1 = Math.max(2500, Math.ceil((Math.max.apply(null, pts.x) + 300) / 500) * 500);
    const y0 = Math.min(3000, Math.floor((Math.min.apply(null, pts.y) - 600) / 1000) * 1000);
    const y1 = Math.max(9000, Math.ceil((Math.max.apply(null, pts.y) + 600) / 1000) * 1000);
    const kx = (R - L) / x1, ky = (B - T) / (y1 - y0);
    return {
      x1: x1, y0: y0, y1: y1, ky: ky,
      px: function (x) { return L + x * kx; },
      py: function (y) { return B - (y - y0) * ky; },
      dx: function (px) { return (px - L) / kx; },
      dy: function (py) { return y0 + (B - py) / ky; },
    };
  }

  let mounted = 0;
  function mount(root) {
    const keys = PRESETS.map(function (p) { return p[0]; });
    const start = keys.indexOf(root.dataset.preset) >= 0 ? root.dataset.preset : "lesson";
    const state = { key: start, pts: preset(start), yours: null };
    let fr = frame(state.pts), drawn = null, anim = 0, dragging = null, barMax = 0;
    const id = ++mounted;

    // Controls
    const row = el("div", "sq-row");
    row.appendChild(el("span", "sq-label", "preset"));
    const presetButtons = PRESETS.map(function (p) {
      const b = button(p[1], function () { load(p[0], state.yours ? { intercept: state.yours.intercept, slope: state.yours.slope } : null); });
      b.dataset.key = p[0];
      row.appendChild(b);
      return b;
    });
    const row2 = el("div", "sq-row");
    row2.appendChild(el("span", "sq-label", "line"));
    const yoursButton = button("Your line", function () {
      setYours(state.yours ? null : { intercept: YOURS.intercept, slope: YOURS.slope });
    });
    const reset = button("reset", function () { load(state.key, state.yours ? { intercept: YOURS.intercept, slope: YOURS.slope } : null); });
    row2.appendChild(yoursButton);
    row2.appendChild(reset);
    root.appendChild(row);
    root.appendChild(row2);

    // Canvas
    const chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "sq-chart", role: "group",
                               "aria-label": "The ad weeks with a line, each week's miss drawn as a square, and a bar of the squares' total area",
                               "aria-describedby": "sq-live-" + id });
    const clip = svg("clipPath", { id: "sq-clip-" + id });
    clip.appendChild(svg("rect", { x: L, y: T, width: R - L, height: B - T }));
    const defs = svg("defs"); defs.appendChild(clip);
    const axis = svg("g", { class: "sq-axis", "aria-hidden": "true" });
    const sqLayer = svg("g", { "clip-path": "url(#sq-clip-" + id + ")" });
    const lineEl = svg("line", { class: "sq-line", "clip-path": "url(#sq-clip-" + id + ")" });
    const bestEl = svg("line", { class: "sq-best", "clip-path": "url(#sq-clip-" + id + ")" });
    const ptLayer = svg("g"), handleLayer = svg("g");
    const bar = svg("g", { "aria-hidden": "true" });
    const barFrame = svg("rect", { x: BAR_X, width: BAR_W, class: "sq-barframe" });
    const barSegs = svg("g"), barTick = svg("line", { class: "sq-bartick" });
    const barText = svg("text", { x: BAR_X + BAR_W / 2, "text-anchor": "middle", class: "sq-bartext" });
    const barTitle = svg("text", { x: BAR_X + BAR_W / 2, y: H - 22, "text-anchor": "middle", class: "sq-axis-label" }, "total");
    const barTitle2 = svg("text", { x: BAR_X + BAR_W / 2, y: H - 8, "text-anchor": "middle", class: "sq-axis-label" }, "area");
    [barFrame, barSegs, barTick, barText, barTitle, barTitle2].forEach(function (e) { bar.appendChild(e); });
    [defs, axis, sqLayer, bestEl, lineEl, ptLayer, handleLayer, bar].forEach(function (e) { chart.appendChild(e); });
    const wrap = el("div", "sq-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const codeBox = el("pre", "sq-code");
    root.appendChild(codeBox);
    const note = el("p", "sq-note");
    root.appendChild(note);
    const hint = el("p", "sq-hint");
    hint.id = "sq-hint-" + id;
    root.appendChild(hint);
    const status = el("p", "sq-live");
    status.id = "sq-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    for (let i = 0; i < 8; i++) {
      sqLayer.appendChild(svg("rect", { class: "sq-sq" }));
      barSegs.appendChild(svg("rect", { x: BAR_X, width: BAR_W, class: "sq-seg" }));
      const g = svg("g", { class: "sq-pt", tabindex: "0", role: "img", "aria-roledescription": "movable point",
                           "aria-describedby": hint.id });
      g.dataset.i = i;
      g.appendChild(svg("circle", { r: 14, class: "sq-hit" }));
      g.appendChild(svg("circle", { r: 5, class: "sq-dot" }));
      ptLayer.appendChild(g);
    }
    const handles = ["intercept", "slope"].map(function (name) {
      const g = svg("g", { class: "sq-handle", tabindex: "0", role: "img", "aria-roledescription": "movable handle",
                           "aria-describedby": hint.id });
      g.dataset.h = name;
      g.appendChild(svg("circle", { r: 14, class: "sq-hit" }));
      g.appendChild(svg("rect", { x: -6, y: -6, width: 12, height: 12, rx: 2, class: "sq-knob" }));
      handleLayer.appendChild(g);
      return g;
    });

    function drawAxes() {
      axis.innerHTML = "";
      niceTicks(0, fr.x1, 5).forEach(function (t) {
        axis.appendChild(svg("line", { x1: fr.px(t), x2: fr.px(t), y1: T, y2: B, class: "sq-grid" }));
        axis.appendChild(svg("text", { x: fr.px(t), y: B + 15, "text-anchor": "middle" }, "$" + commas(t)));
      });
      niceTicks(fr.y0, fr.y1, 5).forEach(function (t) {
        axis.appendChild(svg("line", { x1: L, x2: R, y1: fr.py(t), y2: fr.py(t), class: "sq-grid" }));
        axis.appendChild(svg("text", { x: L - 5, y: fr.py(t) + 4, "text-anchor": "end" }, "$" + commas(t)));
      });
      axis.appendChild(svg("text", { x: (L + R) / 2, y: H - 8, "text-anchor": "middle", class: "sq-axis-label" }, "ad_spend"));
      axis.appendChild(svg("text", { x: L + 4, y: T + 12, class: "sq-axis-label" }, "↑ weekly_sales"));
    }

    // A geometry is what's on screen: each week's pixel position and the line's
    // pixel ends. Squares hang from the line on the week's side and open to the
    // right, or to the left near the plot's right edge.
    function target() {
      const l = line(state), best = fit(state);
      return { x: state.pts.x.map(fr.px), y: state.pts.y.map(fr.py),
               a: [fr.py(l.intercept), fr.py(l.intercept + l.slope * fr.x1)],
               b: [fr.py(best.intercept), fr.py(best.intercept + best.slope * fr.x1)] };
    }

    function paint(g) {
      const lineAt = function (px) { return g.a[0] + (g.a[1] - g.a[0]) * (px - L) / (R - L); };
      lineEl.setAttribute("x1", L); lineEl.setAttribute("x2", R);
      lineEl.setAttribute("y1", g.a[0]); lineEl.setAttribute("y2", g.a[1]);
      bestEl.setAttribute("x1", L); bestEl.setAttribute("x2", R);
      bestEl.setAttribute("y1", g.b[0]); bestEl.setAttribute("y2", g.b[1]);
      const areas = [];
      for (let i = 0; i < g.x.length; i++) {
        const ly = lineAt(g.x[i]), side = Math.abs(g.y[i] - ly);
        const left = g.x[i] + side > R ? g.x[i] - side : g.x[i];
        const r = sqLayer.childNodes[i];
        r.setAttribute("x", left); r.setAttribute("y", Math.min(ly, g.y[i]));
        r.setAttribute("width", side); r.setAttribute("height", side);
        // Squared misses in dollars², from the pixel side, for the bar.
        const miss = side / fr.ky;
        areas.push(miss * miss);
        ptLayer.childNodes[i].setAttribute("transform", "translate(" + g.x[i] + "," + g.y[i] + ")");
      }
      handles[0].setAttribute("transform", "translate(" + L + "," + g.a[0] + ")");
      handles[1].setAttribute("transform", "translate(" + R + "," + g.a[1] + ")");
      // The bar: each week's area stacked from the bottom, in week order.
      const sum = areas.reduce(function (a, b) { return a + b; }, 0);
      const k = (B - T) / barMax;
      let y = B;
      areas.forEach(function (a, i) {
        const h = a * k, seg = barSegs.childNodes[i];
        seg.setAttribute("y", y - h); seg.setAttribute("height", Math.max(0, h));
        y -= h;
      });
      barFrame.setAttribute("y", T); barFrame.setAttribute("height", B - T);
      barText.setAttribute("y", Math.max(T + 12, B - sum * k - 6));
      barText.textContent = sum >= 1e6 ? fixed(sum / 1e6, 1) + "M" : commas(fixed(sum / 1e3, 0)) + "k";
      if (state.yours) {
        const bt = B - bestTotal(state) * k;
        barTick.setAttribute("x1", BAR_X - 6); barTick.setAttribute("x2", BAR_X + BAR_W + 6);
        barTick.setAttribute("y1", bt); barTick.setAttribute("y2", bt);
      }
    }

    // The bar's scale: the preset's total fills about 40% of it, and it grows
    // when a drag pushes the total past the top.
    function scaleBar(grow) {
      const need = Math.max(total(state), bestTotal(state));
      if (!grow) barMax = Math.max(need * 2.5, 1e6);
      else if (need > barMax * 0.95) barMax = need * 1.25;
    }

    function labels() {
      for (let i = 0; i < 8; i++) {
        ptLayer.childNodes[i].setAttribute("aria-label", "Week " + (i + 1) + ": ad spend $" + commas(state.pts.x[i]) +
          ", sales $" + commas(state.pts.y[i]));
      }
      handles.forEach(function (h) { h.style.display = state.yours ? "" : "none"; });
      if (state.yours) {
        handles[0].setAttribute("aria-label", "Your line's intercept: $" + commas(state.yours.intercept));
        handles[1].setAttribute("aria-label", "Your line's slope: " + fixed(state.yours.slope, 2));
      }
      handles.forEach(function (h) { if (state.yours) h.setAttribute("tabindex", "0"); else h.removeAttribute("tabindex"); });
    }

    function readout(announce) {
      const lines = code(state);
      codeBox.textContent = lines.join("\n") + "\n" + printed(state)[0];
      const p = DATA.fit.presets[state.key];
      const edited = !(same(p.x, state.pts.x) && same(p.y, state.pts.y));
      note.textContent = state.yours
        ? "Your line, measured against these weeks. The dashed line is the fitted one, and the tick on the bar is its total, the least any line can make."
        : edited ? "Your edited weeks. Every square resizes as the line refits." : NOTES[state.key];
      if (announce) status.textContent = live(state);
    }

    function controls() {
      presetButtons.forEach(function (b) {
        const on = b.dataset.key === state.key;
        b.classList.toggle("sq-on", on);
        b.setAttribute("aria-pressed", on);
      });
      yoursButton.classList.toggle("sq-on", !!state.yours);
      yoursButton.setAttribute("aria-pressed", !!state.yours);
      chart.classList.toggle("sq-mine", !!state.yours);
      hint.textContent = "Drag a week's dot, or Tab to it and use the arrow keys: up and down change sales, left and right change ad spend, $100 a press or $1,000 with Shift." +
        (state.yours ? " Drag the square handles to move your line: the left one sets the intercept ($50 a press, $500 with Shift), the right one the slope (0.01 a press, 0.1 with Shift)." : "");
    }

    function animate(to) {
      cancelAnimationFrame(anim);
      const from = drawn;
      if (!from || reduced()) { paint(to); drawn = to; return; }
      const t0 = performance.now(), dur = 700;
      function step(now) {
        const t = ease(Math.min(1, (now - t0) / dur));
        const lerp = function (a, b) { return a + (b - a) * t; };
        const g = { x: [], y: [], a: [lerp(from.a[0], to.a[0]), lerp(from.a[1], to.a[1])],
                    b: [lerp(from.b[0], to.b[0]), lerp(from.b[1], to.b[1])] };
        for (let i = 0; i < to.x.length; i++) { g.x.push(lerp(from.x[i], to.x[i])); g.y.push(lerp(from.y[i], to.y[i])); }
        paint(g);
        drawn = t < 1 ? g : to;
        if (t < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    // Load a preset, easing the weeks and the line from what's on screen. A
    // change of axes jumps, since the old pixels mean something else.
    function load(key, yours) {
      state.key = key; state.pts = preset(key); state.yours = yours;
      const old = fr;
      fr = frame(state.pts);
      if (old.x1 !== fr.x1 || old.y0 !== fr.y0 || old.y1 !== fr.y1) drawn = null;
      drawAxes();
      scaleBar(false);
      controls(); labels(); readout(true);
      animate(target());
    }

    function setYours(y) {
      state.yours = y;
      scaleBar(false);
      controls(); labels(); readout(true);
      animate(target());
    }

    // Edits redraw at once: the reader's hand is the motion.
    function change(announce) {
      cancelAnimationFrame(anim);
      scaleBar(true);
      const to = target();
      paint(to); drawn = to;
      labels(); readout(announce);
    }

    function clampX(x) { return Math.max(0, Math.min(fr.x1, x)); }
    function clampY(y) { return Math.max(fr.y0, Math.min(fr.y1, y)); }
    function moveWeek(i, x, y) { state.pts.x[i] = clampX(x); state.pts.y[i] = clampY(y); }
    function setIntercept(a) {
      state.yours.intercept = Math.round(clampY(a) / 5) * 5;
    }
    function setSlopeFrom(yEnd) {
      const s = (clampY(yEnd) - state.yours.intercept) / fr.x1;
      state.yours.slope = Math.round(s * 100) / 100 + 0;
    }

    function toSvg(evt) {
      const m = chart.getScreenCTM().inverse(), p = chart.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return p.matrixTransform(m);
    }
    function which(t) {
      const g = t.closest && t.closest(".sq-pt, .sq-handle");
      if (!g) return null;
      if (g.dataset.i !== undefined) return { week: Number(g.dataset.i) };
      return state.yours ? { handle: g.dataset.h } : null;
    }

    chart.addEventListener("pointerdown", function (evt) {
      if (!evt.isPrimary || evt.button !== 0) return;
      const w = which(evt.target);
      if (!w) return;
      evt.preventDefault();
      dragging = w;
      chart.setPointerCapture(evt.pointerId);
      const node = w.week !== undefined ? ptLayer.childNodes[w.week] : handles[w.handle === "intercept" ? 0 : 1];
      node.focus({ preventScroll: true });
    });
    chart.addEventListener("pointermove", function (evt) {
      if (!dragging) return;
      const q = toSvg(evt);
      if (dragging.week !== undefined) {
        moveWeek(dragging.week, Math.round(fr.dx(q.x) / 10) * 10, Math.round(fr.dy(q.y) / 10) * 10);
      } else if (dragging.handle === "intercept") {
        setIntercept(fr.dy(q.y));
      } else {
        setSlopeFrom(fr.dy(q.y));
      }
      change(false);
    });
    function drop() {
      if (!dragging) return;
      dragging = null;
      readout(true);
    }
    chart.addEventListener("pointerup", drop);
    chart.addEventListener("pointercancel", drop);

    chart.addEventListener("keydown", function (evt) {
      const w = which(evt.target);
      if (!w) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[evt.key];
      if (!dir) return;
      evt.preventDefault();
      if (w.week !== undefined) {
        const by = evt.shiftKey ? 1000 : 100, i = w.week;
        moveWeek(i, state.pts.x[i] + dir[0] * by, state.pts.y[i] + dir[1] * by);
      } else if (dir[1] !== 0) {
        if (w.handle === "intercept") setIntercept(state.yours.intercept + dir[1] * (evt.shiftKey ? 500 : 50));
        else {
          const s = state.yours.slope + dir[1] * (evt.shiftKey ? 0.1 : 0.01);
          const end = clampY(state.yours.intercept + s * fr.x1);
          state.yours.slope = Math.round(((end - state.yours.intercept) / fr.x1) * 100) / 100 + 0;
        }
      } else return;
      change(true);
    });

    load(state.key, null);
  }

  // ---------- r2 mode ----------
  // Same plot as the fit mode, with two bars: the line's pile and the average's.
  const R2_R = 440, BAR1 = 466, BAR2 = 532, BW = 40;

  function mountR2(root) {
    const keys = R2_PRESETS.map(function (p) { return p[0]; });
    const start = keys.indexOf(root.dataset.preset) >= 0 ? root.dataset.preset : "lesson";
    const state = r2Preset(start);
    let show = "both";
    const x = DATA.r2.x;
    let fr = frame({ x: x, y: state.y }, R2_R), drawn = null, anim = 0, dragging = null, barMax = 0;
    const id = ++mounted;

    const row = el("div", "sq-row");
    row.appendChild(el("span", "sq-label", "preset"));
    const presetButtons = R2_PRESETS.map(function (p) {
      const b = button(p[1], function () { load(p[0]); });
      b.dataset.key = p[0];
      row.appendChild(b);
      return b;
    });
    const row2 = el("div", "sq-row");
    row2.appendChild(el("span", "sq-label", "squares"));
    const showButtons = [["both", "both"], ["line", "line's"], ["average", "average's"]].map(function (p) {
      const b = button(p[1], function () { show = p[0]; controls(); });
      b.dataset.show = p[0];
      row2.appendChild(b);
      return b;
    });
    const row3 = el("div", "sq-row");
    row3.appendChild(el("span", "sq-label", "line"));
    const refit = button("Refit", function () {
      state.fitY = state.y.slice();
      scaleBar(false);
      controls(); readout(true);
      animate(target());
    });
    const reset = button("reset", function () { load(state.key); });
    row3.appendChild(refit);
    row3.appendChild(reset);
    [row, row2, row3].forEach(function (r) { root.appendChild(r); });

    const chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "sq-chart sq-r2", role: "group",
                               "aria-label": "The ad weeks with a line and their average, each week's miss from the line drawn as a colored square and its miss from the average as a grey one, and a bar of each pile's total area",
                               "aria-describedby": "sq-live-" + id });
    const clip = svg("clipPath", { id: "sq-clip-" + id });
    clip.appendChild(svg("rect", { x: L, y: T, width: R2_R - L, height: B - T }));
    const defs = svg("defs"); defs.appendChild(clip);
    const axis = svg("g", { class: "sq-axis", "aria-hidden": "true" });
    const avgLayer = svg("g", { "clip-path": "url(#sq-clip-" + id + ")", class: "sq-avgsq" });
    const sqLayer = svg("g", { "clip-path": "url(#sq-clip-" + id + ")", class: "sq-linesq" });
    const meanEl = svg("line", { class: "sq-mean", "clip-path": "url(#sq-clip-" + id + ")" });
    const meanText = svg("text", { class: "sq-meantext", "aria-hidden": "true" });
    const lineEl = svg("line", { class: "sq-line", "clip-path": "url(#sq-clip-" + id + ")" });
    const ptLayer = svg("g");
    const bars = svg("g", { "aria-hidden": "true" });
    function makeBar(bx, cls, name) {
      const g = { frame: svg("rect", { x: bx, width: BW, y: T, height: B - T, class: "sq-barframe" }), segs: svg("g"),
                  text: svg("text", { x: bx + BW / 2, "text-anchor": "middle", class: "sq-bartext" }) };
      for (let i = 0; i < 8; i++) g.segs.appendChild(svg("rect", { x: bx, width: BW, class: cls }));
      [g.frame, g.segs, g.text].forEach(function (e) { bars.appendChild(e); });
      bars.appendChild(svg("text", { x: bx + BW / 2, y: H - 22, "text-anchor": "middle", class: "sq-axis-label" }, name));
      bars.appendChild(svg("text", { x: bx + BW / 2, y: H - 8, "text-anchor": "middle", class: "sq-axis-label" }, "pile"));
      return g;
    }
    const lineBar = makeBar(BAR1, "sq-seg", "line's"), avgBar = makeBar(BAR2, "sq-seg sq-grey", "avg's");
    [defs, axis, avgLayer, sqLayer, meanEl, meanText, lineEl, ptLayer, bars].forEach(function (e) { chart.appendChild(e); });
    const wrap = el("div", "sq-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const gauge = el("p", "sq-gauge");
    root.appendChild(gauge);
    const codeBox = el("pre", "sq-code");
    root.appendChild(codeBox);
    const note = el("p", "sq-note");
    root.appendChild(note);
    const hint = el("p", "sq-hint");
    hint.id = "sq-hint-" + id;
    hint.textContent = "Drag a week's dot up or down, or Tab to it and use the up and down arrow keys: $100 a press, $1,000 with Shift. Ad spend stays put in this view, and so does the line until you press Refit.";
    root.appendChild(hint);
    const status = el("p", "sq-live");
    status.id = "sq-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    for (let i = 0; i < 8; i++) {
      avgLayer.appendChild(svg("rect", { class: "sq-sq sq-grey" }));
      sqLayer.appendChild(svg("rect", { class: "sq-sq" }));
      const g = svg("g", { class: "sq-pt", tabindex: "0", role: "img", "aria-roledescription": "movable point",
                           "aria-describedby": hint.id });
      g.dataset.i = i;
      g.appendChild(svg("circle", { r: 14, class: "sq-hit" }));
      g.appendChild(svg("circle", { r: 5, class: "sq-dot" }));
      ptLayer.appendChild(g);
    }

    function drawAxes() {
      axis.innerHTML = "";
      niceTicks(0, fr.x1, 5).forEach(function (t) {
        axis.appendChild(svg("line", { x1: fr.px(t), x2: fr.px(t), y1: T, y2: B, class: "sq-grid" }));
        axis.appendChild(svg("text", { x: fr.px(t), y: B + 15, "text-anchor": "middle" }, "$" + commas(t)));
      });
      niceTicks(fr.y0, fr.y1, 5).forEach(function (t) {
        axis.appendChild(svg("line", { x1: L, x2: R2_R, y1: fr.py(t), y2: fr.py(t), class: "sq-grid" }));
        axis.appendChild(svg("text", { x: L - 5, y: fr.py(t) + 4, "text-anchor": "end" }, "$" + commas(t)));
      });
      axis.appendChild(svg("text", { x: (L + R2_R) / 2, y: H - 8, "text-anchor": "middle", class: "sq-axis-label" }, "ad_spend"));
      axis.appendChild(svg("text", { x: L + 4, y: T + 12, class: "sq-axis-label" }, "↑ weekly_sales"));
    }

    // What's on screen: each week's sales in pixels, the line's ends and the average.
    function target() {
      const l = r2Line(state);
      return { y: state.y.map(fr.py), a: [fr.py(l.intercept), fr.py(l.intercept + l.slope * fr.x1)], m: fr.py(r2Of(state).mean) };
    }

    function paint(g) {
      const lineAt = function (px) { return g.a[0] + (g.a[1] - g.a[0]) * (px - L) / (R2_R - L); };
      lineEl.setAttribute("x1", L); lineEl.setAttribute("x2", R2_R);
      lineEl.setAttribute("y1", g.a[0]); lineEl.setAttribute("y2", g.a[1]);
      meanEl.setAttribute("x1", L); meanEl.setAttribute("x2", R2_R);
      meanEl.setAttribute("y1", g.m); meanEl.setAttribute("y2", g.m);
      meanText.setAttribute("x", L + 4); meanText.setAttribute("y", g.m - 5);
      const lineAreas = [], avgAreas = [];
      for (let i = 0; i < 8; i++) {
        const px = fr.px(x[i]);
        // The line's square opens to the right, the average's to the left, so
        // they don't sit on top of each other; either flips at the plot's edge.
        const ly = lineAt(px), side = Math.abs(g.y[i] - ly);
        const r = sqLayer.childNodes[i];
        r.setAttribute("x", px + side > R2_R ? px - side : px); r.setAttribute("y", Math.min(ly, g.y[i]));
        r.setAttribute("width", side); r.setAttribute("height", side);
        const aside = Math.abs(g.y[i] - g.m);
        const ar = avgLayer.childNodes[i];
        ar.setAttribute("x", px - aside < L ? px : px - aside); ar.setAttribute("y", Math.min(g.m, g.y[i]));
        ar.setAttribute("width", aside); ar.setAttribute("height", aside);
        lineAreas.push((side / fr.ky) ** 2); avgAreas.push((aside / fr.ky) ** 2);
        ptLayer.childNodes[i].setAttribute("transform", "translate(" + px + "," + g.y[i] + ")");
      }
      const k = (B - T) / barMax;
      [[lineBar, lineAreas], [avgBar, avgAreas]].forEach(function (pair) {
        const bar = pair[0], areas = pair[1];
        let y = B, sum = 0;
        areas.forEach(function (a, i) {
          const h = a * k, seg = bar.segs.childNodes[i];
          seg.setAttribute("y", y - h); seg.setAttribute("height", Math.max(0, h));
          y -= h; sum += a;
        });
        bar.text.setAttribute("y", Math.max(T + 12, B - sum * k - 6));
        bar.text.textContent = sum >= 1e6 ? fixed(sum / 1e6, 1) + "M" : commas(fixed(sum / 1e3, 0)) + "k";
      });
    }

    // Both bars share one scale: the bigger pile fills about 70% of it, and it
    // grows when a drag pushes a pile past the top.
    function scaleBar(grow) {
      const q = r2Of(state), need = Math.max(q.line, q.average);
      if (!grow) barMax = Math.max(need / 0.7, 1e6);
      else if (need > barMax * 0.95) barMax = need * 1.25;
    }

    function labels() {
      for (let i = 0; i < 8; i++) {
        ptLayer.childNodes[i].setAttribute("aria-label", "Week " + (i + 1) + ": ad spend $" + commas(x[i]) +
          ", sales $" + commas(state.y[i]));
      }
    }

    function readout(announce) {
      const q = r2Of(state);
      codeBox.textContent = r2Code(state).join("\n") + "\n" + r2Printed(state)[0];
      gauge.textContent = r2Gauge(state);
      gauge.classList.toggle("sq-below", q.average > 0 && q.r2 < 0);
      meanText.textContent = "average ȳ = " + money(q.mean);
      const p = DATA.r2.presets[state.key];
      note.textContent = state.fitY
        ? (same(state.fitY, state.y)
          ? "The line, refit to these weeks. A refit line can never do worse than the average, a flat line it could have picked, so R² is at least 0. With one feature it's r squared."
          : "The line stays where you refit it. Drag far enough and it can fall behind the average again.")
        : same(p.y, state.y) ? R2_NOTES[state.key]
        : "Your edited weeks, against the lesson's line. The grey squares follow the new average.";
      if (announce) status.textContent = r2Live(state);
    }

    function controls() {
      presetButtons.forEach(function (b) {
        const on = b.dataset.key === state.key;
        b.classList.toggle("sq-on", on);
        b.setAttribute("aria-pressed", on);
      });
      showButtons.forEach(function (b) {
        const on = b.dataset.show === show;
        b.classList.toggle("sq-on", on);
        b.setAttribute("aria-pressed", on);
      });
      avgLayer.style.display = show === "line" ? "none" : "";
      sqLayer.style.display = show === "average" ? "none" : "";
      refit.classList.toggle("sq-on", !!state.fitY);
      refit.setAttribute("aria-pressed", !!state.fitY);
    }

    function animate(to) {
      cancelAnimationFrame(anim);
      const from = drawn;
      if (!from || reduced()) { paint(to); drawn = to; return; }
      const t0 = performance.now(), dur = 700;
      function step(now) {
        const t = ease(Math.min(1, (now - t0) / dur));
        const lerp = function (a, b) { return a + (b - a) * t; };
        const g = { y: to.y.map(function (v, i) { return lerp(from.y[i], v); }),
                    a: [lerp(from.a[0], to.a[0]), lerp(from.a[1], to.a[1])], m: lerp(from.m, to.m) };
        paint(g);
        drawn = t < 1 ? g : to;
        if (t < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    function load(key) {
      const fresh = r2Preset(key);
      state.key = key; state.y = fresh.y; state.fitY = null;
      const old = fr;
      fr = frame({ x: x, y: state.y }, R2_R);
      if (old.y0 !== fr.y0 || old.y1 !== fr.y1) drawn = null;
      drawAxes();
      scaleBar(false);
      controls(); labels(); readout(true);
      animate(target());
    }

    function change(announce) {
      cancelAnimationFrame(anim);
      scaleBar(true);
      const to = target();
      paint(to); drawn = to;
      labels(); readout(announce);
    }

    function setSales(i, v) { state.y[i] = Math.max(fr.y0, Math.min(fr.y1, v)); }
    function toSvg(evt) {
      const m = chart.getScreenCTM().inverse(), p = chart.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return p.matrixTransform(m);
    }
    function which(t) {
      const g = t.closest && t.closest(".sq-pt");
      return g ? Number(g.dataset.i) : null;
    }

    chart.addEventListener("pointerdown", function (evt) {
      if (!evt.isPrimary || evt.button !== 0) return;
      const i = which(evt.target);
      if (i === null) return;
      evt.preventDefault();
      dragging = { week: i };
      chart.setPointerCapture(evt.pointerId);
      ptLayer.childNodes[i].focus({ preventScroll: true });
    });
    chart.addEventListener("pointermove", function (evt) {
      if (!dragging) return;
      setSales(dragging.week, Math.round(fr.dy(toSvg(evt).y) / 10) * 10);
      change(false);
    });
    function drop() {
      if (!dragging) return;
      dragging = null;
      readout(true);
    }
    chart.addEventListener("pointerup", drop);
    chart.addEventListener("pointercancel", drop);

    chart.addEventListener("keydown", function (evt) {
      const i = which(evt.target);
      if (i === null) return;
      const dir = { ArrowUp: 1, ArrowDown: -1 }[evt.key];
      if (!dir) return;
      evt.preventDefault();
      setSales(i, state.y[i] + dir * (evt.shiftKey ? 1000 : 100));
      change(true);
    });

    drawAxes();
    load(state.key);
  }

  function start() {
    document.querySelectorAll(".squares-explainer").forEach(function (root) {
      if (root.dataset.mode === "r2") mountR2(root); else mount(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
