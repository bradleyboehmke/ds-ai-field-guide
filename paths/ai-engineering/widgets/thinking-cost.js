// Thinking-cost calculator, for the Reasoning models lesson.
//
// Markup:
//   <div class="thinking-cost"></div>
//   <div class="thinking-cost" data-preset="3" data-model="claude-haiku-5-5" data-volume="100000"></div>
//
// Loaded with the lesson's two recorded thinking_api.py runs (claude-haiku-5-5, 2026-11-25). The
// reader picks a recorded call and a model to price it on, and can edit its input, thinking and
// visible answer tokens and the number of requests. It splits one request's cost into input,
// thinking and answer, scales it, and shows the Python behind it: the call's usage, the lesson's
// thinking_share() and what that prints, as Python's f-strings format it (ties to even, and the
// real ZeroDivisionError for a call that costs nothing). With Haiku 5.5 and nothing edited, it
// shows the cost the script printed beside its own.
//
// DATA is the lesson's PRICES and RUNS, written by `python3 scripts/build_widget_data.py
// thinking-cost` from tests/widgets/thinking-cost.expected.json, which
// tests/widgets/thinking_reference.py records by running the lesson's own code. PRINTED is the
// cost the script printed, transcribed from its terminal output. Nothing here is random.
(function () {
  const DATA = {"prices":{"claude-fable-5-2":[8.0,40.0],"claude-opus-5-5":[4.0,20.0],"claude-sonnet-5-5":[2.0,10.0],"claude-haiku-5-5":[0.1,0.5]},"runs":{"A":[["off",119,284,0],["low",121,397,206],["medium",121,419,192],["high",121,513,302],["trivial",19,5,0]],"B":[["off",119,231,0],["low",121,432,174],["medium",121,480,222],["high",121,411,191],["trivial",19,5,0]]}};
  const PRINTED = {
    A: ["0.000154", "0.000211", "0.000222", "0.000269", "0.000004"],
    B: ["0.000127", "0.000228", "0.000252", "0.000218", "0.000004"],
  };
  const RECORDED_MODEL = "claude-haiku-5-5";
  const NAMES = { "claude-fable-5-2": "Fable 5.2", "claude-opus-5-5": "Opus 5.5",
                  "claude-sonnet-5-5": "Sonnet 5.5", "claude-haiku-5-5": "Haiku 5.5" };
  // What happens to a thinking-off call on each model (Anthropic's Thinking page, read 2026-12-11).
  const OFF_NOTE = {
    "claude-fable-5-2": "Fable 5.2 can't turn thinking off: thinking: disabled returns a 400 error, so this call can't be run there.",
    "claude-opus-5-5": "Opus 5.5 can't turn thinking off: thinking: disabled returns a 400 error at every effort level, so this call can't be run there.",
    "claude-sonnet-5-5": "Sonnet 5.5 rejects thinking: disabled. thinking: between_tools at high effort or below skips up-front thinking, so this call is only roughly reproducible there.",
  };

  // ---------- the lesson's Python ----------
  function callCost(model, inputTokens, outputTokens) {
    const p = DATA.prices[model];
    return (inputTokens * p[0] + outputTokens * p[1]) / 1000000;
  }
  // thinking_share(): [cost, share], or null where Python raises ZeroDivisionError.
  function thinkingShare(model, inputTokens, outputTokens, thinkingTokens) {
    const cost = callCost(model, inputTokens, outputTokens);
    const thinking = thinkingTokens * DATA.prices[model][1] / 1000000;
    if (cost === 0) return null;
    return [cost, thinking / cost];
  }
  // One request's cost split three ways, for the bar.
  function parts(model, inputTokens, thinkingTokens, answerTokens) {
    const p = DATA.prices[model];
    return { input: inputTokens * p[0] / 1000000, thinking: thinkingTokens * p[1] / 1000000,
             answer: answerTokens * p[1] / 1000000 };
  }

  // ---------- formatting as Python prints it ----------
  function commas(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  // f"{x:.{f}f}" (or f"{x:,.{f}f}" with group): correctly rounded from the double's exact value,
  // ties to even. toFixed rounds ties up, so an exact tie is redone by hand.
  function pyFixed(x, f, group) {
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
    const p = s.split(".");
    return commas(p[0]) + (p.length > 1 ? "." + p[1] : "");
  }
  // f"{x:.0%}": Python multiplies by 100, then formats as .0f.
  function pyPercent(x) { return pyFixed(x * 100, 0) + "%"; }
  // 1234567 -> "1_234_567", the way the lesson writes integer literals from 1,000 up.
  function pyInt(n) { return n >= 1000 ? commas(String(n)).replace(/,/g, "_") : String(n); }

  // The Python for one state, s = {model, input, think, answer, volume}, and what it prints.
  function code(s) {
    return [
      "usage = {\"input_tokens\": " + pyInt(s.input) + ", \"output_tokens\": " + pyInt(s.think + s.answer) +
        ", \"thinking_tokens\": " + pyInt(s.think) + "}",
      "cost, share = thinking_share(\"" + s.model + "\", **usage)",
      "print(f\"${cost:.6f} a request, {share:.0%} of it thinking\")",
      "print(f\"${cost * " + pyInt(s.volume) + ":,.2f} for " + commas(String(s.volume)) + " requests\")",
    ];
  }
  function printed(s) {
    const r = thinkingShare(s.model, s.input, s.think + s.answer, s.think);
    if (!r) return { prints: [], error: "ZeroDivisionError: float division by zero" };
    return { prints: ["$" + pyFixed(r[0], 6) + " a request, " + pyPercent(r[1]) + " of it thinking",
                      "$" + pyFixed(r[0] * s.volume, 2, true) + " for " + commas(String(s.volume)) + " requests"],
             error: null };
  }

  function presets() {
    const out = [];
    Object.keys(DATA.runs).forEach(function (run) {
      DATA.runs[run].forEach(function (row, i) {
        out.push({ run: run, index: i, setting: row[0], input: row[1], output: row[2], think: row[3] });
      });
    });
    return out;
  }
  // The polite live line.
  function live(s) {
    const r = thinkingShare(s.model, s.input, s.think + s.answer, s.think);
    if (!r) return NAMES[s.model] + ": a call with no tokens costs nothing, so there's no share to work out.";
    return NAMES[s.model] + ": $" + pyFixed(r[0], 6) + " a request, " + pyPercent(r[1]) + " of it thinking; $" +
      pyFixed(r[0] * s.volume, 2, true) + " for " + commas(String(s.volume)) + " requests.";
  }
  // The line under the bar: the script's printed cost, or why there isn't one to compare.
  function recordedNote(s, p) {
    const same = s.input === p.input && s.think === p.think && s.answer === p.output - p.think;
    if (!same) return "You've edited the token counts, so this is a what-if, not a recorded call.";
    if (s.model !== RECORDED_MODEL) return "These token counts are Haiku 5.5's. Another model would think a different amount, so treat this as a what-if.";
    const mine = pyFixed(callCost(s.model, s.input, p.output), 6), theirs = PRINTED[p.run][p.index];
    return "The script printed $" + theirs + " for this call. " +
      (mine === theirs ? "The calculator matches it." : "The calculator gives $" + mine + ".");
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function clamp(v, lo, hi) {
    const n = Math.floor(Number(v));
    return Math.min(hi, Math.max(lo, isFinite(n) ? n : lo));
  }

  function build(root) {
    const PRESETS = presets();
    function field(text, control) { const f = el("label", "tk-field"); f.append(el("span", "tk-label", text), control); return f; }
    function numberInput() { const i = el("input"); i.type = "number"; i.min = 0; i.step = 1; i.inputMode = "numeric"; return i; }
    const preset = el("select"), model = el("select");
    PRESETS.forEach(function (p, i) { const o = el("option", null, "Run " + p.run + ", " + p.setting); o.value = i; preset.append(o); });
    Object.keys(DATA.prices).forEach(function (m) { const o = el("option", null, NAMES[m]); o.value = m; model.append(o); });
    const inp = numberInput(), think = numberInput(), answer = numberInput(), vol = numberInput(); vol.min = 1;
    const grid = el("div", "tk-grid");
    grid.append(field("Recorded call (Haiku 5.5)", preset), field("Price it on", model), field("Requests", vol),
                field("Input tokens", inp), field("Thinking tokens", think), field("Answer tokens", answer));

    const bar = el("div", "tk-bar"); bar.setAttribute("role", "img");
    const legend = el("div", "tk-legend");
    const note = el("p", "tk-note");
    const warn = el("p", "tk-note tk-warn"); warn.hidden = true;
    const codeHead = el("p", "tk-head", "The Python, with the lesson's thinking_share():");
    const codeBox = el("pre", "tk-code");
    const status = el("p", "tk-live"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    root.append(grid, bar, legend, note, warn, codeHead, codeBox, status);

    function state() {
      return { model: model.value, input: clamp(inp.value, 0, 1e9), think: clamp(think.value, 0, 1e9),
               answer: clamp(answer.value, 0, 1e9), volume: clamp(vol.value, 1, 1e12) };
    }
    function load() {
      const p = PRESETS[Number(preset.value)];
      inp.value = p.input; think.value = p.think; answer.value = p.output - p.think;
      update();
    }
    function update(typing) {
      const s = state(), p = PRESETS[Number(preset.value)];
      if (!typing) { inp.value = s.input; think.value = s.think; answer.value = s.answer; vol.value = s.volume; }
      const c = parts(s.model, s.input, s.think, s.answer), total = c.input + c.thinking + c.answer;
      bar.replaceChildren();
      [["tk-in", c.input], ["tk-think", c.thinking], ["tk-ans", c.answer]].forEach(function (x) {
        const seg = el("div", "tk-seg " + x[0]); seg.style.width = (total ? 100 * x[1] / total : 0) + "%"; bar.append(seg);
      });
      bar.setAttribute("aria-label", "One request's cost: input $" + pyFixed(c.input, 6) + ", thinking $" +
        pyFixed(c.thinking, 6) + ", answer $" + pyFixed(c.answer, 6));
      legend.replaceChildren();
      [["tk-in", "input", c.input], ["tk-think", "thinking", c.thinking], ["tk-ans", "answer", c.answer]].forEach(function (x) {
        const span = el("span"); span.append(el("i", x[0]), document.createTextNode(x[1] + " $" + pyFixed(x[2], 6))); legend.append(span);
      });
      note.textContent = recordedNote(s, p);
      const off = p.setting === "off" && OFF_NOTE[s.model];
      warn.hidden = !off; warn.textContent = off || "";
      const out = printed(s);
      codeBox.replaceChildren(document.createTextNode(code(s).join("\n") + "\n"),
        el("span", out.error ? "tk-err" : "tk-out-line", out.error ? out.error : out.prints.join("\n")));
      status.textContent = live(s);
    }

    preset.addEventListener("change", load);
    model.addEventListener("change", function () { update(); });
    [inp, think, answer, vol].forEach(function (x) {
      x.addEventListener("input", function () { update(true); });
      x.addEventListener("change", function () { update(); });
    });

    vol.value = clamp(root.dataset.volume || 100000, 1, 1e12);
    model.value = DATA.prices[root.dataset.model] ? root.dataset.model : RECORDED_MODEL;
    preset.value = clamp(root.dataset.preset || 0, 0, PRESETS.length - 1);
    load();
  }

  const api = { DATA: DATA, PRINTED: PRINTED, NAMES: NAMES, callCost: callCost, thinkingShare: thinkingShare,
                parts: parts, pyFixed: pyFixed, pyPercent: pyPercent, pyInt: pyInt, code: code, printed: printed,
                presets: presets, live: live, recordedNote: recordedNote };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") document.querySelectorAll(".thinking-cost").forEach(build);
})();
