// Budget checker, for the Context window lesson.
//
// Markup:
//   <div class="budget-checker"></div>
//   <div class="budget-checker" data-preset="Too long"></div>
//
// The reader picks a Claude model, an input size and max_tokens. The widget draws the request
// against the model's window (input, output room, and anything past the window), then shows
// two pieces of code: the lesson's budget() line with what it prints, and the
// client.messages.create() call with what it returns, a stop_reason or the 400 error.
//
// budget() follows the lesson's Python exactly; tests/widgets/budget-checker.test.js checks
// its output against the lesson's function, run by tests/widgets/budget_reference.py. The
// models are the Claude rows of the lesson's table (Anthropic's models overview, read
// 2026-12-10). The outcome rules are Anthropic's "Context windows" page for Claude 4.5 and
// newer: input over the window is a 400 on every model; input + max_tokens over the window
// is accepted, and the reply can stop with model_context_window_exceeded. Nothing is random.
// The only numbers from a model run are two presets' request sizes, from the lesson's
// recorded limits_api.py output; the test checks them against that recording.
(function () {
  const MODELS = [
    { name: "Claude Fable 5.2", id: "claude-fable-5-2", window: 1000000, maxOutput: 128000 },
    { name: "Claude Opus 5.5", id: "claude-opus-5-5", window: 1000000, maxOutput: 128000 },
    { name: "Claude Sonnet 5.5", id: "claude-sonnet-5-5", window: 1000000, maxOutput: 128000 },
    { name: "Claude Haiku 5.5", id: "claude-haiku-5-5", window: 1000000, maxOutput: 128000 },
    { name: "Claude Haiku 4.5", id: "claude-haiku-4-5", window: 200000, maxOutput: 64000 },
  ];
  // The middle two are the lesson's recorded runs (limits_api.py, 2026-11-18).
  const PRESETS = [
    { label: "Comfortable", model: "claude-sonnet-5-5", input: 120000, max: 8000 },
    { label: "Squeezed", model: "claude-opus-5-5", input: 990000, max: 64000 },
    { label: "Cut off at 30", model: "claude-haiku-5-5", input: 31, max: 30 },
    { label: "Too long", model: "claude-haiku-4-5", input: 210031, max: 30 },
  ];

  // 1234567 -> "1,234,567", as Python's f"{n:,}" writes it.
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  // 1234567 -> "1_234_567", the way the lesson writes integer literals from 1,000 up.
  function pyInt(n) { return n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "_") : String(n); }

  // The lesson's budget(): {kind, text}, kind one of spare | room | over | error.
  function outcome(s) {
    const W = s.model.window, O = s.model.maxOutput;
    if (s.max > O) return { kind: "error", text: "ValueError: max_tokens can be at most " + commas(O) + " on this model" };
    if (s.input > W) return { kind: "over", text: "HTTP 400: prompt is too long: " + s.input + " tokens > " + W + " maximum" };
    const room = W - s.input;
    if (s.max > room) return { kind: "room", room: room, text: "accepted, " + commas(room) + " tokens of room: can stop with model_context_window_exceeded" };
    return { kind: "spare", spare: room - s.max, text: "accepted, " + commas(room - s.max) + " tokens to spare: stops with end_turn or max_tokens" };
  }

  function code(s) {
    return "print(budget(" + pyInt(s.input) + ", " + pyInt(s.max) + ", window=" + pyInt(s.model.window) +
      ", max_output=" + pyInt(s.model.maxOutput) + "))";
  }

  // What the code line prints, or the error that stops it, as the reference records them.
  function printed(s) {
    const o = outcome(s);
    return o.kind === "error" ? { prints: [], error: o.text } : { prints: [o.text], error: null };
  }

  // The call, written as the lesson's hosted cells write it: print the stop reason, or the
  // status and message of a 400, as limits_api.py printed them.
  function request(s) {
    return [
      "try:",
      "    r = client.messages.create(",
      "        model=\"" + s.model.id + "\", max_tokens=" + pyInt(s.max) + ",",
      "        messages=messages)   # " + commas(s.input) + " input tokens",
      "    print(r.stop_reason)",
      "except anthropic.BadRequestError as e:",
      "    print(f\"HTTP {e.status_code}: {e.message}\")",
    ];
  }

  // What that prints. A 400 is certain, so it's shown as printed; a stop reason depends on
  // the reply, so the possible ones are listed in a comment.
  function returns(s) {
    const o = outcome(s);
    if (o.kind === "over") return o.text;
    if (o.kind === "spare") return "# end_turn, or max_tokens if the reply reaches " + commas(s.max) + " tokens";
    return "# end_turn, max_tokens, or model_context_window_exceeded once " + commas(o.room) + " tokens fill the window";
  }

  // The bar: lengths in tokens for input inside / past the window, output room inside / past,
  // and the free part of the window. scale is the bar's full length.
  function segments(s) {
    const W = s.model.window, inIn = Math.min(s.input, W), inPast = Math.max(0, s.input - W);
    const outIn = Math.max(0, Math.min(s.max, W - s.input)), outPast = s.max - outIn;
    return { inIn: inIn, inPast: inPast, outIn: outIn, outPast: outPast,
             free: Math.max(0, W - s.input - s.max), scale: Math.max(W, s.input + s.max) };
  }

  function live(s) {
    const o = outcome(s);
    if (o.kind === "spare") return "Fits. The reply ends at end_turn, or is cut off at max_tokens = " + commas(s.max) + ". " + commas(o.spare) + " tokens of the window stay empty.";
    if (o.kind === "room") return "Accepted, but tight. The input fits, and only " + commas(o.room) + " of your " + commas(s.max) + " output tokens fit after it. The reply can stop with model_context_window_exceeded.";
    return "Too long. The input alone is " + commas(s.input - s.model.window) + " tokens over the window. The API returns HTTP 400 and generates nothing.";
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const sel = el("select");
    sel.setAttribute("aria-label", "Model");
    MODELS.forEach(function (m, i) { const o = el("option", null, m.name); o.value = i; sel.append(o); });
    function numberPair(label, min) {
      const field = el("label", "bc-field");
      const num = el("input"); num.type = "number"; num.min = min; num.step = 1; num.inputMode = "numeric";
      const range = el("input"); range.type = "range"; range.min = min; range.step = 1000;
      range.setAttribute("aria-label", label + " slider");
      field.append(el("span", "bc-label", label), num, range);
      return { field: field, num: num, range: range };
    }
    const inp = numberPair("Input tokens", 0), mx = numberPair("max_tokens", 1);
    const modelField = el("label", "bc-field");
    modelField.append(el("span", "bc-label", "Model"), sel);
    const grid = el("div", "bc-grid");
    grid.append(modelField, inp.field, mx.field);

    const presets = el("div", "bc-presets");
    presets.append(el("span", null, "Try:"));
    const buttons = PRESETS.map(function (p) {
      const b = el("button", null, p.label); b.type = "button";
      b.addEventListener("click", function () {
        sel.value = MODELS.findIndex(function (m) { return m.id === p.model; });
        inp.num.value = p.input; mx.num.value = p.max; update();
      });
      presets.append(b);
      return b;
    });

    const canvas = el("div", "bc-canvas");
    const bar = el("div", "bc-bar");
    const end = el("div", "bc-end");
    end.append(el("span", null, "window end"));
    canvas.append(bar, end);
    const legend = el("div", "bc-legend");
    const codeHead = el("p", "bc-head", "The lesson's budget():");
    const codeBox = el("pre", "bc-code");
    const reqHead = el("p", "bc-head", "The request, and what it returns:");
    const reqBox = el("pre", "bc-code");
    const status = el("p", "bc-live");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    root.append(grid, presets, canvas, legend, codeHead, codeBox, reqHead, reqBox, status);

    function clamp(v, lo, hi) {
      const n = Math.floor(Number(v));
      return Math.min(hi, Math.max(lo, isFinite(n) ? n : lo));
    }

    function update(from) {
      const m = MODELS[sel.value];
      inp.range.max = Math.round(m.window * 1.25);
      mx.range.max = m.maxOutput; mx.num.max = m.maxOutput;
      const s = { model: m, input: clamp(inp.num.value, 0, 10000000), max: clamp(mx.num.value, 1, m.maxOutput) };
      if (from !== "num") { inp.num.value = s.input; mx.num.value = s.max; }
      if (from !== "range") { inp.range.value = Math.min(s.input, inp.range.max); mx.range.value = s.max; }

      const g = segments(s), pct = function (v) { return (100 * v / g.scale) + "%"; };
      bar.replaceChildren();
      [["in", g.inIn], ["in bc-past", g.inPast], ["out", g.outIn], ["out bc-past", g.outPast], ["free", g.free]]
        .forEach(function (seg) {
          if (seg[1] <= 0) return;
          const d = el("div", "bc-seg bc-" + seg[0]); d.style.flexBasis = pct(seg[1]); bar.append(d);
        });
      const w = 100 * m.window / g.scale;
      end.style.left = w + "%";
      end.classList.toggle("bc-edge", w > 80);

      legend.replaceChildren();
      function key(cls, text) { const k = el("span"); k.append(el("i", cls), text); legend.append(k); }
      key("bc-in", "input " + commas(s.input));
      key("bc-out", "output room " + commas(s.max));
      if (g.inPast + g.outPast > 0) key("bc-pastkey", "past the window");
      legend.append(el("span", null, "window " + commas(m.window) + " · max output " + commas(m.maxOutput)));

      const o = outcome(s), p = printed(s);
      codeBox.replaceChildren(document.createTextNode(code(s) + "\n"), el("span", "bc-out-line", p.error || p.prints.join("\n")));
      reqBox.replaceChildren(document.createTextNode(request(s).join("\n") + "\n"),
        el("span", "bc-out-line" + (o.kind === "over" ? " bc-err" : ""), returns(s)));
      status.className = "bc-live bc-" + o.kind;
      status.textContent = live(s);
      PRESETS.forEach(function (pr, i) {
        const on = pr.model === m.id && pr.input === s.input && pr.max === s.max;
        buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    sel.addEventListener("change", function () { update(); });
    inp.num.addEventListener("input", function () { update("num"); });
    mx.num.addEventListener("input", function () { update("num"); });
    inp.num.addEventListener("change", function () { update(); });
    mx.num.addEventListener("change", function () { update(); });
    inp.range.addEventListener("input", function () { inp.num.value = inp.range.value; update("range"); });
    mx.range.addEventListener("input", function () { mx.num.value = mx.range.value; update("range"); });

    const start = PRESETS.find(function (p) { return p.label === root.dataset.preset; }) || PRESETS[0];
    sel.value = MODELS.findIndex(function (m) { return m.id === start.model; });
    inp.num.value = start.input; mx.num.value = start.max;
    update();
  }

  const api = { MODELS: MODELS, PRESETS: PRESETS, commas: commas, pyInt: pyInt, outcome: outcome, code: code,
                printed: printed, request: request, returns: returns, segments: segments, live: live };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") document.querySelectorAll(".budget-checker").forEach(build);
})();
