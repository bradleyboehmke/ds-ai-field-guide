// Loop stepper, for the Repeating Work with Loops lesson.
//
// Markup:
//   <div class="loop-stepper" data-items="54535, 44380, 53259" data-body="total"
//        data-control="none" data-op=">" data-limit="55000"
//        data-try="Label|body|control|op|limit;..."></div>
//   <div class="loop-stepper" data-items="..." data-body="total" data-controls="off"
//        data-bodies="total,reset,compute" data-try="Label|body;..."></div>
//
// The learner picks what the loop's body does (keep a running total, reset the
// total inside the loop by mistake, collect values in a list, build a new list
// of each value in thousands, or print each value) and, optionally, an `if`
// with `continue` or `break`. data-controls="off" leaves the `if` out, for a
// first look at loops; data-bodies limits the body menu to the ones listed. The widget builds
// the Python, then steps through the loop one pass at a time: each item is
// marked as run, skipped or stopped (items after a break are greyed out), with
// the value of `row_count`, the `if` test, the accumulator after the pass, and what
// print() has written so far. Lists of whole numbers only; anything else gets
// a note to try it in the notebook.
//
// compute() is exported for testing against real Python, traced pass by pass
// (tests/widgets/loop_reference.py).
(function () {
  const NOTE = "The stepper runs lists of whole numbers, like 3, -2, 7. Try anything else in your notebook.";
  const INT = /^-?\d+$/;

  function pyList(values) {
    return "[" + values.join(", ") + "]";
  }

  // What each choice of body writes and does. before: lines above the loop;
  // inside: the body's lines after any if; after: the line below the loop;
  // start: the accumulator before the loop (undefined until Python assigns it);
  // step: the accumulator after a pass that runs the body; accName: the
  // accumulator's name (null when there is none); prints: whether each pass prints.
  const BODIES = {
    total: { before: ["total = 0"], inside: ["total = total + row_count"], after: "print(total)",
             start: 0, step: function (acc, item) { return acc + item; }, accName: "total", prints: false },
    reset: { before: [], inside: ["total = 0", "total = total + row_count"], after: "print(total)",
             start: undefined, step: function (acc, item) { return item; }, accName: "total", prints: false },
    collect: { before: ["kept = []"], inside: ["kept.append(row_count)"], after: "print(kept)",
               start: [], step: function (acc, item) { return acc.concat([item]); }, accName: "kept", prints: false },
    // Python's // rounds down, toward minus infinity, as Math.floor does.
    compute: { before: ["thousands = []"], inside: ["thousands.append(row_count // 1000)"], after: "print(thousands)",
               start: [], step: function (acc, item) { return acc.concat([Math.floor(item / 1000)]); },
               accName: "thousands", prints: false },
    print: { before: [], inside: ["print(row_count)"], after: null,
             start: undefined, step: function (acc) { return acc; }, accName: null, prints: true },
  };

  // Builds the code for one set of controls and what Python does with it.
  // s: {items: "1, 2, 3" as typed, body: total|reset|collect|print,
  //     control: none|continue|break, op: > < == >= <=, limit: "55000"}.
  // Returns {code: [lines], items, passes: [{item, cond, status, acc, printed}],
  // prints, error, note}. status is ran, skipped, stopped or unreached; acc is the
  // accumulator's repr when the pass ends (null if there is none yet).
  function compute(s) {
    const empty = { code: [], items: [], passes: [], prints: [], error: null, note: NOTE };
    const text = String(s.items).trim();
    const parts = text === "" ? [] : text.split(",").map(function (p) { return p.trim(); });
    if (!parts.every(function (p) { return INT.test(p); })) return empty;
    const items = parts.map(Number);
    const limitText = String(s.limit).trim();
    if (s.control !== "none" && !INT.test(limitText)) return empty;
    const limit = Number(limitText);

    const body = BODIES[s.body];
    const code = ["monthly_rows = " + pyList(items)].concat(body.before);
    code.push("for row_count in monthly_rows:");
    if (s.control !== "none") {
      code.push("    if row_count " + s.op + " " + limit + ":");
      code.push("        " + s.control);
    }
    body.inside.forEach(function (line) { code.push("    " + line); });
    if (body.after) code.push(body.after);

    const test = {
      ">": function (a, b) { return a > b; }, "<": function (a, b) { return a < b; },
      "==": function (a, b) { return a === b; }, ">=": function (a, b) { return a >= b; },
      "<=": function (a, b) { return a <= b; },
    }[s.op];

    // The accumulator, undefined until Python first assigns it.
    let acc = body.start;
    const accRepr = function () {
      if (acc === undefined) return null;
      return Array.isArray(acc) ? pyList(acc) : String(acc);
    };
    const prints = [];
    const passes = [];
    let stopped = false;
    items.forEach(function (item) {
      if (stopped) {
        passes.push({ item: item, cond: null, status: "unreached", acc: null, printed: prints.slice() });
        return;
      }
      const cond = s.control === "none" ? null : test(item, limit);
      let status = "ran";
      if (cond && s.control === "continue") status = "skipped";
      else if (cond && s.control === "break") { status = "stopped"; stopped = true; }
      else {
        acc = body.step(acc, item);
        if (body.prints) prints.push(String(item));
      }
      passes.push({ item: item, cond: cond, status: status, acc: accRepr(), printed: prints.slice() });
    });

    let error = null;
    if (body.accName) {
      if (acc === undefined) error = "NameError: name '" + body.accName + "' is not defined";
      else prints.push(accRepr());
    }
    return { code: code, items: items, passes: passes, prints: prints, error: error, note: null };
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function field(label, input) {
    const f = el("label", "ls-field");
    f.append(el("span", null, label), input);
    return f;
  }
  function select(options, value) {
    const sel = el("select");
    options.forEach(function (o) {
      const opt = el("option", null, o[1]); opt.value = o[0]; sel.append(opt);
    });
    sel.value = value;
    return sel;
  }
  const MARK = { ran: "✓ ran", skipped: "↷ skipped", stopped: "■ break", unreached: "not reached" };

  function build(root) {
    const d = root.dataset;
    const items = el("input"); items.type = "text"; items.value = d.items || "54535, 44380, 53259";
    items.setAttribute("aria-label", "monthly_rows values");
    const bodyChoices = [["total", "add to a running total"], ["reset", "total = 0 inside the loop"],
                         ["collect", "append to a list"], ["compute", "build a list in thousands"],
                         ["print", "print each value"]];
    const allowed = d.bodies ? d.bodies.split(",").map(function (b) { return b.trim(); }) : null;
    const body = select(bodyChoices.filter(function (b) { return !allowed || allowed.includes(b[0]); }),
                        d.body || "total");
    const withControls = d.controls !== "off";
    const control = select([["none", "no if"], ["continue", "if ... continue"], ["break", "if ... break"]],
                           d.control || "none");
    if (!withControls) control.value = "none";
    const op = select([[">", ">"], ["<", "<"], ["==", "=="], [">=", ">="], ["<=", "<="]], d.op || ">");
    const limit = el("input"); limit.type = "number"; limit.step = "1000"; limit.value = d.limit || "55000";

    const grid = el("div", "ls-grid");
    const ifRow = el("div", "ls-if");
    ifRow.append(field("Control", control), field("Test", op), field("Limit", limit));
    grid.append(field("monthly_rows", items), field("The body", body));
    if (withControls) grid.append(ifRow);
    else grid.classList.add("no-if");

    const presets = el("div", "ls-presets");
    if (d.try) {
      presets.append(el("span", null, "Try:"));
      d.try.split(";").forEach(function (t) {
        const p = t.split("|");
        const b = el("button", null, p[0]); b.type = "button";
        b.addEventListener("click", function () {
          body.value = p[1];
          if (withControls) { control.value = p[2]; op.value = p[3]; limit.value = p[4]; }
          at = -1; update();
        });
        presets.append(b);
      });
    }

    const code = el("pre", "ls-code");
    const tiles = el("div", "ls-tiles");
    const nav = el("div", "ls-nav");
    const back = el("button", null, "◀ Back"); back.type = "button";
    const next = el("button", null, "Next pass ▶"); next.type = "button";
    const end = el("button", null, "Run to the end"); end.type = "button";
    const reset = el("button", null, "Start over"); reset.type = "button";
    nav.append(back, next, end, reset);
    const status = el("p", "ls-status");
    status.setAttribute("aria-live", "polite");
    const outLabel = el("div", "ls-out-label", "Output");
    const output = el("pre", "ls-output");
    root.append(grid, presets, code, tiles, nav, status, outLabel, output);

    let at = -1;   // the pass shown; -1 is before the loop, passes.length is after it
    let r = null;

    function render() {
      code.replaceChildren();
      tiles.replaceChildren();
      if (r.note) {
        status.textContent = r.note; status.className = "ls-status bad";
        output.textContent = ""; outLabel.hidden = true; nav.hidden = true;
        return;
      }
      outLabel.hidden = false; nav.hidden = false;
      const reached = reachedCount();
      const done = at >= reached;
      code.textContent = r.code.join("\n");

      r.passes.forEach(function (p, i) {
        const tile = el("div", "ls-tile " + p.status);
        if (i === at) tile.classList.add("current");
        if (i > at && !done) tile.classList.add("pending");
        tile.append(el("span", "ls-val", String(p.item)));
        tile.append(el("span", "ls-mark", i <= at || done ? MARK[p.status] : "pass " + (i + 1)));
        tiles.append(tile);
      });

      let printed = [];
      let msg;
      const accName = BODIES[body.value].accName;
      if (at < 0) {
        msg = r.items.length ? "Before the loop. Press Next pass to run the body for the first item."
                             : "The list is empty, so the body never runs.";
        if (!r.items.length) { printed = r.prints; }
      } else if (done) {
        printed = r.prints;
        const counts = { ran: 0, skipped: 0, stopped: 0 };
        r.passes.forEach(function (p) { if (counts[p.status] !== undefined) counts[p.status] += 1; });
        msg = "The loop is done after " + reached + " of " + r.items.length + " items: the body's work ran " +
              counts.ran + (counts.ran === 1 ? " time" : " times") +
              (counts.skipped ? ", " + counts.skipped + " skipped" : "") +
              (counts.stopped ? ", then break stopped it" : "") + ".";
        if (r.error) msg += " total was never set, because total = 0 only runs inside a pass that gets past the if.";
        else if (body.value === "reset" && reached > 1) msg += " Only the last pass's value survives: total = 0 wiped the earlier ones each time.";
      } else {
        const p = r.passes[at];
        printed = p.printed;
        msg = "Pass " + (at + 1) + ": row_count is " + p.item + ". ";
        if (p.cond !== null) msg += "row_count " + op.value + " " + limit.value.trim() + " is " + (p.cond ? "True" : "False") + ", so ";
        if (p.status === "ran") msg += (p.cond !== null ? "the body runs. " : "The body runs. ");
        if (p.status === "skipped") msg += "continue jumps straight to the next item. ";
        if (p.status === "stopped") msg += "break ends the whole loop here. ";
        if (accName) msg += p.acc === null ? accName + " doesn't exist yet." : accName + " is now " + p.acc + ".";
      }
      status.textContent = msg;
      status.className = "ls-status" + (done && (r.error || (body.value === "reset" && reached > 1)) ? " bad" : "");
      output.replaceChildren(document.createTextNode(printed.join("\n")));
      if (done && r.error) {
        if (printed.length) output.append("\n");
        output.append(el("span", "ls-err", r.error));
      }
      back.disabled = at < 0;
      next.disabled = done;
      end.disabled = done;
    }

    function update() {
      r = compute({ items: items.value, body: body.value, control: control.value, op: op.value, limit: limit.value });
      ifRow.classList.toggle("off", control.value === "none");
      op.disabled = limit.disabled = control.value === "none";
      render();
    }
    function reachedCount() {
      return r.passes.filter(function (p) { return p.status !== "unreached"; }).length;
    }
    back.addEventListener("click", function () { at = Math.max(-1, Math.min(at, reachedCount()) - 1); render(); });
    next.addEventListener("click", function () { at = Math.min(reachedCount(), at + 1); render(); });
    end.addEventListener("click", function () { at = reachedCount(); render(); });
    reset.addEventListener("click", function () { at = -1; render(); });
    [items, body, control, op, limit].forEach(function (i) {
      i.addEventListener("input", function () { at = -1; update(); });
      i.addEventListener("change", function () { at = -1; update(); });
    });
    update();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { compute: compute };
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".loop-stepper").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
