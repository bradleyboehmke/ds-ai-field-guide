// Boundary Explainer, for the Testing Your Functions lesson.
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="boundary-explainer" data-preset="testing"></div>
// data-preset is "testing" (Testing Your Functions), "loops" (Repeating Work
// with Loops) or "control-flow" (More Control Flow).
//
// What rounding before comparing does to a flag. The 11 months' decline rates
// are dots on a number line, with faint 0.1-wide bins: every rate in a bin
// displays as the bin's centre. The flag zone starts at the threshold. "Round,
// then compare" slides each dot to its bin's centre, so February (12.008) and
// October (11.981) land on 12.0 together: with > February is wrongly
// unflagged, with >= October is wrongly flagged. A test panel runs the
// lesson's tests for January, February and October, and a test that checks
// only the shape of the result, which stays green either way.
//
// data-preset picks the lesson. Each preset, in the cases file, gives its
// thresholds, its opening rate and comparison (More Control Flow opens on the
// assistant's round-first loop), the code strip in that lesson's own names,
// and whether to show the test panel: only Testing Your Functions does, since
// the lessons before it haven't met pytest. A new lesson adds a preset there,
// not code. Functions Other People Can Use and From Notebook to Script link to
// the Testing Your Functions embed instead of having their own.
//
// Every number comes from real pandas and pytest. tests/widgets/
// boundary_reference.py runs the lesson's own check_month() on the 11 files,
// and pytest on each version of it. The DATA line is written by
// scripts/build_widget_data.py from tests/widgets/boundary-explainer.expected.json
// (`make widget-fixtures`). shown(), flags(), wrong(), tests(), summary(),
// fixed(), opening(), showsTests(), code(), output() and live() are exported and tested in
// tests/widgets/boundary-explainer.test.js.
(function () {
  const DATA = {"months":["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"],"transactions":[54535,44380,53259,51033,55079,59666,64268,69492,71855,80277,94315],"pct":[11.79059319702943,12.007661108607481,12.037402129217597,11.441616209119589,11.225694003159099,11.12861596218952,11.234206759195867,11.326483624014275,10.789784983647625,11.981015733024403,12.133806923607061],"rounded":[11.8,12.0,12.0,11.4,11.2,11.1,11.2,11.3,10.8,12.0,12.1],"presets":{"testing":{"thresholds":[12],"open":{"mode":"raw","op":">"},"tests":true,"files":["data/monthly_data/Month-02.csv","data/monthly_data/Month-10.csv"],"label":"file","given":{},"code":["for path in {files}:","    data = pd.read_csv(path)","    decline_pct = {rate}","    print(path[-12:], decline_pct {op} {threshold})"]},"loops":{"thresholds":[12],"open":{"mode":"raw","op":">"},"tests":false,"files":["Month-02.csv","Month-03.csv","Month-10.csv"],"label":"month","given":{"folder":"data/monthly_data/"},"code":["for file_name in {files}:","    data = pd.read_csv(folder + file_name)","    decline_pct = {rate}","    print(data['Month'].iloc[0], decline_pct {op} {threshold})"]},"control-flow":{"thresholds":[12],"open":{"mode":"round","op":">"},"tests":false,"files":["data/monthly_data/Month-02.csv","data/monthly_data/Month-03.csv","data/monthly_data/Month-10.csv"],"label":"month","given":{},"code":["for path in {files}:","    data = pd.read_csv(path)","    rate = {rate}","    print(data['Month'].iloc[0], rate {op} {threshold})"]}}};

  const MODES = ["raw", "round"], OPS = [">", ">="];
  const PRESETS = DATA.presets;
  const N = DATA.months.length;

  // What the report shows for a month, round(decline_pct, 1). NumPy's round()
  // multiplies by 10, rounds half to even and divides.
  function round1(v) {
    const y = v * 10;
    let r = Math.round(y);
    if (Math.abs(y - Math.trunc(y)) === 0.5) r = 2 * Math.round(y / 2);
    return r / 10;
  }

  // The rate check_month() compares: the raw one, or the rounded one.
  function shown(i, mode) { return mode === "round" ? round1(DATA.pct[i]) : DATA.pct[i]; }

  function compare(v, op, threshold) { return op === ">=" ? v >= threshold : v > threshold; }

  // Every month's flag for one way of writing check_month().
  function flags(threshold, mode, op) {
    return DATA.pct.map(function (v, i) { return compare(shown(i, mode), op, threshold); });
  }

  // The months whose flag differs from the lesson's version (raw, >).
  function wrong(threshold, mode, op) {
    const right = flags(threshold, "raw", ">"), now = flags(threshold, mode, op);
    const out = { flagged: [], unflagged: [] };
    now.forEach(function (f, i) {
      if (f && !right[i]) out.flagged.push(DATA.months[i]);
      if (!f && right[i]) out.unflagged.push(DATA.months[i]);
    });
    return out;
  }

  // The test panel: the lesson's three tests and one that checks only the
  // shape of the result. Each says what it asserts about which month.
  const TESTS = [
    { name: "test_january_known_answer", month: "Jan", transactions: 54535, pct: 11.8, flagged: false },
    { name: "test_february_just_over_the_line", month: "Feb", flagged: true },
    { name: "test_october_shows_12_but_is_not_flagged", month: "Oct", pct: 12.0, flagged: false },
    { name: "test_returns_the_four_keys", month: "Jan", shape: true },
  ];
  function tests(threshold, mode, op) {
    const f = flags(threshold, mode, op);
    return TESTS.map(function (t) {
      const i = DATA.months.indexOf(t.month);
      let ok = true;
      if (!t.shape) {
        if (t.transactions !== undefined && DATA.transactions[i] !== t.transactions) ok = false;
        // decline_pct in the result is rounded in every version.
        if (t.pct !== undefined && round1(DATA.pct[i]) !== t.pct) ok = false;
        if (f[i] !== t.flagged) ok = false;
      }
      return { name: t.name, passed: ok };
    });
  }

  // The last line of pytest -q, without the time.
  function summary(threshold, mode, op) {
    const t = tests(threshold, mode, op);
    const failed = t.filter(function (r) { return !r.passed; }).length, passed = t.length - failed;
    return (failed ? failed + " failed, " : "") + passed + " passed";
  }

  // v to d decimals as Python's format() gives it, ties to the even digit.
  function fixed(v, d) {
    const s = v.toFixed(d);
    const e = Math.abs(v).toFixed(100), cut = e.indexOf(".") + 1 + d;
    if (!/^50*$/.test(e.slice(cut))) return s;
    const down = e.slice(0, d === 0 ? cut - 1 : cut);
    const last = Number(down[down.length - 1]);
    return last % 2 === 0 ? (v < 0 ? "-" : "") + down : s;
  }

  // repr() of the threshold as the code strip writes it: 12, or 11.9.
  function num(v) { return String(v); }

  const RAW = "100 * (data['Transaction_Status'] == 'Declined').mean()";
  const ROUNDED = "round(" + RAW + ", 1)";

  // A preset by name; an unknown name gets the first, Testing Your Functions.
  function preset(name) { return PRESETS[name] || PRESETS[Object.keys(PRESETS)[0]]; }

  // What a preset opens on: its first threshold, and its rate and comparison.
  function opening(name) {
    const P = preset(name);
    return { threshold: P.thresholds[0], mode: P.open.mode, op: P.open.op };
  }

  // Whether a preset shows the test panel.
  function showsTests(name) { return preset(name).tests; }

  // The code strip: the preset's lesson's own loop over a few months, with
  // this version's rate and comparison filled in.
  function code(threshold, mode, op, name) {
    const P = preset(name);
    const fill = { "{files}": "['" + P.files.join("', '") + "']", "{rate}": mode === "round" ? ROUNDED : RAW,
                   "{op}": op, "{threshold}": num(threshold) };
    return P.code.map(function (line) {
      Object.keys(fill).forEach(function (k) { line = line.split(k).join(fill[k]); });
      return line;
    });
  }

  // What it prints: each file's month name, or its last 12 characters, and
  // its flag.
  function output(threshold, mode, op, name) {
    const P = preset(name), f = flags(threshold, mode, op);
    return P.files.map(function (p) {
      const i = Number(/Month-(\d\d)\.csv$/.exec(p)[1]) - 1;
      return (P.label === "month" ? DATA.months[i] : p.slice(-12)) + " " + (f[i] ? "True" : "False");
    }).join("\n");
  }

  function listed(names) {
    return names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  // The live text line, which restates the state after each change.
  function live(threshold, mode, op, name) {
    const f = flags(threshold, mode, op), w = wrong(threshold, mode, op);
    const count = f.filter(Boolean).length;
    let s = (mode === "round" ? "Round, then compare" : "Compare raw") + " with " + op + " " + num(threshold) + ": " +
      count + " of " + N + " months flagged";
    const parts = [];
    if (w.flagged.length) parts.push(listed(w.flagged) + " wrongly flagged");
    if (w.unflagged.length) parts.push(listed(w.unflagged) + " wrongly unflagged");
    s += parts.length ? "; " + parts.join(" and ") + "." : ", every flag right.";
    if (!showsTests(name)) return s;
    s += " Tests: " + summary(threshold, mode, op) + ".";
    const failed = tests(threshold, mode, op).filter(function (t) { return !t.passed; }).map(function (t) { return t.name; });
    if (failed.length) s += " Failing: " + listed(failed) + ".";
    return s;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, MODES: MODES, OPS: OPS, PRESETS: PRESETS, TESTS: TESTS, round1: round1,
                       shown: shown, flags: flags, wrong: wrong, tests: tests, summary: summary,
                       fixed: fixed, opening: opening, showsTests: showsTests,
                       code: code, output: output, live: live };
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
  function set(e, attrs) { Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); }
  function button(text, onClick) {
    const b = el("button", "", text);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function press(b, on) { b.classList.toggle("bx-on", on); b.setAttribute("aria-pressed", on); }
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const lerp = function (a, b, t) { return a + (b - a) * t; };

  // The number line. Two views: every month, or close in on the threshold.
  const W = 640, H = 200, LEFT = 24, RIGHT = 616, AXIS = 150, R = 6, LEVEL = 30;
  const lo = Math.floor(10 * Math.min.apply(null, DATA.pct)) / 10 - 0.1;
  const hi = Math.ceil(10 * Math.max.apply(null, DATA.pct)) / 10 + 0.1;
  function views(threshold) {
    return { all: [lo, hi], near: [Math.round(10 * threshold) / 10 - 0.3, Math.round(10 * threshold) / 10 + 0.2] };
  }
  const ZOOMS = [["all", "all 11 months"], ["near", "close to the line"]];

  let mounted = 0;
  function mount(root) {
    const id = ++mounted;
    // preset() and the functions above fall back to the first preset for an unknown name.
    const name = root.dataset.preset;
    const P = preset(name), withTests = showsTests(name);
    const first = Object.assign(opening(name), { zoom: "near" });
    const state = Object.assign({}, first);
    // What's on screen, so a change mid-animation carries on from there.
    let screen = null, anim = 0;

    // Controls
    const rows = [];
    function row(label) {
      const r = el("div", "bx-row");
      r.appendChild(el("span", "bx-label", label));
      root.appendChild(r);
      rows.push(r);
      return r;
    }
    let thresholdButtons = [];
    if (P.thresholds.length > 1) {
      const r = row("threshold");
      thresholdButtons = P.thresholds.map(function (t) {
        const b = button(num(t), function () { change({ threshold: t }); });
        b.dataset.value = t;
        r.appendChild(b);
        return b;
      });
    }
    const rateRow = row("rate");
    const modeButtons = [["raw", "compare raw"], ["round", "round, then compare"]].map(function (m) {
      const b = button(m[1], function () { change({ mode: m[0] }); });
      b.dataset.value = m[0];
      rateRow.appendChild(b);
      return b;
    });
    const opRow = row("flag if");
    const opButtons = OPS.map(function (op) {
      const b = button("rate " + op + " threshold", function () { change({ op: op }); });
      b.dataset.value = op;
      opRow.appendChild(b);
      return b;
    });
    const viewRow = row("view");
    const zoomButtons = ZOOMS.map(function (z) {
      const b = button(z[1], function () { change({ zoom: z[0] }); });
      b.dataset.value = z[0];
      viewRow.appendChild(b);
      return b;
    });
    viewRow.appendChild(button("Reset", function () { change(first); }));

    // Canvas
    const chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "bx-chart", role: "img", "aria-describedby": "bx-live-" + id });
    const clipId = "bx-clip-" + id;
    const defs = svg("defs");
    const clip = svg("clipPath", { id: clipId });
    clip.appendChild(svg("rect", { x: LEFT - R - 2, y: 0, width: RIGHT - LEFT + 2 * R + 4, height: H }));
    defs.appendChild(clip);
    chart.appendChild(defs);
    const plot = svg("g", { "clip-path": "url(#" + clipId + ")" });
    const binLayer = svg("g"), zone = svg("rect", { class: "bx-zone", y: 22, height: AXIS - 22 });
    const tickLayer = svg("g"), ghostLayer = svg("g"), dotLayer = svg("g");
    const axis = svg("line", { x1: LEFT - R, x2: RIGHT + R, y1: AXIS, y2: AXIS, class: "bx-axis" });
    const line = svg("line", { y1: 14, y2: AXIS + 8, class: "bx-line" });
    const lineText = svg("text", { y: 12, "text-anchor": "middle", class: "bx-linetext" });
    const endpoint = svg("circle", { cy: AXIS, r: 4.5, class: "bx-end" });
    [binLayer, zone, tickLayer, axis, line, endpoint, ghostLayer, dotLayer].forEach(function (e) { plot.appendChild(e); });
    chart.appendChild(plot);
    chart.appendChild(lineText);
    const offLeft = svg("text", { x: LEFT - 4, y: AXIS + 34, class: "bx-off" });
    const offRight = svg("text", { x: RIGHT + 4, y: AXIS + 34, "text-anchor": "end", class: "bx-off" });
    chart.appendChild(offLeft);
    chart.appendChild(offRight);
    const dots = DATA.months.map(function (m) {
      const g = svg("g", { class: "bx-month" });
      const ghost = svg("circle", { r: R - 1, class: "bx-ghost" });
      const trail = svg("line", { class: "bx-trail" });
      ghostLayer.appendChild(trail);
      ghostLayer.appendChild(ghost);
      const ring = svg("circle", { r: R + 4, class: "bx-ring" });
      const dot = svg("circle", { r: R, class: "bx-dot" });
      const text = svg("text", { "text-anchor": "middle", class: "bx-name" }, m);
      [ring, dot, text].forEach(function (e) { g.appendChild(e); });
      dotLayer.appendChild(g);
      return { g: g, ghost: ghost, trail: trail, ring: ring, dot: dot, text: text };
    });
    const wrap = el("div", "bx-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const codeBox = el("pre", "bx-code");
    root.appendChild(codeBox);
    const panel = el("div", "bx-tests");
    const panelHead = el("p", "bx-testhead");
    panel.appendChild(panelHead);
    const testList = el("ul", "bx-testlist");
    const testItems = TESTS.map(function (t) {
      const li = el("li");
      const mark = el("span", "bx-mark");
      mark.setAttribute("aria-hidden", "true");
      const name = el("code", "", t.name);
      const verdict = el("span", "bx-verdict");
      li.appendChild(mark); li.appendChild(name); li.appendChild(verdict);
      if (t.shape) li.appendChild(el("span", "bx-note", "checks only the shape"));
      testList.appendChild(li);
      return { li: li, mark: mark, verdict: verdict };
    });
    panel.appendChild(testList);
    if (withTests) root.appendChild(panel);
    const hint = el("p", "bx-hint");
    root.appendChild(hint);
    const status = el("p", "bx-live");
    status.id = "bx-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    // Where everything sits for a state, in canvas units: the view, the
    // threshold, and each dot's value and stacking level. Dots closer than a
    // label's width stack up in levels.
    function target(s) {
      const v = views(s.threshold)[s.zoom];
      const x = function (val) { return LEFT + (val - v[0]) / (v[1] - v[0]) * (RIGHT - LEFT); };
      const vals = DATA.pct.map(function (p, i) { return shown(i, s.mode); });
      const order = vals.map(function (val, i) { return i; }).sort(function (a, b) { return vals[a] - vals[b] || a - b; });
      const levels = [], placed = [];
      order.forEach(function (i) {
        let level = 0;
        while (placed.some(function (j) { return levels[j] === level && Math.abs(x(vals[j]) - x(vals[i])) < 28; })) level++;
        levels[i] = level;
        placed.push(i);
      });
      return { lo: v[0], hi: v[1], threshold: s.threshold, vals: vals, levels: levels };
    }
    function mix(a, b, t) {
      return { lo: lerp(a.lo, b.lo, t), hi: lerp(a.hi, b.hi, t), threshold: lerp(a.threshold, b.threshold, t),
               vals: a.vals.map(function (v, i) { return lerp(v, b.vals[i], t); }),
               levels: a.levels.map(function (l, i) { return lerp(l, b.levels[i], t); }) };
    }

    // Draw one frame. f is what's in motion; the flags, rings and colours are
    // always the state's own.
    function paint(f) {
      const x = function (val) { return LEFT + (val - f.lo) / (f.hi - f.lo) * (RIGHT - LEFT); };
      const span = f.hi - f.lo;
      // Bins: every value in [c - 0.05, c + 0.05) displays as c.
      while (binLayer.firstChild) binLayer.removeChild(binLayer.firstChild);
      while (tickLayer.firstChild) tickLayer.removeChild(tickLayer.firstChild);
      const every = span > 0.8 ? 5 : 1;
      for (let k = Math.floor(10 * f.lo) - 1; k <= Math.ceil(10 * f.hi) + 1; k++) {
        const c = k / 10, a = x(c - 0.05), b = x(c + 0.05);
        binLayer.appendChild(svg("rect", { x: a, width: b - a, y: 22, height: AXIS - 22,
                                           class: k % 2 ? "bx-bin" : "bx-bin bx-alt" }));
        tickLayer.appendChild(svg("line", { x1: x(c), x2: x(c), y1: AXIS, y2: AXIS + 5, class: "bx-tick" }));
        // Label every bin's centre close up, every half point zoomed out, and
        // none too near an edge to fit.
        if (k % every === 0 && x(c) > LEFT + 12 && x(c) < RIGHT - 12) {
          tickLayer.appendChild(svg("text", { x: x(c), y: AXIS + 18, "text-anchor": "middle", class: "bx-ticktext" }, fixed(c, 1)));
        }
      }
      const tx = x(f.threshold);
      set(zone, { x: tx, width: Math.max(0, RIGHT + R + 4 - tx) });
      set(line, { x1: tx, x2: tx });
      set(lineText, { x: Math.max(LEFT + 30, Math.min(RIGHT - 30, tx)) });
      lineText.textContent = "flag if rate " + state.op + " " + num(state.threshold);
      set(endpoint, { cx: tx });
      endpoint.classList.toggle("bx-closed", state.op === ">=");
      const f2 = flags(state.threshold, state.mode, state.op), right = flags(state.threshold, "raw", ">");
      let left = 0, rightOff = 0;
      dots.forEach(function (d, i) {
        const cx = x(f.vals[i]), cy = AXIS - 16 - f.levels[i] * LEVEL;
        if (cx < LEFT - R) left++;
        if (cx > RIGHT + R) rightOff++;
        d.g.setAttribute("transform", "translate(" + cx + "," + cy + ")");
        set(d.text, { x: 0, y: -R - 4 });
        d.g.classList.toggle("bx-flagged", f2[i]);
        d.g.classList.toggle("bx-wrong", f2[i] !== right[i]);
        // In round mode a faint ghost stays at the raw rate.
        const rx = x(DATA.pct[i]), moved = Math.abs(f.vals[i] - DATA.pct[i]) > 1e-9;
        set(d.ghost, { cx: rx, cy: AXIS - 16, opacity: moved ? 1 : 0 });
        set(d.trail, { x1: rx, y1: AXIS - 16, x2: cx, y2: cy, opacity: moved ? 1 : 0 });
      });
      offLeft.textContent = left ? "← " + left + " more month" + (left > 1 ? "s" : "") : "";
      offRight.textContent = rightOff ? rightOff + " more month" + (rightOff > 1 ? "s" : "") + " →" : "";
    }

    function readout() {
      const t = state.threshold, m = state.mode, op = state.op;
      thresholdButtons.forEach(function (b) { press(b, Number(b.dataset.value) === t); });
      modeButtons.forEach(function (b) { press(b, b.dataset.value === m); });
      opButtons.forEach(function (b) { press(b, b.dataset.value === op); });
      zoomButtons.forEach(function (b) { press(b, b.dataset.value === state.zoom); });
      root.classList.toggle("bx-rounding", m === "round");
      codeBox.textContent = code(t, m, op, name).join("\n") + "\n" + output(t, m, op, name);
      panelHead.textContent = "pytest: " + summary(t, m, op);
      tests(t, m, op).forEach(function (r, i) {
        testItems[i].li.className = r.passed ? "bx-pass" : "bx-fail";
        testItems[i].mark.textContent = r.passed ? "✓" : "✗";
        testItems[i].verdict.textContent = r.passed ? "passed" : "failed";
      });
      const w = wrong(t, m, op);
      hint.textContent = m === "raw"
        ? "Each shaded band is one bin: every rate inside it displays as the band's centre. Round, then compare, to see what the report's numbers would flag."
        : w.flagged.length || w.unflagged.length
          ? "A ringed month has the wrong flag." + (withTests ? " The test that checks only the shape stays green either way." : "")
          : "Every flag is right here. Try the other comparison.";
      status.textContent = live(t, m, op, name);
      chart.setAttribute("aria-label", "The 11 months' decline rates on a number line, with the flag line at " + num(t));
    }

    function change(patch) {
      cancelAnimationFrame(anim);
      Object.assign(state, patch);
      readout();
      const to = target(state);
      if (!screen || reduced()) { screen = to; paint(to); return; }
      const from = screen, t0 = performance.now(), dur = 700;
      function step(now) {
        const t = Math.min(1, (now - t0) / dur);
        screen = mix(from, to, ease(t));
        paint(screen);
        if (t < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    change({});
  }

  function start() { document.querySelectorAll(".boundary-explainer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
