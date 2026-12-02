// Figure explorer, for the Advanced Data Visualization lesson.
//
// Markup (one script serves every embed on the page; load it once):
//   <div class="figure-explorer" data-mode="estimator"></div>
//   <div class="figure-explorer" data-mode="anatomy"></div>
//
// - "estimator": sns.barplot() on the 27 households in the three highest
//   income groups. The reader picks the estimator (mean, median, sum) and the
//   errorbar (None, 'sd', ('ci', 95)). Each household is a dot behind its bar,
//   so a bar built on 5 households looks like one.
// - "anatomy": a Matplotlib bar chart of 2017's sales per month. The reader
//   switches on one ax. call at a time (title, label, dollar axis, reference
//   line, spines, annotation) and sees the part of the chart it changes.
//
// It isn't seaborn or Matplotlib. Its data, the bootstrapped confidence
// intervals and the axis ticks come from the real libraries: the DATA line is
// written by scripts/build_widget_data.py from
// tests/widgets/figure-explorer.expected.json (`make widget-fixtures`).
// barplot() and anatomy() are exported and tested in
// tests/widgets/figure-explorer.test.js.
(function () {
  const DATA = {"groups":["175-199K","200-249K","250K+"],"households":[{"household_id":740,"income":"175-199K","spend":4056.58},{"household_id":825,"income":"175-199K","spend":5561.12},{"household_id":853,"income":"175-199K","spend":7194.3},{"household_id":1800,"income":"175-199K","spend":2274.1},{"household_id":1845,"income":"175-199K","spend":5617.53},{"household_id":1847,"income":"175-199K","spend":1658.36},{"household_id":2102,"income":"175-199K","spend":2317.73},{"household_id":2235,"income":"175-199K","spend":2519.71},{"household_id":2282,"income":"175-199K","spend":584.45},{"household_id":2322,"income":"175-199K","spend":13187.54},{"household_id":2449,"income":"175-199K","spend":5414.15},{"household_id":844,"income":"200-249K","spend":2725.32},{"household_id":871,"income":"200-249K","spend":5586.18},{"household_id":941,"income":"200-249K","spend":1205.74},{"household_id":976,"income":"200-249K","spend":4085.76},{"household_id":2231,"income":"200-249K","spend":1765.3700000000001},{"household_id":235,"income":"250K+","spend":5540.83},{"household_id":392,"income":"250K+","spend":7015.56},{"household_id":510,"income":"250K+","spend":4446.87},{"household_id":569,"income":"250K+","spend":2642.84},{"household_id":1740,"income":"250K+","spend":9994.91},{"household_id":1844,"income":"250K+","spend":859.6},{"household_id":2224,"income":"250K+","spend":2061.77},{"household_id":2264,"income":"250K+","spend":9890.74},{"household_id":2284,"income":"250K+","spend":10176.41},{"household_id":2312,"income":"250K+","spend":8068.24},{"household_id":2328,"income":"250K+","spend":6878.14}],"ci":{"mean":[[2805.308409090909,6787.8005681818195],[1733.5080000000003,4413.840000000001],[4194.9740909090915,7890.956931818183]],"median":[[2274.1,5617.53],[1205.74,5586.18],[2642.84,9890.74]],"sum":[[30858.3925,74665.80625000001],[8667.54,22069.200000000004],[46144.715000000004,86800.52625000001]]},"months":["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],"monthly":[370886.93,350070.69,380300.74,373646.21,400771.04,373512.59,397367.25,384746.76,368006.46,387403.11,385552.25,421882.29],"ticks":[0.0,50000.0,100000.0,150000.0,200000.0,250000.0,300000.0,350000.0,400000.0,450000.0]};

  // ---------- estimator: what sns.barplot() draws ----------

  const ESTIMATORS = ["mean", "median", "sum"];
  const ERRORBARS = ["None", "'sd'", "('ci', 95)"];

  function spends(group) {
    return DATA.households.filter(function (h) { return h.income === group; })
      .map(function (h) { return h.spend; });
  }
  function estimate(xs, est) {
    const s = xs.reduce(function (a, b) { return a + b; }, 0);
    if (est === "sum") return s;
    if (est === "mean") return s / xs.length;
    const v = xs.slice().sort(function (a, b) { return a - b; }), m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  // Sample standard deviation (ddof=1), as pandas' .std() gives.
  function sd(xs) {
    const m = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
    return Math.sqrt(xs.reduce(function (a, x) { return a + (x - m) * (x - m); }, 0) / (xs.length - 1));
  }

  // Bar heights and whisker ends, one per income group. 'sd' is the estimate
  // plus and minus the standard deviation of the households, whatever the
  // estimator. The 95% interval is resampled (bootstrapped) by seaborn, so its
  // ends are the recorded ones.
  function barplot(est, errorbar) {
    const heights = DATA.groups.map(function (g) { return estimate(spends(g), est); });
    let whiskers = [];
    if (errorbar === "'sd'") {
      whiskers = DATA.groups.map(function (g, i) { const d = sd(spends(g)); return [heights[i] - d, heights[i] + d]; });
    } else if (errorbar === "('ci', 95)") {
      whiskers = DATA.ci[est];
    }
    const code = "sns.barplot(data=top_income, x='income', y='spend',\n" +
      "            order=['" + DATA.groups.join("', '") + "'],\n" +
      "            estimator='" + est + "', errorbar=" + errorbar + (errorbar === "('ci', 95)" ? ", seed=0" : "") + ")";
    return { heights: heights, whiskers: whiskers, code: code };
  }

  // ---------- anatomy: one ax. call at a time ----------

  const STEPS = [
    { part: "title", code: "ax.set_title('Sales per month, 2017')" },
    { part: "y label", code: "ax.set_ylabel('Sales')" },
    { part: "dollar axis", code: "ax.yaxis.set_major_formatter('${x:,.0f}')" },
    { part: "reference line", code: "ax.axhline(monthly.mean(), color='gray', linestyle='--')" },
    { part: "spines", code: "ax.spines[['top', 'right']].set_visible(False)" },
    { part: "annotation", code: "ax.annotate('Busiest month', xy=(11, monthly.iloc[11]), xytext=(5, 425000), arrowprops={'arrowstyle': '->'})" },
  ];
  const BASE = "fig, ax = plt.subplots(figsize=(8, 4))\nax.bar(monthly.index.strftime('%b'), monthly)";

  // What Matplotlib reports about the chart with the given steps switched on.
  function anatomy(on) {
    const has = function (i) { return on.indexOf(i) >= 0; };
    const mean = DATA.monthly.reduce(function (a, b) { return a + b; }, 0) / DATA.monthly.length;
    return {
      title: has(0) ? "Sales per month, 2017" : "",
      ylabel: has(1) ? "Sales" : "",
      ticklabels: DATA.ticks.map(function (t) { return has(2) ? "$" + t.toLocaleString("en-US") : String(t); }),
      hlines: has(3) ? [mean] : [],
      spines: { left: true, right: !has(4), bottom: true, top: !has(4) },
      annotations: has(5) ? ["Busiest month"] : [],
      code: [BASE].concat(on.slice().sort().map(function (i) { return STEPS[i].code; })).join("\n"),
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, barplot: barplot, anatomy: anatomy, STEPS: STEPS };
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
  const money = function (x) { return "$" + Math.round(x).toLocaleString("en-US"); };
  function button(text, on, onClick) {
    const b = el("button", on ? "fe-on" : "", text);
    b.type = "button";
    b.setAttribute("aria-pressed", on);
    b.addEventListener("click", onClick);
    return b;
  }
  function row(label, items) {
    const r = el("div", "fe-row");
    if (label) r.appendChild(el("span", "fe-label", label));
    items.forEach(function (i) { r.appendChild(i); });
    return r;
  }

  // Seaborn's default palette: one colour per bar.
  const COLORS = ["#1f77b4", "#ff7f0e", "#2ca02c"];
  const W = 640, H = 320, M = { l: 72, r: 16, t: 16, b: 44 };

  function niceTop(max) {
    const mag = Math.pow(10, Math.floor(Math.log10(max)));
    const step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag / 4; }).find(function (s) { return s * 4 >= max; });
    return { top: step * 4, step: step };
  }

  function drawBars(est, errorbar) {
    const b = barplot(est, errorbar);
    const all = DATA.households.map(function (h) { return h.spend; });
    const ends = b.whiskers.length ? b.whiskers.map(function (w) { return w[1]; }) : [];
    const n = niceTop(Math.max.apply(null, b.heights.concat(ends, est === "sum" ? [] : all)));
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fe-chart", role: "img",
                           "aria-label": "Bar chart of household spend by income group, estimator " + est });
    const base = H - M.b, ph = base - M.t, pw = W - M.l - M.r;
    const y = function (v) { return base - (v / n.top) * ph; };
    for (let v = 0; v <= n.top + 1e-9; v += n.step) {
      s.appendChild(svg("line", { x1: M.l, x2: W - M.r, y1: y(v), y2: y(v), class: "fe-grid" }));
      s.appendChild(svg("text", { x: M.l - 6, y: y(v) + 4, "text-anchor": "end", class: "fe-tick" }, money(v)));
    }
    const slot = pw / DATA.groups.length;
    DATA.groups.forEach(function (g, i) {
      const cx = M.l + slot * (i + 0.5), bw = slot * 0.8;
      const r = svg("rect", { x: cx - bw / 2, y: y(b.heights[i]), width: bw, height: base - y(b.heights[i]),
                              fill: COLORS[i], "fill-opacity": 0.75 });
      r.appendChild(svg("title", {}, g + ": " + est + " " + money(b.heights[i])));
      s.appendChild(r);
      // Each household as a dot, unless the bars are totals (a dot isn't on that scale).
      if (est !== "sum") spends(g).forEach(function (v, k, xs) {
        const dx = (xs.length > 1 ? (k / (xs.length - 1) - 0.5) : 0) * bw * 0.6;
        const c = svg("circle", { cx: cx + dx, cy: y(v), r: 4, class: "fe-dot" });
        c.appendChild(svg("title", {}, "one household: " + money(v)));
        s.appendChild(c);
      });
      if (b.whiskers.length) {
        const w = b.whiskers[i];
        s.appendChild(svg("line", { x1: cx, x2: cx, y1: y(Math.max(w[0], 0)), y2: y(w[1]), class: "fe-whisker" }));
      }
      s.appendChild(svg("text", { x: cx, y: base + 18, "text-anchor": "middle", class: "fe-tick" }, g));
      s.appendChild(svg("text", { x: cx, y: base + 34, "text-anchor": "middle", class: "fe-tick fe-n" },
                        spends(g).length + " households"));
    });
    s.appendChild(svg("line", { x1: M.l, x2: W - M.r, y1: base, y2: base, class: "fe-axis" }));
    let note;
    if (est === "mean" && errorbar === "('ci', 95)") {
      note = "These are sns.barplot()'s defaults: the mean, with a 95% confidence interval. The interval is a range for the group's true mean, found by resampling the households 1,000 times. It's widest where the dots are few or far apart.";
    } else if (est === "sum" && errorbar === "'sd'") {
      note = "With a sum, 'sd' still measures how far single households are from each other, and draws that around the total. The whisker looks tiny next to a total, which makes the total look more certain than it is.";
    } else if (est === "sum") {
      note = "Totals mostly measure how many households are in a group: 200-249K has the smallest total because it has 5 households.";
    } else if (errorbar === "'sd'") {
      note = "The whisker is one standard deviation each side: how far a typical household sits from the bar. It describes the households, not how sure you can be of the bar.";
    } else if (errorbar === "None") {
      note = "No whisker: the bar alone, with nothing to say that the 200-249K bar rests on 5 households.";
    } else {
      note = "The interval for the median is wider than for the mean here: with 5 to 11 households, the middle one jumps around when you resample.";
    }
    return { svg: s, code: b.code, note: note };
  }

  function drawAnatomy(on) {
    const a = anatomy(on), has = function (i) { return on.indexOf(i) >= 0; };
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fe-chart", role: "img",
                           "aria-label": "Matplotlib bar chart of sales per month in 2017" });
    const left = 92, base = H - 34, topY = has(0) ? 40 : 18, ph = base - topY, pw = W - left - 16;
    const yMax = Math.max.apply(null, DATA.monthly) * 1.05;
    const y = function (v) { return base - (v / yMax) * ph; };
    if (has(0)) s.appendChild(svg("text", { x: left + pw / 2, y: 24, "text-anchor": "middle", class: "fe-title" }, a.title));
    if (has(1)) s.appendChild(svg("text", { x: 14, y: topY + ph / 2, transform: "rotate(-90 14 " + (topY + ph / 2) + ")",
                                            "text-anchor": "middle", class: "fe-axislabel" }, a.ylabel));
    DATA.ticks.forEach(function (t, i) {
      if (t > yMax) return;
      s.appendChild(svg("line", { x1: left - 4, x2: left, y1: y(t), y2: y(t), class: "fe-axis" }));
      s.appendChild(svg("text", { x: left - 7, y: y(t) + 4, "text-anchor": "end", class: "fe-tick" + (has(2) ? " fe-hit" : "") }, a.ticklabels[i]));
    });
    const slot = pw / DATA.monthly.length;
    DATA.monthly.forEach(function (v, i) {
      const r = svg("rect", { x: left + slot * i + slot * 0.1, y: y(v), width: slot * 0.8, height: base - y(v), fill: "#1f77b4" });
      r.appendChild(svg("title", {}, DATA.months[i] + ": " + money(v)));
      s.appendChild(r);
      s.appendChild(svg("text", { x: left + slot * (i + 0.5), y: base + 16, "text-anchor": "middle", class: "fe-tick" }, DATA.months[i]));
    });
    if (has(3)) s.appendChild(svg("line", { x1: left, x2: left + pw, y1: y(a.hlines[0]), y2: y(a.hlines[0]), class: "fe-ref" }));
    // Spines: the four lines around the plot area.
    const sp = [["left", left, topY, left, base], ["bottom", left, base, left + pw, base],
                ["top", left, topY, left + pw, topY], ["right", left + pw, topY, left + pw, base]];
    sp.forEach(function (p) {
      if (a.spines[p[0]]) s.appendChild(svg("line", { x1: p[1], y1: p[2], x2: p[3], y2: p[4], class: "fe-spine" }));
    });
    if (has(5)) {
      const tx = left + slot * 5.5, ty = y(425000), hx = left + slot * 11.5, hy = y(DATA.monthly[11]);
      // Matplotlib starts the text at xytext and draws the arrow from it.
      s.appendChild(svg("text", { x: tx, y: ty + 4, "text-anchor": "start", class: "fe-note-text" }, "Busiest month"));
      s.appendChild(svg("line", { x1: tx + 104, y1: ty, x2: hx - 6, y2: hy - 4, class: "fe-arrow", "marker-end": "url(#fe-ah)" }));
      const defs = svg("defs");
      const m = svg("marker", { id: "fe-ah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      m.appendChild(svg("path", { d: "M0 0 L10 5 L0 10 z", class: "fe-arrowhead" }));
      defs.appendChild(m);
      s.appendChild(defs);
    }
    return { svg: s, code: a.code };
  }

  function mount(root) {
    const mode = root.dataset.mode || "estimator";
    const state = { est: "mean", eb: "('ci', 95)", on: [] };
    function render() {
      root.replaceChildren();
      let drawn;
      if (mode === "estimator") {
        root.appendChild(row("estimator", ESTIMATORS.map(function (e) {
          return button("'" + e + "'", state.est === e, function () { state.est = e; render(); });
        })));
        root.appendChild(row("errorbar", ERRORBARS.map(function (e) {
          return button(e, state.eb === e, function () { state.eb = e; render(); });
        })));
        drawn = drawBars(state.est, state.eb);
      } else {
        root.appendChild(row("add", STEPS.map(function (st, i) {
          return button(st.part, state.on.indexOf(i) >= 0, function () {
            const k = state.on.indexOf(i);
            if (k >= 0) state.on.splice(k, 1); else state.on.push(i);
            render();
          });
        })));
        drawn = drawAnatomy(state.on);
      }
      root.appendChild(el("pre", "fe-code", drawn.code));
      root.appendChild(el("p", "fe-label", "what it draws"));
      const wrap = el("div", "fe-figure");
      wrap.appendChild(drawn.svg);
      root.appendChild(wrap);
      if (drawn.note) root.appendChild(el("p", "fe-note", drawn.note));
    }
    render();
  }

  function start() { document.querySelectorAll(".figure-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
