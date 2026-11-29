// Revenue goal checker for the Python Basics lesson.
//
// Markup: <div class="goal-checker" data-attendees="48" data-price="12.50" data-goal="600"></div>
//
// The learner changes attendees, ticket price, goal and the comparison operator.
// The widget shows the Python the lesson ran, with each line's result written the
// way Python would print it, plus a bar of revenue against the goal. JavaScript and
// Python use the same floating-point numbers, so the results match what the
// notebook prints.
(function () {
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Python prints a float with at least one decimal place: 600.0, not 600.
  function pyFloat(x) {
    return Number.isInteger(x) ? x.toFixed(1) : String(x);
  }
  function pyNum(raw) {
    // Keep what the learner typed: 600 stays an int, 600.5 is a float.
    return raw.includes(".") ? pyFloat(Number(raw)) : String(Number(raw));
  }
  function money(x) {
    return "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

  function build(root) {
    const attendees = numberInput(root.dataset.attendees || "48", "1", "0");
    const price = numberInput(root.dataset.price || "12.50", "0.5", "0");
    const goal = numberInput(root.dataset.goal || "600", "10", "0");
    const op = el("select");
    [">=", ">"].forEach(function (o) {
      const opt = el("option", null, o); opt.value = o; op.append(opt);
    });

    const grid = el("div", "gc-grid");
    grid.append(field("Attendees", attendees), field("Ticket price ($)", price),
                field("Revenue goal ($)", goal), field("Comparison", op));

    const presets = el("div", "gc-presets");
    presets.append(el("span", null, "Try:"));
    [["Exactly the goal", 48, "12.50", 600], ["Just short", 47, "12.50", 600],
     ["Well over", 60, "12.50", 600]].forEach(function (p) {
      const b = el("button", null, p[0]); b.type = "button";
      b.addEventListener("click", function () {
        attendees.value = p[1]; price.value = p[2]; goal.value = p[3]; update();
      });
      presets.append(b);
    });

    const code = el("pre", "gc-code");
    const barWrap = el("div", "gc-bar-wrap");
    const bar = el("div", "gc-bar");
    const fill = el("div", "gc-fill");
    const mark = el("div", "gc-mark");
    bar.append(fill); barWrap.append(bar, mark);
    const verdict = el("p", "gc-verdict");

    root.append(grid, presets, code, barWrap, verdict);

    function line(text, result) {
      const row = el("span", "gc-line");
      row.append(document.createTextNode(text));
      if (result !== undefined) row.append(el("span", "gc-result", "  # " + result));
      return row;
    }

    function update() {
      const a = Math.max(0, Math.floor(Number(attendees.value) || 0));
      const p = Math.max(0, Number(price.value) || 0);
      const g = Math.max(0, Number(goal.value) || 0);
      const priceText = price.value.includes(".") ? pyFloat(p) : String(p);
      const goalText = pyNum(goal.value || "0");
      const total = a * p;
      const isFloat = price.value.includes(".");
      const totalText = isFloat ? pyFloat(total) : String(total);
      const met = op.value === ">=" ? total >= g : total > g;

      code.replaceChildren(
        line("attendees = " + a), "\n",
        line("ticket_price = " + priceText), "\n",
        line("total_revenue = attendees * ticket_price", totalText), "\n",
        line("revenue_goal = " + goalText), "\n",
        line("goal_met = total_revenue " + op.value + " revenue_goal", met ? "True" : "False")
      );

      const scale = Math.max(total, g) * 1.15 || 1;
      fill.style.width = (100 * total / scale) + "%";
      fill.classList.toggle("met", met);
      mark.style.left = (100 * g / scale) + "%";

      let msg = met
        ? "True: revenue of " + money(total) + " " + (total === g ? "equals" : "beats") + " the goal of " + money(g) + "."
        : "False: revenue of " + money(total) + " " + (total === g ? "equals" : "falls short of") + " the goal of " + money(g) + ".";
      if (total === g && op.value === ">") {
        msg += " With >, landing exactly on the goal doesn't count. Is that what you meant?";
      }
      verdict.textContent = msg;
      verdict.className = "gc-verdict " + (met ? "ok" : "bad");
    }

    [attendees, price, goal, op].forEach(function (i) {
      i.addEventListener("input", update);
      i.addEventListener("change", update);
    });
    update();
  }

  document.querySelectorAll(".goal-checker").forEach(build);
})();
