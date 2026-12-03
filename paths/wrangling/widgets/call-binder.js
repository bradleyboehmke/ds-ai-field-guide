// Call binder, for the Writing Your Own Functions lesson.
//
//   <div class="call-binder" data-call="is_flagged(feb_pct, 12)"></div>
//   <div class="call-binder" data-call="is_flagged(15, 12)" data-presets="numbers"></div>
//
// Shows the lesson's function,
//
//   def is_flagged(decline_pct, threshold=12):
//       return decline_pct > threshold
//
// and a call the learner types or picks from presets. A table shows which
// argument each parameter gets, and whether it arrived by position, by keyword
// or from the default. Below it is what print() shows for the result, or the
// error Python raises: a SyntaxError for a positional argument after a keyword
// one, a NameError for an unknown name, the TypeErrors for missing, extra or
// doubled arguments, and the TypeError for comparing text with a number.
//
// It reads the lesson's variables jan_pct, feb_pct and mar_pct, whole numbers,
// decimals and quoted text as arguments. For anything else it says to try the
// notebook. The decline rates come from real pandas on data/monthly_data/ (see
// scripts/build_widget_data.py), and the logic is tested against real Python
// (tests/widgets/call-binder.test.js).
(function () {
  const DATA = {"names":{"jan_pct":11.79059319702943,"feb_pct":12.007661108607481,"mar_pct":12.037402129217597}};

  const FUNC = "is_flagged";
  const PARAMS = ["decline_pct", "threshold"];
  const REQUIRED = ["decline_pct"];
  const DEFAULTS = { threshold: { text: "12", value: { kind: "int", v: 12 } } };
  const DEF = "def " + FUNC + "(" +
    PARAMS.map(function (p) { return DEFAULTS[p] ? p + "=" + DEFAULTS[p].text : p; }).join(", ") + "):\n" +
    "    return " + PARAMS[0] + " > " + PARAMS[1];
  const NOTE = "The widget only runs calls to " + FUNC + "() whose arguments are " +
    Object.keys(DATA.names).join(", ") + ", numbers or quoted text. Try this one in the notebook.";

  function note(text, bound) {
    return { bound: bound || null, output: null, error: null, note: text || NOTE };
  }
  function fail(error, bound) {
    return { bound: bound || null, output: null, error: error, note: null };
  }

  // Split the text between the parentheses at commas that aren't inside quotes.
  function splitArgs(inner) {
    const parts = [];
    let cur = "", quote = null;
    for (const ch of inner) {
      if (quote) { if (ch === quote) quote = null; cur += ch; continue; }
      if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
      if (ch === ",") { parts.push(cur); cur = ""; continue; }
      cur += ch;
    }
    if (quote) return null;
    parts.push(cur);
    const trimmed = parts.map(function (p) { return p.trim(); });
    if (trimmed.length === 1 && trimmed[0] === "") return [];
    if (trimmed.length > 1 && trimmed[trimmed.length - 1] === "") trimmed.pop(); // trailing comma
    return trimmed.some(function (p) { return p === ""; }) ? null : trimmed;
  }

  // One argument's value: a name, a whole number, a decimal or quoted text.
  function parseValue(text) {
    let m;
    if (/^-?\d+$/.test(text)) return { kind: "int", v: Number(text) };
    if (/^-?(\d+\.\d*|\.\d+)$/.test(text)) return { kind: "float", v: Number(text) };
    if ((m = text.match(/^'([^'"\\]*)'$/)) || (m = text.match(/^"([^'"\\]*)"$/))) return { kind: "str", v: m[1] };
    if (/^(True|False|None)$/.test(text)) return null;
    if (/^[A-Za-z_]\w*$/.test(text)) return { kind: "name", v: text };
    return null;
  }

  function parse(call) {
    const m = String(call).trim().match(new RegExp("^" + FUNC + "\\s*\\(([\\s\\S]*)\\)$"));
    if (!m) return null;
    const pieces = splitArgs(m[1]);
    if (!pieces) return null;
    const args = [];
    for (const p of pieces) {
      const kw = p.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+)$/);
      const text = kw ? kw[2].trim() : p;
      const value = parseValue(text);
      if (!value) return null;
      args.push({ keyword: kw ? kw[1] : null, text: text, value: value });
    }
    return args;
  }

  // Python's list of names in a "missing" message: 'a', 'a' and 'b', or 'a', 'b', and 'c'.
  function nameList(names) {
    const q = names.map(function (n) { return "'" + n + "'"; });
    if (q.length === 1) return q[0];
    if (q.length === 2) return q[0] + " and " + q[1];
    return q.slice(0, -1).join(", ") + ", and " + q[q.length - 1];
  }

  // The body, decline_pct > threshold. A lesson variable is a NumPy number,
  // and NumPy's error for comparing it with text isn't Python's, so that case
  // goes to the notebook rather than getting an invented message.
  function greater(a, b, bound) {
    const aNum = a.kind !== "str", bNum = b.kind !== "str";
    if (aNum === bNum) return { bound: bound, output: a.v > b.v ? "True" : "False", error: null, note: null };
    if (a.kind === "numpy" || b.kind === "numpy") {
      return note("Python matches these arguments as shown. Comparing a decline rate with text gives a NumPy error " +
                  "the widget doesn't copy, so run this call in the notebook to read it.", bound);
    }
    return fail("TypeError: '>' not supported between instances of '" + a.kind + "' and '" + b.kind + "'", bound);
  }

  function run(call) {
    const args = parse(call);
    if (!args) return note();

    // The parser's checks come first: a positional argument after a keyword
    // one, then a keyword given twice.
    let seenKeyword = false;
    for (const a of args) {
      if (a.keyword) seenKeyword = true;
      else if (seenKeyword) return fail("SyntaxError: positional argument follows keyword argument");
    }
    const kwNames = [];
    for (const a of args) {
      if (!a.keyword) continue;
      if (kwNames.indexOf(a.keyword) >= 0) return fail("SyntaxError: keyword argument repeated: " + a.keyword);
      kwNames.push(a.keyword);
    }

    // Python works out every argument before it matches any of them.
    for (const a of args) {
      if (a.value.kind !== "name") continue;
      if (!Object.prototype.hasOwnProperty.call(DATA.names, a.value.v)) {
        return fail("NameError: name '" + a.value.v + "' is not defined");
      }
      a.value = { kind: "numpy", v: DATA.names[a.value.v] };
    }

    // Match arguments to parameters: positions first, then keywords, then defaults.
    const positional = args.filter(function (a) { return !a.keyword; });
    const slots = {};
    positional.forEach(function (a, i) {
      if (i < PARAMS.length) slots[PARAMS[i]] = { arg: a, how: "position " + (i + 1) };
    });
    for (const a of args) {
      if (!a.keyword) continue;
      if (PARAMS.indexOf(a.keyword) < 0) return fail("TypeError: " + FUNC + "() got an unexpected keyword argument '" + a.keyword + "'");
      if (slots[a.keyword]) return fail("TypeError: " + FUNC + "() got multiple values for argument '" + a.keyword + "'");
      slots[a.keyword] = { arg: a, how: "keyword" };
    }
    if (positional.length > PARAMS.length) {
      const takes = REQUIRED.length === PARAMS.length ? String(PARAMS.length)
        : "from " + REQUIRED.length + " to " + PARAMS.length;
      return fail("TypeError: " + FUNC + "() takes " + takes + " positional arguments but " + positional.length + " were given");
    }
    const missing = REQUIRED.filter(function (p) { return !slots[p]; });
    if (missing.length) {
      const s = missing.length === 1 ? "" : "s";
      return fail("TypeError: " + FUNC + "() missing " + missing.length + " required positional argument" + s + ": " + nameList(missing));
    }
    const bound = PARAMS.map(function (p) {
      if (slots[p]) return { param: p, arg: slots[p].arg.text, how: slots[p].how };
      return { param: p, arg: DEFAULTS[p].text, how: "default" };
    });
    const value = function (p) { return slots[p] ? slots[p].arg.value : DEFAULTS[p].value; };
    return greater(value("decline_pct"), value("threshold"), bound);
  }

  const PRESETS = [
    ["by position", "is_flagged(feb_pct, 12)"],
    ["swapped", "is_flagged(12, feb_pct)"],
    ["by keyword", "is_flagged(threshold=12, decline_pct=feb_pct)"],
    ["use the default", "is_flagged(jan_pct)"],
    ["change the default", "is_flagged(jan_pct, threshold=11.5)"],
    ["rate as text", "is_flagged('12.5')"],
    ["one missing", "is_flagged()"],
    ["twice", "is_flagged(feb_pct, decline_pct=12)"],
    ["typo", "is_flagged(feb_pct, treshold=12)"],
    ["keyword first", "is_flagged(threshold=12, feb_pct)"],
  ];

  // data-presets="numbers": the same calls with plain numbers and text in place of
  // the lesson's variables, for slides where the room hasn't met them (#70).
  const NUMBER_PRESETS = [
    ["by position", "is_flagged(15, 12)"],
    ["swapped", "is_flagged(12, 15)"],
    ["by keyword", "is_flagged(threshold=12, decline_pct=15)"],
    ["use the default", "is_flagged(9)"],
    ["change the default", "is_flagged(9, threshold=8)"],
    ["rate as text", "is_flagged('15')"],
    ["one missing", "is_flagged()"],
    ["twice", "is_flagged(15, decline_pct=12)"],
    ["typo", "is_flagged(15, treshold=12)"],
    ["keyword first", "is_flagged(threshold=12, 15)"],
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { run: run, parse: parse, PRESETS: PRESETS, NUMBER_PRESETS: NUMBER_PRESETS, DATA: DATA, DEF: DEF };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    root.innerHTML = "";
    const defBlock = el("pre", "cb-def");
    defBlock.appendChild(el("code", null, DEF));
    root.appendChild(defBlock);

    const presets = el("div", "cb-presets");
    presets.appendChild(el("span", null, "Try:"));
    root.appendChild(presets);

    const form = el("form", "cb-form");
    const input = el("input", "cb-input");
    input.type = "text";
    input.spellcheck = false;
    input.setAttribute("aria-label", "A call to " + FUNC);
    const presetList = root.dataset.presets === "numbers" ? NUMBER_PRESETS : PRESETS;
    input.value = root.dataset.call || presetList[0][1];
    const go = el("button", "cb-go", "Run");
    go.type = "submit";
    form.appendChild(input);
    form.appendChild(go);
    root.appendChild(form);

    const table = el("table", "cb-table");
    root.appendChild(table);
    const out = el("pre", "cb-out");
    root.appendChild(out);

    function render() {
      const r = run(input.value);
      table.innerHTML = "";
      const head = el("tr");
      ["Parameter", "gets", "how"].forEach(function (h) { head.appendChild(el("th", null, h)); });
      table.appendChild(head);
      PARAMS.forEach(function (p, i) {
        const tr = el("tr");
        const b = r.bound ? r.bound[i] : null;
        tr.appendChild(el("td", "cb-param", p));
        const td = el("td", "cb-arg");
        td.appendChild(el("code", null, b ? b.arg : "?"));
        tr.appendChild(td);
        const how = el("td", "cb-how");
        if (b) how.appendChild(el("span", "cb-tag cb-" + b.how.split(" ")[0], b.how));
        else how.textContent = r.error ? "not matched" : "";
        tr.appendChild(how);
        table.appendChild(tr);
      });
      out.className = "cb-out" + (r.error ? " err" : r.note ? " note" : "");
      out.textContent = r.error ? r.error : r.note ? r.note : "print() shows: " + r.output;
    }

    presetList.forEach(function (p) {
      const b = el("button", null, p[0]);
      b.type = "button";
      b.addEventListener("click", function () { input.value = p[1]; render(); });
      presets.appendChild(b);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    render();
  }

  function init() { document.querySelectorAll(".call-binder").forEach(build); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
