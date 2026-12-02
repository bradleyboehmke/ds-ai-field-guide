// Branch tracer, for the Conditional Statements lesson.
//
// Markup:
//   <div class="branch-tracer" data-values="5.99,1.0,4.0,10.0,12.5,0.0"></div>
//   <div class="branch-tracer" data-mode="select" data-values="..." data-preset="assistant"></div>
//
// The learner builds a chain of tests on `sales_value` (an operator, a number and
// a label for each `if` or `elif`, and an optional `else`) and sees what it does
// to a short list of values from transactions.csv.
//
// The default mode ("if") shows an if/elif/else block for one value, the way
// Python runs it: tests are checked top to bottom, the first True one runs, and
// the tests below it are never checked (marked "not checked"). Click a value to
// see its code and what it prints. With no else, a value no test catches prints
// nothing.
//
// data-mode="select" shows the same chain as np.select over a one-column
// DataFrame. np.select works out every condition for every row, then gives each
// row the choice of the first True one, or the default. The default is always
// shown: without it, np.select's default of 0 can't share a column with text
// labels and numpy raises a TypeError, which this widget doesn't reproduce.
//
// JavaScript and Python compare floats the same way, so the marks match what the
// notebook gives. compute() is exported and tested against real Python and numpy
// (tests/widgets/branch-tracer.test.js).
(function () {
  const OPS = [">", ">=", "<", "<=", "==", "!="];
  const PRESETS = {
    "in-order": { name: "Tiers in order", elseLabel: "small",
      branches: [[">", "10", "large"], [">", "5", "medium"]] },
    "out-of-order": { name: "Tiers out of order", elseLabel: "small",
      branches: [[">", "5", "medium"], [">", "10", "large"]] },
    "assistant": { name: "Under 5, 5 to 10, over 10", elseLabel: "large",
      branches: [["<", "5", "small"], ["<=", "10", "medium"]] },
    "no-sale": { name: "$0 first", elseLabel: "large",
      branches: [["==", "0", "no sale"], ["<", "5", "small"], ["<=", "10", "medium"]] },
    "no-else": { name: "No else", elseLabel: null,
      branches: [[">", "10", "large"], [">", "5", "medium"]] },
  };

  const NOTE = "The tracer reads numbers like 10, 4.99 or -1. Try anything else in your notebook.";

  // True when Python would read the text as a number on the line.
  function isNumber(text) {
    return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(String(text).trim());
  }
  // Labels go inside '...', so keep letters, digits, spaces and hyphens.
  function cleanLabel(text) {
    const t = String(text).replace(/[^A-Za-z0-9 \-]/g, "").trim();
    return t || "label";
  }
  function test(value, op, threshold) {
    switch (op) {
      case ">": return value > threshold;
      case ">=": return value >= threshold;
      case "<": return value < threshold;
      case "<=": return value <= threshold;
      case "==": return value === threshold;
      default: return value !== threshold;
    }
  }

  // spec: {mode: "if" | "select", branches: [{op, value, label}], elseLabel
  // (string, or null for no else), values: [text], selected: index}.
  // Returns {code: [line], rows: [{value, tests, branch, label}], prints,
  // chosenLines: [line index], note}. note is null, or, when a value or a test's
  // number isn't one Python would read, a short message (and nothing else is
  // filled in). tests[i] is true, false, or null when Python
  // never checks it; branch is the index of the test that ran, "else", or null.
  function compute(spec) {
    const isSelect = spec.mode === "select";
    const readable = spec.values.every(isNumber) &&
      spec.branches.every(function (b) { return isNumber(b.value); });
    if (!readable) return { code: [], rows: [], prints: [], chosenLines: [], note: NOTE };
    const branches = spec.branches.map(function (b) {
      return { op: OPS.includes(b.op) ? b.op : ">", value: String(b.value).trim(), label: cleanLabel(b.label) };
    });
    const elseLabel = isSelect ? cleanLabel(spec.elseLabel || "other")
      : spec.elseLabel === null || spec.elseLabel === undefined ? null : cleanLabel(spec.elseLabel);
    const values = spec.values.map(function (v) { return String(v).trim(); });

    const rows = values.map(function (v) {
      const x = Number(v);
      let done = false, branch = null;
      const tests = branches.map(function (b, i) {
        if (done && !isSelect) return null;
        const r = test(x, b.op, Number(b.value));
        if (r && !done) { done = true; branch = i; }
        return r;
      });
      if (branch === null && elseLabel !== null) branch = "else";
      const label = branch === null ? null : branch === "else" ? elseLabel : branches[branch].label;
      return { value: v, tests: tests, branch: branch, label: label };
    });

    const code = [], chosenLines = [];
    const sel = Math.min(Math.max(0, spec.selected || 0), values.length - 1);
    if (isSelect) {
      code.push("conditions = [");
      branches.forEach(function (b) { code.push("    transactions['sales_value'] " + b.op + " " + b.value + ","); });
      code.push("]");
      code.push("choices = [" + branches.map(function (b) { return "'" + b.label + "'"; }).join(", ") + "]");
      code.push("transactions['size'] = np.select(conditions, choices, default='" + elseLabel + "')");
      return { code: code, rows: rows, prints: [], chosenLines: chosenLines, note: null };
    }
    code.push("sales_value = " + values[sel]);
    const picked = rows[sel].branch;
    branches.forEach(function (b, i) {
      code.push((i ? "elif" : "if") + " sales_value " + b.op + " " + b.value + ":");
      code.push("    print('" + b.label + "')");
      if (picked === i) chosenLines.push(code.length - 1);
    });
    if (elseLabel !== null) {
      code.push("else:");
      code.push("    print('" + elseLabel + "')");
      if (picked === "else") chosenLines.push(code.length - 1);
    }
    return { code: code, rows: rows, prints: rows[sel].label === null ? [] : [rows[sel].label],
             chosenLines: chosenLines, note: null };
  }

  // A branch that some value passes, but never first: an earlier test always
  // catches it. Returns the labels of those branches.
  function shadowed(spec, result) {
    const out = [];
    spec.branches.forEach(function (b, i) {
      const passes = result.rows.some(function (r) {
        return test(Number(r.value), b.op, Number(b.value));
      });
      const wins = result.rows.some(function (r) { return r.branch === i; });
      if (passes && !wins) out.push(cleanLabel(b.label));
    });
    return out;
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const isSelect = root.dataset.mode === "select";
    const values = (root.dataset.values || "5.99,1.0,4.0,10.0,12.5,0.0").split(",").map(function (s) { return s.trim(); });
    let state = { branches: [], elseLabel: null, selected: 0 };

    const presets = el("div", "bt-presets");
    presets.append(el("span", null, "Try:"));
    Object.keys(PRESETS).forEach(function (key) {
      if (isSelect && PRESETS[key].elseLabel === null) return;
      const b = el("button", null, PRESETS[key].name); b.type = "button";
      b.addEventListener("click", function () { load(key); });
      presets.append(b);
    });

    const editor = el("div", "bt-editor");
    const addBtn = el("button", "bt-add", isSelect ? "+ condition" : "+ elif"); addBtn.type = "button";
    const elseWrap = el("label", "bt-else");
    const elseBox = el("input"); elseBox.type = "checkbox";
    const elseInput = el("input"); elseInput.type = "text";
    elseWrap.append(elseBox, el("span", null, isSelect ? "default=" : "else:"), elseInput);
    if (isSelect) elseBox.hidden = true;
    const controls = el("div", "bt-controls");
    controls.append(addBtn, elseWrap);

    const table = el("table", "bt-table");
    const codeHead = el("p", "bt-caption");
    const code = el("pre", "bt-code");
    const output = el("pre", "bt-output");
    const verdict = el("p", "bt-verdict");
    root.append(presets, editor, controls, table, codeHead, code);
    if (!isSelect) root.append(output);
    root.append(verdict);

    function load(key) {
      const p = PRESETS[key];
      state.branches = p.branches.map(function (b) { return { op: b[0], value: b[1], label: b[2] }; });
      state.elseLabel = p.elseLabel;
      elseBox.checked = p.elseLabel !== null || isSelect;
      elseInput.value = p.elseLabel === null ? "small" : p.elseLabel;
      drawEditor(); update();
    }

    function drawEditor() {
      editor.replaceChildren();
      state.branches.forEach(function (b, i) {
        const row = el("div", "bt-branch");
        row.append(el("code", "bt-kw", isSelect ? "sales_value" : (i ? "elif" : "if") + " sales_value"));
        const op = el("select");
        OPS.forEach(function (o) { const opt = el("option", null, o); opt.value = o; op.append(opt); });
        op.value = b.op;
        const num = el("input"); num.type = "text"; num.inputMode = "decimal"; num.value = b.value; num.className = "bt-num";
        const lab = el("input"); lab.type = "text"; lab.value = b.label; lab.className = "bt-lab";
        lab.setAttribute("aria-label", "label for test " + (i + 1));
        num.setAttribute("aria-label", "number for test " + (i + 1));
        op.setAttribute("aria-label", "comparison for test " + (i + 1));
        const rm = el("button", "bt-rm", "×"); rm.type = "button"; rm.title = "Remove this test";
        rm.disabled = state.branches.length < 2;
        op.addEventListener("change", function () { b.op = op.value; update(); });
        num.addEventListener("input", function () { b.value = num.value; update(); });
        lab.addEventListener("input", function () { b.label = lab.value; update(); });
        rm.addEventListener("click", function () { state.branches.splice(i, 1); drawEditor(); update(); });
        row.append(op, num, el("span", "bt-arrow", "→"), lab, rm);
        editor.append(row);
      });
      addBtn.disabled = state.branches.length >= 4;
    }

    addBtn.addEventListener("click", function () {
      state.branches.push({ op: ">", value: "0", label: "new" });
      drawEditor(); update();
    });
    elseBox.addEventListener("change", update);
    elseInput.addEventListener("input", update);

    function update() {
      state.elseLabel = isSelect || elseBox.checked ? elseInput.value : null;
      elseInput.disabled = !isSelect && !elseBox.checked;
      const spec = { mode: isSelect ? "select" : "if", branches: state.branches, elseLabel: state.elseLabel,
                     values: values, selected: state.selected };
      const r = compute(spec);
      table.hidden = codeHead.hidden = code.hidden = output.hidden = !!r.note;
      if (r.note) {
        verdict.textContent = r.note;
        verdict.className = "bt-verdict bad";
        return;
      }

      // The values, a mark per test, and the label each one gets.
      table.replaceChildren();
      const head = el("tr");
      head.append(el("th", null, "sales_value"));
      state.branches.forEach(function (b, i) {
        head.append(el("th", null, (isSelect ? "" : i ? "elif " : "if ") + b.op + " " + String(b.value).trim()));
      });
      head.append(el("th", null, isSelect ? "size" : "prints"));
      const thead = el("thead"); thead.append(head);
      const tbody = el("tbody");
      r.rows.forEach(function (row, ri) {
        const tr = el("tr");
        if (!isSelect) {
          tr.tabIndex = 0;
          tr.classList.toggle("bt-selected", ri === state.selected);
          const pick = function () { state.selected = ri; update(); };
          tr.addEventListener("click", pick);
          tr.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
        }
        tr.append(el("td", "bt-val", row.value));
        row.tests.forEach(function (t, ti) {
          const cell = el("td", "bt-mark " + (t === null ? "skip" : t ? "yes" : "no"),
                          t === null ? "not checked" : t ? "✓ True" : "✗ False");
          if (row.branch === ti) cell.classList.add("bt-win");
          tr.append(cell);
        });
        const lab = el("td", "bt-label", row.label === null ? "(nothing)" : row.label);
        if (row.label === null) lab.classList.add("bt-none");
        tr.append(lab);
        tbody.append(tr);
      });
      table.append(thead, tbody);

      codeHead.textContent = isSelect
        ? "The same chain on the whole column:"
        : "The code for sales_value = " + r.rows[state.selected].value + " (click a row to change it):";
      code.replaceChildren();
      r.code.forEach(function (line, i) {
        if (i) code.append("\n");
        code.append(el("span", r.chosenLines.includes(i) ? "bt-line bt-run" : "bt-line", line));
      });
      if (!isSelect) {
        output.textContent = r.prints.length ? r.prints.join("\n") : "(prints nothing: no test was True, and there's no else)";
        output.classList.toggle("bt-empty", !r.prints.length);
      }

      const hidden = shadowed(spec, r);
      const blank = r.rows.filter(function (row) { return row.label === null; }).length;
      let msg, bad = false;
      if (hidden.length) {
        bad = true;
        msg = "Some values pass the test for '" + hidden.join("', '") + "', but never first: a test above catches them, so that label never appears. Order matters.";
      } else if (blank) {
        bad = true;
        msg = blank + " of " + r.rows.length + " values pass no test, and there's no else, so nothing happens for them.";
      } else {
        msg = isSelect
          ? "np.select works out every condition, then gives each row the choice of its first True one, or the default."
          : "Python checks the tests from the top and runs only the first True one. Everything below it is skipped.";
      }
      verdict.textContent = msg;
      verdict.className = "bt-verdict " + (bad ? "bad" : "ok");
    }

    load(root.dataset.preset && PRESETS[root.dataset.preset] ? root.dataset.preset : "in-order");
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { compute: compute };
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".branch-tracer").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
