// Pull request flow, for Changing the System Through a Pull Request.
//
// Markup:
//   <div class="pr-flow"></div>
//
// Draws the pull request workflow: main along the top, a branch that splits off below
// it, and six steps from the issue to the merge. Hovering over a step, tabbing to it,
// or tapping it on a phone fills the panel under the drawing with what the step is,
// why ML teams bother with it, who usually does it, and what you do for it in this
// lesson. The last step shown stays in the panel, so a reader can move the pointer
// away and keep reading.
//
// The steps and the lookup are exported and tested in tests/widgets/.
(function () {
  const VIEW = { width: 760, height: 230 };

  const COLORS = {
    plan: "#868e96",
    work: "#e8590c",
    check: "#d6336c",
    done: "#198754",
  };

  // Each step: where its box sits, its colour, and the panel's text.
  const STEPS = [
    {
      id: "issue", name: "1. Issue", color: "plan", x: 20, y: 60, w: 120, h: 44,
      what: "A note in the repository that describes a problem or a request, written before anyone changes anything.",
      why: "In an ML system a one-line settings change can change what the model learns. The issue records why the change was asked for, so a future teammate who wonders why a rule looks the way it does can find out in one click.",
      who: "Anyone: a product owner with a request, a data engineer who spotted bad data, a user who reported a strange forecast.",
      lesson: "You open issue #1, asking to tighten CAISO's demand ceiling to 55,000 MW.",
    },
    {
      id: "branch", name: "2. Branch", color: "work", x: 150, y: 160, w: 130, h: 44,
      what: "A separate line of commits (saved changes) off to the side of main, the version everyone uses.",
      why: "The daily forecast runs from main. Working on a branch means a half-finished or wrong change can't reach a forecast while it's being worked on.",
      who: "Whoever makes the change, usually the data engineer, data scientist or ML engineer who owns that part of the system.",
      lesson: "You edit config/validation.yaml in the browser and commit it to a branch called tighten-caiso-ceiling.",
    },
    {
      id: "pr", name: "3. Pull request", color: "work", x: 290, y: 160, w: 150, h: 44,
      what: "A request to merge the branch into main. It shows exactly which lines changed, and gives everyone one place to discuss them.",
      why: "It turns a change into something a team can see and question before it's live. On a system that people plan around, that's the difference between a reviewed decision and a surprise.",
      who: "The person who made the change opens it, and asks a teammate to review it.",
      lesson: "You open the pull request with Closes #1 in its description, and read the one changed number under Files changed.",
    },
    {
      id: "checks", name: "4. Checks", color: "check", x: 450, y: 160, w: 120, h: 44,
      what: "Automatic tests that run on a fresh machine every time the pull request changes. This is continuous integration, or CI.",
      why: "They catch broken code and broken rules within minutes, with no one having to remember to run them. They can only catch what someone thought to test for, though.",
      who: "Nobody runs them by hand. GitHub Actions runs them, and an ML engineer usually writes and maintains them (stage 6).",
      lesson: "The reference system's tests pass on your change. They would also pass on a ceiling set too low, which is why the review comes next.",
    },
    {
      id: "review", name: "5. Review", color: "check", x: 580, y: 160, w: 160, h: 44,
      what: "A person looks at what the change does, not only whether the code runs, and records what they found in the pull request.",
      why: "In ML the question is often whether the data still makes sense after the change, and no test knows that. A review that runs the data is the only thing that catches it.",
      who: "A teammate who didn't make the change: often a data scientist for a modeling change, or the owner of the data for a data rule.",
      lesson: "You run the pipeline notebook on your branch and confirm the new ceiling drops no real hours.",
    },
    {
      id: "merge", name: "6. Merge", color: "done", x: 620, y: 60, w: 120, h: 44,
      what: "Adding the branch's commits to main, once the review is done and the checks pass.",
      why: "Only now does the change reach the version the system runs from. Because every merge is recorded, a bad one can be undone precisely, even months later.",
      who: "Usually the person who made the change, after a reviewer approves it. Some teams let only owners merge.",
      lesson: "You merge, the issue closes itself, and you rerun the notebook on main to confirm the new ceiling is live and every real hour is kept.",
    },
  ];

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

  function build(root) {
    const svg = el("svg", {
      viewBox: "0 0 " + VIEW.width + " " + VIEW.height,
      class: "pf-svg",
      role: "group",
      "aria-label": "The pull request workflow, from an issue to a merge. Choose a step to read about it below.",
    });
    const defs = el("defs", {}, svg);
    const marker = el("marker", {
      id: "pf-arrowhead", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse",
    }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 z", fill: "#868e96" }, marker);

    el("text", { x: 20, y: 30, class: "pf-header" }, svg).textContent = "main";
    el("line", { x1: 70, y1: 26, x2: 740, y2: 26, class: "pf-main" }, svg);
    // The branch leaves main just after the issue and runs under the work steps.
    el("path", { d: "M110 26 C135 26 130 182 150 182", class: "pf-branch" }, svg);
    el("circle", { cx: 110, cy: 26, r: 7, class: "pf-dot" }, svg);
    el("circle", { cx: 680, cy: 26, r: 9, class: "pf-dot pf-dot-merge" }, svg);
    el("text", { x: 395, y: 144, class: "pf-note" }, svg).textContent = "off to the side: main is untouched until the merge";
    el("path", { d: "M660 158 V108", class: "pf-arrow", "marker-end": "url(#pf-arrowhead)" }, svg);
    el("path", { d: "M680 58 V38", class: "pf-arrow", "marker-end": "url(#pf-arrowhead)" }, svg);

    const panel = document.createElement("div");
    panel.className = "pf-panel";
    panel.setAttribute("aria-live", "polite");
    panel.id = "pf-panel-" + Math.random().toString(36).slice(2, 8);

    const nodes = {};
    STEPS.forEach(function (step) {
      const g = el("g", {
        class: "pf-step", tabindex: 0, role: "button", "aria-label": step.name, "aria-controls": panel.id, "data-id": step.id,
      }, svg);
      el("rect", { x: step.x, y: step.y, width: step.w, height: step.h, rx: 8, fill: COLORS[step.color] }, g);
      el("text", { x: step.x + step.w / 2, y: step.y + step.h / 2 + 5, class: "pf-label" }, g).textContent = step.name;
      nodes[step.id] = g;
      ["pointerenter", "focus", "click"].forEach(function (ev) {
        g.addEventListener(ev, function () { show(step.id); });
      });
    });

    function show(id) {
      const step = describe(id);
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("pf-active", k === id); });
      root.classList.add("pf-chosen");
      panel.innerHTML = "";
      const head = document.createElement("p");
      head.className = "pf-name";
      head.style.setProperty("--pf-chip", COLORS[step.color]);
      head.textContent = step.name.replace(/^\d+\.\s*/, "");
      panel.appendChild(head);
      [["What it is", step.what], ["Why ML teams bother", step.why], ["Who usually does it", step.who], ["In this lesson", step.lesson]].forEach(function (row) {
        const p = document.createElement("p");
        p.className = "pf-row";
        const b = document.createElement("strong");
        b.textContent = row[0] + ": ";
        p.appendChild(b);
        p.appendChild(document.createTextNode(row[1]));
        panel.appendChild(p);
      });
    }

    const hint = document.createElement("p");
    hint.className = "pf-hint";
    hint.textContent = "Hover over a step, tab to it, or tap it, to see what it is, why ML teams bother with it, who does it, and what you'll do for it below.";
    panel.appendChild(hint);

    root.appendChild(svg);
    root.appendChild(panel);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { STEPS: STEPS, VIEW: VIEW, COLORS: COLORS, describe: describe };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".pr-flow").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
