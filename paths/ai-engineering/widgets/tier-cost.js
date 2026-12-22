// Cost per correct answer calculator, for the Model tiers lesson.
//
// Markup:
//   <div class="tier-cost"></div>
//   <div class="tier-cost" data-task="orders" data-volume="100000"></div>
//
// Loaded with the lesson's recorded tiers_api.py run (5 tasks x 4 configs x 3 calls,
// 2026-11-28). For the chosen task it lists each config's passes and mean output tokens, prices
// a call with the lesson's call_cost() and a correct answer with its per_correct(), scales that
// to a number of correct answers, and highlights the cheapest config per correct answer. The
// reader can edit the input tokens, each config's passes and output tokens, and the volume.
// Choosing a config shows the Python behind its row (its usage fields, call_cost() and
// per_correct()) and what that prints, as Python's f-strings format it.
//
// DATA is the lesson's PRICES and RUN, written by `python3 scripts/build_widget_data.py tier-cost`
// from tests/widgets/tier-cost.expected.json, which tests/widgets/tier_reference.py records by
// running the lesson's own code. PRINTED is the $ / call the script printed, transcribed from its
// terminal output, shown beside the widget's own for checking. Nothing here is random.
(function () {
  const DATA = {"prices":{"claude-fable-5-2":[8.0,40.0],"claude-opus-5-5":[4.0,20.0],"claude-sonnet-5-5":[2.0,10.0],"claude-haiku-5-5":[0.1,0.5]},"run":{"tickets":{"inputTokens":182,"cells":[["claude-haiku-5-5","low",3,64],["claude-haiku-5-5","high",3,203],["claude-opus-5-5","low",3,183],["claude-opus-5-5","medium",3,208]]},"churn":{"inputTokens":171,"cells":[["claude-haiku-5-5","low",3,539],["claude-haiku-5-5","high",3,492],["claude-opus-5-5","low",3,439],["claude-opus-5-5","medium",3,437]]},"codes":{"inputTokens":85,"cells":[["claude-haiku-5-5","low",3,2286],["claude-haiku-5-5","high",3,1861],["claude-opus-5-5","low",3,1286],["claude-opus-5-5","medium",3,1265]]},"orders":{"inputTokens":1314,"cells":[["claude-haiku-5-5","low",3,1916],["claude-haiku-5-5","high",1,2166],["claude-opus-5-5","low",3,1534],["claude-opus-5-5","medium",3,1873]]},"schedule":{"inputTokens":478,"cells":[["claude-haiku-5-5","low",0,16000],["claude-haiku-5-5","high",0,16000],["claude-opus-5-5","low",3,3829],["claude-opus-5-5","medium",3,5259]]}}};
  const PRINTED = {
    tickets: ["0.00005", "0.00012", "0.00439", "0.00489"],
    churn: ["0.00029", "0.00026", "0.00946", "0.00943"],
    codes: ["0.00115", "0.00094", "0.02606", "0.02564"],
    orders: ["0.00109", "0.00121", "0.03594", "0.04271"],
    schedule: ["0.00805", "0.00805", "0.07849", "0.10709"],
  };
  const REPEATS = 3;
  const MAX_INPUT = 100000;   // call_cost() uses the base prices, for prompts up to 100K tokens
  const NAMES = { "claude-fable-5-2": "Fable 5.2", "claude-opus-5-5": "Opus 5.5",
                  "claude-sonnet-5-5": "Sonnet 5.5", "claude-haiku-5-5": "Haiku 5.5" };

  // ---------- the lesson's Python ----------
  function callCost(model, inputTokens, outputTokens) {
    const p = DATA.prices[model];
    return (inputTokens * p[0] + outputTokens * p[1]) / 1000000;
  }
  function perCorrect(costPerCall, passes, repeats) {
    if (passes === 0) return Infinity;
    return costPerCall / (passes / (repeats || REPEATS));
  }
  // The index of the lowest cost per correct answer, the first one on a tie as Python's min()
  // gives it; -1 when no config passes.
  function cheapest(rows) {
    let best = -1, bestCost = Infinity;
    rows.forEach(function (r, i) {
      const c = perCorrect(callCost(r.model, r.input, r.out), r.passes);
      if (c < bestCost) { best = i; bestCost = c; }
    });
    return best;
  }

  // ---------- formatting as Python prints it ----------
  function commas(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  // f"{x:.{f}f}" (or f"{x:,.{f}f}" with group): correctly rounded from the double's exact value,
  // ties to even. toFixed rounds ties up, so an exact tie is redone by hand.
  function pyFixed(x, f, group) {
    if (x === Infinity) return "inf";
    if (x === -Infinity) return "-inf";
    if (Number.isNaN(x)) return "nan";
    let s = x.toFixed(f);
    const exact = Math.abs(x).toFixed(Math.min(100, f + 60)).split(".");
    const tail = (exact[1] || "").slice(f);
    if (/^50*$/.test(tail)) {
      const digits = exact[0] + (exact[1] || "").slice(0, f);
      const n = BigInt(digits) + (Number(digits[digits.length - 1]) % 2 ? 1n : 0n);
      const str = n.toString().padStart(f + 1, "0");
      s = (x < 0 ? "-" : "") + (f ? str.slice(0, -f) + "." + str.slice(-f) : str);
    }
    if (!group) return s;
    const parts = s.split(".");
    return commas(parts[0]) + (parts.length > 1 ? "." + parts[1] : "");
  }
  // 1234567 -> "1_234_567", the way the lesson writes integer literals from 1,000 up.
  function pyInt(n) { return n >= 1000 ? commas(String(n)).replace(/,/g, "_") : String(n); }

  // The Python for one config, s = {model, input, out, passes, volume}, and what it prints.
  function code(s) {
    return [
      "usage = {\"input_tokens\": " + pyInt(s.input) + ", \"output_tokens\": " + pyInt(s.out) + "}",
      "cost = call_cost(\"" + s.model + "\", **usage)",
      "print(f\"${cost:.5f} a call, ${per_correct(cost, passes=" + s.passes + "):.5f} a correct answer\")",
      "print(f\"${per_correct(cost, passes=" + s.passes + ") * " + pyInt(s.volume) + ":,.2f} for " +
        commas(String(s.volume)) + " correct answers\")",
    ];
  }
  function printed(s) {
    const cost = callCost(s.model, s.input, s.out), pc = perCorrect(cost, s.passes);
    return ["$" + pyFixed(cost, 5) + " a call, $" + pyFixed(pc, 5) + " a correct answer",
            "$" + pyFixed(pc * s.volume, 2, true) + " for " + commas(String(s.volume)) + " correct answers"];
  }

  function label(r) { return NAMES[r.model] + ", " + r.effort + " effort"; }
  // The polite live line: the chosen config's numbers, and the cheapest config.
  function live(rows, i) {
    const r = rows[i], cost = callCost(r.model, r.input, r.out), b = cheapest(rows);
    let text = label(r) + ": $" + pyFixed(cost, 5) + " a call, " + r.passes + " of " + REPEATS + " passed";
    text += r.passes === 0 ? ", so no correct answer to buy." :
      ", $" + pyFixed(perCorrect(cost, r.passes), 5) + " a correct answer.";
    return text + (b < 0 ? " No config passes this task, so none has a cost per correct answer." :
      " Cheapest per correct answer on this task: " + label(rows[b]) + ".");
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function numberInput(label, min, max) {
    const i = el("input"); i.type = "number"; i.min = min; if (max !== undefined) i.max = max;
    i.step = 1; i.inputMode = "numeric"; i.setAttribute("aria-label", label);
    return i;
  }
  function clamp(v, lo, hi) {
    const n = Math.floor(Number(v));
    return Math.min(hi, Math.max(lo, isFinite(n) ? n : lo));
  }

  function build(root) {
    const tasks = Object.keys(DATA.run);
    const sel = el("select");
    tasks.forEach(function (t) { const o = el("option", null, t); o.value = t; sel.append(o); });
    const inp = numberInput("Input tokens per call", 0, MAX_INPUT);
    const vol = numberInput("Correct answers needed", 1);
    function field(text, control) { const f = el("label", "tc-field"); f.append(el("span", "tc-label", text), control); return f; }
    const grid = el("div", "tc-grid");
    grid.append(field("Task (recorded run)", sel), field("Input tokens per call", inp), field("Correct answers needed", vol));

    const wrap = el("div", "tc-wrap");
    const table = el("table", "tc-table");
    const head = el("tr");
    ["Config", "Passes of 3", "Output tokens", "$ / call", "Script printed", "$ / correct", "For the volume"]
      .forEach(function (h, i) { head.append(el("th", i ? "tc-num" : null, h)); });
    const thead = el("thead"); thead.append(head);
    const body = el("tbody");
    table.append(thead, body);
    wrap.append(table);
    const codeHead = el("p", "tc-head");
    const codeBox = el("pre", "tc-code");
    const status = el("p", "tc-live");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const reset = el("button", "tc-reset", "Reset to the recorded run"); reset.type = "button";
    root.append(grid, wrap, codeHead, codeBox, status, reset);

    let task = null, chosen = 0, cells = [];

    function load(t, keepChoice) {
      task = t; sel.value = t;
      const r = DATA.run[t];
      inp.value = r.inputTokens;
      body.replaceChildren();
      cells = r.cells.map(function (c, i) {
        const tr = el("tr");
        const pick = el("button", "tc-pick", NAMES[c[0]] + ", " + c[1]); pick.type = "button";
        pick.addEventListener("click", function () { chosen = i; update(); });
        const first = el("td"); first.append(pick);
        const passes = numberInput(NAMES[c[0]] + " " + c[1] + ": passes of 3", 0, REPEATS); passes.value = c[2];
        const out = numberInput(NAMES[c[0]] + " " + c[1] + ": output tokens", 0); out.value = c[3];
        const tdP = el("td", "tc-num"); tdP.append(passes);
        const tdO = el("td", "tc-num"); tdO.append(out);
        const call = el("td", "tc-num"), prt = el("td", "tc-num tc-printed"), per = el("td", "tc-num"), cost = el("td", "tc-num");
        tr.append(first, tdP, tdO, call, prt, per, cost);
        body.append(tr);
        [passes, out].forEach(function (x) {
          x.addEventListener("input", function () { update(true); });
          x.addEventListener("change", function () { update(); });
        });
        return { cell: c, tr: tr, pick: pick, passes: passes, out: out, call: call, prt: prt, per: per, cost: cost };
      });
      if (!keepChoice) {
        const b = cheapest(rows());
        chosen = b < 0 ? 0 : b;
      }
      update();
    }

    function rows() {
      const input = clamp(inp.value, 0, MAX_INPUT), volume = clamp(vol.value, 1, 1e12);
      return cells.map(function (c) {
        return { model: c.cell[0], effort: c.cell[1], input: input, volume: volume,
                 passes: clamp(c.passes.value, 0, REPEATS), out: clamp(c.out.value, 0, 1e9) };
      });
    }

    function update(typing) {
      const rs = rows();
      if (!typing) {
        inp.value = rs[0].input; vol.value = rs[0].volume;
        cells.forEach(function (c, i) { c.passes.value = rs[i].passes; c.out.value = rs[i].out; });
      }
      const best = cheapest(rs), recorded = DATA.run[task];
      cells.forEach(function (c, i) {
        const r = rs[i], cost = callCost(r.model, r.input, r.out), pc = perCorrect(cost, r.passes);
        const same = r.input === recorded.inputTokens && r.out === c.cell[3] && r.passes === c.cell[2];
        c.call.textContent = "$" + pyFixed(cost, 5);
        c.prt.textContent = same ? "$" + PRINTED[task][i] : "edited";
        c.per.textContent = isFinite(pc) ? "$" + pyFixed(pc, 5) : "never passes";
        c.cost.textContent = isFinite(pc) ? "$" + pyFixed(pc * r.volume, 2, true) : "never passes";
        c.tr.classList.toggle("tc-best", i === best);
        c.tr.classList.toggle("tc-chosen", i === chosen);
        c.pick.setAttribute("aria-pressed", i === chosen ? "true" : "false");
      });
      const s = rs[chosen];
      codeHead.textContent = "The Python for " + label(s) + ", with the lesson's call_cost() and per_correct():";
      codeBox.replaceChildren(document.createTextNode(code(s).join("\n") + "\n"),
        el("span", "tc-out-line", printed(s).join("\n")));
      status.textContent = live(rs, chosen);
    }

    sel.addEventListener("change", function () { load(sel.value); });
    [inp, vol].forEach(function (x) {
      x.addEventListener("input", function () { update(true); });
      x.addEventListener("change", function () { update(); });
    });
    reset.addEventListener("click", function () { load(task, true); });

    vol.value = clamp(root.dataset.volume || 100000, 1, 1e12);
    load(tasks.indexOf(root.dataset.task) >= 0 ? root.dataset.task : tasks[0]);
  }

  const api = { DATA: DATA, PRINTED: PRINTED, NAMES: NAMES, callCost: callCost, perCorrect: perCorrect,
                cheapest: cheapest, pyFixed: pyFixed, pyInt: pyInt, code: code, printed: printed, live: live };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") document.querySelectorAll(".tier-cost").forEach(build);
})();
