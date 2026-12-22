// System map, for What an ML System Is.
//
// Markup:
//   <div class="system-map"></div>
//
// Draws the parts of an ML system as a diagram, left to right the way data moves,
// with the parts every system rests on along the bottom. Hovering over a part,
// tabbing to it, or tapping it on a phone fills the panel under the diagram with
// what the part does, how the reference system does it, and where this path
// covers it. The last part shown stays in the panel, so a reader can move the
// pointer away and keep reading.
//
// The parts and the lookup are exported and tested in tests/widgets/.
(function () {
  const VIEW = { width: 760, height: 352 };

  const GROUPS = {
    data: "#1971c2",
    model: "#e8590c",
    ops: "#198754",
    core: "#d6336c",
    base: "#495057",
  };

  // Each part: where it sits in the diagram, its group colour, and the panel's text.
  const PARTS = [
    {
      id: "sources", name: "Data sources", group: "data", x: 10, y: 36, w: 120, h: 44,
      does: "Where the raw data starts life, usually in a system some other team owns and can change without asking you.",
      reference: "Hourly demand and each operator's own forecast from the U.S. Energy Information Administration's Form 930, and weather from Open-Meteo.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "ingestion", name: "Ingestion", group: "data", x: 150, y: 36, w: 120, h: 44,
      does: "Brings the raw data in on a schedule and puts it into one consistent shape.",
      reference: "Lessons read a fixed snapshot so everyone gets the same numbers, while a daily job fetches fresh data. Both end as one table with a row per operator per hour.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "validation", name: "Validation", group: "data", x: 150, y: 106, w: 120, h: 44,
      does: "Checks the data before anything trusts it. Missing hours, impossible values and a renamed column get caught here or nowhere.",
      reference: "Rules in a plain-text settings file, such as a plausible range for each operator's demand. A bad hour is dropped; a broken table stops the whole run.",
      path: "Stage 2, Data pipelines and validation. You change one of these rules in Changing the System Through a Pull Request.",
    },
    {
      id: "features", name: "Features", group: "data", x: 150, y: 176, w: 120, h: 44,
      does: "Turns raw data into the inputs a model uses, with the same code at training time and when making real predictions.",
      reference: "Demand from two days or more before each hour, the same hour a week earlier, the weather forecast, and the calendar.",
      path: "Stage 2, Data pipelines and validation.",
    },
    {
      id: "training", name: "Training", group: "model", x: 300, y: 176, w: 120, h: 44,
      does: "Fits a model to past data and produces a candidate: a new model that hasn't earned the job yet.",
      reference: "One LightGBM model for all six operators, with its settings in a config file rather than in the code.",
      path: "Stage 3, Model development as a process.",
    },
    {
      id: "model", name: "Model", group: "core", x: 330, y: 116, w: 60, h: 30,
      does: "The trained model itself: a file that turns features into a forecast. The famous small box.",
      reference: "A LightGBM model file. Any model that beats the current one through the gate could take its place.",
      path: "Treated as one part on this path. The Machine Learning with Python path covers how models learn.",
    },
    {
      id: "evaluation", name: "Evaluation", group: "model", x: 300, y: 36, w: 120, h: 44,
      does: "Scores a candidate against the model in use and against simple yardsticks, then applies a promotion gate: the rule for whether the candidate replaces it.",
      reference: "Scores the last six weeks. A candidate must beat the current model on average, and no operator may get more than 10% worse.",
      path: "Stage 3, Model development as a process. You change the gate in Running the Reference System.",
    },
    {
      id: "registry", name: "Registry", group: "model", x: 440, y: 36, w: 120, h: 44,
      does: "Keeps every model version, the data and settings that made it, and which version is in use.",
      reference: "MLflow. The version in use carries the label champion, and the label moves when a candidate passes the gate.",
      path: "Stage 3, Model development as a process.",
    },
    {
      id: "serving", name: "Serving", group: "ops", x: 580, y: 36, w: 170, h: 44,
      does: "Delivers predictions to whoever needs them, in a batch on a schedule or one at a time on request.",
      reference: "A daily batch job at 1 p.m. Eastern that forecasts every hour of the next day with the champion model.",
      path: "Stage 4, Deployment and serving.",
    },
    {
      id: "users", name: "People who use it", group: "ops", x: 580, y: 106, w: 170, h: 44,
      does: "The people whose decisions the predictions feed. If they don't trust or can't use a forecast, the rest of the system doesn't matter.",
      reference: "Planners who need tomorrow's demand in time to line up enough power. Framing an ML Problem looks at who they are and when they need it.",
      path: "Stage 1, in Framing an ML Problem, and stage 7, Responsible ML and human oversight.",
    },
    {
      id: "monitoring", name: "Monitoring", group: "ops", x: 580, y: 176, w: 170, h: 44,
      does: "Watches the incoming data and the predictions, and feeds a decision back: retrain, investigate, or roll back.",
      reference: "Once actual demand arrives, scores every forecast against it, against a naive forecast, and against the operator's own forecast, and reports when the inputs drift.",
      path: "Stage 5, Monitoring and retraining.",
    },
    {
      id: "config", name: "Configuration", group: "base", x: 10, y: 298, w: 140, h: 44,
      does: "Settings kept in files instead of buried in code, so a change is visible, reviewable and undoable.",
      reference: "A config folder of plain-text files with a comment above every setting: which operators to forecast, the validation ranges, the gate's limit.",
      path: "Every stage. You read it in Framing an ML Problem and change it in Running the Reference System.",
    },
    {
      id: "version", name: "Version control", group: "base", x: 160, y: 298, w: 140, h: 44,
      does: "A record of every change to the code and settings, who made it and why, so you can see what changed when something breaks.",
      reference: "A GitHub repository where every change arrives as a pull request.",
      path: "Stage 1, in Changing the System Through a Pull Request, and its Git on the Command Line extension.",
    },
    {
      id: "tests", name: "Tests", group: "base", x: 310, y: 298, w: 140, h: 44,
      does: "Code that checks the other code, run automatically on every change, so a mistake gets caught before it reaches a forecast.",
      reference: "A test suite that GitHub runs on every pull request.",
      path: "Stage 6, Testing and CI/CD. You watch it run in Changing the System Through a Pull Request.",
    },
    {
      id: "compute", name: "Compute", group: "base", x: 460, y: 298, w: 140, h: 44,
      does: "The machines everything runs on, and the setup that makes each run start from the same place.",
      reference: "Colab or a Codespace while you learn, and a scheduled GitHub Actions job for the daily run.",
      path: "Stage 4, Deployment and serving, for containers, and stage 8, Designing the whole system.",
    },
    {
      id: "operators", name: "People who run it", group: "base", x: 610, y: 298, w: 140, h: 44,
      does: "The team that owns each part, reads the reports, and decides what to do when something looks wrong.",
      reference: "At level 1 the pipeline runs itself, but a person still reads the reports and acts on them.",
      path: "Who owns which part, below, and stage 7, Responsible ML and human oversight.",
    },
  ];

  const HEADERS = [
    { text: "DATA", x: 10, y: 22 },
    { text: "MODEL DEVELOPMENT", x: 300, y: 22 },
    { text: "DEPLOYMENT AND OPERATIONS", x: 580, y: 22 },
    { text: "UNDERNEATH ALL OF IT", x: 10, y: 288 },
  ];

  // Arrows between parts, as SVG path data. The dashed one is monitoring's feedback.
  const ARROWS = [
    "M130 58 H148", "M210 80 V104", "M210 150 V174", "M270 198 H298", "M360 176 V148",
    "M360 116 V82", "M420 58 H438", "M560 58 H578", "M665 80 V104", "M665 150 V174",
  ];
  const FEEDBACK = "M580 210 C520 250 420 250 380 222";

  function describe(id) {
    return PARTS.find(function (p) { return p.id === id; }) || null;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  function build(root) {
    const svg = el("svg", {
      viewBox: "0 0 " + VIEW.width + " " + VIEW.height,
      class: "sm-svg",
      role: "group",
      "aria-label": "The parts of an ML system. Choose a part to read about it below.",
    });
    const defs = el("defs", {}, svg);
    const marker = el("marker", {
      id: "sm-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse",
    }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", fill: "#868e96" }, marker);

    HEADERS.forEach(function (h) {
      el("text", { x: h.x, y: h.y, class: "sm-header" }, svg).textContent = h.text;
    });

    const arrows = el("g", { class: "sm-arrows", "marker-end": "url(#sm-arrow)" }, svg);
    ARROWS.forEach(function (d) { el("path", { d: d }, arrows); });
    el("path", { d: FEEDBACK, class: "sm-feedback" }, arrows);
    el("text", { x: 470, y: 262, class: "sm-note" }, svg).textContent = "retrain, investigate, or roll back";

    const panel = document.createElement("div");
    panel.className = "sm-panel";
    panel.setAttribute("aria-live", "polite");
    panel.id = "sm-panel-" + Math.random().toString(36).slice(2, 8);

    const nodes = {};
    PARTS.forEach(function (part) {
      const g = el("g", {
        class: "sm-part", tabindex: 0, role: "button", "aria-label": part.name, "aria-controls": panel.id, "data-id": part.id,
      }, svg);
      el("rect", { x: part.x, y: part.y, width: part.w, height: part.h, rx: part.id === "model" ? 6 : 8, fill: GROUPS[part.group] }, g);
      el("text", {
        x: part.x + part.w / 2, y: part.y + part.h / 2 + 5, class: "sm-label" + (part.h < 40 ? " sm-small" : ""),
      }, g).textContent = part.name;
      nodes[part.id] = g;
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { show(part.id); });
      });
    });

    function show(id) {
      const part = describe(id);
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("sm-active", k === id); });
      root.classList.add("sm-chosen");
      panel.innerHTML = "";
      const head = document.createElement("p");
      head.className = "sm-name";
      head.style.setProperty("--sm-chip", GROUPS[part.group]);
      head.textContent = part.name;
      panel.appendChild(head);
      [["What it does", part.does], ["In the reference system", part.reference], ["Where this path covers it", part.path]].forEach(function (row) {
        const p = document.createElement("p");
        p.className = "sm-row";
        const b = document.createElement("strong");
        b.textContent = row[0] + ": ";
        p.appendChild(b);
        p.appendChild(document.createTextNode(row[1]));
        panel.appendChild(p);
      });
    }

    const hint = document.createElement("p");
    hint.className = "sm-hint";
    hint.textContent = "Hover over a part, tab to it, or tap it, to see what it does, how the reference system does it, and where this path covers it.";
    panel.appendChild(hint);

    root.appendChild(svg);
    root.appendChild(panel);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { PARTS: PARTS, VIEW: VIEW, GROUPS: GROUPS, describe: describe };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".system-map").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
