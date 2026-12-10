// The budget checker (paths/ai-engineering/widgets/budget-checker.js) against the Context
// window lesson's own budget(). budget-checker.cases.json lists requests and the line of
// Python the widget shows for each; tests/widgets/budget_reference.py runs those lines with
// budget() read from the lesson and records what they print, in budget-checker.expected.json.
// After changing a case or the lesson's budget(), regenerate it with `make widget-fixtures`.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const W = require("../../paths/ai-engineering/widgets/budget-checker.js");
const spec = require("./budget-checker.cases.json");
const expected = require("./budget-checker.expected.json");

const qmd = fs.readFileSync(path.join(__dirname, "..", "..", spec.lesson), "utf8");
const model = (id) => W.MODELS.find((m) => m.id === id);
const state = (c) => ({ model: model(c.model), input: c.input, max: c.max });

test("every case names a model the widget offers", () => {
  spec.cases.forEach((c) => assert.ok(model(c.model), c.model));
});

spec.cases.forEach((c, i) => {
  test(`${c.model}: ${c.input} input + max_tokens ${c.max}`, () => {
    const s = state(c), want = expected.results[i];
    assert.equal(W.code(s), c.code, "the line it shows");
    assert.equal(want.code, c.code);
    const got = W.printed(s);
    assert.deepEqual(got.prints, want.prints, "what it prints");
    assert.equal(got.error, want.error, "the error");
  });
});

test("the outcome follows the printed line", () => {
  spec.cases.forEach((c, i) => {
    const r = expected.results[i], o = W.outcome(state(c));
    const line = r.prints[0] || "";
    const kind = r.error ? "error" : line.startsWith("HTTP 400") ? "over" : line.includes("of room") ? "room" : "spare";
    assert.equal(o.kind, kind, c.code);
  });
});

test("the request and what it prints, for each outcome", () => {
  const sonnet = { model: model("claude-sonnet-5-5"), input: 120000, max: 8000 };
  assert.deepEqual(W.request(sonnet), [
    "try:",
    "    r = client.messages.create(",
    "        model=\"claude-sonnet-5-5\", max_tokens=8_000,",
    "        messages=messages)   # 120,000 input tokens",
    "    print(r.stop_reason)",
    "except anthropic.BadRequestError as e:",
    "    print(f\"HTTP {e.status_code}: {e.message}\")",
  ]);
  assert.equal(W.returns(sonnet), "# end_turn, or max_tokens if the reply reaches 8,000 tokens");
  const squeezed = { model: model("claude-opus-5-5"), input: 990000, max: 64000 };
  assert.equal(W.returns(squeezed), "# end_turn, max_tokens, or model_context_window_exceeded once 10,000 tokens fill the window");
});

test("a 400 prints what the recorded run printed", () => {
  // The lesson's recorded limits_api.py output has the line the except branch printed.
  const over = { model: model("claude-haiku-4-5"), input: 210031, max: 30 };
  const recorded = qmd.match(/^ +(HTTP 400: prompt is too long: .*)$/m)[1];
  assert.equal(W.returns(over), recorded);
});

test("the widget's models are exactly the Claude rows of the lesson's table", () => {
  const k = (n) => (n >= 1e6 ? n / 1e6 + "M" : n / 1e3 + "K");
  const rows = [...qmd.matchAll(/^\| (Claude [^|]+) \| `([^`]+)` \| ([\d.]+[MK]) \| ([\d.]+[MK]) \|$/gm)].map((m) => m.slice(1).join(" "));
  assert.ok(rows.length >= 5);
  assert.deepEqual(W.MODELS.map((m) => [m.name, m.id, k(m.window), k(m.maxOutput)].join(" ")), rows);
});

test("presets: two are the requests in the lesson's recorded run", () => {
  const byLabel = Object.fromEntries(W.PRESETS.map((p) => [p.label, p]));
  assert.deepEqual(Object.keys(byLabel), ["Comfortable", "Squeezed", "Cut off at 30", "Too long"]);
  // max_tokens=30 on Haiku 5.5, with the input_tokens the API reported.
  assert.match(qmd, /max_tokens=30\n   stop_reason:   max_tokens\n   input_tokens:  31\n/);
  assert.deepEqual([byLabel["Cut off at 30"].model, byLabel["Cut off at 30"].input, byLabel["Cut off at 30"].max], ["claude-haiku-5-5", 31, 30]);
  // The overflow: the input size in the 400's message, sent to Haiku 4.5 with max_tokens=30.
  const [, n, w] = qmd.match(/HTTP 400: prompt is too long: (\d+) tokens > (\d+) maximum/);
  const tl = byLabel["Too long"];
  assert.deepEqual([tl.model, tl.input, tl.max, model(tl.model).window], ["claude-haiku-4-5", Number(n), 30, Number(w)]);
  W.PRESETS.forEach((p) => assert.ok(model(p.model) && p.max <= model(p.model).maxOutput, p.label));
});

test("Python integer literals use underscores from 1,000", () => {
  assert.equal(W.pyInt(30), "30");
  assert.equal(W.pyInt(1024), "1_024");
  assert.equal(W.pyInt(1000000), "1_000_000");
});
