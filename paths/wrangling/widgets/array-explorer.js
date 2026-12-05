// Array explorer, for the NumPy Arrays lesson ("Boolean masks").
//
// Markup: <div class="array-explorer"></div>
//
// Shows the lesson's six houses as lanes, one column per position: `prices`,
// `sqft`, and, for the line being run, the mask or the result of `prices / sqft`.
// Lines between the prices and sqft lanes connect each house to its square
// footage. "Shuffle sqft" types the square footages in a different order: the
// lines cross and turn red, but the output stays calm, six numbers and no error.
// "Drop the last value" leaves sqft one short, which does raise an error.
// Threshold buttons set `mask = prices > T`. The cells a line touches are marked,
// and below the lanes are the lines it ran and what NumPy prints.
//
// It isn't NumPy. It runs only the states and lines on its buttons, every one of
// them recorded from real NumPy and checked in tests/widgets/array-explorer.test.js.
(function () {
  const PRICES = [215000, 105000, 172000, 244000, 189900, 195500];
  const IN_ORDER = [1656, 896, 1329, 2110, 1629, 1604];
  // For each state, the house (position in IN_ORDER) whose square footage sits at
  // each position of sqft.
  const OWNERS = {
    "in order": [0, 1, 2, 3, 4, 5],
    "shuffled": [4, 2, 1, 0, 5, 3],
    "short": [0, 1, 2, 3, 4],
  };
  const STATES = ["in order", "shuffled", "short"];
  const STATE_LABELS = { "in order": "In order", "shuffled": "Shuffle sqft", "short": "Drop the last value" };
  const THRESHOLDS = [150000, 190000, 195500, 250000];
  const LINES = ["(prices / sqft).round(2)", "mask", "prices[mask]", "sqft[mask]", "mask.sum()"];

  const owners = function (state) { return OWNERS[state].slice(); };
  const sqftOf = function (state) { return OWNERS[state].map(function (h) { return IN_ORDER[h]; }); };
  const range = function (n) { return Array.from({ length: n }, function (_, i) { return i; }); };

  // ---------- NumPy's printing ----------
  // Round half to even at 2 decimals, as ndarray.round(2) does (it scales by 100
  // and rounds with rint).
  function round2(x) {
    const y = x * 100;
    const f = Math.floor(y);
    const d = y - f;
    const r = d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1);
    return r / 100;
  }
  // repr() of a 1-D array of int64, bool or float64. Every value is padded to the
  // same width, as NumPy does. The longest repr here is under NumPy's 75-character
  // line width, so nothing wraps.
  function arrayRepr(values, dtype) {
    if (!values.length) return "array([], dtype=" + dtype + ")";
    let cells;
    if (dtype === "bool") {
      cells = values.map(function (v) { return (v ? "True" : "False").padStart(5); });
    } else if (dtype === "int64") {
      const w = Math.max.apply(null, values.map(function (v) { return String(v).length; }));
      cells = values.map(function (v) { return String(v).padStart(w); });
    } else {
      // float64: shortest digits per value, integer parts right-aligned and
      // fractions padded with spaces; a whole number keeps its trailing dot.
      const parts = values.map(function (v) { const s = String(v).split("."); return [s[0], s[1] || ""]; });
      const iw = Math.max.apply(null, parts.map(function (p) { return p[0].length; }));
      const fw = Math.max.apply(null, parts.map(function (p) { return p[1].length; }));
      cells = parts.map(function (p) { return p[0].padStart(iw) + "." + p[1].padEnd(fw); });
    }
    return "array([" + cells.join(", ") + "])";
  }

  // ---------- the lines ----------
  function evaluate(c) {
    const sqft = sqftOf(c.sqft);
    const mask = PRICES.map(function (p) { return p > c.threshold; });
    const kept = range(6).filter(function (i) { return mask[i]; });
    const r = { kept: kept, marks: { prices: [], sqft: [], mask: false }, lanes: [] };
    if (c.line === "(prices / sqft).round(2)") {
      r.marks.prices = range(6);
      r.marks.sqft = range(sqft.length);
      if (sqft.length !== PRICES.length) {
        r.error = "ValueError: operands could not be broadcast together with shapes (" + PRICES.length + ",) (" + sqft.length + ",) ";
        return r;
      }
      r.result = PRICES.map(function (p, i) { return round2(p / sqft[i]); });
      r.output = arrayRepr(r.result, "float64");
      r.lanes = ["result"];
      return r;
    }
    r.marks.mask = true;
    r.lanes = ["mask"];
    if (c.line === "mask") {
      r.marks.prices = range(6);   // prices > T asks every price
      r.output = arrayRepr(mask, "bool");
    } else if (c.line === "prices[mask]") {
      r.marks.prices = kept;
      r.output = arrayRepr(kept.map(function (i) { return PRICES[i]; }), "int64");
    } else if (c.line === "sqft[mask]") {
      if (sqft.length !== mask.length) {
        r.error = "IndexError: boolean index did not match indexed array along axis 0; size of axis is "
          + sqft.length + " but size of corresponding boolean axis is " + mask.length;
        return r;
      }
      r.marks.sqft = kept;
      r.output = arrayRepr(kept.map(function (i) { return sqft[i]; }), "int64");
    } else if (c.line === "mask.sum()") {
      r.marks.prices = range(6);
      r.output = "np.int64(" + kept.length + ")";
    }
    return r;
  }

  // The lines a notebook would run to reach this state, the case's line last.
  function codeLines(c) {
    const lines = ["prices = np.array([" + PRICES.join(", ") + "])", "sqft = np.array([" + sqftOf(c.sqft).join(", ") + "])"];
    if (c.line !== "(prices / sqft).round(2)") lines.push("mask = prices > " + c.threshold);
    lines.push(c.line);
    return lines;
  }

  const money = function (n) { return "$" + n.toLocaleString("en-US"); };
  const plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  // The polite live line: what the reader sees, in words.
  function describe(c) {
    const r = evaluate(c);
    const own = OWNERS[c.sqft];
    const wrong = own.filter(function (h, i) { return h !== i; }).length;
    if (r.error) {
      return "sqft has " + own.length + " values and prices has 6, so NumPy can't pair them by position and raises "
        + r.error.split(":")[0] + ".";
    }
    if (c.line === "(prices / sqft).round(2)") {
      if (wrong) {
        return "sqft is shuffled: " + wrong + " of 6 houses are divided by another house's square footage. "
          + "NumPy still gives 6 numbers and no error.";
      }
      return "Each price is divided by the square footage in the same position: 6 numbers, one per house.";
    }
    const n = r.kept.length;
    const lead = "mask = prices > " + money(c.threshold) + " is True for " + plural(n, "house", "houses") + ". ";
    if (c.line === "mask") return lead + "One True or False per house, in the same order as prices.";
    if (c.line === "mask.sum()") return lead + "Each True counts as 1, so the sum is " + n + ".";
    if (c.line === "prices[mask]") return lead + "prices[mask] keeps those " + plural(n, "price", "prices") + ".";
    const strays = r.kept.filter(function (i) { return own[i] !== i; }).length;
    return lead + "sqft[mask] keeps the square footage at those positions"
      + (strays ? ": " + strays + " of them belong to other houses, and there's no error." : ", one per house.");
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { evaluate: evaluate, codeLines: codeLines, owners: owners, describe: describe,
                       STATES: STATES, THRESHOLDS: THRESHOLDS, LINES: LINES };
    return;
  }

  // ---------- page ----------
  const SVG = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function choice(parent, label, items, textOf, codeStyle, onPick) {
    const row = parent.appendChild(el("div", "ax-row"));
    row.appendChild(el("span", "ax-label", label));
    const buttons = items.map(function (item) {
      const b = row.appendChild(el("button", codeStyle ? "ax-code-btn" : "", textOf(item)));
      b.type = "button";
      b.addEventListener("click", function () { onPick(item); });
      return b;
    });
    return function (current) {
      buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(items[i] === current)); });
    };
  }

  function mount(root) {
    const state = { sqft: "in order", threshold: 190000, line: LINES[0] };
    const controls = root.appendChild(el("div", "ax-controls"));
    const pressSqft = choice(controls, "sqft:", STATES, function (s) { return STATE_LABELS[s]; }, false,
      function (s) { state.sqft = s; render(); });
    const pressT = choice(controls, "mask = prices >", THRESHOLDS, function (t) { return t.toLocaleString("en-US"); }, false,
      function (t) { state.threshold = t; if (state.line === LINES[0]) state.line = "mask"; render(); });
    const pressLine = choice(controls, "Run:", LINES, function (l) { return l; }, true,
      function (l) { state.line = l; render(); });

    const lanes = root.appendChild(el("div", "ax-lanes"));
    lanes.setAttribute("role", "img");
    const code = root.appendChild(el("pre", "ax-code"));
    const out = root.appendChild(el("pre", "ax-out"));
    const live = root.appendChild(el("p", "ax-live"));
    live.setAttribute("aria-live", "polite");
    live.id = "ax-live-" + Math.random().toString(36).slice(2);
    lanes.setAttribute("aria-describedby", live.id);

    function lane(label, values) {
      lanes.appendChild(el("div", "ax-lane-label", label));
      values.forEach(function (v) {
        if (v === null) { lanes.appendChild(el("div", "ax-cell ax-empty", "")); return; }
        const c = lanes.appendChild(el("div", "ax-cell " + (v.cls || "")));
        if (v.tick) c.appendChild(el("span", "ax-tick", v.tick + " "));
        c.appendChild(document.createTextNode(v.text));
      });
    }
    function connectors(own) {
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "ax-links");
      svg.setAttribute("viewBox", "0 0 600 24");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      own.forEach(function (house, pos) {
        const l = document.createElementNS(SVG, "line");
        l.setAttribute("x1", house * 100 + 50); l.setAttribute("y1", 0);
        l.setAttribute("x2", pos * 100 + 50); l.setAttribute("y2", 24);
        l.setAttribute("class", house === pos ? "ax-link" : "ax-link ax-crossed");
        l.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(l);
      });
      lanes.appendChild(svg);
    }

    function render() {
      const r = evaluate(state);
      const own = OWNERS[state.sqft];
      const sqft = sqftOf(state.sqft);
      const fade = state.line === "prices[mask]" || state.line === "sqft[mask]";
      const cellCls = function (i, marked) {
        return [marked.includes(i) ? "ax-mark" : "", fade && marked.length && !r.kept.includes(i) ? "ax-fade" : ""].join(" ");
      };
      lanes.replaceChildren();
      range(6).forEach(function (i) { lanes.appendChild(el("div", "ax-pos", String(i))); });
      lane("prices", PRICES.map(function (p, i) { return { text: String(p), cls: cellCls(i, r.marks.prices) }; }));
      connectors(own);
      lane("sqft", range(6).map(function (i) {
        if (i >= sqft.length) return null;
        return { text: String(sqft[i]), cls: cellCls(i, r.marks.sqft) + (own[i] !== i ? " ax-stray" : "") };
      }));
      if (r.lanes.includes("mask")) {
        lane("mask = prices > " + state.threshold, PRICES.map(function (p, i) {
          const t = r.kept.includes(i);
          return { tick: t ? "\u2713" : "\u2717", text: t ? "True" : "False", cls: t ? "ax-true" : "ax-false" };
        }));
      }
      if (r.lanes.includes("result")) {
        lane("(prices / sqft).round(2)", r.result.map(function (v) { return { text: String(v) }; }));
      }
      code.textContent = codeLines(state).join("\n");
      out.textContent = r.error || r.output;
      out.classList.toggle("ax-error", Boolean(r.error));
      live.textContent = describe(state);
      lanes.setAttribute("aria-label", "Lanes for the six houses: prices, sqft"
        + (r.lanes.includes("mask") ? ", the mask" : r.lanes.includes("result") ? ", prices / sqft" : "") + ".");
      pressSqft(state.sqft); pressT(state.threshold); pressLine(state.line);
    }
    render();
  }

  function start() { document.querySelectorAll(".array-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
