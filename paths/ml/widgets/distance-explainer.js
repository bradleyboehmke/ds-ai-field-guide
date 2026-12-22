// Distance Explainer, for Preprocessing with Pipelines (scaling mode).
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="distance-explainer" data-mode="scaling" data-preset="raw"></div>
//   <div class="distance-explainer" data-mode="scaling" data-preset="lot-area"></div>
//
// data-mode is the lesson's idea. "scaling" ("Put numbers on one scale") draws the
// distance from one home to two others on two columns, as a hypotenuse with a
// literal square on each leg: each square's area is that column's squared gap, and
// the two add up to the squared distance. The axes keep equal aspect, so a square is
// a square. data-preset is the state it opens on, and picks the homes:
//   "raw" / "scaled": the lesson's homes 1, 3 and 4 on living_area and lot_frontage,
//     in raw units or in standard deviations. Embedded after the lesson's scaler
//     cell, where `numbers` and `scaler` exist.
//   "lot-area" / "lot-area-scaled": training homes 381, 438 and 1413 on Gr Liv Area
//     and Lot Area, from the lesson's Ames split. Embedded after the knn-scaling
//     cell, where `X_train` and the four-column `scaler` exist.
// The raw / scaled buttons switch units: the axes rescale between raw units and
// standard deviations, the squares resize, and the nearest home can flip. Readers
// drag a candidate home (or Tab to it and use the arrow keys); the target stays put.
// Below the canvas are each candidate's squares and distance, the lines of pandas for
// the state on screen and what they print, and a live text line restating the state.
//
// It isn't pandas or scikit-learn. A preset's homes, the scaler's mean_ and scale_,
// and its distances and printed lines come from DATA, which
// scripts/build_widget_data.py writes from tests/widgets/distance-explainer.expected.json,
// recorded by tests/widgets/distance_reference.py (`make widget-fixtures`). A dragged
// state is computed by legs(): scaler.transform's (x − mean) / scale with the recorded
// mean and scale (the code never refits the scaler), each gap squared, the two summed,
// and the square root, the operations pandas runs. preset(), legs(), npRound(),
// series(), code(), printed() and live() are exported and tested in
// tests/widgets/distance-explainer.test.js.
(function () {
  const DATA = {"scaling":{"homes":{"labels":[1,3,4],"columns":["living_area","lot_frontage"],"values":[[896.0,80.0],[894.0,65.0],[864.0,70.0]],"mean":[1108.6666666666667,87.33333333333333],"scale":[276.5945689191231,25.124136248281697],"presets":{"raw":{"key":"raw","distances":[15.132745950421556,33.52610922848042],"printed":["3    15.13","4    33.53","dtype: float64"]},"scaled":{"key":"scaled","distances":[0.5970792354952122,0.4144968476806909],"printed":["3    0.60","4    0.41","dtype: float64"]}}},"ames":{"labels":[381,438,1413],"columns":["Gr Liv Area","Lot Area"],"values":[[1370,10400],[1743,10367],[1367,8405]],"mean":[1492.8596416382252,10127.857508532423],"scale":[504.51202339492585,8049.190604498443],"nTrain":2344,"presets":{"raw":{"key":"lot-area","distances":[374.4569401146145,1995.0022556378226],"printed":["438      374.46","1413    1995.00","dtype: float64"]},"scaled":{"key":"lot-area-scaled","distances":[0.7393396343063471,0.24792232820602766],"printed":["438     0.74","1413    0.25","dtype: float64"]}}}}};

  const PRESETS = {
    "raw": { set: "homes", units: "raw" },
    "scaled": { set: "homes", units: "scaled" },
    "lot-area": { set: "ames", units: "raw" },
    "lot-area-scaled": { set: "ames", units: "scaled" },
  };
  // What a reader can drag a home to, in raw units.
  const LIMITS = { homes: [[300, 6000], [20, 320]], ames: [[300, 6000], [1000, 250000]] };
  const UNITS = { homes: ["sq ft", "ft"], ames: ["sq ft", "sq ft"] };
  const NOTES = {
    "homes-raw": "Raw units: a square foot counts as much as a foot of frontage. Home 4's 32 square feet of living area make the biggest square, so home 3 is nearest.",
    "homes-scaled": "In standard deviations, home 3's 15 feet of frontage are 0.60 of one, now the biggest gap on the canvas, and home 4's 32 square feet are only 0.12. Home 4 is nearest.",
    "ames-raw": "Three of the 2,344 training homes. Home 1413 has almost the same living area as home 381, but its lot is 1,995 sq ft smaller, and that square, near 4 million, swamps everything. So home 438, with 373 sq ft more living area, is nearest.",
    "ames-scaled": "Lot Area's standard deviation is 8,049 sq ft, so home 1413's lot gap is a quarter of one. Home 438's 373 sq ft of living area are three quarters of a standard deviation. Home 1413 is nearest.",
  };

  function setOf(name) { return DATA.scaling[name]; }

  // A state is { set, units, values }: the homes drawn, the units, and the three
  // homes' raw values ([target, candidate, candidate], each [x, y]).
  function preset(key) {
    const p = PRESETS[key];
    return { set: p.set, units: p.units, values: setOf(p.set).values.map(function (v) { return v.slice(); }) };
  }

  function edited(s) {
    const base = setOf(s.set).values;
    return s.values.some(function (v, i) { return v[0] !== base[i][0] || v[1] !== base[i][1]; });
  }

  // A home's values in the units drawn: raw, or scaler.transform's (x − mean) / scale.
  function drawn(s, v) {
    if (s.units === "raw") return v.slice();
    const d = setOf(s.set);
    return [(v[0] - d.mean[0]) / d.scale[0], (v[1] - d.mean[1]) / d.scale[1]];
  }

  // Each candidate's gaps, squares and distance, as pandas computes them: the gap per
  // column, .pow(2), .sum(axis=1) over the two columns, .pow(0.5). An unedited
  // preset's distances are the recorded ones.
  function legs(s) {
    const d = setOf(s.set), t = drawn(s, s.values[0]);
    const rec = edited(s) ? null : d.presets[s.units].distances;
    return [1, 2].map(function (i) {
      const c = drawn(s, s.values[i]);
      const gaps = [c[0] - t[0], c[1] - t[1]];
      const squares = [gaps[0] * gaps[0], gaps[1] * gaps[1]];
      const sum = squares[0] + squares[1];
      return { label: d.labels[i], gaps: gaps, squares: squares, sum: sum,
               distance: rec ? rec[i - 1] : Math.sqrt(sum) };
    });
  }

  // NumPy's round(v, decimals), which pandas' .round() uses: scale, round half to
  // even, scale back.
  function npRound(v, decimals) {
    const k = Math.pow(10, decimals), y = v * k, f = Math.floor(y), r = y - f;
    const n = r > 0.5 ? f + 1 : r < 0.5 ? f : (f % 2 === 0 ? f : f + 1);
    return n / k;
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

  // How print() shows a float Series with an integer index: the labels left-justified,
  // four spaces, the values right-justified, every value with as many decimals as the
  // one that needs the most (at least one, at most pandas' 6), then the dtype.
  function series(labels, values) {
    let dec = 1;
    values.forEach(function (v) {
      const t = v.toFixed(6).replace(/0+$/, "");
      dec = Math.max(dec, t.length - t.indexOf(".") - 1);
    });
    const vs = values.map(function (v) { return v.toFixed(dec); });
    const ls = labels.map(String);
    const wl = Math.max.apply(null, ls.map(function (l) { return l.length; }));
    const wv = Math.max.apply(null, vs.map(function (v) { return v.length; }));
    return ls.map(function (l, i) { return l.padEnd(wl) + "    " + vs[i].padStart(wv); }).concat(["dtype: float64"]);
  }

  // The code strip: a line per moved home, then the distances.
  function code(s) {
    const d = setOf(s.set), base = d.values, out = [];
    const homes = s.set === "homes";
    if (!homes) out.push("two = ['Gr Liv Area', 'Lot Area']");
    for (let i = 1; i < 3; i++) {
      if (s.values[i][0] === base[i][0] && s.values[i][1] === base[i][1]) continue;
      out.push((homes ? "numbers.loc[" + d.labels[i] + "]" : "X_train.loc[" + d.labels[i] + ", two]") +
               " = [" + s.values[i][0] + ", " + s.values[i][1] + "]");
    }
    let table = homes ? "numbers" : "X_train";
    if (s.units === "scaled") {
      out.push("scaled = scaler.transform(" + table + ")");
      table = "scaled";
    }
    const rows = homes ? table + ".iloc[[3, 4]] - " + table + ".iloc[1]"
      : table + ".loc[[438, 1413], two] - " + table + ".loc[381, two]";
    out.push("print((" + rows + ").pow(2).sum(axis=1).pow(0.5).round(2))");
    return out;
  }

  function printed(s) {
    const d = setOf(s.set);
    if (!edited(s)) return d.presets[s.units].printed.slice();
    return series(d.labels.slice(1), legs(s).map(function (l) { return npRound(l.distance, 2); }));
  }

  // Numbers as the readout and live text show them: whole squares with commas in raw
  // units, two decimals in standard deviations; distances as .round(2) prints them.
  function area(s, v) { return s.units === "raw" ? commas(fixed(v, 0)) : fixed(v, 2); }
  function dist(v) { return commas(fixed(npRound(v, 2), 2)); }

  function nearest(s) {
    const l = legs(s);
    if (l[0].distance === l[1].distance) return null;
    return l[0].distance < l[1].distance ? l[0] : l[1];
  }

  function biggest(s) {
    const d = setOf(s.set);
    let best = null;
    legs(s).forEach(function (l) {
      l.squares.forEach(function (q, j) { if (!best || q > best.area) best = { label: l.label, column: d.columns[j], area: q }; });
    });
    return best;
  }

  function live(s) {
    const l = legs(s), n = nearest(s), b = biggest(s);
    const head = s.units === "raw" ? "Raw units: " : "Standard deviations: ";
    const parts = l.map(function (c) {
      return "home " + c.label + " is " + dist(c.distance) + " away (squares " + area(s, c.squares[0]) + " + " + area(s, c.squares[1]) + ")";
    });
    const near = n ? "Home " + n.label + " is nearest." : "Homes " + l[0].label + " and " + l[1].label + " are equally near.";
    return head + parts.join(", ") + ". " + near + " Biggest square: home " + b.label + "'s " + b.column + " gap, " + area(s, b.area) + ".";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, PRESETS: PRESETS, preset: preset, edited: edited, drawn: drawn, legs: legs,
                       npRound: npRound, fixed: fixed, series: series, code: code, printed: printed,
                       nearest: nearest, biggest: biggest, live: live };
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

  const W = 600, H = 380, L = 14, R = 586, T = 14, B = 340;
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };

  // What's on screen: the units mix u (0 raw, 1 standard deviations) and the homes'
  // raw values. Positions are relative to the target home, each column multiplied by
  // scale^(−u), so u = 0 is raw units and u = 1 is what scaler.transform gives, and
  // the axes rescale smoothly between them.
  function shapes(set, frame) {
    const d = setOf(set), t = frame.values[0];
    const k = [Math.pow(d.scale[0], -frame.u), Math.pow(d.scale[1], -frame.u)];
    const pts = frame.values.map(function (v) { return [(v[0] - t[0]) * k[0], (v[1] - t[1]) * k[1]]; });
    // Each candidate's right triangle: home 1 → corner (along x) → candidate. The
    // square on the horizontal leg sits on the side away from the candidate; the one
    // on the vertical leg, on the side away from the target.
    const cands = [1, 2].map(function (i) {
      const x = pts[i][0], y = pts[i][1];
      const sy = y > 0 ? -1 : 1, sx = x < 0 ? -1 : 1, ax = Math.abs(x), ay = Math.abs(y);
      return { x: x, y: y,
               h: [Math.min(0, x), Math.min(0, sy * ax), ax, ax],
               v: [Math.min(x, x + sx * ay), Math.min(0, y), ay, ay] };
    });
    return { pts: pts, cands: cands };
  }

  function fit(g) {
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    function add(x, y) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    g.pts.forEach(function (p) { add(p[0], p[1]); });
    g.cands.forEach(function (c) {
      [c.h, c.v].forEach(function (r) { add(r[0], r[1]); add(r[0] + r[2], r[1] + r[3]); });
    });
    const span = Math.max(x1 - x0, y1 - y0, 1e-9);
    const s = Math.min((R - L) / ((x1 - x0) + span * 0.16), (B - T) / ((y1 - y0) + span * 0.16));
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: s };
  }
  // Views ease in log scale, since a change of units can zoom by 100×.
  function mixView(a, b, e) {
    const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * e);
    return { cx: a.cx + (b.cx - a.cx) * e, cy: a.cy + (b.cy - a.cy) * e, s: s };
  }

  let mounted = 0;
  function mount(root) {
    const key = PRESETS[root.dataset.preset] ? root.dataset.preset : "raw";
    const state = preset(key);
    const d = setOf(state.set), id = ++mounted;
    let frame = null, view = null, anim = 0, dragging = null;

    // Controls: the units are the presets.
    const row = el("div", "de-row");
    row.appendChild(el("span", "de-label", "units"));
    const unitButtons = ["raw", "scaled"].map(function (u) {
      const b = button(u, function () { setUnits(u); });
      b.dataset.units = u;
      row.appendChild(b);
      return b;
    });
    row.appendChild(button("reset", function () { reset(); }));
    root.appendChild(row);

    const chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "de-chart", role: "group",
                               "aria-label": "Home " + d.labels[0] + " and two other homes on " + d.columns[0] + " and " + d.columns[1] +
                                 ", each distance drawn as a hypotenuse with a square on each leg",
                               "aria-describedby": "de-live-" + id });
    const clip = svg("clipPath", { id: "de-clip-" + id });
    clip.appendChild(svg("rect", { x: 0, y: 0, width: W, height: B + 6 }));
    const defs = svg("defs"); defs.appendChild(clip);
    const plot = svg("g", { "clip-path": "url(#de-clip-" + id + ")" });
    const sqLayer = svg("g"), lineLayer = svg("g"), textLayer = svg("g", { "aria-hidden": "true" }), ptLayer = svg("g");
    [sqLayer, lineLayer, textLayer, ptLayer].forEach(function (e) { plot.appendChild(e); });
    const xTitle = svg("text", { x: R, y: H - 12, "text-anchor": "end", class: "de-axis-label" });
    const yTitle = svg("text", { x: L, y: H - 12, class: "de-axis-label" });
    [defs, plot, xTitle, yTitle].forEach(function (e) { chart.appendChild(e); });
    const wrap = el("div", "de-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const table = el("div", "de-readout");
    root.appendChild(table);
    const codeBox = el("pre", "de-code");
    root.appendChild(codeBox);
    const note = el("p", "de-note");
    root.appendChild(note);
    const hint = el("p", "de-hint");
    hint.id = "de-hint-" + id;
    root.appendChild(hint);
    const status = el("p", "de-live");
    status.id = "de-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    const cand = [0, 1].map(function (i) {
      const c = "de-c" + i;
      const o = {
        h: svg("rect", { class: "de-sq " + c }), v: svg("rect", { class: "de-sq " + c }),
        legs: svg("path", { class: "de-leg " + c }), hyp: svg("line", { class: "de-hyp " + c }),
        hText: svg("text", { class: "de-area", "text-anchor": "middle" }),
        vText: svg("text", { class: "de-area", "text-anchor": "middle" }),
        dText: svg("text", { class: "de-dist " + c, "text-anchor": "middle" }),
        name: svg("text", { class: "de-name " + c }),
        g: svg("g", { class: "de-pt " + c, tabindex: "0", role: "img", "aria-roledescription": "movable point",
                      "aria-describedby": hint.id }),
      };
      o.g.dataset.i = i + 1;
      o.g.appendChild(svg("circle", { r: 15, class: "de-hit" }));
      o.g.appendChild(svg("circle", { r: 6, class: "de-dot" }));
      sqLayer.appendChild(o.h); sqLayer.appendChild(o.v);
      lineLayer.appendChild(o.legs); lineLayer.appendChild(o.hyp);
      [o.hText, o.vText, o.dText, o.name].forEach(function (e) { textLayer.appendChild(e); });
      ptLayer.appendChild(o.g);
      return o;
    });
    const home = svg("g", { class: "de-target", role: "img", "aria-label": "Home " + d.labels[0] + ", the home the distances are measured from" });
    home.appendChild(svg("circle", { r: 6, class: "de-dot" }));
    ptLayer.appendChild(home);
    const homeName = svg("text", { class: "de-name de-tname" }, "home " + d.labels[0]);
    textLayer.appendChild(homeName);

    function px(v, x) { return (L + R) / 2 + (x - v.cx) * v.s; }
    function py(v, y) { return (T + B) / 2 - (y - v.cy) * v.s; }

    function rect(node, v, r) {
      node.setAttribute("x", px(v, r[0])); node.setAttribute("y", py(v, r[1] + r[3]));
      node.setAttribute("width", Math.max(0, r[2] * v.s)); node.setAttribute("height", Math.max(0, r[3] * v.s));
    }
    function place(node, x, y) { node.setAttribute("x", x); node.setAttribute("y", y); }

    // A label goes at the first of its spots that keeps clear of every square and of
    // the labels already placed; failing that, clear of the labels; failing that, the
    // first spot.
    function placeClear(node, spots, boxes, taken) {
      const w = node.textContent.length * 7 + 4, h = 14;
      const hit = function (a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; };
      const boxOf = function (sp) {
        return { x: sp.anchor === "end" ? sp.x - w : sp.anchor === "middle" ? sp.x - w / 2 : sp.x, y: sp.y - h + 3, w: w, h: h };
      };
      const clear = function (avoid) {
        return spots.find(function (sp) { const b = boxOf(sp); return !avoid.some(function (o) { return hit(b, o); }); });
      };
      const pick = clear(boxes.concat(taken)) || clear(taken) || spots[0];
      node.setAttribute("text-anchor", pick.anchor);
      place(node, pick.x, pick.y);
      taken.push(boxOf(pick));
    }
    function around(x, y) {
      return [{ x: x + 9, y: y - 8, anchor: "start" }, { x: x + 9, y: y + 16, anchor: "start" },
              { x: x - 9, y: y - 8, anchor: "end" }, { x: x - 9, y: y + 16, anchor: "end" }];
    }

    // Draw a frame in a view. Labels show the state's numbers once motion stops.
    function paint(f, v, settled) {
      const g = shapes(state.set, f), l = legs(state), n = nearest(state);
      const ox = px(v, 0), oy = py(v, 0);
      home.setAttribute("transform", "translate(" + ox + "," + oy + ")");
      const boxes = [], taken = [];
      g.cands.forEach(function (c) {
        [c.h, c.v].forEach(function (r) { boxes.push({ x: px(v, r[0]), y: py(v, r[1] + r[3]), w: r[2] * v.s, h: r[3] * v.s }); });
      });
      // Area labels first, centred in their squares, so the other labels keep clear of them.
      g.cands.forEach(function (c, i) {
        const o = cand[i];
        [[o.hText, c.h, 0], [o.vText, c.v, 1]].forEach(function (t) {
          const r = t[1], side = r[2] * v.s, x = px(v, r[0] + r[2] / 2), y = py(v, r[1] + r[3] / 2) + 4;
          t[0].textContent = area(state, l[i].squares[t[2]]);
          t[0].style.display = settled && side >= 34 ? "" : "none";
          place(t[0], x, y);
          if (settled && side >= 34) { const w = t[0].textContent.length * 7 + 4; taken.push({ x: x - w / 2, y: y - 11, w: w, h: 14 }); }
        });
      });
      placeClear(homeName, around(ox, oy), boxes, taken);
      g.cands.forEach(function (c, i) {
        const o = cand[i], cx = px(v, c.x), cy = py(v, c.y);
        rect(o.h, v, c.h); rect(o.v, v, c.v);
        o.legs.setAttribute("d", "M" + ox + "," + oy + "H" + cx + "V" + cy);
        o.hyp.setAttribute("x1", ox); o.hyp.setAttribute("y1", oy); o.hyp.setAttribute("x2", cx); o.hyp.setAttribute("y2", cy);
        o.hyp.classList.toggle("de-near", !!n && n.label === l[i].label);
        o.g.setAttribute("transform", "translate(" + cx + "," + cy + ")");
        o.dText.style.display = settled ? "" : "none";
        o.name.textContent = "home " + l[i].label;
        placeClear(o.name, around(cx, cy).slice(1).concat(around(cx, cy).slice(0, 1)), boxes, taken);
        // The distance sits beside the hypotenuse's middle, on whichever side is clear.
        const mx = (ox + cx) / 2, my = (oy + cy) / 2, len = Math.hypot(cx - ox, cy - oy) || 1;
        const nx = -(cy - oy) / len, ny = (cx - ox) / len;
        o.dText.textContent = dist(l[i].distance);
        if (settled) {
          placeClear(o.dText, [{ x: mx + nx * 16, y: my + ny * 16 + 4, anchor: "middle" },
                               { x: mx - nx * 16, y: my - ny * 16 + 4, anchor: "middle" },
                               { x: mx + nx * 30, y: my + ny * 30 + 4, anchor: "middle" },
                               { x: mx - nx * 30, y: my - ny * 30 + 4, anchor: "middle" }], boxes, taken);
        }
      });
    }

    function target() { return { u: state.units === "raw" ? 0 : 1, values: state.values.map(function (v) { return v.slice(); }) }; }

    // Ease from what's on screen to the state; the view refits as it goes.
    function animate(dur) {
      cancelAnimationFrame(anim);
      const to = target(), toView = fit(shapes(state.set, to));
      if (!frame || reduced()) { frame = to; view = toView; paint(frame, view, true); return; }
      const from = frame, fromView = view, t0 = performance.now();
      function step(now) {
        const e = ease(Math.min(1, (now - t0) / dur));
        const f = { u: from.u + (to.u - from.u) * e,
                    values: from.values.map(function (v, i) { return [v[0] + (to.values[i][0] - v[0]) * e, v[1] + (to.values[i][1] - v[1]) * e]; }) };
        const v = e < 1 ? mixView(fromView, fit(shapes(state.set, f)), e) : toView;
        frame = f; view = v;
        paint(f, v, e >= 1);
        if (e < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    function labels() {
      cand.forEach(function (o, i) {
        const v = state.values[i + 1];
        o.g.setAttribute("aria-label", "Home " + d.labels[i + 1] + ": " + d.columns[0] + " " + commas(v[0]) + " " + UNITS[state.set][0] +
          ", " + d.columns[1] + " " + commas(v[1]) + " " + UNITS[state.set][1]);
      });
    }

    function readout(announce) {
      const l = legs(state), n = nearest(state);
      table.innerHTML = "";
      l.forEach(function (c, i) {
        const r = el("div", "de-rrow de-c" + i);
        r.appendChild(el("span", "de-rname", "home " + c.label));
        r.appendChild(el("span", "de-rsum", area(state, c.squares[0]) + " + " + area(state, c.squares[1]) + " = " + area(state, c.sum)));
        r.appendChild(el("span", "de-rdist", "√ → " + dist(c.distance)));
        if (n && n.label === c.label) r.appendChild(el("span", "de-rnear", "nearest"));
        table.appendChild(r);
      });
      codeBox.textContent = code(state).join("\n") + "\n" + printed(state).join("\n");
      const scaler = state.set === "homes" ? "the six training homes" : "the " + commas(d.nTrain) + " training homes";
      note.textContent = edited(state)
        ? "You moved a home. The scaler isn't refit: it keeps the means and standard deviations it learned from " + scaler + ", as scaler.transform() does."
        : NOTES[state.set + "-" + state.units];
      const step = d.scale.map(function (s) { return commas(Math.round(s / 10)); });
      const big = d.scale.map(function (s) { return commas(Math.round(s)); });
      hint.textContent = "Drag home " + d.labels[1] + " or home " + d.labels[2] + ", or Tab to it and use the arrow keys: left and right change " +
        d.columns[0] + " (" + step[0] + " a press, " + big[0] + " with Shift), up and down change " + d.columns[1] + " (" + step[1] + " a press, " + big[1] +
        " with Shift), about a tenth of a standard deviation, or a whole one.";
      xTitle.textContent = d.columns[0] + (state.units === "raw" ? " (" + UNITS[state.set][0] + ")" : " (standard deviations)") + " →";
      yTitle.textContent = "↑ " + d.columns[1] + (state.units === "raw" ? " (" + UNITS[state.set][1] + ")" : " (standard deviations)");
      unitButtons.forEach(function (b) {
        const on = b.dataset.units === state.units;
        b.classList.toggle("de-on", on);
        b.setAttribute("aria-pressed", on);
      });
      labels();
      if (announce) status.textContent = live(state);
    }

    function setUnits(u) { state.units = u; readout(true); animate(700); }
    function reset() {
      state.values = setOf(state.set).values.map(function (v) { return v.slice(); });
      readout(true); animate(700);
    }

    function clamp(j, v) { const r = LIMITS[state.set][j]; return Math.max(r[0], Math.min(r[1], Math.round(v))); }
    function move(i, x, y) { state.values[i] = [clamp(0, x), clamp(1, y)]; }

    function toSvg(evt) {
      const m = chart.getScreenCTM().inverse(), p = chart.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return p.matrixTransform(m);
    }
    function which(t) {
      const g = t.closest && t.closest(".de-pt");
      return g ? Number(g.dataset.i) : null;
    }

    // While dragging, the view holds still and the home follows the pointer; the
    // view refits when the drag ends.
    chart.addEventListener("pointerdown", function (evt) {
      if (!evt.isPrimary || evt.button !== 0) return;
      const i = which(evt.target);
      if (i === null) return;
      evt.preventDefault();
      cancelAnimationFrame(anim);
      frame = target();
      dragging = i;
      chart.setPointerCapture(evt.pointerId);
      cand[i - 1].g.focus({ preventScroll: true });
    });
    chart.addEventListener("pointermove", function (evt) {
      if (dragging === null) return;
      const q = toSvg(evt);
      const qx = Math.max(L, Math.min(R, q.x)), qy = Math.max(T, Math.min(B, q.y));
      const x = view.cx + (qx - (L + R) / 2) / view.s, y = view.cy - (qy - (T + B) / 2) / view.s;
      const k = state.units === "raw" ? [1, 1] : d.scale, t = state.values[0];
      move(dragging, t[0] + x * k[0], t[1] + y * k[1]);
      frame = target();
      paint(frame, view, true);
      readout(false);
    });
    function drop() {
      if (dragging === null) return;
      dragging = null;
      readout(true);
      animate(500);
    }
    chart.addEventListener("pointerup", drop);
    chart.addEventListener("pointercancel", drop);

    chart.addEventListener("keydown", function (evt) {
      const i = which(evt.target);
      if (i === null) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[evt.key];
      if (!dir) return;
      evt.preventDefault();
      const by = d.scale.map(function (s) { return Math.round(evt.shiftKey ? s : s / 10); });
      move(i, state.values[i][0] + dir[0] * by[0], state.values[i][1] + dir[1] * by[1]);
      readout(true);
      animate(300);
    });

    readout(true);
    animate(0);
  }

  function start() {
    document.querySelectorAll(".distance-explainer").forEach(function (root) {
      if (!root.dataset.mode || root.dataset.mode === "scaling") mount(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
