// Descent Explainer, for The Math Behind Linear Regression.
//
// Markup:
//   <div class="descent-explainer" data-scale="raw" data-preset="right"></div>
//   (data-scale "raw" or "std"; data-preset "small", "right" or "large")
//
// An Explainer (STYLE_GUIDE.md, "Explainers"): it draws gradient descent walking down the
// squared-miss total of the lesson's eight weeks. The plane holds the intercept b0 across
// and the slope b1 up, with contours of the total (every (b0, b1) on one ring has the same
// total) and least squares marked. The dot starts at b = (0, 0), and each step moves it by
// learning_rate times the gradient, leaving an arrow. Step, Run 50 steps and Reset drive it;
// a learning-rate slider and three presets (too small, about right, too large) set the step
// size; a toggle switches between raw ad spend, where the bowl is a long narrow valley, and
// standardized ad spend, where it's round. Under the plane is the lesson's code for the
// state on screen and what it prints.
//
// Every step is computed by run(), which repeats the lesson's gradient() in plain
// arithmetic; tests/widgets/descent-explainer.test.js checks each step, the code strip and
// what it prints against NumPy (tests/widgets/descent_reference.py). A run stops at 200
// steps, or at the step whose total first passes a trillion (it has blown up). DATA (the
// weeks and LinearRegression's answer on both scales) is written from the recorded fixture
// by scripts/build_widget_data.py.
(function () {
  const DATA = {"x":[500,800,1000,1200,1500,1800,2000,2300],"y":[4400,5600,4900,5300,6300,5800,7100,7800],"raw":{"intercept":3605.2145823719434,"slope":1.653899400092293},"standardized":{"intercept":5900.0,"slope":962.3843639896091}};
  const STOPS = {
    raw: ["1e-9", "1e-8", "3e-8", "1e-7", "3e-7", "4.4e-7", "5e-7"],
    std: ["0.001", "0.01", "0.03", "0.1", "0.3", "0.9", "1.05"]
  };
  const PRESETS = [
    { key: "small", label: "Too small", index: 1 },
    { key: "right", label: "About right", index: 3 },
    { key: "large", label: "Too large", index: 6 }
  ];
  const NOTES = {
    std: {
      small: "Each step covers 2% of the distance left. After 50 steps the dot is still well short of the ✕.",
      right: "Each step covers a fifth of the distance left. The bowl is round, so downhill points straight at the ✕, and 50 steps get there.",
      large: "Each step overshoots the bottom by more than it started away, so the dot bounces from side to side, farther each time, until the total passes a trillion."
    },
    raw: {
      small: "The slope moves; the intercept barely does. The dot slides down to the valley floor and then barely moves.",
      right: "The dot drops to the valley floor within a few steps, at a slope of 3.86 and an intercept near $0. Then it crawls: after 200 steps the intercept has moved 2 cents.",
      large: "Across the valley the walls are steep, so this step size overshoots, and each bounce is bigger than the last. Within 18 steps the total passes a trillion."
    }
  };
  const MAX_STEPS = 200, BLOWN_UP = 1e12;
  // The squared-miss totals the contours are drawn at: least squares, plus 0.25 million
  // times a power of 4.
  const LS_TOTAL = (() => {
    const c = [DATA.raw.intercept, DATA.raw.slope];
    let t = 0;
    DATA.x.forEach((x, i) => { t += (DATA.y[i] - (c[0] + c[1] * x)) ** 2; });
    return t;
  })();
  const LEVELS = [0, 1, 2, 3, 4, 5, 6].map((k) => LS_TOTAL + 0.25e6 * Math.pow(4, k));

  // NumPy's sum for these eight values. Its exact order doesn't matter at the precision
  // anything is printed, so this is a plain loop.
  function sum(a) { let s = 0; for (const v of a) s += v; return s; }
  function mean() { return sum(DATA.x) / DATA.x.length; }
  // x.std(): NumPy divides by n.
  function std() { const m = mean(); return Math.sqrt(sum(DATA.x.map((v) => (v - m) ** 2)) / DATA.x.length); }
  // The feature column of X (raw ad spend) or X_std (standardized ad spend).
  const cols = {};
  function col(scale) {
    if (!cols[scale]) {
      const m = mean(), s = std();
      cols[scale] = scale === "raw" ? DATA.x.slice() : DATA.x.map((v) => (v - m) / s);
    }
    return cols[scale];
  }

  // squared_miss_total(b, X) = ((y - X @ b) ** 2).sum()
  function total(b, scale) {
    const z = col(scale);
    return sum(DATA.y.map((y, i) => (y - (b[0] + b[1] * z[i])) ** 2));
  }
  // gradient(b, X) = 2 * X.T @ (X @ b - y) / len(y)
  function gradient(b, scale) {
    const z = col(scale), n = DATA.y.length;
    const r = DATA.y.map((y, i) => (b[0] + b[1] * z[i]) - y);
    return [2 * sum(r) / n, 2 * sum(r.map((v, i) => z[i] * v)) / n];
  }
  // b = b - learning_rate * gradient(b, X)
  function step(b, scale, learningRate) {
    const g = gradient(b, scale);
    return [b[0] - learningRate * g[0], b[1] - learningRate * g[1]];
  }
  // Every step from b = (0, 0), as [b0, b1, total], until 200 steps or a total past a trillion.
  const runs = {};
  function run(scale, lr) {
    const key = scale + ":" + lr;
    if (runs[key]) return runs[key];
    let b = [0, 0];
    const path = [[0, 0, total(b, scale)]];
    for (let k = 1; k <= MAX_STEPS; k++) {
      b = step(b, scale, Number(lr));
      const t = total(b, scale);
      path.push([b[0], b[1], t]);
      if (t > BLOWN_UP) break;
    }
    return (runs[key] = path);
  }
  // A standardized b back on the dollar scale: slope = b1 / x.std(), intercept = b0 - slope * x.mean().
  function toDollars(p, scale) {
    if (scale === "raw") return { intercept: p[0], slope: p[1] };
    const slope = p[1] / std();
    return { intercept: p[0] - slope * mean(), slope: slope };
  }

  // The bowl's shape: the total is least squares plus (b - c)'A(b - c), with A = X'X. Its
  // steepest and shallowest directions are A's eigenvectors.
  function bowl(scale) {
    const z = col(scale), a = DATA.x.length, b = sum(z), d = sum(z.map((v) => v * v));
    const m = (a + d) / 2, q = Math.sqrt(((a - d) / 2) ** 2 + b * b);
    const steep = m + q, shallow = (a * d - b * b) / steep;   // det / steep avoids cancelling
    // The shallow direction: (b, shallow - a), or (shallow - d, b), whichever is longer.
    let u = [b, shallow - a];
    const w = [shallow - d, b];
    if (Math.hypot(w[0], w[1]) > Math.hypot(u[0], u[1])) u = w;
    if (Math.hypot(u[0], u[1]) < 1e-12) u = [1, 0];
    const len = Math.hypot(u[0], u[1]);
    u = [u[0] / len, u[1] / len];
    return { steep: steep, shallow: shallow, shallowDir: u, steepDir: [-u[1], u[0]],
      centre: scale === "raw" ? [DATA.raw.intercept, DATA.raw.slope] : [DATA.standardized.intercept, DATA.standardized.slope] };
  }
  // n points on the contour where the total equals level.
  function contour(scale, level, n) {
    const B = bowl(scale), c = B.centre, extra = level - total(c, scale), pts = [];
    const ra = Math.sqrt(extra / B.shallow), rb = Math.sqrt(extra / B.steep);
    for (let k = 0; k < n; k++) {
      const t = 2 * Math.PI * k / n, ca = Math.cos(t) * ra, sb = Math.sin(t) * rb;
      pts.push([c[0] + ca * B.shallowDir[0] + sb * B.steepDir[0], c[1] + ca * B.shallowDir[1] + sb * B.steepDir[1]]);
    }
    return pts;
  }

  // round(np.float64, n), as NumPy does it: scale, round half to even, unscale.
  function rint(v) {
    const f = Math.floor(v), d = v - f;
    if (d > 0.5) return f + 1;
    if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }
  function npRound(v, n) {
    const f = Math.pow(10, n), r = rint(v * f) / f;
    return r === 0 && (v < 0 || Object.is(v, -0)) ? -0 : r;
  }
  // How Python prints a float: the shortest digits that round-trip, positional from 1e-4
  // up to 1e16, scientific outside it.
  function pyStr(v) {
    if (Object.is(v, -0)) return "-0.0";
    if (v === 0) return "0.0";
    const [mant, e] = v.toExponential().split("e"), exp = Number(e);
    if (exp < -4 || exp >= 16) return mant + "e" + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(2, "0");
    const neg = v < 0, digits = mant.replace("-", "").replace(".", "");
    let out;
    if (exp >= 0) {
      const whole = digits.slice(0, exp + 1).padEnd(exp + 1, "0"), frac = digits.slice(exp + 1);
      out = whole + "." + (frac || "0");
    } else {
      out = "0." + "0".repeat(-exp - 1) + digits;
    }
    return (neg ? "-" : "") + out;
  }
  // round(total) is a Python int: all its digits, exactly.
  function pyInt(v) {
    const r = rint(v);
    return Math.abs(r) < 2 ** 53 ? String(r) : BigInt(r).toString();
  }

  // The code strip for a state, and what it prints.
  function code(scale, lr, steps) {
    const name = scale === "raw" ? "X" : "X_std";
    const lines = ["learning_rate = " + lr, "b = np.zeros(2)"];
    if (steps > 0) lines.push("for step in range(" + steps + "):", "    b = b - learning_rate * gradient(b, " + name + ")");
    lines.push("print('b0:', round(b[0], 2), 'b1:', round(b[1], 4))",
      "print('Squared-miss total:', round(squared_miss_total(b, " + name + ")))");
    return lines;
  }
  function printed(scale, lr, steps) {
    const p = run(scale, lr)[steps];
    return ["b0: " + pyStr(npRound(p[0], 2)) + " b1: " + pyStr(npRound(p[1], 4)), "Squared-miss total: " + pyInt(p[2])];
  }

  // Numbers for reading: thousands separators and a real minus sign.
  function fmt(v, digits) {
    const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: digits });
    return (v < 0 && s.replace(/[0.,]/g, "") !== "" ? "−" : "") + s;
  }
  // The polite live line, with the numbers the code strip prints.
  function live(scale, lr, steps) {
    const path = run(scale, lr), p = path[steps];
    const where = scale === "raw" ? "raw ad spend" : "standardized ad spend";
    const head = "Step " + steps + ", learning rate " + lr + ", " + where + ": ";
    const best = " Least squares: " + fmt(LS_TOTAL, 0) + ".";
    const tot = "Squared-miss total " + Number(pyInt(p[2])).toLocaleString("en-US") + ".";
    if (steps === 0) return head + "b starts at (0, 0). " + tot + best;
    let text = head + "b0 = " + fmt(npRound(p[0], 2), 2) + ", b1 = " + fmt(npRound(p[1], 4), 4) + ". " + tot;
    if (p[2] > BLOWN_UP) return text + " The run has blown up, so it stops here.";
    text += best;
    if (scale === "std") {
      const d = toDollars(p, scale);
      text += " In dollars: weekly sales = " + fmt(Math.round(d.intercept), 0) + " + " + fmt(npRound(d.slope, 2), 2) + " × ad spend.";
    }
    return text;
  }

  // ---- Drawing --------------------------------------------------------------------------

  // The window each scale shows: the same intercepts across, and slopes up in that scale's
  // units. Standardized slopes are in dollars too, so that plane is square and round looks round.
  const VIEW = { raw: { x: [-1000, 11000], y: [-1, 8] }, std: { x: [-1000, 11000], y: [-5000, 7000] } };
  function ticks(lo, hi) {
    const raw = (hi - lo) / 6, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const st = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw);
    const out = [];
    for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) out.push(Math.abs(v) < st / 1e6 ? 0 : v);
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
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reducedMotion = () => typeof window !== "undefined" && window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let count = 0;

  function init(root) {
    let scale = root.dataset.scale === "raw" ? "raw" : "std";
    const start = PRESETS.find((p) => p.key === root.dataset.preset) || PRESETS[1];
    let idx = start.index, steps = 0, shown = [0, 0], anim = null, target = 0;
    const uid = "dx-" + (++count);

    // Controls.
    const tg = h("div", "dx-row");
    const toggles = [["raw", "Raw ad spend"], ["std", "Standardized ad spend"]].map(([s, label]) => {
      const b = h("button", "dx-chip", label); b.type = "button"; b.dataset.scale = s;
      b.addEventListener("click", () => { if (s !== scale) { scale = s; reset(); } });
      tg.appendChild(b); return b;
    });
    root.appendChild(tg);
    const pr = h("div", "dx-row");
    const chips = PRESETS.map((p) => {
      const b = h("button", "dx-chip", p.label); b.type = "button";
      b.addEventListener("click", () => { idx = p.index; reset(); });
      pr.appendChild(b); return b;
    });
    root.appendChild(pr);
    const ctl = h("label", "dx-slider");
    ctl.appendChild(h("span", "dx-slabel", "learning_rate"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: STOPS.raw.length - 1, step: 1, value: idx });
    input.setAttribute("aria-label", "Learning rate");
    const val = h("span", "dx-val");
    ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
    input.addEventListener("input", () => { idx = Number(input.value); reset(); });

    // The plane.
    const L = 56, T = 10, P = 300, Wd = L + P + 12, Hd = T + P + 40;
    const liveEl = h("p", "dx-live"); liveEl.id = uid + "-live"; liveEl.setAttribute("aria-live", "polite");
    const svg = sv("svg", { viewBox: "0 0 " + Wd + " " + Hd, class: "dx-plane", role: "img", "aria-describedby": liveEl.id,
      "aria-label": "The plane of intercept and slope, with contours of the squared-miss total, least squares marked, and the path gradient descent has taken from (0, 0)" });
    const defs = sv("defs");
    const clip = sv("clipPath", { id: uid + "-clip" }); clip.appendChild(sv("rect", { x: L, y: T, width: P, height: P }));
    const marker = sv("marker", { id: uid + "-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 5, markerHeight: 5, orient: "auto-start-reverse" });
    marker.appendChild(sv("path", { d: "M0 1L9 5L0 9z", class: "dx-arrowhead" }));
    defs.appendChild(clip); defs.appendChild(marker); svg.appendChild(defs);
    svg.appendChild(sv("rect", { x: L, y: T, width: P, height: P, class: "dx-frame" }));
    const gTicks = sv("g"); svg.appendChild(gTicks);
    const gIn = sv("g", { "clip-path": "url(#" + uid + "-clip)" }); svg.appendChild(gIn);
    const gOut = sv("g"); svg.appendChild(gOut);
    svg.appendChild(sv("text", { x: L + P / 2, y: T + P + 34, class: "dx-axis-title", "text-anchor": "middle" }, "b0, the intercept ($)"));
    const yTitle = sv("text", { x: 12, y: T + P / 2, class: "dx-axis-title", "text-anchor": "middle", transform: "rotate(-90 12 " + (T + P / 2) + ")" });
    svg.appendChild(yTitle);
    const wrap = h("div", "dx-plane-wrap"); wrap.appendChild(svg); root.appendChild(wrap);

    const btns = h("div", "dx-row");
    const bStep = h("button", "dx-btn", "Step"), bRun = h("button", "dx-btn", "Run 50 steps"), bReset = h("button", "dx-btn", "Reset");
    [bStep, bRun, bReset].forEach((b) => { b.type = "button"; btns.appendChild(b); });
    root.appendChild(btns);
    root.appendChild(liveEl);
    const codeEl = h("pre", "dx-code"); root.appendChild(codeEl);
    const noteEl = h("p", "dx-note"); root.appendChild(noteEl);

    const lr = () => STOPS[scale][idx];
    const path = () => run(scale, lr());
    const last = () => path().length - 1;

    function paint() {
      const V = VIEW[scale], kx = P / (V.x[1] - V.x[0]), ky = P / (V.y[1] - V.y[0]);
      const px = (v) => L + (v - V.x[0]) * kx, py = (v) => T + (V.y[1] - v) * ky;
      gIn.innerHTML = ""; gOut.innerHTML = ""; gTicks.innerHTML = "";
      yTitle.textContent = scale === "raw" ? "b1, the slope ($ per $ of ad spend)" : "b1, the slope ($ per SD of ad spend)";
      ticks(V.x[0], V.x[1]).forEach((t) => {
        gTicks.appendChild(sv("line", { x1: px(t), x2: px(t), y1: T, y2: T + P, class: "dx-grid" }));
        gTicks.appendChild(sv("text", { x: px(t), y: T + P + 14, "text-anchor": "middle", class: "dx-tick" }, tickLabel(t)));
      });
      ticks(V.y[0], V.y[1]).forEach((t) => {
        gTicks.appendChild(sv("line", { x1: L, x2: L + P, y1: py(t), y2: py(t), class: "dx-grid" }));
        gTicks.appendChild(sv("text", { x: L - 4, y: py(t) + 3.5, "text-anchor": "end", class: "dx-tick" }, tickLabel(t)));
      });
      // Contours.
      LEVELS.forEach((level) => {
        const pts = contour(scale, level, 180).map((b) => px(b[0]).toFixed(1) + "," + py(b[1]).toFixed(1)).join(" ");
        gIn.appendChild(sv("polygon", { points: pts, class: "dx-contour" }));
      });
      // Least squares.
      const B = bowl(scale), cx = px(B.centre[0]), cy = py(B.centre[1]);
      gIn.appendChild(sv("path", { d: "M" + (cx - 5) + " " + (cy - 5) + "l10 10m0 -10l-10 10", class: "dx-best" }));
      gIn.appendChild(sv("text", { x: cx + 8, y: cy - 7, class: "dx-label" }, "least squares"));
      // The path so far, an arrow per step, and the step in progress up to the dot.
      const pts = path().slice(0, steps + 1).map((p) => [p[0], p[1]]);
      pts[pts.length - 1] = shown;
      for (let k = 1; k < pts.length; k++) {
        const x1 = px(pts[k - 1][0]), y1 = py(pts[k - 1][1]), x2 = px(pts[k][0]), y2 = py(pts[k][1]);
        const long = Math.hypot(x2 - x1, y2 - y1) > 9 && Math.abs(x2) < 1e5 && Math.abs(y2) < 1e5;
        const seg = { x1: x1, y1: y1, x2: Math.max(-1e5, Math.min(1e5, x2)), y2: Math.max(-1e5, Math.min(1e5, y2)), class: "dx-path" };
        if (long) seg["marker-end"] = "url(#" + uid + "-arrow)";
        gIn.appendChild(sv("line", seg));
      }
      gIn.appendChild(sv("circle", { cx: px(0), cy: py(0), r: 3, class: "dx-start" }));
      gIn.appendChild(sv("text", { x: px(0) + 6, y: py(0) + 13, class: "dx-label" }, "start"));
      const dx = px(shown[0]), dy = py(shown[1]);
      if (dx >= L && dx <= L + P && dy >= T && dy <= T + P) {
        gIn.appendChild(sv("circle", { cx: dx, cy: dy, r: 5, class: "dx-dot" }));
      } else {
        // Off the map: an arrow at the nearest point inside the edge, pointing toward the dot.
        const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        const ax = clampTo(dx, L + 10, L + P - 10), ay = clampTo(dy, T + 10, T + P - 10), ddx = dx - ax, ddy = dy - ay;
        gOut.appendChild(sv("path", { d: "M-9 -5L0 0L-9 5z", class: "dx-dot", transform: "translate(" + ax + " " + ay + ") rotate(" + Math.atan2(ddy, ddx) * 180 / Math.PI + ")" }));
        gOut.appendChild(sv("text", { x: ax + (ddx > 0 ? -12 : 12), y: ay + (ddy > 0 ? -8 : 14), "text-anchor": ddx > 0 ? "end" : "start", class: "dx-label" }, "off the map"));
      }
    }

    function text() {
      val.textContent = lr(); input.value = idx;
      input.setAttribute("aria-valuetext", "Learning rate " + lr());
      toggles.forEach((b) => b.setAttribute("aria-pressed", b.dataset.scale === scale ? "true" : "false"));
      chips.forEach((b, i) => { const on = PRESETS[i].index === idx; b.setAttribute("aria-pressed", on ? "true" : "false"); });
      const end = steps >= last();
      bStep.disabled = end; bRun.disabled = end;
      liveEl.textContent = live(scale, lr(), steps);
      codeEl.innerHTML = "";
      codeEl.appendChild(h("span", "dx-in", code(scale, lr(), steps).join("\n")));
      codeEl.appendChild(document.createTextNode("\n"));
      codeEl.appendChild(h("span", "dx-out", printed(scale, lr(), steps).join("\n")));
      const preset = PRESETS.find((p) => p.index === idx);
      let note = preset ? NOTES[scale][preset.key] : "Pick a learning rate, then Step or Run 50 steps. Each arrow is one step.";
      if (end && path()[steps][2] > BLOWN_UP) note = "Blown up: the total passed a trillion, so the run stops here. Reset, or pick a smaller learning rate.";
      else if (end) note = "That's 200 steps, as far as this Explainer goes. Reset to start again.";
      noteEl.textContent = note;
    }

    function finish() {
      if (anim) cancelAnimationFrame(anim);
      anim = null; steps = target; const p = path()[steps]; shown = [p[0], p[1]];
    }
    function reset() { if (anim) cancelAnimationFrame(anim); anim = null; steps = target = 0; shown = [0, 0]; paint(); text(); }
    // Move to step `to`, one step at a time: 300 ms for one step, 40 ms each in a run.
    function go(to) {
      if (anim) finish();
      to = Math.min(to, last());
      if (to === steps) return;
      target = to;
      if (reducedMotion()) { steps = to; const p = path()[to]; shown = [p[0], p[1]]; paint(); text(); return; }
      const per = to - steps === 1 ? 300 : 40;
      let from = steps, t0 = performance.now();
      steps = from + 1;
      const frame = (now) => {
        const t = Math.min((now - t0) / per, 1), e = per > 40 ? easeIO(t) : t;
        const a = path()[steps - 1], b = path()[steps];
        shown = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
        paint();
        if (t >= 1) {
          if (steps >= target) { anim = null; shown = [b[0], b[1]]; paint(); text(); return; }
          steps += 1; t0 = now;
        }
        anim = requestAnimationFrame(frame);
      };
      anim = requestAnimationFrame(frame);
    }
    bStep.addEventListener("click", () => go((anim ? target : steps) + 1));
    bRun.addEventListener("click", () => go((anim ? target : steps) + 50));
    bReset.addEventListener("click", reset);
    reset();
  }

  function initAll() {
    document.querySelectorAll(".descent-explainer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, STOPS: STOPS, PRESETS: PRESETS, NOTES: NOTES, MAX_STEPS: MAX_STEPS, BLOWN_UP: BLOWN_UP,
      LEVELS: LEVELS, mean: mean, std: std, total: total, gradient: gradient, step: step, run: run,
      toDollars: toDollars, bowl: bowl, contour: contour, code: code, printed: printed, live: live,
      npRound: npRound, pyStr: pyStr, pyInt: pyInt };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
