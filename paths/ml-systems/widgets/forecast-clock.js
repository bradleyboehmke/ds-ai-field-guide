// Forecast clock, for Framing an ML Problem.
//
// Markup:
//   <div class="forecast-clock"></div>
//
// A timeline, in US Eastern time, of one day's forecast. It marks the issue time
// (1 p.m. Eastern today) and the target day (all 24 hours of tomorrow in the chosen
// operator's own time zone). The reader picks an operator and a target hour, and the
// timeline marks that hour, the newest data the forecast for it may use (48 hours
// before it: demand and the weather forecast made then), and the naive forecast (the
// same hour one week earlier). The text under it says how far ahead of the hour the
// forecast is made, and how much room the 48-hour rule leaves before the issue time.
// The left part of the axis is squeezed, so last week fits beside this week.
//
// Hours are measured from the issue time. Target hour h covers (h - 1):00 to h:00
// in the operator's local time, as EIA numbers them 1-24. The four operators here all
// observe daylight saving time, so their gap to Eastern time is the same all year.
//
// The timing functions are exported and tested in tests/widgets/.
(function () {
  const ISSUE_HOUR_ET = 13;   // 1 p.m. Eastern
  const INPUT_LAG = 48;       // hours between an input and the hour it forecasts
  const NAIVE_LAG = 168;      // the same hour one week earlier

  // Hours behind Eastern time.
  const OPERATORS = [
    { name: "PJM", zone: "Eastern", behind: 0 },
    { name: "ERCOT", zone: "Central", behind: 1 },
    { name: "PSCO", zone: "Mountain", behind: 2 },
    { name: "CAISO", zone: "Pacific", behind: 3 },
  ];

  // Hours from the issue time to the start of target hour h, for an operator.
  // Tomorrow's local midnight is (24 - 13) hours after the issue time in Eastern time,
  // plus however far the operator is behind Eastern.
  function targetStart(op, h) {
    return (24 - ISSUE_HOUR_ET) + op.behind + (h - 1);
  }

  function timing(opName, h) {
    const op = OPERATORS.find(function (o) { return o.name === opName; });
    if (!op || h < 1 || h > 24 || Math.floor(h) !== h) return null;
    const start = targetStart(op, h);
    return {
      operator: op,
      hour: h,
      start: start,
      inputs: start - INPUT_LAG,
      naive: start - NAIVE_LAG,
      lead: start,
      margin: INPUT_LAG - start,
      localLabel: clock(h - 1) + " to " + clock(h % 24) + " " + op.zone + " time",
      easternLabel: clock((h - 1 + op.behind) % 24) + " to " + clock((h + op.behind) % 24) + " Eastern",
    };
  }

  function clock(hour24) {
    const h = ((hour24 % 24) + 24) % 24;
    if (h === 0) return "midnight";
    if (h === 12) return "noon";
    return (h % 12) + (h < 12 ? " a.m." : " p.m.");
  }

  // The axis: hours from the issue time to x positions, squeezing last week.
  const AXIS = {
    left: { from: -162, to: -126, x0: 20, x1: 170 },
    right: { from: -40, to: 42, x0: 210, x1: 740 },
  };
  function xOf(hours) {
    const seg = hours < -80 ? AXIS.left : AXIS.right;
    return seg.x0 + (hours - seg.from) / (seg.to - seg.from) * (seg.x1 - seg.x0);
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent, text) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function build(root) {
    const controls = document.createElement("div");
    controls.className = "fc-controls";

    const opWrap = document.createElement("div");
    opWrap.className = "fc-ops";
    opWrap.setAttribute("role", "group");
    opWrap.setAttribute("aria-label", "Operator");
    const opButtons = OPERATORS.map(function (op) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fc-op";
      b.textContent = op.name + " (" + op.zone + ")";
      b.addEventListener("click", function () { state.op = op.name; draw(); });
      opWrap.appendChild(b);
      return b;
    });

    const hourLabel = document.createElement("label");
    hourLabel.className = "fc-hour";
    const hourText = document.createElement("span");
    const slider = document.createElement("input");
    slider.type = "range"; slider.min = 1; slider.max = 24; slider.step = 1; slider.value = 18;
    slider.addEventListener("input", function () { state.hour = Number(slider.value); draw(); });
    hourLabel.appendChild(hourText);
    hourLabel.appendChild(slider);

    controls.appendChild(opWrap);
    controls.appendChild(hourLabel);

    const svg = el("svg", { viewBox: "0 0 760 190", class: "fc-svg", role: "img" });
    const out = document.createElement("p");
    out.className = "fc-out";
    out.setAttribute("aria-live", "polite");

    root.appendChild(controls);
    root.appendChild(svg);
    root.appendChild(out);

    const state = { op: "CAISO", hour: 18 };

    function draw() {
      const t = timing(state.op, state.hour);
      opButtons.forEach(function (b, i) { b.setAttribute("aria-pressed", OPERATORS[i].name === state.op ? "true" : "false"); });
      hourText.textContent = "Target hour " + t.hour + ": " + t.localLabel;

      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute("aria-label", "Timeline for " + t.operator.name + " target hour " + t.hour +
        ". The forecast is issued " + t.lead + " hours before the hour starts, uses data from 48 hours before it, and the naive forecast copies the same hour a week earlier.");

      // Target day band: tomorrow in the operator's own time.
      const dayStart = targetStart(t.operator, 1), dayEnd = dayStart + 24;
      el("rect", { x: xOf(dayStart), y: 70, width: xOf(dayEnd) - xOf(dayStart), height: 40, rx: 6, class: "fc-day" }, svg);
      el("text", { x: (xOf(dayStart) + xOf(dayEnd)) / 2, y: 62, class: "fc-cap fc-mid" }, svg, "target day: tomorrow, " + t.operator.zone + " time");

      // Axis lines and the break.
      el("line", { x1: AXIS.left.x0, x2: AXIS.left.x1, y1: 120, y2: 120, class: "fc-axis" }, svg);
      el("line", { x1: AXIS.right.x0, x2: AXIS.right.x1, y1: 120, y2: 120, class: "fc-axis" }, svg);
      el("text", { x: (AXIS.left.x1 + AXIS.right.x0) / 2, y: 124, class: "fc-cap fc-mid" }, svg, "···");
      // Eastern midnights, labelled with the day.
      [[-157, "6 days ago"], [-133, "a week ago, ET"], [-37, "yesterday"], [-13, "today"], [11, "tomorrow"], [35, "day after"]].forEach(function (m, i) {
        const x = xOf(m[0]);
        el("line", { x1: x, x2: x, y1: 114, y2: 126, class: "fc-tick" }, svg);
        if (i !== 0) el("text", { x: x + 4, y: 140, class: "fc-cap" }, svg, m[1]);
      });

      // Issue time.
      const xi = xOf(0);
      el("line", { x1: xi, x2: xi, y1: 20, y2: 126, class: "fc-issue" }, svg);
      el("text", { x: xi, y: 14, class: "fc-lab fc-mid fc-issue-t" }, svg, "issue time, 1 p.m. ET");

      // labelX pins a label that would otherwise run off the squeezed left part.
      function mark(hours, cls, label, labelX) {
        const x = xOf(hours);
        const w = Math.max(4, xOf(hours + 1) - x);
        el("rect", { x: x, y: 76, width: w, height: 28, rx: 2, class: cls }, svg);
        el("text", { x: labelX === undefined ? x + w / 2 : labelX, y: 164, class: "fc-lab fc-mid " + cls + "-t" }, svg, label);
      }
      mark(t.naive, "fc-naive", "naive: same hour last week", (AXIS.left.x0 + AXIS.left.x1) / 2);
      mark(t.inputs, "fc-input", "newest data it may use");
      mark(t.start, "fc-target", "hour " + t.hour);

      // Bracket for the lead time.
      el("path", { d: "M" + xi + " 182 H" + xOf(t.start), class: "fc-lead" }, svg);

      out.textContent = "Hour " + t.hour + " for " + t.operator.name + " runs " + t.localLabel + " tomorrow (" + t.easternLabel +
        "). The forecast is made " + t.lead + " hours before it starts, so it may only use demand and a weather forecast from 48 hours before the hour, " +
        t.margin + " hours before the issue time. The naive forecast copies the same hour a week earlier.";
    }

    draw();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { OPERATORS: OPERATORS, timing: timing, clock: clock, xOf: xOf, AXIS: AXIS };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".forecast-clock").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
