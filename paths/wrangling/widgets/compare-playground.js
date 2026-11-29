// Comparison playground for the Python Basics lesson.
//
// Markup: <div class="compare-playground" data-left="10" data-op=">" data-right="7"></div>
//
// The learner types two values as Python literals (numbers, text in quotes, True
// or False) and picks a comparison operator. The widget shows the line of Python,
// the output Python prints (including the TypeError or NameError Python would
// raise), the type of each value, and a one-line explanation. It follows
// Python's rules: ints, floats and booleans compare as numbers, strings compare
// character by character, == between text and a number is False, and ordering
// text against a number is a TypeError.
(function () {
  const OPS = ["==", "!=", ">", "<", ">=", "<="];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Parse one Python literal. Returns {type, value} or {error}.
  function parse(raw) {
    const s = raw.trim();
    if (s === "") return { error: "SyntaxError: invalid syntax", why: "One side is empty. Type a value." };
    const q = s[0];
    if ((q === '"' || q === "'") && s.length >= 2 && s[s.length - 1] === q && !s.slice(1, -1).includes(q)) {
      return { type: "str", value: s.slice(1, -1), text: s };
    }
    if (q === '"' || q === "'") {
      return { error: "SyntaxError: unterminated string literal", why: "A string needs a closing quote that matches the opening one." };
    }
    if (s === "True" || s === "False") return { type: "bool", value: s === "True" ? 1 : 0, text: s };
    if (/^-?\d+$/.test(s)) return { type: "int", value: Number(s), text: s };
    if (/^-?(\d+\.\d*|\.\d+)$/.test(s)) return { type: "float", value: Number(s), text: s };
    if (s === "true" || s === "false") {
      return { error: "NameError: name '" + s + "' is not defined", why: "Booleans are capitalized in Python: True and False." };
    }
    if (/^[A-Za-z_]\w*$/.test(s)) {
      return { error: "NameError: name '" + s + "' is not defined",
               why: "Without quotes, Python reads " + s + " as a variable name, and there's no variable by that name. Put text in quotes: \"" + s + "\"." };
    }
    return { error: "SyntaxError: invalid syntax", why: "Try a number like 5 or 2.5, text in quotes like \"cat\", or True or False." };
  }

  const isNum = function (v) { return v.type !== "str"; };

  function compare(a, op, b) {
    const x = a.value, y = b.value;
    switch (op) {
      case "==": return x === y;
      case "!=": return x !== y;
      case ">": return x > y;
      case "<": return x < y;
      case ">=": return x >= y;
      case "<=": return x <= y;
    }
  }

  function explain(a, op, b, result) {
    if (isNum(a) && isNum(b)) {
      const bools = a.type === "bool" || b.type === "bool";
      const mixed = a.type !== b.type;
      let s = "Both sides are numbers, so Python compares their values.";
      if (bools) s += " True counts as 1 and False as 0.";
      else if (mixed && a.value === b.value) s += " An int and a float with the same value are equal.";
      return s;
    }
    if (a.type === "str" && b.type === "str") {
      if (op === "==" || op === "!=") {
        return a.value === b.value
          ? "The two strings match exactly, character for character."
          : "Strings are equal only if every character matches, capitals included.";
      }
      const n = Math.min(a.value.length, b.value.length);
      for (let i = 0; i < n; i++) {
        if (a.value[i] !== b.value[i]) {
          let s = "Strings compare one character at a time. The first difference is at position " + i +
            ": '" + a.value[i] + "' vs '" + b.value[i] + "', and '" +
            (a.value[i] < b.value[i] ? a.value[i] : b.value[i]) + "' comes first.";
          if (/\d/.test(a.value[i]) && /\d/.test(b.value[i])) s += " Text that looks like numbers still compares as text.";
          else if (a.value[i].toLowerCase() === b.value[i].toLowerCase()) s += " Capital letters come before lowercase ones.";
          return s;
        }
      }
      return a.value.length === b.value.length
        ? "The two strings are identical."
        : "One string is the start of the other, so the shorter one comes first.";
    }
    // text against a number
    if (op === "==" || op === "!=") {
      return "A string never equals a number, even when they look alike. Convert one side first with int(), float() or str().";
    }
    return null; // TypeError, explained with the error
  }

  function build(root) {
    const left = el("input"); left.type = "text"; left.value = root.dataset.left || "10";
    const right = el("input"); right.type = "text"; right.value = root.dataset.right || "7";
    const op = el("select");
    OPS.forEach(function (o) { const opt = el("option", null, o); opt.value = o; op.append(opt); });
    op.value = root.dataset.op || ">";
    [left, right].forEach(function (i) { i.spellcheck = false; i.autocomplete = "off"; });

    const lt = el("span", "cp-type"), rt = el("span", "cp-type");
    const lbox = el("label", "cp-side"); lbox.append(el("span", "cp-cap", "Left value"), left, lt);
    const obox = el("label", "cp-side cp-op"); obox.append(el("span", "cp-cap", "Comparison"), op);
    const rbox = el("label", "cp-side"); rbox.append(el("span", "cp-cap", "Right value"), right, rt);
    const row = el("div", "cp-row"); row.append(lbox, obox, rbox);

    const presets = el("div", "cp-presets");
    presets.append(el("span", null, "Try:"));
    [['4', '==', '4.0'], ['"Apple"', '==', '"apple"'], ['"cat"', '<', '"dog"'], ['"10"', '<', '"9"'],
     ['"5"', '==', '5'], ['"5"', '<', '3'], ['True', '==', '1'], ['apple', '==', '"apple"']].forEach(function (p) {
      const b = el("button", null, p.join(" ")); b.type = "button";
      b.addEventListener("click", function () { left.value = p[0]; op.value = p[1]; right.value = p[2]; update(); });
      presets.append(b);
    });

    const code = el("pre", "cp-code");
    const outLabel = el("div", "cp-out-label", "Output");
    const out = el("pre", "cp-out");
    const why = el("p", "cp-why");
    root.append(row, presets, code, outLabel, out, why);

    function setType(span, v) {
      span.className = "cp-type" + (v.type ? " t-" + v.type : "");
      span.textContent = v.type ? v.type : "";
    }

    function update() {
      const a = parse(left.value), b = parse(right.value);
      setType(lt, a); setType(rt, b);
      code.textContent = "print(" + left.value.trim() + " " + op.value + " " + right.value.trim() + ")";
      out.className = "cp-out";
      const bad = a.error ? a : (b.error ? b : null);
      if (bad) {
        out.classList.add("err"); out.textContent = bad.error; why.textContent = bad.why; return;
      }
      if (!(isNum(a) && isNum(b)) && !(a.type === "str" && b.type === "str") && op.value !== "==" && op.value !== "!=") {
        const ta = a.type === "bool" ? "bool" : a.type, tb = b.type === "bool" ? "bool" : b.type;
        out.classList.add("err");
        out.textContent = "TypeError: '" + op.value + "' not supported between instances of '" + ta + "' and '" + tb + "'";
        why.textContent = "Python won't put text and a number in order: there's no sensible answer. Convert one side first, for example int(\"5\").";
        return;
      }
      const result = compare(a, op.value, b);
      out.classList.add(result ? "true" : "false");
      out.textContent = result ? "True" : "False";
      why.textContent = explain(a, op.value, b, result);
    }

    [left, right].forEach(function (i) { i.addEventListener("input", update); });
    op.addEventListener("change", update);
    update();
  }

  document.querySelectorAll(".compare-playground").forEach(build);
})();
