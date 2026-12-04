// Default curve, for the Logistic Regression lesson.
//
// Markup:
//   <div class="default-curve" data-mode="odds"></div>
//   <div class="default-curve" data-mode="student"></div>
//
// Both modes use the models the lesson fits to data/Default.csv (training rows from
// train_test_split(test_size=0.2, random_state=42)), with their coefficients copied in.
//
// odds mode: the balance-only model. The learner slides a balance or picks a preset and
// sees the point on the S-curve, the three steps from score to odds to probability,
// what an extra $100 does to the odds and to the probability, and the lesson's
// predict_proba() and predict() lines with what Python prints.
//
// student mode: the balance-and-student model. Both curves are drawn; the learner picks
// a student or a non-student and a balance, and sees both chances at that balance, plus
// the code and its output for the picked customer.
//
// probability(), printed() and the model constants are exported and tested against
// scikit-learn in tests/widgets/default-curve.test.js.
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
    return (v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : v.toFixed(0)) + "%";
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
    const mode = root.dataset.mode === "student" ? "student" : "odds";
    const model = mode === "student" ? "both" : "balance";
    const state = { balance: mode === "student" ? 1500 : 1000, student: false };

    const bar = h("div", "dc-presets"); root.appendChild(bar);
    let toggle = null;
    if (mode === "student") {
      toggle = h("div", "dc-toggle");
      [["Non-student", false], ["Student", true]].forEach(([label, val]) => {
        const b = h("button", "dc-chip dc-who", label); b.type = "button"; b.dataset.val = val ? "1" : "0";
        b.addEventListener("click", () => { state.student = val; render(); });
        toggle.appendChild(b);
      });
      root.appendChild(toggle);
    }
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
      if (mode === "student") {
        [false, true].forEach((who) => {
          svg.appendChild(s("path", { d: curvePath(model, who), class: "dc-curve " + (who ? "dc-stu" : "dc-non") + (who === st ? " on" : "") }));
        });
        const lab1 = s("text", { x: xs(1250), y: ys(0.55), class: "dc-label dc-non-text" }); lab1.textContent = "Non-student";
        const lab2 = s("text", { x: xs(2160), y: ys(0.32), class: "dc-label dc-stu-text" }); lab2.textContent = "Student";
        svg.appendChild(lab1); svg.appendChild(lab2);
        const other = probability(model, b, !st);
        svg.appendChild(s("circle", { cx: xs(b), cy: ys(other), r: 4, class: "dc-dot dc-dot-other" }));
      } else {
        svg.appendChild(s("path", { d: curvePath(model, false), class: "dc-curve dc-non on" }));
      }
      svg.appendChild(s("line", { x1: xs(b), y1: ys(0), x2: xs(b), y2: ys(p), class: "dc-guide" }));
      svg.appendChild(s("circle", { cx: xs(b), cy: ys(p), r: 6, class: "dc-dot" }));
      svg.setAttribute("aria-label", "Chance of default against balance. At " + money(b) + ", the chance is " + pct(p) + ".");

      input.value = b;
      val.textContent = money(b);
      bar.querySelectorAll("button").forEach((c) => c.classList.toggle("on", Number(c.dataset.balance) === b));
      if (toggle) toggle.querySelectorAll("button").forEach((c) => c.classList.toggle("on", (c.dataset.val === "1") === st));

      steps.innerHTML = "";
      const m = MODELS[model];
      const z = score(model, b, st);
      const odds = Math.exp(z);
      if (mode === "odds") {
        stepRow("Score", fmt(m.intercept, 3) + " + " + m.balance.toFixed(5) + " × " + b.toLocaleString("en-US") + " = " + fmt(z, 2));
        stepRow("Odds", "e to the " + fmt(z, 2) + " = " + (odds < 0.01 ? String(Number(odds.toPrecision(2))) : odds.toFixed(3)) +
          (odds < 1 ? " (about 1 to " + (1 / odds).toFixed(odds < 0.1 ? 0 : 1) + ")" : " (about " + odds.toFixed(1) + " to 1)"));
        stepRow("Probability", "odds ÷ (1 + odds) = " + p.toFixed(3) + ", or " + pct(p));
        const p2 = probability(model, b + 100, st);
        stepRow("Add $100", "odds × " + Math.exp(m.balance * 100).toFixed(2) + ", so the chance goes from " + pct(p) + " to " + pct(p2));
      } else {
        stepRow("Non-student", pct(probability(model, b, false)) + " chance of default at " + money(b));
        stepRow("Student", pct(probability(model, b, true)) + " chance of default at " + money(b));
        stepRow("Odds", "a student's odds are " + Math.exp(m.student).toFixed(2) + " times a non-student's, at any balance");
      }

      code.innerHTML = "";
      code.appendChild(h("span", "dc-in", codeLines(model, b, st).join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "dc-out", printed(model, b, st).join("\n")));

      if (mode === "odds") {
        note.textContent = p < 0.05 ? "On the flat part of the S: the odds grow by 76% per $100, but from almost nothing."
          : p > 0.95 ? "On the top of the S: nearly certain to default, so another $100 can't add much."
          : p > 0.5 ? "Above 50%, so .predict() answers 1."
          : "The steep part of the S: each $100 here moves the chance a lot.";
      } else {
        note.textContent = "Same balance, different groups: the student's chance is lower at every balance.";
      }
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".default-curve").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MODELS: MODELS, PRESETS: PRESETS, score: score, probability: probability, printed: printed, codeLines: codeLines };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
