// List playground for the Data Structures lesson.
//
// Markup: <div class="list-playground" data-name="temps" data-list="79, 83, 81, 89, 78"></div>
//
// Draws a list of whole numbers with each item's positive index above it and
// negative index below. The learner picks an operation (indexing, assigning,
// append, insert, remove, pop, sort, reverse, len, in, index), fills in its
// numbers, and runs it. Each run is logged as the line of Python, what it
// returns (None for the methods that change the list in place), and the list
// afterwards, or Python's real error message. The list keeps its changes until
// Reset, so runs build on each other the way notebook cells do. The logic
// follows Python's rules, including negative indexes and insert's clamping;
// listOp() is exported for testing against real Python.
(function () {
  function pyRepr(v) {
    if (Array.isArray(v)) return "[" + v.map(pyRepr).join(", ") + "]";
    if (v === null || v === undefined) return "None";
    if (v === true) return "True";
    if (v === false) return "False";
    return String(v);
  }

  // Runs one operation on a copy of items. Returns {items, ret, error, code}.
  // ret is the repr of what the line evaluates to, or null for an assignment,
  // which evaluates to nothing.
  function listOp(items, op, args, name) {
    name = name || "temps";
    const t = items.slice();
    const n = t.length;
    const a = args[0], b = args[1];
    function norm(i) { return i < 0 ? i + n : i; }
    function ok(v) { return { items: t, ret: pyRepr(v), error: null }; }
    function bad(msg) { return { items: items.slice(), ret: null, error: msg }; }
    let r;
    switch (op) {
      case "get":
        r = norm(a) >= 0 && norm(a) < n ? ok(t[norm(a)]) : bad("IndexError: list index out of range"); break;
      case "set":
        if (norm(a) >= 0 && norm(a) < n) { t[norm(a)] = b; r = { items: t, ret: null, error: null }; }
        else r = bad("IndexError: list assignment index out of range");
        break;
      case "append": t.push(a); r = ok(null); break;
      case "insert": {
        let i = norm(a);
        i = Math.max(0, Math.min(i, n));
        t.splice(i, 0, b); r = ok(null); break;
      }
      case "remove": {
        const i = t.indexOf(a);
        if (i < 0) r = bad("ValueError: list.remove(x): x not in list");
        else { t.splice(i, 1); r = ok(null); }
        break;
      }
      case "pop": {
        if (n === 0) { r = bad("IndexError: pop from empty list"); break; }
        const i = args.length ? norm(a) : n - 1;
        if (i < 0 || i >= n) { r = bad("IndexError: pop index out of range"); break; }
        r = ok(t.splice(i, 1)[0]); r.items = t; break;
      }
      case "sort": t.sort(function (x, y) { return x - y; }); r = ok(null); break;
      case "reverse": t.reverse(); r = ok(null); break;
      case "len": r = ok(n); break;
      case "in": r = ok(t.indexOf(a) >= 0); break;
      case "index": {
        const i = t.indexOf(a);
        r = i < 0 ? bad("ValueError: " + a + " is not in list") : ok(i); break;
      }
      default: r = bad("Unknown operation");
    }
    r.code = codeFor(op, args, name);
    return r;
  }

  const OPS = {
    get:     { label: "name[i]",            args: ["i"],      code: function (n, x) { return n + "[" + x[0] + "]"; } },
    set:     { label: "name[i] = v",        args: ["i", "v"], code: function (n, x) { return n + "[" + x[0] + "] = " + x[1]; } },
    append:  { label: "name.append(v)",     args: ["v"],      code: function (n, x) { return n + ".append(" + x[0] + ")"; } },
    insert:  { label: "name.insert(i, v)",  args: ["i", "v"], code: function (n, x) { return n + ".insert(" + x[0] + ", " + x[1] + ")"; } },
    remove:  { label: "name.remove(v)",     args: ["v"],      code: function (n, x) { return n + ".remove(" + x[0] + ")"; } },
    pop:     { label: "name.pop()",         args: [],         code: function (n) { return n + ".pop()"; } },
    popi:    { label: "name.pop(i)",        args: ["i"],      code: function (n, x) { return n + ".pop(" + x[0] + ")"; } },
    sort:    { label: "name.sort()",        args: [],         code: function (n) { return n + ".sort()"; } },
    reverse: { label: "name.reverse()",     args: [],         code: function (n) { return n + ".reverse()"; } },
    len:     { label: "len(name)",          args: [],         code: function (n) { return "len(" + n + ")"; } },
    in:      { label: "v in name",          args: ["v"],      code: function (n, x) { return x[0] + " in " + n; } },
    index:   { label: "name.index(v)",      args: ["v"],      code: function (n, x) { return n + ".index(" + x[0] + ")"; } }
  };
  function codeFor(op, args, name) {
    if (op === "pop" && args.length) return OPS.popi.code(name, args);
    return OPS[op] ? OPS[op].code(name, args) : "";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { listOp: listOp, pyRepr: pyRepr };
  }
  if (typeof document === "undefined") return;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const name = root.dataset.name || "temps";
    const start = (root.dataset.list || "79, 83, 81, 89, 78").split(",").map(function (s) { return parseInt(s, 10); });
    let items = start.slice();

    const strip = el("div", "lp-strip");
    const controls = el("div", "lp-controls");
    const sel = el("select");
    Object.keys(OPS).forEach(function (k) {
      const o = el("option", null, OPS[k].label.replace(/name/g, name)); o.value = k; sel.append(o);
    });
    const iBox = el("label", "lp-arg"); const iIn = el("input"); iIn.value = "0";
    iBox.append("i = ", iIn);
    const vBox = el("label", "lp-arg"); const vIn = el("input"); vIn.value = "85";
    vBox.append("v = ", vIn);
    [iIn, vIn].forEach(function (x) { x.type = "text"; x.inputMode = "numeric"; x.size = 4; });
    const run = el("button", "lp-run", "Run");
    const reset = el("button", "lp-reset", "Reset");
    controls.append(sel, iBox, vBox, run, reset);

    const presets = el("div", "lp-presets");
    presets.append(el("span", null, "Try:"));
    [["get", [0]], ["get", [-1]], ["get", [5]], ["append", [85]], ["sort", []],
     ["pop", []], ["remove", [100]], ["insert", [0, 70]]].forEach(function (p) {
      const btn = el("button", null, codeFor(p[0], p[1], name));
      btn.type = "button";
      btn.addEventListener("click", function () { exec(p[0], p[1]); });
      presets.append(btn);
    });

    const log = el("div", "lp-log");
    log.setAttribute("aria-live", "polite");
    root.append(strip, controls, presets, log);

    function drawStrip(changed) {
      strip.replaceChildren();
      const head = el("div", "lp-name", name + " =");
      strip.append(head);
      if (!items.length) strip.append(el("span", "lp-empty", "[]  (empty list)"));
      items.forEach(function (v, i) {
        const cell = el("div", "lp-cell" + (changed ? " changed" : ""));
        cell.append(el("span", "lp-pos", String(i)), el("span", "lp-val", String(v)), el("span", "lp-neg", String(i - items.length)));
        strip.append(cell);
      });
    }

    function syncArgs() {
      const k = sel.value;
      iBox.hidden = OPS[k].args.indexOf("i") < 0;
      vBox.hidden = OPS[k].args.indexOf("v") < 0;
    }

    function exec(op, args) {
      const before = pyRepr(items);
      const r = listOp(items, op, args, name);
      const entry = el("div", "lp-entry" + (r.error ? " bad" : ""));
      entry.append(el("code", "lp-code", r.code));
      if (r.error) {
        entry.append(el("div", "lp-err", r.error));
        entry.append(el("div", "lp-note", name + " is unchanged."));
      } else {
        const after = pyRepr(r.items);
        if (r.ret !== null) {
          const line = el("div", "lp-ret");
          line.append(el("span", "lp-label", "Returns: "), el("code", null, r.ret));
          if (r.ret === "None") line.append(el("span", "lp-note", "  (nothing displays in a notebook)"));
          entry.append(line);
        }
        const now = el("div", "lp-now");
        now.append(el("span", "lp-label", name + " is now: "), el("code", null, after),
                   el("span", "lp-note", after === before ? "  (unchanged)" : "  (changed in place)"));
        entry.append(now);
        items = r.items;
      }
      log.prepend(entry);
      while (log.children.length > 4) log.lastChild.remove();
      drawStrip(!r.error && pyRepr(items) !== before);
    }

    run.addEventListener("click", function () {
      const k = sel.value;
      const need = OPS[k].args;
      const vals = need.map(function (a) { return a === "i" ? iIn.value : vIn.value; }).map(function (s) { return s.trim(); });
      if (vals.some(function (s) { return !/^-?\d+$/.test(s); })) {
        log.prepend(el("div", "lp-entry bad", "Use whole numbers for i and v in this playground."));
        return;
      }
      const nums = vals.map(Number);
      exec(k === "popi" ? "pop" : k, nums);
    });
    reset.addEventListener("click", function () { items = start.slice(); log.replaceChildren(); drawStrip(false); });
    sel.addEventListener("change", syncArgs);
    [run, reset].forEach(function (b) { b.type = "button"; });
    syncArgs();
    drawStrip(false);
  }

  document.querySelectorAll(".list-playground").forEach(build);
})();
