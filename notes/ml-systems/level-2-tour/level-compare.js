// Level compare, for Running the Reference System.
//
// Markup:
//   <div class="level-compare"></div>
//
// Compares the reference system at maturity level 1, which the reader has just run, with level 2.
// Four rows show the system's routines: changing the code, retraining each Monday, forecasting
// each day, and watching it. Each step is coloured by who does it, a machine or a person. Two
// buttons switch between the levels: at level 2 the hand checks on a code change give way to CI,
// and new steps appear, each marked NEW. Hovering over a step, tabbing to it, or tapping it fills
// the panel underneath with what it does, who does it, and where the path covers it.
//
// The steps are exported and tested in tests/widgets/.
(function () {
  const VIEW = { width: 760, height: 378 };
  const SLOT_X = [150, 272, 394, 516, 638];
  const BOX = { w: 110, h: 54 };

  const ROWS = [
    { id: "change", lines: ["CHANGING", "THE CODE"], y: 30 },
    { id: "retrain", lines: ["EVERY MONDAY:", "RETRAIN"], y: 116 },
    { id: "forecast", lines: ["EVERY DAY:", "FORECAST"], y: 202 },
    { id: "watch", lines: ["WATCHING", "IT"], y: 288 },
  ];

  const KINDS = {
    machine: { color: "#1971c2", label: "A machine does it" },
    person: { color: "#7048e8", label: "A person does it" },
    result: { color: "#495057", label: "What comes out" },
  };

  // levels: which levels show the step. chain: an arrow comes in from the step before it in the row.
  const STEPS = [
    { id: "edit", row: "change", slot: 0, levels: [1], kind: "person", chain: false, lines: ["Edit the", "code"], name: "Edit the code",
      does: "Someone on the team changes the code or a settings file, such as a validation rule or the gate's limit.",
      path: "Stage 1, in Changing the System Through a Pull Request." },
    { id: "check-hand", row: "change", slot: 1, levels: [1], kind: "person", chain: true, lines: ["Check it", "by hand"], name: "Check it by hand",
      does: "They test the change as carefully as they remember to. Nothing checks it automatically, so a mistake can slip through to tomorrow's forecast.",
      path: "Stage 6, Testing and CI/CD." },
    { id: "deploy-hand", row: "change", slot: 2, levels: [1], kind: "person", chain: true, lines: ["Put it in", "place by hand"], name: "Put it in place by hand",
      does: "They put the new version where the schedule will run it, following whatever checklist they keep. Each change is a small level 0 moment.",
      path: "Stage 6, Testing and CI/CD." },
    { id: "propose", row: "change", slot: 0, levels: [2], kind: "person", chain: false, lines: ["Propose a", "change"], name: "Propose a change",
      does: "Someone proposes the change as a pull request: a request to merge it, which teammates can read and comment on before it goes in.",
      path: "Stage 1, in Changing the System Through a Pull Request." },
    { id: "ci", row: "change", slot: 1, levels: [2], kind: "machine", chain: true, isNew: true, lines: ["CI runs", "the tests"], name: "CI runs the tests",
      does: "Continuous integration: on every pull request, GitHub runs the whole test suite, covering the code, the notebooks, the settings files and the workflows. A change that breaks something is caught while it's still a proposal.",
      path: "Stage 6, Testing and CI/CD. You watch it run in Changing the System Through a Pull Request." },
    { id: "container", row: "change", slot: 2, levels: [2], kind: "machine", chain: true, isNew: true, lines: ["Container", "built, tested"], name: "Container built and tested",
      does: "CI also packages the API into a container, starts it and asks it for a forecast, so a change that would break serving is caught before it goes in.",
      path: "Stage 4, Deployment and serving." },
    { id: "merge", row: "change", slot: 3, levels: [2], kind: "person", chain: true, lines: ["Reviewed,", "then merged"], name: "Reviewed, then merged",
      does: "A teammate reviews the change, and it goes in only once the checks pass. The next scheduled run picks it up, so nobody puts it in place by hand.",
      path: "Stage 6, Testing and CI/CD." },

    { id: "train", row: "retrain", slot: 0, levels: [1, 2], kind: "machine", chain: false, lines: ["Train a", "candidate"], name: "Train a candidate",
      does: "The training pipeline you ran: check the data, build features, train a candidate. The schedule runs it every Monday on the newest data.",
      path: "Stage 3, Model development as a process." },
    { id: "gate", row: "retrain", slot: 1, levels: [1, 2], kind: "machine", chain: true, lines: ["Promotion", "gate"], name: "Promotion gate",
      does: "Scores the candidate against the champion and applies the two tests from the Modify section: better overall, and nobody much worse.",
      path: "Stage 3, Model development as a process." },
    { id: "approve", row: "retrain", slot: 2, levels: [2], kind: "person", chain: true, isNew: true, lines: ["A person", "approves"], name: "A person approves",
      does: "A candidate that passes the gate no longer becomes champion on its own. It waits on the app's Approvals page, beside the champion's scores, until a person approves it. Each approval records who approved it and when.",
      path: "Stage 7, Responsible ML and human oversight." },
    { id: "champion", row: "retrain", slot: 3, levels: [1, 2], kind: "result", chain: true, lines: ["New", "champion"], name: "A new champion",
      does: "The model the daily job uses from the next run. At level 1 it takes over as soon as it passes the gate. At level 2, only once a person approves it.",
      path: "Stage 3, Model development as a process." },

    { id: "daily", row: "forecast", slot: 0, levels: [1, 2], kind: "machine", chain: false, lines: ["Daily job", "forecasts"], name: "Daily job forecasts",
      does: "Every day at 1 p.m. Eastern, forecasts every hour of the next day with the champion, and scores earlier forecasts once the actual demand is in.",
      path: "Stage 4, Deployment and serving." },
    { id: "review", row: "forecast", slot: 1, levels: [2], kind: "person", chain: true, isNew: true, lines: ["Review", "queue"], name: "Review queue",
      does: "When the model's forecast and the operator's own forecast disagree by more than 15% for a day, that day waits in the app's review queue. A person keeps the model's forecast or replaces it with the operator's. Both are kept and scored, so the system can show whether reviews helped.",
      path: "Stage 7, Responsible ML and human oversight." },
    { id: "served", row: "forecast", slot: 2, levels: [1, 2], kind: "result", chain: true, lines: ["Forecast the", "planners get"], name: "The forecast the planners get",
      does: "The served forecast. At level 1 it's always the model's. At level 2 it's the model's unless a reviewer replaced it.",
      path: "Stage 4, Deployment and serving." },
    { id: "api", row: "forecast", slot: 3, levels: [2], kind: "machine", chain: false, isNew: true, lines: ["API: forecast", "on request"], name: "API: a forecast on request",
      does: "A web service, packaged in a container, that answers with the champion's forecast for one operator and hour. Another program can ask it any time instead of waiting for the daily forecast.",
      path: "Stage 4, Deployment and serving." },

    { id: "reports", row: "watch", slot: 0, levels: [1, 2], kind: "machine", chain: false, lines: ["Monitoring", "reports"], name: "Monitoring reports",
      does: "After each daily run, two reports: how accurate recent forecasts were, and whether the model's inputs have drifted.",
      path: "Stage 5, Monitoring and retraining." },
    { id: "reader", row: "watch", slot: 1, levels: [1, 2], kind: "person", chain: true, lines: ["A person", "reads them"], name: "A person reads them",
      does: "Machines write the reports, but deciding what to do about a bad week, whether to retrain, investigate or roll back, is still a person's job at every level.",
      path: "Stage 5, Monitoring and retraining." },
    { id: "app", row: "watch", slot: 2, levels: [2], kind: "machine", chain: false, isNew: true, lines: ["Monitoring", "page (app)"], name: "The app's Monitoring page",
      does: "Each operator's recent error beside both yardsticks, day by day, and whether the reviews helped, in one page instead of a folder of reports.",
      path: "Stage 5, Monitoring and retraining." },
    { id: "live", row: "watch", slot: 3, levels: [2], kind: "machine", chain: false, isNew: true, lines: ["Live system", "page"], name: "Live system page",
      does: "A page on the documentation site with a health check for each part of the running system: healthy, needs a look, or broken. Anyone can open it, with no setup.",
      path: "Stage 5, Monitoring and retraining, and stage 8, Designing the whole system." },
  ];

  const CAPTIONS = {
    1: "Level 1: machines run the system every day. People do every step of changing it, and read the reports.",
    2: "Level 2: machines also check every change. People decide at two points: which model to trust, and which forecast to send.",
  };

  function describe(id) {
    return STEPS.find(function (s) { return s.id === id; }) || null;
  }
  function visible(level) {
    return STEPS.filter(function (s) { return s.levels.indexOf(level) >= 0; });
  }
  // Arrows for a level: from each chained step back to the nearest visible step before it in its row.
  function arrows(level) {
    const shown = visible(level);
    const out = [];
    shown.forEach(function (s) {
      if (!s.chain) return;
      const before = shown.filter(function (o) { return o.row === s.row && o.slot < s.slot; })
        .sort(function (a, b) { return b.slot - a.slot; })[0];
      if (before) out.push({ from: before.id, to: s.id });
    });
    return out;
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

  function rowOf(id) {
    return ROWS.find(function (r) { return r.id === id; });
  }

  function build(root) {
    const bar = html("div", "lc-bar", root);
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Choose a maturity level");
    const buttons = {};
    [[1, "Level 1: what you ran"], [2, "Level 2: what's built now"]].forEach(function (b) {
      const btn = html("button", "lc-btn", bar, b[1]);
      btn.type = "button";
      btn.addEventListener("click", function () { setLevel(b[0]); });
      buttons[b[0]] = btn;
    });
    const caption = html("p", "lc-caption", root);
    caption.setAttribute("aria-live", "polite");

    const svg = el("svg", {
      viewBox: "0 0 " + VIEW.width + " " + VIEW.height, class: "lc-svg", role: "group",
      "aria-label": "The reference system's routines at the chosen level, each step coloured by who does it. Choose a step to read about it below.",
    }, root);
    const defs = el("defs", {}, svg);
    const marker = el("marker", {
      id: "lc-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse",
    }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", fill: "#868e96" }, marker);

    ROWS.forEach(function (r) {
      r.lines.forEach(function (t, k) {
        el("text", { x: 10, y: r.y + BOX.h / 2 - 2 + k * 15, class: "lc-row" }, svg).textContent = t;
      });
    });
    const arrowLayer = el("g", { class: "lc-arrows", "marker-end": "url(#lc-arrow)" }, svg);

    const panel = html("div", "lc-panel");
    panel.setAttribute("aria-live", "polite");
    panel.id = "lc-panel-" + Math.random().toString(36).slice(2, 8);

    const nodes = {};
    STEPS.forEach(function (s) {
      const x = SLOT_X[s.slot], y = rowOf(s.row).y;
      const g = el("g", {
        class: "lc-step lc-" + s.kind, tabindex: 0, role: "button", "aria-label": s.name, "aria-controls": panel.id, "data-id": s.id,
      }, svg);
      el("rect", { x: x, y: y, width: BOX.w, height: BOX.h, rx: 8 }, g);
      const top = y + BOX.h / 2 + 5 - (s.lines.length - 1) * 8;
      s.lines.forEach(function (t, k) {
        el("text", { x: x + BOX.w / 2, y: top + k * 16, class: "lc-label" }, g).textContent = t;
      });
      if (s.kind === "person") {
        const p = el("g", { class: "lc-person" }, g);
        el("circle", { cx: x + 2, cy: y + 2, r: 10 }, p);
        el("circle", { cx: x + 2, cy: y - 1, r: 3, class: "lc-glyph" }, p);
        el("path", { d: "M" + (x - 4) + " " + (y + 8) + " a6 5 0 0 1 12 0 z", class: "lc-glyph" }, p);
      }
      if (s.isNew) {
        const n = el("g", { class: "lc-new" }, g);
        el("rect", { x: x + BOX.w - 30, y: y - 8, width: 36, height: 16, rx: 8 }, n);
        el("text", { x: x + BOX.w - 12, y: y + 4 }, n).textContent = "NEW";
      }
      nodes[s.id] = g;
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { if (!g.classList.contains("lc-hidden")) show(s.id); });
      });
    });

    const legend = el("g", { class: "lc-legend" }, svg);
    let lx = 150;
    Object.keys(KINDS).forEach(function (k) {
      el("rect", { x: lx, y: VIEW.height - 20, width: 14, height: 14, rx: 3, fill: KINDS[k].color }, legend);
      el("text", { x: lx + 20, y: VIEW.height - 9, class: "lc-note" }, legend).textContent = KINDS[k].label;
      lx += 160;
    });

    let level = 1;
    function setLevel(n) {
      level = n;
      Object.keys(buttons).forEach(function (k) {
        buttons[k].classList.toggle("lc-on", Number(k) === n);
        buttons[k].setAttribute("aria-pressed", String(Number(k) === n));
      });
      root.classList.toggle("lc-level2", n === 2);
      STEPS.forEach(function (s) {
        const shown = s.levels.indexOf(n) >= 0;
        nodes[s.id].classList.toggle("lc-hidden", !shown);
        nodes[s.id].setAttribute("tabindex", shown ? 0 : -1);
        nodes[s.id].setAttribute("aria-hidden", String(!shown));
      });
      arrowLayer.innerHTML = "";
      arrows(n).forEach(function (a) {
        const from = describe(a.from), to = describe(a.to);
        const y = rowOf(from.row).y + BOX.h / 2;
        el("path", { d: "M" + (SLOT_X[from.slot] + BOX.w + 2) + " " + y + " H" + (SLOT_X[to.slot] - 2) }, arrowLayer);
      });
      caption.textContent = CAPTIONS[n];
      const active = svg.querySelector(".lc-step.lc-active");
      if (active && active.classList.contains("lc-hidden")) { active.classList.remove("lc-active"); hint(); }
    }

    function show(id) {
      const s = describe(id);
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("lc-active", k === id); });
      root.classList.add("lc-chosen");
      panel.innerHTML = "";
      const name = html("p", "lc-name", panel, s.name);
      name.style.setProperty("--lc-chip", KINDS[s.kind].color);
      if (s.isNew) html("span", "lc-tag", name, "New at level 2");
      const who = s.kind === "result" ? "Nobody: it's what the steps before it produce." : s.kind === "person" ? "A person." : "A machine, with no one starting it.";
      [["What it does", s.does], ["Who does it", who], ["Where this path covers it", s.path]].forEach(function (row) {
        const p = html("p", "lc-row-text", panel);
        html("strong", "", p, row[0] + ": ");
        p.appendChild(document.createTextNode(row[1]));
      });
    }
    function hint() {
      panel.innerHTML = "";
      html("p", "lc-hint", panel,
        "Switch between the levels to see what level 2 adds. Hover over a step, tab to it, or tap it, to read what it does and who does it.");
    }

    hint();
    root.appendChild(panel);
    setLevel(1);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { STEPS: STEPS, ROWS: ROWS, KINDS: KINDS, VIEW: VIEW, SLOT_X: SLOT_X, BOX: BOX, CAPTIONS: CAPTIONS,
      describe: describe, visible: visible, arrows: arrows };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".level-compare").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
