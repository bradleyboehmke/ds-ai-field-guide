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
    const list = items.slice();
    const size = list.length;
    const first = args[0], second = args[1];
    function norm(i) { return i < 0 ? i + size : i; }
    function ok(v) { return { items: list, ret: pyRepr(v), error: null }; }
    function bad(msg) { return { items: items.slice(), ret: null, error: msg }; }
    let result;
    switch (op) {
      case "get":
        result = norm(first) >= 0 && norm(first) < size ? ok(list[norm(first)]) : bad("IndexError: list index out of range"); break;
      case "set":
        if (norm(first) >= 0 && norm(first) < size) { list[norm(first)] = second; result = { items: list, ret: null, error: null }; }
        else result = bad("IndexError: list assignment index out of range");
        break;
      case "append": list.push(first); result = ok(null); break;
      case "insert": {
        const at = Math.max(0, Math.min(norm(first), size));
        list.splice(at, 0, second); result = ok(null); break;
      }
      case "remove": {
        const at = list.indexOf(first);
        if (at < 0) result = bad("ValueError: list.remove(x): x not in list");
        else { list.splice(at, 1); result = ok(null); }
        break;
      }
      case "pop": {
        // pop() takes the last item; pop(i) takes item i.
        if (size === 0) { result = bad("IndexError: pop from empty list"); break; }
        const at = args.length ? norm(first) : size - 1;
        if (at < 0 || at >= size) { result = bad("IndexError: pop index out of range"); break; }
        result = ok(list.splice(at, 1)[0]); break;
      }
      case "sort": list.sort(function (x, y) { return x - y; }); result = ok(null); break;
      case "reverse": list.reverse(); result = ok(null); break;
      case "len": result = ok(size); break;
      case "in": result = ok(list.indexOf(first) >= 0); break;
      case "index": {
        const at = list.indexOf(first);
        result = at < 0 ? bad("ValueError: " + first + " is not in list") : ok(at); break;
      }
      default: result = bad("Unknown operation");
    }
    result.code = codeFor(op, args, name);
    return result;
  }

  // The line of Python for each operation, given the list's name and the arguments.
  const CODE = {
    get:     function (n, x) { return n + "[" + x[0] + "]"; },
    set:     function (n, x) { return n + "[" + x[0] + "] = " + x[1]; },
    append:  function (n, x) { return n + ".append(" + x[0] + ")"; },
    insert:  function (n, x) { return n + ".insert(" + x[0] + ", " + x[1] + ")"; },
    remove:  function (n, x) { return n + ".remove(" + x[0] + ")"; },
    pop:     function (n, x) { return n + ".pop(" + (x.length ? x[0] : "") + ")"; },
    sort:    function (n) { return n + ".sort()"; },
    reverse: function (n) { return n + ".reverse()"; },
    len:     function (n) { return "len(" + n + ")"; },
    in:      function (n, x) { return x[0] + " in " + n; },
    index:   function (n, x) { return n + ".index(" + x[0] + ")"; }
  };
  function codeFor(op, args, name) {
    return CODE[op] ? CODE[op](name, args) : "";
  }

  // The menu. pop appears twice, without and with an index; both run the same op.
  const MENU = [
    { op: "get",     label: "name[i]",           args: ["i"] },
    { op: "set",     label: "name[i] = v",       args: ["i", "v"] },
    { op: "append",  label: "name.append(v)",    args: ["v"] },
    { op: "insert",  label: "name.insert(i, v)", args: ["i", "v"] },
    { op: "remove",  label: "name.remove(v)",    args: ["v"] },
    { op: "pop",     label: "name.pop()",        args: [] },
    { op: "pop",     label: "name.pop(i)",       args: ["i"] },
    { op: "sort",    label: "name.sort()",       args: [] },
    { op: "reverse", label: "name.reverse()",    args: [] },
    { op: "len",     label: "len(name)",         args: [] },
    { op: "in",      label: "v in name",         args: ["v"] },
    { op: "index",   label: "name.index(v)",     args: ["v"] }
  ];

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
    MENU.forEach(function (entry, at) {
      const option = el("option", null, entry.label.replace(/name/g, name)); option.value = String(at); sel.append(option);
    });
    const iBox = el("label", "lp-arg"); const iInput = el("input"); iInput.value = "0";
    iBox.append("i = ", iInput);
    const vBox = el("label", "lp-arg"); const vInput = el("input"); vInput.value = "85";
    vBox.append("v = ", vInput);
    [iInput, vInput].forEach(function (input) { input.type = "text"; input.inputMode = "numeric"; input.size = 4; });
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
      const need = MENU[Number(sel.value)].args;
      iBox.hidden = need.indexOf("i") < 0;
      vBox.hidden = need.indexOf("v") < 0;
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
      const entry = MENU[Number(sel.value)];
      const vals = entry.args.map(function (arg) { return (arg === "i" ? iInput.value : vInput.value).trim(); });
      if (vals.some(function (s) { return !/^-?\d+$/.test(s); })) {
        log.prepend(el("div", "lp-entry bad", "Use whole numbers for i and v in this playground."));
        return;
      }
      exec(entry.op, vals.map(Number));
    });
    reset.addEventListener("click", function () { items = start.slice(); log.replaceChildren(); drawStrip(false); });
    sel.addEventListener("change", syncArgs);
    [run, reset].forEach(function (b) { b.type = "button"; });
    syncArgs();
    drawStrip(false);
  }

  document.querySelectorAll(".list-playground").forEach(build);
})();
