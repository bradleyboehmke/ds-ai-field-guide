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

test("the request and what it returns, for each outcome", () => {
  const sonnet = { model: model("claude-sonnet-5-5"), input: 120000, max: 8000 };
  assert.deepEqual(W.request(sonnet), [
    "response = client.messages.create(",
    "    model=\"claude-sonnet-5-5\", max_tokens=8_000,",
    "    messages=messages)   # 120,000 input tokens",
    "print(response.stop_reason)",
  ]);
  assert.equal(W.returns(sonnet), "'end_turn' or 'max_tokens'");
  const squeezed = { model: model("claude-opus-5-5"), input: 990000, max: 64000 };
  assert.equal(W.returns(squeezed), "'end_turn', 'max_tokens' or 'model_context_window_exceeded'");
  const over = { model: model("claude-haiku-4-5"), input: 210031, max: 30 };
  assert.equal(W.returns(over),
    "anthropic.BadRequestError (HTTP 400): prompt is too long: 210031 tokens > 200000 maximum");
});

test("the models match the lesson's table", () => {
  const qmd = fs.readFileSync(path.join(__dirname, "..", "..", spec.lesson), "utf8");
  const k = (n) => (n >= 1e6 ? n / 1e6 + "M" : n / 1e3 + "K");
  W.MODELS.forEach((m) => {
    const row = `| ${m.name} | \`${m.id}\` | ${k(m.window)} | ${k(m.maxOutput)} |`;
    assert.ok(qmd.includes(row), row);
  });
});

test("presets are real requests: two from the lesson's recorded runs", () => {
  const byLabel = Object.fromEntries(W.PRESETS.map((p) => [p.label, p]));
  assert.deepEqual(Object.keys(byLabel), ["Comfortable", "Squeezed", "Cut off at 30", "Too long"]);
  assert.equal(byLabel["Cut off at 30"].input, 31);
  assert.equal(byLabel["Too long"].input, 210031);
  W.PRESETS.forEach((p) => {
    const m = model(p.model);
    assert.ok(m && p.max <= m.maxOutput, p.label);
  });
});

test("Python integer literals use underscores from 1,000", () => {
  assert.equal(W.pyInt(30), "30");
  assert.equal(W.pyInt(1024), "1_024");
  assert.equal(W.pyInt(1000000), "1_000_000");
});
