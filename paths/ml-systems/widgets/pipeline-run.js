// Pipeline run, for Running the Reference System.
//
// Markup:
//   <div class="pipeline-run"></div>
//
// Shows what one call to the level 1 pipeline does. At the top is a notebook cell holding the
// one line a reader runs. Below it, inside a box marked "behind the scenes", are the pipeline's
// seven steps, grouped by the stage of the path that covers them. Selecting Run lights the steps
// one after another, writes what each found under it, then prints the cell's output. Hovering
// over a step, tabbing to it, or tapping it fills the panel underneath with what the step does,
// what it found on this run, and where the path covers it. With reduced motion, a run shows
// every step at once.
//
// The figures are from the pipeline's first run on the committed snapshot, the same run the
// lesson notebook's Level 1 cell makes: grid-demand-forecasting at 0fe11e5, an empty registry.
//
// The steps and the lookup are exported and tested in tests/widgets/.
(function () {
  const VIEW = { width: 760, height: 236 };

  const STAGES = {
    data: { color: "#1971c2", label: "STAGE 2: DATA" },
    model: { color: "#e8590c", label: "STAGE 3: MODEL DEVELOPMENT" },
  };

  // Each step: where it sits, its stage, whether it's a check, the result written under it once
  // it has run, and the panel's text.
  const STEPS = [
    {
      id: "ingest", name: "Ingest", lines: ["Ingest"], stage: "data", check: false, x: 24,
      result: ["157,824 hours", "of demand"],
      does: "Reads the data in: hourly demand and each operator's own forecast, and the weather forecast for one city per operator.",
      found: "157,824 hours of demand, three years for each of six operators (December 2023 to November 2026), from the fixed snapshot every reader gets.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "validate-raw", name: "Check the raw data", lines: ["Check the", "raw data"], stage: "data", check: true, x: 128,
      result: ["1,179 hours", "dropped"],
      does: "Tests the data against 25 written rules. An hour that breaks a rule, such as a missing or impossible value, is dropped. A table that breaks a rule, such as the same hour fetched twice, stops the whole run.",
      found: "1,179 hours dropped: 394 missing hours across the operators, 39 of NEVP's zeros and spikes, 7 negative hours from PSCO, and 739 SRP hours where its demand and its own forecast disagree.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "features", name: "Build features", lines: ["Build", "features"], stage: "data", check: false, x: 232,
      result: ["147,718 rows,", "14 features"],
      does: "Turns the hours that passed into the inputs the model learns from, with the same code used later for real forecasts.",
      found: "147,718 rows, each with 14 features, including demand from two and three days before, the same hour a week earlier, the weather forecast and the calendar.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "validate-features", name: "Check the features", lines: ["Check the", "features"], stage: "data", check: true, x: 336,
      result: ["15 of 15", "checks pass"],
      does: "Tests the finished feature table before any model sees it: the right columns, one row per operator and hour, values in range. A failure stops the run.",
      found: "All 15 checks passed, so the run carried on.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "train", name: "Train", lines: ["Train a", "candidate"], stage: "model", check: false, x: 440,
      result: ["142,030 hours", "to learn from"],
      does: "Trains a new model, the candidate, on everything except the last six weeks, which are held back to score it fairly.",
      found: "A LightGBM model trained on 142,030 hours, February 2024 to October 2026. The last six weeks, 5,688 hours, were held back.",
      path: "Stage 3, Model development as a process.",
    },
    {
      id: "evaluate", name: "Evaluate and gate", lines: ["Evaluate", "and gate"], stage: "model", check: true, x: 544,
      result: ["Passes: no", "champion yet"],
      does: "Scores the candidate on the six held-back weeks, beside the naive and operator forecasts, then applies the promotion gate: the written test a candidate must pass to replace the champion.",
      found: "There was no champion to beat yet, so the candidate passed. Its average error over the five operators the gate counts was 3.9%. Next time, a new candidate will have this one to beat.",
      path: "Stage 3, Model development as a process. You change the gate in this lesson's Modify section.",
    },
    {
      id: "register", name: "Register", lines: ["Register"], stage: "model", check: false, x: 648,
      result: ["Version 1", "is champion"],
      does: "Files the candidate in the registry, passed or failed, with a record of the run: its settings, what validation dropped, every score and the gate's decision. If it passed, the champion label moves to it.",
      found: "Filed as version 1 and labelled champion, so it's the model that makes tomorrow's forecast.",
      path: "Stage 3, Model development as a process.",
    },
  ];

  const BOX = { y: 82, w: 88, h: 54 };
  const OUTPUT = ["Gate: passed, because no champion yet.", "Version 1 is now the champion."];
  const STEP_MS = 650;

  function describe(id) {
    return STEPS.find(function (s) { return s.id === id; }) || null;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  function html(tag, cls, parent, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function build(root) {
    // The notebook cell: what the reader does.
    const cell = html("div", "pr-cell", root);
    const head = html("div", "pr-cell-head", cell);
    html("span", "pr-you", head, "What you run");
    const status = html("span", "pr-status", head);
    status.setAttribute("aria-live", "polite");
    const line = html("div", "pr-cell-line", cell);
    const button = html("button", "pr-run", line, "▶ Run");
    button.type = "button";
    html("code", "pr-code", line, "first = pipeline.run()");
    const out = html("pre", "pr-out", cell);
    out.hidden = true;
    const alt = html("p", "pr-alt", cell);
    alt.append("In a terminal, or on the daily schedule, it's one command too: ");
    html("code", "", alt, "uv run python -m grid_forecast.pipeline");

    // The steps: what happens behind the scenes.
    const svg = el("svg", {
      viewBox: "0 0 " + VIEW.width + " " + VIEW.height, class: "pr-svg", role: "group",
      "aria-label": "The seven steps the one call runs behind the scenes. Choose a step to read about it below.",
    }, root);
    const defs = el("defs", {}, svg);
    const marker = el("marker", {
      id: "pr-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse",
    }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", fill: "#868e96" }, marker);

    el("rect", { x: 8, y: 26, width: VIEW.width - 16, height: VIEW.height - 34, rx: 12, class: "pr-scenes" }, svg);
    el("text", { x: 80, y: 18, class: "pr-header" }, svg).textContent = "BEHIND THE SCENES";
    el("path", { d: "M68 0 V24", class: "pr-call", "marker-end": "url(#pr-arrow)" }, svg);

    Object.keys(STAGES).forEach(function (key) {
      const members = STEPS.filter(function (s) { return s.stage === key; });
      const x0 = members[0].x, x1 = members[members.length - 1].x + BOX.w;
      el("text", { x: x0, y: 52, class: "pr-stage", fill: STAGES[key].color }, svg).textContent = STAGES[key].label;
      el("path", { d: "M" + x0 + " 60 H" + x1, stroke: STAGES[key].color, class: "pr-band" }, svg);
    });

    const arrows = el("g", { class: "pr-arrows", "marker-end": "url(#pr-arrow)" }, svg);
    STEPS.slice(0, -1).forEach(function (s) {
      el("path", { d: "M" + (s.x + BOX.w + 2) + " " + (BOX.y + BOX.h / 2) + " H" + (s.x + 102) }, arrows);
    });

    const panel = html("div", "pr-panel");
    panel.setAttribute("aria-live", "polite");
    panel.id = "pr-panel-" + Math.random().toString(36).slice(2, 8);

    const nodes = {};
    STEPS.forEach(function (step, i) {
      const g = el("g", {
        class: "pr-step", tabindex: 0, role: "button", "aria-label": (i + 1) + ". " + step.name,
        "aria-controls": panel.id, "data-id": step.id,
      }, svg);
      el("rect", { x: step.x, y: BOX.y, width: BOX.w, height: BOX.h, rx: 8, fill: STAGES[step.stage].color, class: "pr-box" }, g);
      const top = BOX.y + BOX.h / 2 + 5 - (step.lines.length - 1) * 8;
      step.lines.forEach(function (t, k) {
        el("text", { x: step.x + BOX.w / 2, y: top + k * 16, class: "pr-label" }, g).textContent = t;
      });
      if (step.check) {
        const badge = el("g", { class: "pr-badge" }, g);
        el("circle", { cx: step.x + BOX.w - 4, cy: BOX.y + 4, r: 10 }, badge);
        el("path", { d: "M" + (step.x + BOX.w - 9) + " " + (BOX.y + 4) + " l4 4 l7 -8" }, badge);
      }
      step.result.forEach(function (t, k) {
        el("text", { x: step.x + BOX.w / 2, y: BOX.y + BOX.h + 20 + k * 15, class: "pr-result" }, g).textContent = t;
      });
      nodes[step.id] = g;
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { show(step.id); });
      });
    });

    const legend = el("g", { class: "pr-legend" }, svg);
    const lx = 24, ly = VIEW.height - 24;
    const lb = el("g", { class: "pr-badge" }, legend);
    el("circle", { cx: lx + 8, cy: ly - 4, r: 8 }, lb);
    el("path", { d: "M" + (lx + 4) + " " + (ly - 4) + " l3 3 l6 -6" }, lb);
    el("text", { x: lx + 22, y: ly, class: "pr-note" }, legend).textContent =
      "A check: it inspects the work before the next step can use it";

    function show(id) {
      const step = describe(id);
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("pr-active", k === id); });
      root.classList.add("pr-chosen");
      panel.innerHTML = "";
      const name = html("p", "pr-name", panel, (STEPS.indexOf(step) + 1) + ". " + step.name);
      name.style.setProperty("--pr-chip", STAGES[step.stage].color);
      [["What it does", step.does], ["On this run", step.found], ["Where this path covers it", step.path]].forEach(function (row) {
        const p = html("p", "pr-row", panel);
        html("strong", "", p, row[0] + ": ");
        p.appendChild(document.createTextNode(row[1]));
      });
    }

    const hint = html("p", "pr-hint", panel,
      "Select Run to watch the steps. Hover over a step, tab to it, or tap it, to see what it does and what it found.");
    root.appendChild(panel);

    // Running: light each step in turn, then print the cell's output.
    let timers = [];
    function reset() {
      timers.forEach(clearTimeout);
      timers = [];
      root.classList.remove("pr-ran");
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.remove("pr-done", "pr-running"); });
      out.hidden = true;
      out.textContent = "";
    }
    function finish() {
      root.classList.remove("pr-running-all");
      root.classList.add("pr-ran");
      out.textContent = OUTPUT.join("\n");
      out.hidden = false;
      status.textContent = "Done: seven steps from one line";
      button.textContent = "↻ Run again";
      hint.textContent = "Hover over a step, tab to it, or tap it, to see what it does and what it found on this run.";
      button.disabled = false;
    }
    button.addEventListener("click", function () {
      reset();
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        STEPS.forEach(function (s) { nodes[s.id].classList.add("pr-done"); });
        finish();
        return;
      }
      button.disabled = true;
      root.classList.add("pr-running-all");
      STEPS.forEach(function (s, i) {
        timers.push(setTimeout(function () {
          if (i > 0) {
            nodes[STEPS[i - 1].id].classList.remove("pr-running");
            nodes[STEPS[i - 1].id].classList.add("pr-done");
          }
          nodes[s.id].classList.add("pr-running");
          status.textContent = "Running step " + (i + 1) + " of 7: " + s.name;
        }, i * STEP_MS));
      });
      timers.push(setTimeout(function () {
        const last = nodes[STEPS[STEPS.length - 1].id];
        last.classList.remove("pr-running");
        last.classList.add("pr-done");
        finish();
      }, STEPS.length * STEP_MS));
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { STEPS: STEPS, STAGES: STAGES, VIEW: VIEW, BOX: BOX, OUTPUT: OUTPUT, describe: describe };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".pipeline-run").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
