// SHAP Explainer, for the Explaining Predictions with SHAP lesson.
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="shap-explainer" data-mode="orders" data-preset="row-8"></div>
//   <div class="shap-explainer" data-mode="waterfall" data-preset="home-2045"></div>
//
// Two modes, one per idea:
// - orders: one of the lesson's ten homes, priced by its depth 2 tree. The canvas starts
//   at the base value (the tree's average prediction over the ten homes) and adds the two
//   features one at a time, as a staircase, in either order. Each step is the jump in the
//   average prediction when the tree learns that feature. "Average (SHAP)" draws the SHAP
//   values: each feature's jump averaged over the two orders. Presets: rows 8, 1 and 0.
// - waterfall: one Ames test home, explained by the lesson's boosted model. Each "Add the
//   next feature" adds one SHAP value to the running total, largest first, from the base
//   value to the model's prediction. Presets: homes 2045, 1195 and 2445 (by row label).
// Below the canvas are the lines of Python for the state on screen, what they print,
// and a live line that restates the state.
//
// It isn't shap. Its data is written by scripts/build_widget_data.py from
// tests/widgets/shap-explainer.expected.json, which real shap and scikit-learn record
// (`make widget-fixtures`). bars(), code(), printed() and live() are exported and tested
// in tests/widgets/shap-explainer.test.js.
(function () {
  const DATA = {"features":["Overall Qual","Gr Liv Area","Year Built","Total Bsmt SF","Garage Cars"],"cols":["overall_qual","living_area"],"orders":{"8":{"home":[8,1970],"base":150092.6,"qual":184251.25,"area":209000.0,"both":281000.0,"shap":[53079.325390625,77828.0765625],"printed":{"quality-first":["150093","184251","281000"],"area-first":["150093","209000","281000"],"average":["[53079. 77828.]"]}},"1":{"home":[6,981],"base":150092.6,"qual":160251.25,"area":124628.85,"both":142787.5,"shap":[14158.65078125,-21463.75],"printed":{"quality-first":["150093","160251","142788"],"area-first":["150093","124629","142788"],"average":["[ 14159. -21464.]"]}},"0":{"home":[3,797],"base":150092.6,"qual":117881.06666666668,"area":124628.85,"both":82258.66666666666,"shap":[-37290.859765625,-30543.0765625],"printed":{"quality-first":["150093","117881","82259"],"area-first":["150093","124629","82259"],"average":["[-37291. -30543.]"]}}},"waterfall":{"2045":{"position":430,"home":[5.0,3086.0,1946.0,1598.0,0.0],"base":177787.4704326921,"shap":[-32160.36067000389,85045.38870483398,838.3112681627274,25623.809046397208,-23717.246517353058],"prediction":233417.37227968383,"order":[1,0,3,4,2],"totals":[177787,262833,230672,256296,232579,233417],"printed":[["177787"],["85045"],["-32160"],["25624"],["-23717"],["838","233417"]]},"1195":{"position":142,"home":[5.0,1728.0,1965.0,1728.0,2.0],"base":177787.4704326921,"shap":[-28917.219128208162,-5553.252362761497,-206.2601477432251,15748.882433604002,1598.176520986557],"prediction":160457.79782001168,"order":[0,3,1,4,2],"totals":[177787,148870,164619,159066,160664,160458],"printed":[["177787"],["-28917"],["15749"],["-5553"],["1598"],["-206","160458"]]},"2445":{"position":581,"home":[10.0,3627.0,1995.0,1930.0,3.0],"base":177787.4704326921,"shap":[133582.51667840956,109864.94774643898,7664.267990916967,61362.982152490615,42115.32195338726],"prediction":532377.502122451,"order":[0,1,3,4,2],"totals":[177787,311370,421235,482598,524713,532378],"printed":[["177787"],["133583"],["109865"],["61363"],["42115"],["7664","532378"]]}}};

  const ROWS = ["8", "1", "0"];
  const HOMES = ["2045", "1195", "2445"];
  const VIEWS = ["quality-first", "area-first", "average"];
  const VIEW_NAMES = { "quality-first": "Quality first", "area-first": "Living area first", "average": "Average (SHAP)" };
  const SHORT = { overall_qual: "quality", living_area: "living area" };
  const HOME_NAMES = { "2045": "large, no garage", "1195": "typical", "2445": "expensive" };
  const ROW_NAMES = { "8": "both push up", "1": "push opposite ways", "0": "both pull down" };

  // Python's round(): to the nearest whole number, halves to the even one.
  function pyRound(x) {
    const r = Math.round(x);
    return Math.abs(x - Math.trunc(x)) === 0.5 && r % 2 !== 0 ? r - 1 : r;
  }
  function commas(n) { return String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function dollars(x) { const r = pyRound(x); return (r < 0 ? "-$" : "$") + commas(r); }
  function signed(x) { const r = pyRound(x); return (r < 0 ? "-$" : "+$") + commas(r); }

  function initial(mode, preset) {
    if (mode === "waterfall") {
      const label = String(preset || "").replace("home-", "");
      return { mode: "waterfall", label: HOMES.indexOf(label) >= 0 ? label : HOMES[0], step: 0 };
    }
    const row = String(preset || "").replace("row-", "");
    return { mode: "orders", row: ROWS.indexOf(row) >= 0 ? row : ROWS[0], view: "quality-first", step: 0 };
  }

  // The steps of the state on screen: [{name, start, end}], plus the base value and,
  // once every feature is in, the prediction.
  function bars(s) {
    if (s.mode === "waterfall") {
      const h = DATA.waterfall[s.label];
      const out = [];
      let at = h.base;
      h.order.slice(0, s.step).forEach(function (j) {
        out.push({ name: DATA.features[j], value: h.home[j], start: at, end: at + h.shap[j] });
        at += h.shap[j];
      });
      return { base: h.base, steps: out, prediction: s.step === h.order.length ? h.prediction : null };
    }
    const o = DATA.orders[s.row];
    const q = { name: "overall_qual", value: o.home[0] }, a = { name: "living_area", value: o.home[1] };
    if (s.view === "average") {
      return { base: o.base, prediction: o.both, steps: [
        Object.assign(q, { start: o.base, end: o.base + o.shap[0], jumps: [o.qual - o.base, o.both - o.area] }),
        Object.assign(a, { start: o.base + o.shap[0], end: o.base + o.shap[0] + o.shap[1], jumps: [o.both - o.qual, o.area - o.base] }),
      ] };
    }
    const first = s.view === "quality-first" ? q : a, second = s.view === "quality-first" ? a : q;
    const mid = s.view === "quality-first" ? o.qual : o.area;
    const steps = [Object.assign(first, { start: o.base, end: mid }), Object.assign(second, { start: mid, end: o.both })].slice(0, s.step);
    return { base: o.base, steps: steps, prediction: s.step === 2 ? o.both : null };
  }

  function maxStep(s) { return s.mode === "waterfall" ? DATA.waterfall[s.label].order.length : (s.view === "average" ? 0 : 2); }

  function caseCode(s) {
    if (s.mode === "waterfall") {
      const h = DATA.waterfall[s.label];
      const lines = ["home = X_test.index.get_loc(" + s.label + ")"];
      if (s.step === 0) lines.push("print(round(shap_values.base_values[home]))");
      else lines.push("print(round(shap_values[home, '" + DATA.features[h.order[s.step - 1]] + "'].values))");
      if (s.step === h.order.length) lines.push("print(round(shap_values.base_values[home] + shap_values.values[home].sum()))");
      return lines;
    }
    if (s.view === "average") return ["print(small_values.values[" + s.row + "].round())"];
    const known = s.view === "quality-first" ? "['overall_qual']" : "['living_area']";
    return ["home = homes.loc[" + s.row + ", cols]", "print(round(average_prediction(home, [])))",
            "print(round(average_prediction(home, " + known + ")))", "print(round(average_prediction(home, cols)))"].slice(0, s.step + 2);
  }
  function code(s) { return caseCode(s); }

  function printed(s) {
    if (s.mode === "waterfall") return DATA.waterfall[s.label].printed[s.step];
    const p = DATA.orders[s.row].printed[s.view];
    return s.view === "average" ? p : p.slice(0, s.step + 1);
  }

  function describeHome(s) {
    if (s.mode === "waterfall") {
      const v = DATA.waterfall[s.label].home;
      return "Home " + s.label + " (quality " + v[0] + ", " + commas(v[1]) + " sq ft, built " + v[2] + ", basement " + commas(v[3]) + " sq ft, " + (v[4] === 0 ? "no garage" : v[4] + "-car garage") + ")";
    }
    const o = DATA.orders[s.row];
    return "Row " + s.row + " (quality " + o.home[0] + ", " + commas(o.home[1]) + " sq ft)";
  }

  function live(s) {
    const b = bars(s);
    if (s.mode === "orders" && s.view === "average") {
      const parts = b.steps.map(function (st) {
        return SHORT[st.name] + " " + signed(st.end - st.start) + " (the average of " + signed(st.jumps[0]) + " and " + signed(st.jumps[1]) + ")";
      });
      return describeHome(s) + ", SHAP values: " + parts.join("; ") + ". Base value " + dollars(b.base) + " + both = " + dollars(b.prediction) + ", the prediction.";
    }
    let text = describeHome(s) + (s.mode === "orders" ? ", " + VIEW_NAMES[s.view].toLowerCase() : "") + ": base value " + dollars(b.base);
    b.steps.forEach(function (st) {
      text += "; " + (SHORT[st.name] || st.name) + " " + signed(st.end - st.start) + " to " + dollars(st.end);
    });
    if (b.prediction !== null) text += ", the prediction.";
    else text += ". " + (b.steps.length === 0 ? "No features added yet." : b.steps.length + " of " + maxStep(s) + " features added.");
    return text;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, ROWS: ROWS, HOMES: HOMES, VIEWS: VIEWS, pyRound: pyRound,
                       initial: initial, bars: bars, maxStep: maxStep, code: code, printed: printed, live: live };
    return;
  }

  // ---------- page ----------
  const NS = "http://www.w3.org/2000/svg";
  const ROW_H = 30, TOP = 10, CHAR = 6.7;   // CHAR: width of one 11px monospace character
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function svg(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(label, onClick) {
    const b = el("button", "sx-btn", label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function reduced() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function short(x) { const k = pyRound(x / 1000); return (k < 0 ? "-$" : "$") + commas(k) + "k"; }

  // The dollar range a home's states span, so the scale doesn't jump between steps or orders.
  function domain(s) {
    let vals;
    if (s.mode === "waterfall") {
      const h = DATA.waterfall[s.label];
      vals = [h.base, h.prediction];
      let at = h.base;
      h.order.forEach(function (j) { at += h.shap[j]; vals.push(at); });
    } else {
      const o = DATA.orders[s.row];
      vals = [o.base, o.qual, o.area, o.both, o.base + o.shap[0]];
    }
    const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.08 || 1000;
    return [lo - pad, hi + pad];
  }

  let mounted = 0;
  function mount(root) {
    let s = initial(root.dataset.mode, root.dataset.preset);
    const id = ++mounted;
    const presetRow = el("div", "sx-row"), viewRow = el("div", "sx-row"), stepRow = el("div", "sx-row");
    presetRow.appendChild(el("span", "sx-label", s.mode === "waterfall" ? "home" : "row"));
    const keys = s.mode === "waterfall" ? HOMES : ROWS;
    const presetButtons = keys.map(function (k) {
      const b = button(k + " (" + (s.mode === "waterfall" ? HOME_NAMES[k] : ROW_NAMES[k]) + ")", function () {
        if (s.mode === "waterfall") s = { mode: "waterfall", label: k, step: 0 };
        else s = { mode: "orders", row: k, view: s.view, step: 0 };
        update();
      });
      b.dataset.v = k;
      presetRow.appendChild(b);
      return b;
    });
    let viewButtons = [];
    if (s.mode === "orders") {
      viewRow.appendChild(el("span", "sx-label", "order"));
      viewButtons = VIEWS.map(function (v) {
        const b = button(VIEW_NAMES[v], function () { s = { mode: "orders", row: s.row, view: v, step: 0 }; update(); });
        b.dataset.v = v;
        viewRow.appendChild(b);
        return b;
      });
    }
    const next = button(s.mode === "waterfall" ? "Add the next feature" : "Learn the next feature", function () {
      if (s.step < maxStep(s)) { s = Object.assign({}, s, { step: s.step + 1 }); update(); }
    });
    const all = button("Show all", function () { s = Object.assign({}, s, { step: maxStep(s) }); update(); });
    const reset = button("Reset", function () { s = Object.assign({}, s, { step: 0 }); update(); });
    [next, all, reset].forEach(function (b) { stepRow.appendChild(b); });

    const chart = svg("svg", { class: "sx-chart", role: "img" });
    const codeBox = el("pre", "sx-code"), status = el("p", "sx-live");
    status.setAttribute("aria-live", "polite");
    status.id = "sx-live-" + id;
    chart.setAttribute("aria-describedby", status.id);
    [presetRow, viewRow, stepRow, chart, codeBox, status].forEach(function (e) { if (e.childNodes.length || e === chart || e === codeBox || e === status) root.appendChild(e); });

    // What's on screen: one [start, end] per row, eased toward the target.
    let shown = [], frame = null;
    function target() {
      const b = bars(s), n = s.mode === "waterfall" ? DATA.features.length : 2;
      const out = [];
      for (let i = 0; i < n; i++) {
        const st = b.steps[i];
        out.push(st ? [st.start, st.end] : [b.steps.length && i > 0 ? b.steps[b.steps.length - 1].end : b.base, b.steps.length && i > 0 ? b.steps[b.steps.length - 1].end : b.base]);
      }
      return out;
    }

    function draw(now) {
      const b = bars(s), dom = domain(s), n = now.length;
      // Draw at the width the page gives the chart, so its text stays readable on a phone.
      const W = Math.max(320, Math.min(620, Math.round(root.clientWidth - 30) || 560));
      const L = 8 + CHAR * 22, R = W - 8;
      const xs = function (v) { return L + ((v - dom[0]) / (dom[1] - dom[0])) * (R - L); };
      const H = TOP + (n + 2) * ROW_H + 18;
      chart.setAttribute("viewBox", "0 0 " + W + " " + H);
      while (chart.firstChild) chart.removeChild(chart.firstChild);
      const yOf = function (i) { return TOP + i * ROW_H; };
      // Base value row, and its dashed line down the chart.
      chart.appendChild(svg("text", { x: L - 8, y: yOf(0) + 19, "text-anchor": "end", class: "sx-name" }, "base value"));
      chart.appendChild(svg("line", { x1: xs(b.base), x2: xs(b.base), y1: yOf(0) + 4, y2: yOf(n + 2) - 6, class: "sx-guide" }));
      chart.appendChild(svg("circle", { cx: xs(b.base), cy: yOf(0) + 15, r: 4, class: "sx-dot" }));
      const baseRight = xs(b.base) + 8 + dollars(b.base).length * CHAR < R;
      chart.appendChild(svg("text", { x: baseRight ? xs(b.base) + 8 : xs(b.base) - 8, y: yOf(0) + 19, "text-anchor": baseRight ? "start" : "end", class: "sx-val" }, dollars(b.base)));
      for (let i = 0; i < n; i++) {
        const st = b.steps[i], y = yOf(i + 1);
        const x0 = xs(now[i][0]), x1 = xs(now[i][1]);
        if (!st) continue;
        const up = st.end >= st.start;
        const name = s.mode === "waterfall" ? st.name + " = " + commas(st.value) : SHORT[st.name] + " = " + commas(st.value);
        chart.appendChild(svg("text", { x: L - 8, y: y + 19, "text-anchor": "end", class: "sx-name" }, name));
        chart.appendChild(svg("rect", { x: Math.min(x0, x1), y: y + 5, width: Math.max(1, Math.abs(x1 - x0)), height: ROW_H - 10, class: up ? "sx-up" : "sx-down" }));
        // The amount goes inside the bar when it fits, otherwise beside it, on whichever side has room.
        const label = signed(st.end - st.start), need = label.length * CHAR + 10;
        const right = Math.max(x0, x1), left = Math.min(x0, x1);
        let at;
        if (right - left >= need) at = { x: (left + right) / 2, a: "middle", cls: "sx-val sx-in" };
        else if (right + need <= R) at = { x: right + 5, a: "start", cls: "sx-val" };
        else at = { x: left - 5, a: "end", cls: "sx-val" };
        chart.appendChild(svg("text", { x: at.x, y: y + 19, "text-anchor": at.a, class: at.cls }, label));
      }
      if (b.prediction !== null) {
        const y = yOf(n + 1);
        chart.appendChild(svg("text", { x: L - 8, y: y + 19, "text-anchor": "end", class: "sx-name" }, "prediction"));
        chart.appendChild(svg("circle", { cx: xs(b.prediction), cy: y + 15, r: 4, class: "sx-dot" }));
        const right = xs(b.prediction) + 8 + dollars(b.prediction).length * CHAR < R;
        chart.appendChild(svg("text", { x: right ? xs(b.prediction) + 8 : xs(b.prediction) - 8, y: y + 19, "text-anchor": right ? "start" : "end", class: "sx-val" }, dollars(b.prediction)));
      }
      chart.appendChild(svg("text", { x: R, y: H - 4, "text-anchor": "end", class: "sx-axis" },
        short(dom[0]) + " to " + short(dom[1]) + "; red pushes up, blue pulls down"));
      chart.setAttribute("aria-label", "Waterfall from the base value, " + dollars(b.base) + (b.prediction !== null ? ", to the prediction, " + dollars(b.prediction) : "") + ". The live line below lists each step.");
    }

    function animate(to) {
      if (frame) cancelAnimationFrame(frame);
      const from = shown.length === to.length ? shown.map(function (p) { return p.slice(); }) : to.map(function (p) { return [p[0], p[0]]; });
      if (reduced()) { shown = to; draw(shown); return; }
      const t0 = performance.now(), dur = 700;
      function step(now) {
        const t = ease(Math.min(1, (now - t0) / dur));
        shown = to.map(function (p, i) { return [from[i][0] + (p[0] - from[i][0]) * t, from[i][1] + (p[1] - from[i][1]) * t]; });
        draw(shown);
        if (t < 1) frame = requestAnimationFrame(step);
        else frame = null;
      }
      frame = requestAnimationFrame(step);
    }

    let lastKey = null;
    function update() {
      const key = s.mode === "waterfall" ? s.label : s.row + ":" + s.view;
      if (key !== lastKey) shown = [];   // a new home or order grows from the base value
      lastKey = key;
      presetButtons.forEach(function (b) { const on = b.dataset.v === (s.mode === "waterfall" ? s.label : s.row); b.classList.toggle("sx-on", on); b.setAttribute("aria-pressed", on); });
      viewButtons.forEach(function (b) { const on = b.dataset.v === s.view; b.classList.toggle("sx-on", on); b.setAttribute("aria-pressed", on); });
      const done = s.step >= maxStep(s);
      next.disabled = done; all.disabled = done; reset.disabled = s.step === 0;
      stepRow.hidden = maxStep(s) === 0;
      codeBox.textContent = code(s).join("\n") + "\n" + printed(s).join("\n");
      status.textContent = live(s);
      animate(target());
    }
    update();
    let width = root.clientWidth;
    window.addEventListener("resize", function () { if (root.clientWidth !== width) { width = root.clientWidth; draw(shown); } });
  }

  function start() { document.querySelectorAll(".shap-explainer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
