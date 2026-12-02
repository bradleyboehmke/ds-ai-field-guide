// Tests for the run-order widget's kernel logic. Expected values come from real
// Python 3 runs of the same cells (see the lesson's kernel section).
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/run-order.js");

function runAll(order) {
  let s = W.restart();
  for (const i of order) s = W.run(s, i);
  return s;
}

test("top to bottom prints 66.67 under cell 2", () => {
  const s = runAll([0, 1, 2]);
  assert.equal(s.cells[1].output, "66.67");
  assert.equal(s.cells[1].error, false);
  assert.deepEqual(s.cells.map((c) => c.count), [1, 2, 3]);
});

test("running cell 2 first raises NameError naming calories", () => {
  const s = runAll([1]);
  assert.equal(s.cells[1].output, "NameError: name 'calories' is not defined");
  assert.equal(s.cells[1].error, true);
  assert.equal(s.cells[1].count, 1);
  assert.equal(s.cells[0].count, null);
});

test("running cell 3 then rerunning cell 2 prints 77.78", () => {
  const s = runAll([0, 1, 2, 1]);
  assert.equal(s.cells[1].output, "77.78");
  assert.deepEqual(s.cells.map((c) => c.count), [1, 4, 3]);
});

test("memory shows Python's repr of each value", () => {
  const s = runAll([0, 1, 2]);
  assert.deepEqual(W.memory(s), [["price", "9.0"], ["calories", "700"], ["value", "66.66666666666667"]]);
  const t = runAll([0, 1, 2, 1]);
  assert.deepEqual(W.memory(t), [["price", "9.0"], ["calories", "700"], ["value", "77.77777777777777"]]);
  assert.deepEqual(W.memory(runAll([0])), [["price", "7.5"], ["calories", "500"]]);
});

test("restart clears memory, counts and outputs", () => {
  const s = W.restart();
  assert.deepEqual(W.memory(s), []);
  assert.ok(s.cells.every((c) => c.count === null && c.output === null));
});

test("a failed cell still uses up an execution count", () => {
  const s = runAll([1, 0, 1]);
  assert.equal(s.cells[1].count, 3);
  assert.equal(s.cells[1].output, "66.67");
});

// The display, imports and install modes, against real Python and IPython.
// run-order.cases.json holds the cells; run-order.expected.json holds what
// run_order_reference.py recorded for them (`make widget-fixtures`).
const cases = require("./run-order.cases.json");
const expected = require("./run-order.expected.json");

cases.forEach((c, ci) => {
  if (c.kind !== "display") return;
  test(`display: ${JSON.stringify(c.choices)}`, () => {
    const got = W.displayCell(c.choices);
    assert.equal(got.source, c.source);
    assert.deepEqual({ prints: got.prints, value: got.value }, expected[ci]);
  });
});

function runImports(cells) {
  let s = W.importKernel();
  const results = cells.map((src) => {
    const r = W.importStep(s, src);
    s = r.state;
    return { value: r.value, error: r.error };
  });
  return { results, names: s.names.map((n) => n[0]) };
}

cases.forEach((c, ci) => {
  if (c.kind !== "imports") return;
  test(`imports: ${c.cells.join(" ; ")}`, () => {
    assert.deepEqual(runImports(c.cells), expected[ci]);
  });
});

cases.forEach((c, ci) => {
  if (c.kind !== "plain") return;
  test(`install, on a laptop: ${c.source}`, () => {
    const r = W.importStep(W.importKernel(W.ENVS.laptop.installed), c.source);
    assert.equal(r.error, expected[ci].error);
  });
});

test("after %pip install pyjanitor, import janitor works in the same session", () => {
  let s = W.importKernel(W.ENVS.laptop.installed);
  assert.match(W.importStep(s, "import janitor").error, /No module named 'janitor'/);
  s = W.importStep(s, "%pip install pyjanitor").state;
  const r = W.importStep(s, "import janitor");
  assert.equal(r.error, null);
  assert.deepEqual(r.state.names.map((n) => n[0]), ["janitor"]);
});

test("restarting the kernel keeps installs but forgets imports", () => {
  let s = W.importKernel(W.ENVS.laptop.installed);
  s = W.importStep(s, "%pip install pyjanitor").state;
  s = W.importStep(s, "import janitor").state;
  s = W.nextSession(s, "laptop");
  assert.deepEqual(s.names, []);
  assert.equal(W.importStep(s, "import janitor").error, null);
});

test("a new Colab session starts on a fresh machine, so installs are gone", () => {
  let s = W.importKernel(W.ENVS.colab.installed);
  s = W.importStep(s, "%pip install pyjanitor").state;
  s = W.nextSession(s, "colab");
  assert.match(W.importStep(s, "import janitor").error, /No module named 'janitor'/);
  assert.equal(W.importStep(s, "import seaborn as sns").error, null);
});

test("every line the imports and install widgets offer is one the reference ran", () => {
  const ran = new Set(cases.flatMap((c) => c.cells || [c.source]));
  [...W.IMPORT_OPTIONS, ...W.CALL_OPTIONS, ...W.INSTALL_CELLS.filter((l) => !l.startsWith("%"))]
    .forEach((line) => assert.ok(ran.has(line), line));
});
