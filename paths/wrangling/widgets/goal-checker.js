// Revenue goal checker, for the Python Basics and Working with an AI Assistant
// lessons.
//
// Markup:
//   <div class="goal-checker" data-attendees="48" data-price="12.50" data-goal="600"></div>
//   <div class="goal-checker" data-mode="assert" data-attendees="60" data-op=">"></div>
//
// The default mode: the learner changes attendees, ticket price, goal and the
// comparison operator. The widget shows a bar of revenue against the goal, then
// the Python the lesson ran, with each line's result written the way Python
// would print it.
//
// data-mode="assert" tests an assistant's goal check the way Working with an AI
// Assistant teaches: the learner picks the comparison the assistant wrote, a test
// input (attendees), and the answer they worked out by hand. The widget writes
// the `assert` line from those controls and shows what Python prints: "Check
// passed", or the AssertionError. Price and goal are fixed by the markup.
//
// JavaScript and Python use the same floating-point numbers, so the results match
// what the notebook prints. compute() is exported for testing against real Python.
(function () {
  // Python prints a float with at least one decimal place: 600.0, not 600.
  function pyFloat(x) {
    return Number.isInteger(x) ? x.toFixed(1) : String(x);
  }
  function money(x) {
    return "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Builds the code for one set of control values (strings, as typed) and what
  // Python gives for it. Returns {lines: [{text, result}], prints, error, met,
  // total, goal}; result is the `# result` comment, or null for none.
  function compute(s) {
    const a = Math.max(0, Math.floor(Number(s.attendees) || 0));
    const priceIsFloat = String(s.price).includes(".");
    const goalIsFloat = String(s.goal).includes(".");
    const p = Math.max(0, Number(s.price) || 0);
    const g = Math.max(0, Number(s.goal) || 0);
    // Keep the price as typed (12.50 stays 12.50), the way it reads in the lesson.
    const priceText = priceIsFloat ? (s.price.trim() || "0.0") : String(p);
    const goalText = goalIsFloat ? pyFloat(g) : String(g);
    const total = a * p;
    const met = s.op === ">=" ? total >= g : total > g;
    const pyBool = function (b) { return b ? "True" : "False"; };

    const lines = [
      { text: "attendees = " + a, result: null },
      { text: "ticket_price = " + priceText, result: null },
      { text: "total_revenue = attendees * ticket_price", result: priceIsFloat ? pyFloat(total) : String(total) },
      { text: "revenue_goal = " + goalText, result: null },
      { text: "goal_met = total_revenue " + s.op + " revenue_goal", result: pyBool(met) },
    ];
    const out = { lines: lines, prints: [], error: null, met: met, total: total, goal: g };
    if (s.mode !== "assert") return out;

    const expect = s.expect === "True";
    const message = a + " tickets should " + (expect ? "meet" : "miss") + " the goal";
    lines.push(
      { text: "expected = " + pyBool(expect), result: null },
      { text: "assert goal_met == expected, \"" + message + "\"", result: null },
      { text: "print(\"Check passed\")", result: null }
    );
    if (met === expect) out.prints.push("Check passed");
    else out.error = "AssertionError: " + message;
    return out;
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function field(label, input) {
    const f = el("label", "gc-field");
    f.append(el("span", null, label), input);
    return f;
  }
  function numberInput(value, step, min) {
    const i = el("input");
    i.type = "number"; i.value = value; i.step = step; i.min = min;
    return i;
  }
  function select(options, value) {
    const sel = el("select");
    options.forEach(function (o) {
      const opt = el("option", null, o[1]); opt.value = o[0]; sel.append(opt);
    });
    sel.value = value;
    return sel;
  }

  function build(root) {
    const isAssert = root.dataset.mode === "assert";
    const attendees = numberInput(root.dataset.attendees || "48", "1", "0");
    const price = numberInput(root.dataset.price || "12.50", "0.5", "0");
    const goal = numberInput(root.dataset.goal || "600", "10", "0");
    const op = select([[">=", ">="], [">", ">"]], root.dataset.op || ">=");
    const expect = select([["True", "meets the goal"], ["False", "misses the goal"]], "True");

    const grid = el("div", "gc-grid");
    if (isAssert) {
      grid.classList.add("gc-grid-3");
      grid.append(field("The assistant wrote", op), field("Test with attendees", attendees),
                  field("By hand, revenue", expect));
    } else {
      grid.append(field("Attendees", attendees), field("Ticket price ($)", price),
                  field("Revenue goal ($)", goal), field("Comparison", op));
    }

    const presets = el("div", "gc-presets");
    presets.append(el("span", null, "Try:"));
    const presetList = isAssert
      ? [["Well over: 60", 60, "True"], ["Just short: 47", 47, "False"], ["Exactly the goal: 48", 48, "True"]]
      : [["Exactly the goal", 48, "12.50", 600], ["Just short", 47, "12.50", 600], ["Well over", 60, "12.50", 600]];
    presetList.forEach(function (pr) {
      const b = el("button", null, pr[0]); b.type = "button";
      b.addEventListener("click", function () {
        attendees.value = pr[1];
        if (isAssert) expect.value = pr[2];
        else { price.value = pr[2]; goal.value = pr[3]; }
        update();
      });
      presets.append(b);
    });

    const barWrap = el("div", "gc-bar-wrap");
    const bar = el("div", "gc-bar");
    const fill = el("div", "gc-fill");
    const mark = el("div", "gc-mark");
    bar.append(fill); barWrap.append(bar, mark);
    const code = el("pre", "gc-code");
    const output = el("pre", "gc-output");
    const verdict = el("p", "gc-verdict");

    if (isAssert) {
      const fixed = el("p", "gc-fixed");
      fixed.textContent = "Tickets cost $" + price.value + " and the goal is $" + goal.value + ". Meeting the goal exactly counts.";
      root.append(fixed, grid, presets, barWrap, code, output, verdict);
    } else {
      root.append(grid, presets, barWrap, code, verdict);
    }

    function update() {
      const r = compute({ mode: isAssert ? "assert" : "goal", attendees: attendees.value, price: price.value,
                          goal: goal.value, op: op.value, expect: expect.value });
      code.replaceChildren();
      r.lines.forEach(function (l, i) {
        if (i) code.append("\n");
        const row = el("span", "gc-line");
        row.append(document.createTextNode(l.text));
        if (l.result !== null) row.append(el("span", "gc-result", "  # " + l.result));
        code.append(row);
      });

      const scale = Math.max(r.total, r.goal) * 1.15 || 1;
      fill.style.width = (100 * r.total / scale) + "%";
      fill.classList.toggle("met", r.met);
      mark.style.left = (100 * r.goal / scale) + "%";

      const onGoal = r.total === r.goal;
      if (isAssert) {
        output.textContent = r.error || r.prints.join("\n");
        output.classList.toggle("gc-err", !!r.error);
        // The rule is "meeting the goal exactly counts", so >= is the right line.
        const buggy = op.value === ">";
        const right = (r.total >= r.goal) === (expect.value === "True");
        let msg;
        if (!right) msg = "Your hand answer is wrong: " + money(r.total) + (r.total >= r.goal ? " meets" : " misses") + " the goal. An assert is only as good as the answer you check against.";
        else if (r.error) msg = "Caught: this test fails because the assistant wrote >, which leaves out a total exactly on the goal.";
        else if (buggy) msg = "Passed, but the assistant's > is still wrong. This test can't see it, because " + money(r.total) + " isn't exactly on the goal. Which input would catch it?";
        else msg = "Passed, and >= is the right comparison for \"meeting the goal exactly counts\".";
        verdict.textContent = msg;
        verdict.className = "gc-verdict " + (!right || (buggy && !r.error) ? "bad" : "ok");
        return;
      }
      const money1 = money(r.total), money2 = money(r.goal);
      let msg = r.met
        ? "True: revenue of " + money1 + " " + (onGoal ? "equals" : "beats") + " the goal of " + money2 + "."
        : "False: revenue of " + money1 + " " + (onGoal ? "equals" : "falls short of") + " the goal of " + money2 + ".";
      if (onGoal && op.value === ">") {
        msg += " With >, landing exactly on the goal doesn't count. Is that what you meant?";
      }
      verdict.textContent = msg;
      verdict.className = "gc-verdict " + (r.met ? "ok" : "bad");
    }

    [attendees, price, goal, op, expect].forEach(function (i) {
      i.addEventListener("input", update);
      i.addEventListener("change", update);
    });
    update();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { compute: compute };
  if (typeof document !== "undefined") document.querySelectorAll(".goal-checker").forEach(build);
})();
