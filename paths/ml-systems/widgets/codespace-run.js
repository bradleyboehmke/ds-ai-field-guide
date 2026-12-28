// Codespace run, for Running the Reference System.
//
// Markup:
//   <div class="codespace-run"></div>
//
// Shows what each of the three commands typed in the Codespace's terminal does, and how they
// share one memory. Each command is a column: what you type, the program it starts, and what
// that program produces. Along the bottom is the registry and its run records, the file all
// three programs use: the pipeline writes to it, MLflow's page reads it, and the daily job asks
// it for the champion. Choosing a command (by hovering, tabbing or tapping) lights its column
// and its link to the registry, and fills the panel underneath. Choosing a part reads about it.
//
// The figures are from running these commands on the snapshot in a fresh copy of
// grid-demand-forecasting at 5f6b36c, as a Codespace would.
//
// The commands and parts are exported and tested in tests/widgets/.
(function () {
  const VIEW = { width: 760, height: 312 };

  const COMMANDS = [
    {
      id: "pipeline", n: 1, short: "Run the pipeline", x: 10,
      type: "uv run python -m grid_forecast.pipeline", chip: "$ …grid_forecast.pipeline",
      behind: "The same seven steps as the notebook's Level 1 cell: check the data, build features, train a candidate, score it and apply the gate. It files the candidate in the registry with a record of the run: every setting, score and dropped hour.",
      see: "The hours each data rule dropped, the scores, and \"Gate: passed (no champion yet); promoted: version 1 is now champion.\"",
    },
    {
      id: "mlflow", n: 2, short: "Open MLflow's page", x: 262,
      type: "uv run mlflow ui --backend-store-uri sqlite:///mlflow.db", chip: "$ uv run mlflow ui …",
      behind: "Starts MLflow's web page, a small website running inside the Codespace. It only reads the records the pipeline wrote; it never changes them. The Codespace passes the page to your browser through port 5000.",
      see: "A page listing your run. Open it to find the settings it used, every score, and the gate's decision.",
    },
    {
      id: "batch", n: 3, short: "Run the daily job", x: 514,
      type: "uv run python -m grid_forecast.batch --today 2026-11-29", chip: "$ …grid_forecast.batch …",
      behind: "The daily job acts as if today were 29 November 2026. It checks the latest data, asks the registry for whichever model holds the champion label, and forecasts every hour of the next day. It adds the forecast to a prediction log and writes a report on whether the model's inputs have drifted.",
      see: "\"Model forecast (MW) by champion version 1 for target day 2026-11-30\": a row for each hour and a column for each operator. ERCOT's 6 p.m. hour is about 50,700 MW.",
    },
  ];

  // The parts in each column, and the registry along the bottom. kind: program (filled), output
  // (outlined), store (the registry).
  const PARTS = [
    { id: "p-pipeline", cmd: "pipeline", kind: "program", name: "Training pipeline", lines: ["Training", "pipeline"], x: 10, y: 104, w: 120, h: 50,
      does: "Trains a candidate and decides, with the promotion gate, whether it becomes champion. The schedule runs it every Monday." },
    { id: "o-pipeline", cmd: "pipeline", kind: "output", name: "A new model version", lines: ["Version 1,", "champion"], x: 146, y: 104, w: 96, h: 50,
      does: "The candidate, filed in the registry as version 1. With no champion to beat, the gate passed it and it took the champion label." },
    { id: "p-mlflow", cmd: "mlflow", kind: "program", name: "MLflow's page", lines: ["MLflow's", "page"], x: 262, y: 104, w: 120, h: 50,
      does: "A web page for browsing the registry and the record of every run. It's how a team answers \"which model made last Tuesday's forecast, and why was it chosen?\"" },
    { id: "o-mlflow", cmd: "mlflow", kind: "output", name: "A browser tab", lines: ["A tab in your", "browser"], x: 398, y: 104, w: 96, h: 50,
      does: "MLflow's page runs inside the Codespace, and the Codespace forwards its port 5000, so it opens in a new tab of your own browser." },
    { id: "p-batch", cmd: "batch", kind: "program", name: "Daily job", lines: ["Daily", "job"], x: 514, y: 104, w: 120, h: 50,
      does: "Makes the forecast the power-buying team receives. The schedule runs it every day at the 1 p.m. issue time." },
    { id: "o-batch", cmd: "batch", kind: "output", name: "Tomorrow's forecast", lines: ["Forecast and", "drift report"], x: 650, y: 104, w: 100, h: 50,
      does: "A forecast in megawatts for every hour of the next day and every operator, added to the prediction log, and a drift report. The accuracy report waits until there are scored forecasts, so it's missing on the first day." },
    { id: "registry", cmd: null, kind: "store", name: "Registry and run records", lines: ["Registry and run records (mlflow.db)"], x: 10, y: 226, w: 740, h: 44,
      does: "The system's memory: every model version, which one is champion, and a record of every pipeline run. It's a small database file in the repository folder. All three programs use it, which is why the daily job never needs to be told which model to use." },
  ];

  // Links between a column and the registry: the pipeline writes, the other two read.
  const LINKS = [
    { cmd: "pipeline", d: "M70 156 V224", label: "writes", lx: 78, ly: 196 },
    { cmd: "mlflow", d: "M322 224 V156", label: "reads", lx: 330, ly: 196 },
    { cmd: "batch", d: "M574 224 V156", label: "asks for the champion", lx: 582, ly: 196 },
  ];

  function describeCommand(id) {
    return COMMANDS.find(function (c) { return c.id === id; }) || null;
  }
  function describePart(id) {
    return PARTS.find(function (p) { return p.id === id; }) || null;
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
    const svg = el("svg", {
      viewBox: "0 0 " + VIEW.width + " " + VIEW.height, class: "cr-svg", role: "group",
      "aria-label": "The three commands you type in the Codespace, and the registry they share. Choose a command or a part to read about it below.",
    }, root);
    const defs = el("defs", {}, svg);
    const marker = el("marker", {
      id: "cr-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse",
    }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", fill: "#868e96" }, marker);

    el("text", { x: 10, y: 14, class: "cr-header" }, svg).textContent = "WHAT YOU TYPE IN THE TERMINAL";
    el("text", { x: 92, y: 96, class: "cr-header" }, svg).textContent = "WHAT IT STARTS";
    el("text", { x: 92, y: 218, class: "cr-header" }, svg).textContent = "THE MEMORY ALL THREE SHARE";

    const panel = html("div", "cr-panel");
    panel.setAttribute("aria-live", "polite");
    panel.id = "cr-panel-" + Math.random().toString(36).slice(2, 8);

    const groups = { pipeline: [], mlflow: [], batch: [] };
    const chips = {};

    COMMANDS.forEach(function (c) {
      const g = el("g", {
        class: "cr-chip", tabindex: 0, role: "button", "aria-label": "Command " + c.n + ": " + c.short,
        "aria-controls": panel.id, "data-id": c.id,
      }, svg);
      el("rect", { x: c.x, y: 22, width: 236, height: 46, rx: 8 }, g);
      el("circle", { cx: c.x + 20, cy: 45, r: 12, class: "cr-num" }, g);
      el("text", { x: c.x + 20, y: 50, class: "cr-num-text" }, g).textContent = String(c.n);
      el("text", { x: c.x + 40, y: 41, class: "cr-chip-title" }, g).textContent = c.short;
      el("text", { x: c.x + 40, y: 58, class: "cr-chip-code" }, g).textContent = c.chip;
      el("path", { d: "M" + (c.x + 60) + " 70 V102", class: "cr-flow", "marker-end": "url(#cr-arrow)" }, svg);
      chips[c.id] = g;
      groups[c.id].push(g);
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { showCommand(c.id); });
      });
    });

    const nodes = {};
    PARTS.forEach(function (p) {
      const g = el("g", {
        class: "cr-part cr-" + p.kind, tabindex: 0, role: "button", "aria-label": p.name, "aria-controls": panel.id, "data-id": p.id,
      }, svg);
      el("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: 8 }, g);
      const top = p.y + p.h / 2 + 5 - (p.lines.length - 1) * 8;
      p.lines.forEach(function (t, k) {
        el("text", { x: p.x + p.w / 2, y: top + k * 16, class: "cr-label" }, g).textContent = t;
      });
      nodes[p.id] = g;
      if (p.cmd) groups[p.cmd].push(g);
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { showPart(p.id); });
      });
    });

    COMMANDS.forEach(function (c) {
      const prog = describePart("p-" + c.id), out = describePart("o-" + c.id);
      const a = el("path", { d: "M" + (prog.x + prog.w + 2) + " 129 H" + (out.x - 2), class: "cr-flow", "marker-end": "url(#cr-arrow)" }, svg);
      groups[c.id].push(a);
    });
    LINKS.forEach(function (l) {
      const a = el("path", { d: l.d, class: "cr-flow cr-link", "marker-end": "url(#cr-arrow)" }, svg);
      const t = el("text", { x: l.lx, y: l.ly, class: "cr-note" }, svg);
      t.textContent = l.label;
      groups[l.cmd].push(a, t);
    });
    el("text", { x: VIEW.width / 2, y: 296, class: "cr-note cr-center" }, svg).textContent =
      "Everything above runs inside your Codespace, except the browser tab, which opens on your own screen.";

    function light(cmd) {
      root.classList.add("cr-chosen");
      Object.keys(groups).forEach(function (k) {
        groups[k].forEach(function (n) { n.classList.toggle("cr-on", k === cmd); });
      });
    }
    function clearActive() {
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.remove("cr-active"); });
      Object.keys(chips).forEach(function (k) { chips[k].classList.remove("cr-active"); });
    }
    function rows(list) {
      panel.innerHTML = "";
      list.forEach(function (row, i) {
        if (i === 0) { html("p", "cr-name", panel, row); return; }
        const p = html("p", "cr-row", panel);
        html("strong", "", p, row[0] + ": ");
        if (row[2]) html("code", "", p, row[1]);
        else p.appendChild(document.createTextNode(row[1]));
      });
    }
    function showCommand(id) {
      const c = describeCommand(id);
      clearActive();
      chips[id].classList.add("cr-active");
      light(id);
      rows([c.n + ". " + c.short, ["You type", c.type, true], ["Behind the scenes", c.behind], ["What you'll see", c.see]]);
    }
    function showPart(id) {
      const p = describePart(id);
      clearActive();
      nodes[id].classList.add("cr-active");
      if (p.cmd) light(p.cmd);
      else {
        root.classList.add("cr-chosen");
        Object.keys(groups).forEach(function (k) { groups[k].forEach(function (n) { n.classList.add("cr-on"); }); });
      }
      rows([p.name, ["What it is", p.does]]);
    }

    html("p", "cr-hint", panel,
      "Hover over a command, tab to it, or tap it, to see what it does behind the scenes. The registry along the bottom connects all three.");
    root.appendChild(panel);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { COMMANDS: COMMANDS, PARTS: PARTS, LINKS: LINKS, VIEW: VIEW, describeCommand: describeCommand, describePart: describePart };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".codespace-run").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
