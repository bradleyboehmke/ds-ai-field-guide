// Default curve, for the Logistic Regression lesson.
//
// Markup:
//   <div class="default-curve" data-mode="odds"></div>
//   <div class="default-curve" data-mode="student" data-view="groups"></div>
//   <div class="default-curve" data-mode="student" data-view="balance" data-balance="1500"></div>
//
// Both modes use the models the lesson fits to data/Default.csv (training rows from
// train_test_split(test_size=0.2, random_state=42)), with their coefficients copied in.
//
// odds mode: the balance-only model. The learner slides a balance or picks a preset and
// sees the point on the S-curve, the three steps from score to odds to probability,
// what an extra $100 does to the odds and to the probability, and the lesson's
// predict_proba() and predict() lines with what Python prints.
//
// student mode, an Explainer for the student sign flip: students default more as a
// group (4.3% against 2.9%) but less at every balance. Two panels share a balance axis.
// The top one draws both_model's two curves. The bottom one draws each group's balances
// in $250 bins, students above a baseline and non-students below, each bar's height its
// share of the group, with the defaulters solid: so a group's solid area adds up to its
// default rate. A marker shows each group's mean balance, and a cursor marks one balance.
// Two views: "As groups" (data-view="groups", the default) brings the bars forward and
// shows the groupby line; "At the same balance" (data-view="balance") brings the curves
// forward and shows predict_proba for a non-student and a student at the cursor. The
// learner drags the cursor (or Tabs to its handle and uses the arrows), picks a balance
// chip or slides the slider, and picks which group to follow.
//
// The bins and the groupby output are the DATA line, written by
// scripts/build_widget_data.py default-curve from classification.expected.json. The
// cursor's chances come from probability(), and the printed arrays from samePrinted().
// Those, the model constants and the bars' equation are exported and tested against
// scikit-learn and pandas in tests/widgets/default-curve.test.js.
(function () {
  const MODELS = {
    balance: { intercept: -10.917009460607732, balance: 0.0056478284671370995, student: 0 },
    both: { intercept: -11.01681353747799, balance: 0.005872983792690572, student: -0.6349965597168342 }
  };
  const PRESETS = {
    odds: [1000, 1100, 1900, 2000, 2500],
    student: [1000, 1500, 2000, 2500]
  };
  const MAX_BALANCE = 3000;
  const DATA = {"groups":{"printed":["         defaulted  balance","student                    ","No           0.029  771.770","Yes          0.043  987.818"],"edges":[0,250,500,750,1000,1250,1500,1750,2000,2250,2500,2750,3000],"No":{"size":7056,"defaulted":206,"counts":[1066,1074,1336,1373,1056,664,331,113,38,5,0,0],"defaults":[0,0,2,4,15,35,56,58,32,4,0,0],"mean":771.77},"Yes":{"size":2944,"defaulted":127,"counts":[195,278,459,587,577,424,225,136,46,14,3,0],"defaults":[0,0,0,0,5,14,25,38,31,11,3,0],"mean":987.818}}};

  function score(model, balance, student) {
    const m = MODELS[model];
    return m.intercept + m.balance * balance + m.student * (student ? 1 : 0);
  }
  function probability(model, balance, student) {
    return 1 / (1 + Math.exp(-score(model, balance, student)));
  }

  // How numpy prints a one-element float array rounded to 3 places: [0.08], [0.], [1.].
  function npArray3(v) {
    const r = Math.round(v * 1000) / 1000;
    let s = String(r);
    if (!s.includes(".")) s += ".";
    return "[" + s + "]";
  }
  function printed(model, balance, student) {
    const p = probability(model, balance, student);
    return [npArray3(p), "[" + (score(model, balance, student) > 0 ? 1 : 0) + "]"];
  }

  // np.round(v, 3) as a whole number of thousandths: v * 1000 to the nearest integer,
  // half to even, as NumPy rounds.
  function thousandths(v) {
    const r = v * 1000, f = Math.floor(r), d = r - f;
    return d > 0.5 || (d === 0.5 && f % 2 !== 0) ? f + 1 : f;
  }
  // How NumPy prints a float array already rounded to 3 places: each value's shortest
  // form ("0.", "0.01", "0.524"), with the decimals padded on the right to a common
  // width, so [0.01  0.006] and [0.001 0.   ].
  function npRow3(values) {
    const parts = values.map((v) => {
      const k = thousandths(v), whole = Math.floor(k / 1000);
      const frac = String(k % 1000).padStart(3, "0").replace(/0+$/, "");
      return [String(whole), frac];
    });
    const wi = Math.max(...parts.map((q) => q[0].length)), wf = Math.max(...parts.map((q) => q[1].length));
    return "[" + parts.map((q) => q[0].padStart(wi) + "." + q[1].padEnd(wf)).join(" ") + "]";
  }
  // The student mode's "At the same balance" code, and what it prints.
  function sameLines(balance) {
    return [
      "same_balance = pd.DataFrame({'balance': [" + balance + ", " + balance + "], 'student_yes': [0, 1]})",
      "print(both_model.predict_proba(same_balance)[:, 1].round(3))"
    ];
  }
  function samePrinted(balance) {
    return [npRow3([probability("both", balance, false), probability("both", balance, true)])];
  }
  const GROUPS_CODE = ["print(default_data.groupby('student')[['defaulted', 'balance']].mean().round(3))"];

  // k of n as a percent to one place, rounded half to even with whole numbers only.
  function percent1(k, n) {
    const q = Math.floor((1000 * k) / n), r = 1000 * k - q * n;
    const t = 2 * r > n || (2 * r === n && q % 2 !== 0) ? q + 1 : q;
    return Math.floor(t / 10) + "." + (t % 10) + "%";
  }
  // Which $250 bin a balance falls in (right=False, as pd.cut is called), or -1.
  function binOf(balance) {
    const e = DATA.groups.edges;
    for (let i = 0; i < e.length - 1; i++) if (balance >= e[i] && balance < e[i + 1]) return i;
    return -1;
  }
  // The bars of one group: each bin's share of the group, and the defaulters' share.
  // The defaulters' shares add up to the group's default rate.
  function bars(group) {
    const g = DATA.groups[group];
    return g.counts.map((n, i) => ({ share: n / g.size, solid: g.defaults[i] / g.size, n: n, d: g.defaults[i] }));
  }

  // The share of a group owing at least `from` (a bin edge), as a percent to one place.
  function shareFrom(from, group) {
    const g = DATA.groups[group], i0 = DATA.groups.edges.indexOf(from);
    return percent1(g.counts.slice(i0).reduce((a, n) => a + n, 0), g.size);
  }

  function codeLines(model, balance, student) {
    const name = model === "both" ? "both_model" : "balance_model";
    const row = model === "both"
      ? "{'balance': [" + balance + "], 'student_yes': [" + (student ? 1 : 0) + "]}"
      : "{'balance': [" + balance + "]}";
    return [
      "customer = pd.DataFrame(" + row + ")",
      "print(" + name + ".predict_proba(customer)[:, 1].round(3))",
      "print(" + name + ".predict(customer))"
    ];
  }

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const SVGNS = "http://www.w3.org/2000/svg";
  function s(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  const money = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const pct = (p) => {
    const v = p * 100;
    return (v < 1 ? v.toFixed(2) : v < 10 || v > 99 ? v.toFixed(1) : v.toFixed(0)) + "%";
  };
  const fmt = (v, d) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);

  // Plot area for the curve.
  const W = 560, H = 220, L = 44, R = 26, T = 12, B = 34;
  const xs = (b) => L + (b / MAX_BALANCE) * (W - L - R);
  const ys = (p) => T + (1 - p) * (H - T - B);

  function curvePath(model, student) {
    let d = "";
    for (let b = 0; b <= MAX_BALANCE; b += 25) {
      d += (b === 0 ? "M" : "L") + xs(b).toFixed(1) + " " + ys(probability(model, b, student)).toFixed(1);
    }
    return d;
  }

  function drawAxes(svg) {
    svg.appendChild(s("line", { x1: L, y1: ys(0), x2: W - R, y2: ys(0), class: "dc-axis" }));
    svg.appendChild(s("line", { x1: L, y1: ys(0), x2: L, y2: ys(1), class: "dc-axis" }));
    [0, 0.5, 1].forEach((p) => {
      const t = s("text", { x: L - 6, y: ys(p) + 4, "text-anchor": "end", class: "dc-tick" });
      t.textContent = String(p);
      svg.appendChild(t);
      if (p === 0.5) svg.appendChild(s("line", { x1: L, y1: ys(p), x2: W - R, y2: ys(p), class: "dc-half" }));
    });
    [0, 1000, 2000, 3000].forEach((b) => {
      const t = s("text", { x: xs(b), y: H - B + 18, "text-anchor": "middle", class: "dc-tick" });
      t.textContent = money(b);
      svg.appendChild(t);
    });
  }

  function init(root) {
    const mode = "odds", model = "balance";
    const state = { balance: 1000, student: false };

    const bar = h("div", "dc-presets"); root.appendChild(bar);
    const svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "dc-plot", role: "img" });
    root.appendChild(svg);
    const ctl = h("label", "dc-slider");
    ctl.appendChild(h("span", "dc-slabel", "Balance"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: MAX_BALANCE, step: 50 });
    const val = h("span", "dc-val");
    ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
    const steps = h("div", "dc-steps"); root.appendChild(steps);
    const code = h("pre", "dc-code"); root.appendChild(code);
    const note = h("p", "dc-note"); root.appendChild(note);

    PRESETS[mode].forEach((b) => {
      const c = h("button", "dc-chip", money(b)); c.type = "button"; c.dataset.balance = b;
      c.addEventListener("click", () => { state.balance = b; render(); });
      bar.appendChild(c);
    });
    input.addEventListener("input", () => { state.balance = Number(input.value); render(); });

    function stepRow(label, text) {
      const row = h("div", "dc-step");
      row.appendChild(h("span", "dc-step-label", label));
      row.appendChild(h("span", "dc-step-text", text));
      steps.appendChild(row);
    }

    function render() {
      const b = state.balance, st = state.student;
      const p = probability(model, b, st);
      svg.innerHTML = "";
      drawAxes(svg);
      svg.appendChild(s("path", { d: curvePath(model, false), class: "dc-curve dc-non on" }));
      svg.appendChild(s("line", { x1: xs(b), y1: ys(0), x2: xs(b), y2: ys(p), class: "dc-guide" }));
      svg.appendChild(s("circle", { cx: xs(b), cy: ys(p), r: 6, class: "dc-dot" }));
      svg.setAttribute("aria-label", "Chance of default against balance. At " + money(b) + ", the chance is " + pct(p) + ".");

      input.value = b;
      val.textContent = money(b);
      bar.querySelectorAll("button").forEach((c) => {
        const on = Number(c.dataset.balance) === b;
        c.classList.toggle("on", on); c.setAttribute("aria-pressed", on);
      });

      steps.innerHTML = "";
      const m = MODELS[model];
      const z = score(model, b, st);
      const odds = Math.exp(z);
      {
        stepRow("Score", fmt(m.intercept, 3) + " + " + m.balance.toFixed(5) + " × " + b.toLocaleString("en-US") + " = " + fmt(z, 2));
        stepRow("Odds", "e to the " + fmt(z, 2) + " = " + (odds < 0.01 ? String(Number(odds.toPrecision(2))) : odds.toFixed(3)) +
          (odds < 1 ? " (about 1 to " + (1 / odds).toFixed(odds < 0.1 ? 0 : 1) + ")" : " (about " + odds.toFixed(1) + " to 1)"));
        stepRow("Probability", "odds ÷ (1 + odds) = " + p.toFixed(3) + ", or " + pct(p));
        const p2 = probability(model, b + 100, st);
        stepRow("Add $100", "odds × " + Math.exp(m.balance * 100).toFixed(2) + ", so the chance goes from " + pct(p) + " to " + pct(p2));
      }

      code.innerHTML = "";
      code.appendChild(h("span", "dc-in", codeLines(model, b, st).join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "dc-out", printed(model, b, st).join("\n")));

      note.textContent = p < 0.05 ? "On the flat part of the S: the odds grow by 76% per $100, but from almost nothing."
        : p > 0.95 ? "On the top of the S: nearly certain to default, so another $100 can't add much."
        : p > 0.5 ? "Above 50%, so .predict() answers 1."
        : "The steep part of the S: each $100 here moves the chance a lot.";
    }
    render();
  }

  // ---- student mode: the Explainer ----

  // Layout: the curves on top, the balance axis, then the bins, students above the
  // baseline and non-students below it, then the cursor's handle.
  const SW = 560, SH = 352, CT = 14, CB = 160, AXL = 178, BASE = 266, BAR = 64, HANDLE = 340;
  const yc = (p) => CT + (1 - p) * (CB - CT);
  const SHARE_TOP = 0.2; // the tallest bar is just under a fifth of its group
  const yb = (share, up) => BASE + (up ? -1 : 1) * (share / SHARE_TOP) * BAR;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NAMES = { Yes: ["Students", "student", "dc-stu"], No: ["Non-students", "non-student", "dc-non"] };
  let ids = 0;

  function sameCurvePath(student) {
    let d = "";
    for (let b = 0; b <= MAX_BALANCE; b += 25) {
      d += (b === 0 ? "M" : "L") + xs(b).toFixed(1) + " " + yc(probability("both", b, student)).toFixed(1);
    }
    return d;
  }
  function svgText(attrs, text) { const t = s("text", attrs); t.textContent = text; return t; }

  function initStudent(root) {
    const id = ++ids;
    const view0 = root.dataset.view === "balance" ? "balance" : "groups";
    const b0 = Math.max(0, Math.min(MAX_BALANCE, Math.round(Number(root.dataset.balance || 1500) / 50) * 50));
    const state = { view: view0, balance: b0, student: true };
    let shown = b0, anim = 0, dragging = false;
    root.classList.add("dc-explainer");

    // Controls: the view, the group to follow, and the balance chips.
    const views = h("div", "dc-toggle"); root.appendChild(views);
    [["groups", "As groups"], ["balance", "At the same balance"]].forEach(([key, label]) => {
      const b = h("button", "dc-chip dc-view", label); b.type = "button"; b.dataset.view = key;
      b.addEventListener("click", () => { state.view = key; update(true); });
      views.appendChild(b);
    });
    const who = h("div", "dc-toggle"); root.appendChild(who);
    [["Non-student", false], ["Student", true]].forEach(([label, val]) => {
      const b = h("button", "dc-chip dc-who", label); b.type = "button"; b.dataset.val = val ? "1" : "0";
      b.addEventListener("click", () => { state.student = val; update(true); });
      who.appendChild(b);
    });
    const bar = h("div", "dc-presets"); root.appendChild(bar);
    PRESETS.student.forEach((b) => {
      const c = h("button", "dc-chip", money(b)); c.type = "button"; c.dataset.balance = b;
      c.addEventListener("click", () => moveTo(b, true));
      bar.appendChild(c);
    });
    const reset = h("button", "dc-chip", "reset"); reset.type = "button";
    reset.addEventListener("click", () => { state.view = view0; state.student = true; moveTo(b0, true, view0); });
    bar.appendChild(reset);

    const svg = s("svg", { viewBox: "0 0 " + SW + " " + SH, class: "dc-plot dc-two", role: "group",
      "aria-label": "Two panels on one balance axis. Top: the model's chance of default for students and non-students. Bottom: each group's balances in $250 bins, students above and non-students below, with the defaulters solid.",
      "aria-describedby": "dc-live-" + id });
    root.appendChild(svg);

    // Drawn once: axes, curves, bars, mean markers, labels.
    const still = s("g", { "aria-hidden": "true" }); svg.appendChild(still);
    still.appendChild(s("line", { x1: L, y1: CB, x2: SW - R, y2: CB, class: "dc-axis" }));
    still.appendChild(s("line", { x1: L, y1: CB, x2: L, y2: CT, class: "dc-axis" }));
    [0, 0.5, 1].forEach((p) => still.appendChild(svgText({ x: L - 6, y: yc(p) + 4, "text-anchor": "end", class: "dc-tick" }, String(p))));
    still.appendChild(s("line", { x1: L, y1: yc(0.5), x2: SW - R, y2: yc(0.5), class: "dc-half" }));
    [0, 500, 1000, 1500, 2000, 2500, 3000].forEach((b) => {
      still.appendChild(svgText({ x: xs(b), y: AXL, "text-anchor": "middle", class: "dc-tick" + (b % 1000 ? " dc-minor" : "") }, money(b)));
    });
    still.appendChild(svgText({ x: L + 4, y: CT + 10, class: "dc-tick" }, "model's chance of default"));
    const curves = s("g", { class: "dc-curves" }); still.appendChild(curves);
    [false, true].forEach((st) => curves.appendChild(s("path", { d: sameCurvePath(st), class: "dc-curve " + (st ? "dc-stu" : "dc-non"), "data-who": st ? "Yes" : "No" })));
    curves.appendChild(svgText({ x: xs(1180), y: yc(0.62), class: "dc-label dc-non-text" }, "Non-student"));
    curves.appendChild(svgText({ x: xs(2080), y: yc(0.3), class: "dc-label dc-stu-text" }, "Student"));

    const binBox = s("rect", { class: "dc-binbox", y: BASE - BAR - 4, height: 2 * BAR + 8, width: xs(250) - xs(0) }); still.appendChild(binBox);
    const bins = s("g", { class: "dc-bins" }); still.appendChild(bins);
    ["Yes", "No"].forEach((g) => {
      const up = g === "Yes", grp = s("g", { class: "dc-bars " + NAMES[g][2], "data-who": g }); bins.appendChild(grp);
      const e = DATA.groups.edges;
      bars(g).forEach((r, i) => {
        if (!r.n) return;
        const x = xs(e[i]) + 1, w = xs(e[i + 1]) - xs(e[i]) - 2;
        const y0 = yb(r.share, up), y1 = yb(r.solid, up);
        grp.appendChild(s("rect", { x: x, width: w, y: Math.min(y0, BASE), height: Math.abs(y0 - BASE), class: "dc-bar-all" }));
        if (r.d) grp.appendChild(s("rect", { x: x, width: w, y: Math.min(y1, BASE), height: Math.max(0.8, Math.abs(y1 - BASE)), class: "dc-bar-solid" }));
      });
      const G = DATA.groups[g];
      const mx = xs(G.mean);
      grp.appendChild(s("line", { x1: mx, x2: mx, y1: BASE, y2: yb(SHARE_TOP, up), class: "dc-mean" }));
      grp.appendChild(svgText({ x: mx + 4, y: up ? BASE - BAR + 2 : BASE + BAR + 2, class: "dc-mean-text" }, "mean " + money(G.mean)));
      const lx = SW - R, ly = up ? BASE - BAR + 8 : BASE + 22;
      grp.appendChild(svgText({ x: lx, y: ly, "text-anchor": "end", class: "dc-label " + NAMES[g][2] + "-text" }, NAMES[g][0]));
      grp.appendChild(svgText({ x: lx, y: ly + 15, "text-anchor": "end", class: "dc-rate" }, "solid: " + percent1(G.defaulted, G.size) + " defaulted"));
    });
    still.appendChild(s("line", { x1: L, y1: BASE, x2: SW - R, y2: BASE, class: "dc-axis" }));

    // The cursor: a line through both panels, a dot on each curve, a handle below.
    const cursor = s("g", { class: "dc-cursor" }); svg.appendChild(cursor);
    const cLine = s("line", { y1: CT, y2: HANDLE, class: "dc-guide", "aria-hidden": "true" });
    const cHit = s("rect", { y: CT, height: HANDLE - CT + 10, width: 24, class: "dc-hit", "aria-hidden": "true" });
    const dotNon = s("circle", { r: 5, class: "dc-cdot dc-cdot-non", "aria-hidden": "true" });
    const dotStu = s("circle", { r: 5, class: "dc-cdot dc-cdot-stu", "aria-hidden": "true" });
    const handle = s("g", { class: "dc-handle", tabindex: "0", role: "img", "aria-roledescription": "movable cursor", "aria-describedby": "dc-hint-" + id });
    handle.appendChild(s("path", { d: "M0 -8 L8 2 L8 10 L-8 10 L-8 2 Z", class: "dc-handle-shape" }));
    [cLine, cHit, dotNon, dotStu, handle].forEach((e) => cursor.appendChild(e));

    const ctl = h("label", "dc-slider");
    ctl.appendChild(h("span", "dc-slabel", "Balance"));
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 0, max: MAX_BALANCE, step: 50 });
    const val = h("span", "dc-val");
    ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
    input.addEventListener("input", () => moveTo(Number(input.value), false));

    const steps = h("div", "dc-steps"); root.appendChild(steps);
    const code = h("pre", "dc-code"); root.appendChild(code);
    const note = h("p", "dc-note"); root.appendChild(note);
    const hint = h("p", "dc-hint", "Drag the orange cursor, click a balance, or Tab to the cursor's handle and use the left and right arrows: $50 a press, $250 with Shift.");
    hint.id = "dc-hint-" + id; root.appendChild(hint);
    const live = h("p", "dc-live"); live.id = "dc-live-" + id; live.setAttribute("aria-live", "polite"); root.appendChild(live);

    function placeCursor(b) {
      const x = xs(b);
      cLine.setAttribute("x1", x); cLine.setAttribute("x2", x);
      cHit.setAttribute("x", x - 12);
      dotNon.setAttribute("cx", x); dotNon.setAttribute("cy", yc(probability("both", b, false)));
      dotStu.setAttribute("cx", x); dotStu.setAttribute("cy", yc(probability("both", b, true)));
      handle.setAttribute("transform", "translate(" + x + " " + HANDLE + ")");
      const i = binOf(b), e = DATA.groups.edges;
      if (i < 0) binBox.setAttribute("visibility", "hidden");
      else { binBox.removeAttribute("visibility"); binBox.setAttribute("x", xs(e[i])); }
    }

    function binText(b) {
      const i = binOf(b), e = DATA.groups.edges;
      if (i < 0) return "No customer has a balance of $3,000.";
      const part = (g) => {
        const G = DATA.groups[g], n = G.counts[i], d = G.defaults[i];
        return NAMES[g][0].toLowerCase() + " " + (n ? d + " of " + n.toLocaleString("en-US") + " (" + percent1(d, n) + ")" : "none");
      };
      const order = state.student ? ["Yes", "No"] : ["No", "Yes"];
      return "Defaulted in the data, " + money(e[i]) + " to " + money(e[i + 1] - 1) + ": " + order.map(part).join(", ") + ".";
    }

    function liveText() {
      const b = state.balance;
      const pn = probability("both", b, false), ps = probability("both", b, true);
      if (state.view === "groups") {
        const order = state.student ? ["Yes", "No"] : ["No", "Yes"];
        return "As groups: " + order.map((g) => {
          const G = DATA.groups[g];
          return NAMES[g][0].toLowerCase() + " " + percent1(G.defaulted, G.size) + " defaulted, mean balance " + money(G.mean);
        }).join("; ") + ".";
      }
      const first = state.student ? "student " + pct(ps) + ", non-student " + pct(pn) : "non-student " + pct(pn) + ", student " + pct(ps);
      return "At the same " + money(b) + " balance, the model gives a " + first + ". " + binText(b);
    }

    function stepRow(label, text) {
      const row = h("div", "dc-step");
      row.appendChild(h("span", "dc-step-label", label));
      row.appendChild(h("span", "dc-step-text", text));
      steps.appendChild(row);
    }

    // Everything but the cursor's position, which moveTo() eases.
    function update(announce) {
      const b = state.balance, st = state.student;
      root.classList.toggle("dc-view-groups", state.view === "groups");
      root.classList.toggle("dc-view-balance", state.view === "balance");
      root.classList.toggle("dc-pick-stu", st);
      root.classList.toggle("dc-pick-non", !st);
      views.querySelectorAll("button").forEach((c) => { const on = c.dataset.view === state.view; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
      who.querySelectorAll("button").forEach((c) => { const on = (c.dataset.val === "1") === st; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
      bar.querySelectorAll("button[data-balance]").forEach((c) => { const on = state.view === "balance" && Number(c.dataset.balance) === b; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
      input.value = b; val.textContent = money(b);
      handle.setAttribute("aria-label", "Balance cursor at " + money(b));

      steps.innerHTML = "";
      const order = st ? ["Yes", "No"] : ["No", "Yes"];
      if (state.view === "groups") {
        order.forEach((g) => {
          const G = DATA.groups[g];
          stepRow(NAMES[g][0], percent1(G.defaulted, G.size) + " defaulted (" + G.defaulted + " of " + G.size.toLocaleString("en-US") + "), mean balance " + money(G.mean));
        });
      } else {
        order.forEach((g) => stepRow(NAMES[g][0], pct(probability("both", b, g === "Yes")) + " chance of default at " + money(b)));
        stepRow("Odds", "a student's odds are " + Math.exp(MODELS.both.student).toFixed(2) + " times a non-student's, at any balance");
        stepRow("Data", binText(b).replace(/^Defaulted in the data, /, "defaulted, "));
      }

      code.innerHTML = "";
      const lines = state.view === "groups" ? [GROUPS_CODE, DATA.groups.printed] : [sameLines(b), samePrinted(b)];
      code.appendChild(h("span", "dc-in", lines[0].join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "dc-out", lines[1].join("\n")));

      note.textContent = state.view === "groups"
        ? "Students' bars reach further right: " + shareFrom(1500, "Yes") + " of students owe $1,500 or more, against " + shareFrom(1500, "No") +
          " of non-students. That's where both curves climb, and where their extra defaults come from."
        : "Same balance, different groups: the student's chance is lower at every balance. The data agrees, bin by bin from $1,000 to $2,500.";
      if (announce) live.textContent = liveText();
    }

    // Move the cursor to a balance, easing over 0.7 s unless the reader's hand is the motion.
    function moveTo(b, eased, view) {
      b = Math.max(0, Math.min(MAX_BALANCE, Math.round(b / 50) * 50));
      state.balance = b;
      state.view = view || "balance";
      update(true);
      cancelAnimationFrame(anim);
      if (!eased || reduced() || shown === b) { shown = b; placeCursor(b); return; }
      const from = shown, t0 = performance.now();
      function step(now) {
        const t = ease(Math.min(1, (now - t0) / 700));
        shown = from + (b - from) * t;
        placeCursor(shown);
        if (t < 1) anim = requestAnimationFrame(step); else shown = b;
      }
      anim = requestAnimationFrame(step);
    }

    function toBalance(evt) {
      const m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return ((p.matrixTransform(m).x - L) / (SW - L - R)) * MAX_BALANCE;
    }
    // Drag from the cursor or its handle; a click anywhere else moves it there.
    [handle, cHit].forEach((el) => el.addEventListener("pointerdown", (evt) => {
      if (!evt.isPrimary || evt.button !== 0) return;
      evt.preventDefault();
      dragging = true;
      svg.setPointerCapture(evt.pointerId);
      handle.focus({ preventScroll: true });
    }));
    svg.addEventListener("pointermove", (evt) => { if (dragging) moveTo(toBalance(evt), false); });
    const drop = () => { dragging = false; };
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);
    svg.addEventListener("click", (evt) => {
      if (evt.button !== 0 || evt.target.closest(".dc-handle, .dc-hit")) return;
      const b = toBalance(evt);
      if (b >= -25 && b <= MAX_BALANCE + 25) moveTo(b, true);
    });
    handle.addEventListener("keydown", (evt) => {
      const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[evt.key];
      let b = null;
      if (dir) {
        const by = evt.shiftKey ? 250 : 50, v = state.balance;
        b = dir > 0 ? Math.floor(v / by) * by + by : Math.ceil(v / by) * by - by;
      } else if (evt.key === "Home") b = 0;
      else if (evt.key === "End") b = MAX_BALANCE;
      if (b === null) return;
      evt.preventDefault();
      moveTo(b, false);
    });

    update(true);
    placeCursor(b0);
  }

  function initAll() {
    document.querySelectorAll(".default-curve").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      if (root.dataset.mode === "student") initStudent(root);
      else init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MODELS: MODELS, PRESETS: PRESETS, DATA: DATA, score: score, probability: probability, printed: printed,
                       codeLines: codeLines, sameLines: sameLines, samePrinted: samePrinted, npRow3: npRow3,
                       GROUPS_CODE: GROUPS_CODE, percent1: percent1, shareFrom: shareFrom, binOf: binOf, bars: bars };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
