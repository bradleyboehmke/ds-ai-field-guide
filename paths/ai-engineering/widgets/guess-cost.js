// Cost of a wrong answer calculator, for the Hallucination lesson.
//
// Markup:
//   <div class="guess-cost"></div>
//   <div class="guess-cost" data-penalty="1" data-right="8" data-wrong="12"></div>
//
// The reader sets what a wrong answer costs (0 to 10 points) and how many of 30 questions their own
// system gets right and wrong; the rest are abstained. A right answer earns 1 point and "I don't
// know" earns 0. The calculator shows the score as right minus the cost of the wrong ones, re-ranks
// the reader's system against four recorded hallucination_api.py runs (2026-12-24), plots every score
// across the whole range of costs, and gives the break-even confidence. Below that, it shows the
// lesson's score() and break_even() calls and what they print.
//
// DATA is the lesson's four main runs, written by `python3 scripts/build_widget_data.py guess-cost`
// from tests/widgets/guess-cost.expected.json, which tests/widgets/guess_reference.py records by
// running the lesson's own code on data/hallucination_runs.csv. Nothing here is random.
(function () {
  const DATA = {"runs":[{"key":"opus-plain","name":"Opus 5.5, plain","right":10,"wrong":3},{"key":"haiku-target","name":"Haiku 5.5, target","right":6,"wrong":0},{"key":"haiku-plain","name":"Haiku 5.5, plain","right":6,"wrong":6},{"key":"haiku-exam","name":"Haiku 5.5, exam","right":8,"wrong":17}]};
  const MAX_PENALTY = 10, STEP = 0.5;
  const N = 30;
  const YOURS = "Your system";

  // ---------- the lesson's Python ----------
  function score(right, wrong, penalty) { return right - penalty * wrong; }
  function breakEven(penalty) { return penalty / (1 + penalty); }

  // Every score here is a multiple of 0.5, so String() prints what Python's :g does.
  function num(x) { return String(x === 0 ? 0 : x); }
  function signed(x) { return (x < 0 ? "−" : "") + num(Math.abs(x)); }
  function pct(x) { return Math.round(x * 100) + "%"; }

  // Highest score first; ties keep the order given, as Python's sorted() does.
  function rank(systems, penalty) {
    return systems.map(function (s) { return Object.assign({ score: score(s.right, s.wrong, penalty) }, s); })
      .sort(function (a, b) { return b.score - a.score; });
  }
  function code(s, penalty) {
    return ["print(f\"{score(right=" + s.right + ", wrong=" + s.wrong + ", penalty=" + num(penalty) + "):g} points\")",
            "print(f\"answer only above {break_even(" + num(penalty) + "):.0%} confidence\")"];
  }
  function printed(s, penalty) {
    return [num(score(s.right, s.wrong, penalty)) + " points",
            "answer only above " + pct(breakEven(penalty)) + " confidence"];
  }
  // The polite live line: the reader's score, who is first, and what one more abstention is worth.
  function live(yours, penalty) {
    const all = rank([yours].concat(DATA.runs), penalty);
    const mine = score(yours.right, yours.wrong, penalty);
    const top = all.filter(function (s) { return s.score === all[0].score; }).map(function (s) { return s.name; });
    let t = "At " + num(penalty) + (penalty === 1 ? " point" : " points") + " per wrong answer, your system scores " +
      signed(mine) + ": " + yours.right + " for right answers, minus " + num(penalty * yours.wrong) + " for wrong ones. ";
    t += top.length > 1 ? "Tied for first: " + top.join(" and ") + "." : "First: " + top[0] + ".";
    if (yours.wrong > 0) {
      t += penalty === 0 ? " Wrong answers cost nothing here, so abstaining wouldn't raise your score." :
        " Abstaining on one of your wrong answers would add " + num(penalty) + ".";
    }
    return t;
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function clamp(v, lo, hi, fallback) {
    const n = Number(v);
    return v === undefined || v === "" || !isFinite(n) ? fallback : Math.min(hi, Math.max(lo, n));
  }
  let count = 0;

  function build(root) {
    const start = { penalty: Math.round(clamp(root.dataset.penalty, 0, MAX_PENALTY, 1) / STEP) * STEP,
                    right: Math.round(clamp(root.dataset.right, 0, N, 8)) };
    start.wrong = Math.round(clamp(root.dataset.wrong, 0, N - start.right, 12));
    const state = Object.assign({}, start);
    const id = "gc-" + (++count);

    function slider(label, key, max, step) {
      const f = el("label", "gc-field");
      const head = el("span", "gc-label", label + " ");
      const out = el("strong", "gc-value");
      const input = el("input"); input.type = "range"; input.min = 0; input.max = max; input.step = step;
      head.append(out); f.append(head, input);
      input.addEventListener("input", function () {
        state[key] = Number(input.value);
        // Right and wrong share 30 questions: the one being moved wins.
        if (key === "right") state.wrong = Math.min(state.wrong, N - state.right);
        if (key === "wrong") state.right = Math.min(state.right, N - state.wrong);
        update();
      });
      return { field: f, input: input, out: out };
    }
    const pen = slider("Wrong answer costs", "penalty", MAX_PENALTY, STEP);
    const right = slider("Your system: right", "right", N, 1);
    const wrong = slider("Your system: wrong", "wrong", N, 1);
    const controls = el("div", "gc-controls");
    controls.append(pen.field, right.field, wrong.field);

    const buttons = el("div", "gc-buttons");
    function button(text, fn) {
      const b = el("button", "gc-btn", text); b.type = "button";
      b.addEventListener("click", function () { fn(); update(); });
      buttons.append(b); return b;
    }
    [0, 1, 3, 9].forEach(function (p) {
      const b = button("Cost " + p, function () { state.penalty = p; });
      b.dataset.cost = p;
    });
    const swap = button("Turn one wrong answer into “I don’t know”", function () { if (state.wrong) state.wrong -= 1; });
    button("Reset", function () { Object.assign(state, start); });

    const mix = el("div", "gc-mix"); mix.setAttribute("aria-hidden", "true");
    const sum = el("p", "gc-sum");

    const chartHead = el("p", "gc-head", "Score out of 30 as a wrong answer gets more expensive");
    const chart = svg("svg", { viewBox: "0 0 640 262", role: "img", "aria-describedby": id });
    chart.setAttribute("class", "gc-chart");

    const table = el("table", "gc-table");
    const thead = el("thead"), hr = el("tr"), body = el("tbody");
    ["System", "Right", "Wrong", "Abstained", "Score"].forEach(function (h, i) {
      const th = el("th", i ? "gc-num" : null, h); th.scope = "col"; hr.append(th);
    });
    thead.append(hr); table.append(thead, body);
    const wrap = el("div", "gc-wrap"); wrap.append(table);

    const codeBox = el("pre", "gc-code");
    const status = el("p", "gc-live"); status.id = id;
    status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    root.append(controls, buttons, mix, sum, chartHead, chart, wrap, codeBox, status);

    function drawChart(systems) {
      const L = 44, R = 624, T = 12, B = 214, lo = -20, hi = Math.max(12, state.right + 2);
      const x = function (p) { return L + (R - L) * p / MAX_PENALTY; };
      const y = function (v) { return T + (B - T) * (hi - v) / (hi - lo); };
      chart.replaceChildren();
      const clip = svg("clipPath", { id: id + "-clip" });
      clip.append(svg("rect", { x: L, y: T, width: R - L, height: B - T }));
      chart.append(clip);
      for (let v = lo; v <= hi; v += 10) {
        chart.append(svg("line", { x1: L, x2: R, y1: y(v), y2: y(v), class: v === 0 ? "gc-zero" : "gc-grid" }),
          svg("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end", class: "gc-tick" }, signed(v)));
      }
      for (let p = 0; p <= MAX_PENALTY; p += 1) {
        chart.append(svg("text", { x: x(p), y: B + 16, "text-anchor": "middle", class: "gc-tick" }, String(p)));
      }
      chart.append(svg("text", { x: (L + R) / 2, y: B + 40, "text-anchor": "middle", class: "gc-tick" }, "Points lost per wrong answer"));
      const g = svg("g", { "clip-path": "url(#" + id + "-clip)" });
      g.append(svg("line", { x1: x(state.penalty), x2: x(state.penalty), y1: T, y2: B, class: "gc-now" }));
      systems.slice().reverse().forEach(function (s) {
        const line = svg("line", { x1: x(0), y1: y(score(s.right, s.wrong, 0)), x2: x(MAX_PENALTY),
          y2: y(score(s.right, s.wrong, MAX_PENALTY)), class: "gc-line gc-" + s.key });
        line.append(svg("title", {}, s.name + ": " + s.right + " right, " + s.wrong + " wrong"));
        g.append(line, svg("circle", { cx: x(state.penalty), cy: y(score(s.right, s.wrong, state.penalty)), r: 5, class: "gc-dot gc-" + s.key }));
      });
      chart.append(g);
    }

    function update() {
      const p = state.penalty, yours = { key: "yours", name: YOURS, right: state.right, wrong: state.wrong };
      const systems = [yours].concat(DATA.runs), ranked = rank(systems, p);
      pen.input.value = p; right.input.value = state.right; wrong.input.value = state.wrong;
      pen.out.textContent = num(p) + (p === 1 ? " point" : " points");
      right.out.textContent = state.right; wrong.out.textContent = state.wrong;
      pen.input.setAttribute("aria-valuetext", pen.out.textContent);
      buttons.querySelectorAll("[data-cost]").forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.dataset.cost) === p)); });
      swap.disabled = state.wrong === 0;

      const abstained = N - state.right - state.wrong;
      mix.replaceChildren();
      [["right", state.right], ["wrong", state.wrong], ["abstained", abstained]].forEach(function (m) {
        if (!m[1]) return;
        const seg = el("span", "gc-seg gc-seg-" + m[0], m[1] >= 6 ? m[1] + " " + m[0] : String(m[1]));
        seg.style.flexGrow = m[1]; mix.append(seg);
      });
      sum.replaceChildren(document.createTextNode("Your score: " + state.right + " right − " + num(p) + " × " + state.wrong + " wrong + 0 × " + abstained + " abstained = "),
        el("strong", null, signed(score(state.right, state.wrong, p))),
        document.createTextNode(". Break-even confidence: "), el("strong", null, pct(breakEven(p))), document.createTextNode("."));
      drawChart(systems);
      body.replaceChildren();
      ranked.forEach(function (s) {
        const tr = el("tr", s.score === ranked[0].score ? "gc-best" : null);
        const name = el("td");
        const key = svg("svg", { viewBox: "0 0 26 10", class: "gc-key", "aria-hidden": "true" });
        key.append(svg("line", { x1: 1, x2: 25, y1: 5, y2: 5, class: "gc-line gc-" + s.key }));
        name.append(key, document.createTextNode(s.name));
        tr.append(name);
        [s.right, s.wrong, N - s.right - s.wrong].forEach(function (v) { tr.append(el("td", "gc-num", String(v))); });
        const td = el("td", "gc-num"); td.append(el("strong", null, signed(s.score))); tr.append(td);
        body.append(tr);
      });
      codeBox.replaceChildren(document.createTextNode(code(yours, p).join("\n") + "\n"),
        el("span", "gc-out", printed(yours, p).join("\n")));
      status.textContent = live(yours, p);
    }
    update();
  }

  const api = { DATA: DATA, N: N, MAX_PENALTY: MAX_PENALTY, STEP: STEP, score: score, breakEven: breakEven,
                rank: rank, code: code, printed: printed, live: live };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") document.querySelectorAll(".guess-cost").forEach(build);
})();
