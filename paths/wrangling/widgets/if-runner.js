// If runner, for the "Making one decision with if" section of Conditional Statements.
//
// Markup:
//   <div class="if-runner" data-values="12.5,3.49,10.0,0.0"></div>
//
// The learner sets sales_value, changes the test (an operator and a number), adds
// or removes an else, and indents print('done checking') or not. The widget shows
// the code, marks each line as run or skipped, shows the test's True/False value,
// and prints what Python would print.
//
// Blank lines and `else:` have nothing to run, so they're marked neither run nor
// skipped. compute() is exported and tested against real Python with a line
// tracer (tests/widgets/if-runner.test.js).
(function () {
  const OPS = [">", ">=", "<", "<=", "==", "!="];
  const NOTE = "The runner reads numbers like 12.5, 10 or -1. Try anything else in your notebook.";

  // True when Python would read the text as a number on the line.
  function isNumber(text) {
    return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(String(text).trim());
  }
  function compare(value, op, threshold) {
    switch (op) {
      case ">": return value > threshold;
      case ">=": return value >= threshold;
      case "<": return value < threshold;
      case "<=": return value <= threshold;
      case "==": return value === threshold;
      default: return value !== threshold;
    }
  }

  // spec: {value, op, threshold, hasElse, indentDone}. Returns {code: [line],
  // ran: [true | false | null per line], test, prints: [line], note}. note is
  // null, or a short message when value or threshold isn't a number (and then
  // nothing else is filled in).
  function compute(spec) {
    const value = String(spec.value).trim(), threshold = String(spec.threshold).trim();
    if (!isNumber(value) || !isNumber(threshold)) {
      return { code: [], ran: [], test: null, prints: [], note: NOTE };
    }
    const op = OPS.includes(spec.op) ? spec.op : ">";
    const passed = compare(Number(value), op, Number(threshold));
    const lines = [];  // [text, ran, printed text or null]
    lines.push(["sales_value = " + value, true, null]);
    lines.push(["", null, null]);
    lines.push(["if sales_value " + op + " " + threshold + ":", true, null]);
    lines.push(["    print('large purchase')", passed, "large purchase"]);
    if (spec.indentDone) lines.push(["    print('done checking')", passed, "done checking"]);
    if (spec.hasElse) {
      lines.push(["else:", null, null]);
      lines.push(["    print('not a large purchase')", !passed, "not a large purchase"]);
    }
    if (!spec.indentDone) lines.push(["print('done checking')", true, "done checking"]);
    return {
      code: lines.map(function (l) { return l[0]; }),
      ran: lines.map(function (l) { return l[1]; }),
      test: passed,
      prints: lines.filter(function (l) { return l[1] === true && l[2] !== null; })
                   .map(function (l) { return l[2]; }),
      note: null,
    };
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const chips = (root.dataset.values || "12.5,3.49,10.0,0.0").split(",").map(function (s) { return s.trim(); });
    const state = { value: chips[0], op: ">", threshold: "10", hasElse: false, indentDone: false };

    // sales_value = [   ]   Try: 12.5 3.49 ...
    const valueRow = el("div", "ir-row");
    const valueInput = el("input", "ir-num"); valueInput.type = "text"; valueInput.inputMode = "decimal";
    valueInput.setAttribute("aria-label", "sales_value");
    valueRow.append(el("code", null, "sales_value ="), valueInput);
    const chipWrap = el("span", "ir-chips");
    chips.forEach(function (c) {
      const b = el("button", null, c); b.type = "button";
      b.addEventListener("click", function () { state.value = c; valueInput.value = c; update(); });
      chipWrap.append(b);
    });
    valueRow.append(chipWrap);

    // if sales_value [>] [10] :
    const testRow = el("div", "ir-row");
    const opSelect = el("select"); opSelect.setAttribute("aria-label", "comparison");
    OPS.forEach(function (o) { const opt = el("option", null, o); opt.value = o; opSelect.append(opt); });
    const thresholdInput = el("input", "ir-num"); thresholdInput.type = "text"; thresholdInput.inputMode = "decimal";
    thresholdInput.setAttribute("aria-label", "number to compare with");
    testRow.append(el("code", null, "if sales_value"), opSelect, thresholdInput, el("code", null, ":"));

    // [ ] add else   [ ] indent print('done checking')
    const toggles = el("div", "ir-row");
    function toggle(label, key) {
      const wrap = el("label", "ir-toggle");
      const box = el("input"); box.type = "checkbox";
      box.addEventListener("change", function () { state[key] = box.checked; update(); });
      wrap.append(box, el("span", null, label));
      toggles.append(wrap);
    }
    toggle("add an else", "hasElse");
    toggle("indent print('done checking')", "indentDone");

    const code = el("pre", "ir-code");
    const outHead = el("p", "ir-caption", "Prints:");
    const output = el("pre", "ir-output");
    const verdict = el("p", "ir-verdict");
    root.append(valueRow, testRow, toggles, code, outHead, output, verdict);

    valueInput.value = state.value; opSelect.value = state.op; thresholdInput.value = state.threshold;
    valueInput.addEventListener("input", function () { state.value = valueInput.value; update(); });
    opSelect.addEventListener("change", function () { state.op = opSelect.value; update(); });
    thresholdInput.addEventListener("input", function () { state.threshold = thresholdInput.value; update(); });

    function update() {
      const r = compute(state);
      code.hidden = outHead.hidden = output.hidden = !!r.note;
      if (r.note) {
        verdict.textContent = r.note;
        verdict.className = "ir-verdict bad";
        return;
      }
      code.replaceChildren();
      r.code.forEach(function (line, i) {
        if (i) code.append("\n");
        const cls = r.ran[i] === true ? "ir-line ir-ran" : r.ran[i] === false ? "ir-line ir-skip" : "ir-line";
        code.append(el("span", cls, line || " "));
        if (line.startsWith("if ")) {
          code.append(el("span", "ir-mark " + (r.test ? "yes" : "no"), "   # " + (r.test ? "True" : "False")));
        }
      });
      output.textContent = r.prints.length ? r.prints.join("\n") : "(nothing)";
      output.classList.toggle("ir-empty", !r.prints.length);

      const t = state.value.trim() + " " + (OPS.includes(state.op) ? state.op : ">") + " " + state.threshold.trim();
      let msg = t + " is " + (r.test ? "True" : "False") + ", so ";
      if (r.test) msg += "the indented lines under the if ran";
      else msg += state.hasElse ? "Python skipped the if block and ran the else block" : "Python skipped the indented lines under the if";
      msg += state.indentDone
        ? ". print('done checking') is indented, so it belongs to the if and runs only when the test is True."
        : ". print('done checking') isn't indented, so it runs either way.";
      verdict.textContent = msg;
      verdict.className = "ir-verdict ok";
    }
    update();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { compute: compute };
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".if-runner").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
