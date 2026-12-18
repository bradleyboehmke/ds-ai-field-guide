// The gate explorer in Running the Reference System (paths/ml-systems/widgets/gate-explorer.js).
// Its MAPEs were recorded from the reference system's pipeline (grid-demand-forecasting at
// b28b8ae, learning_rate 0.1 against the first champion). This checks the gate gives what the
// pipeline gave for those runs, reproduces the lesson's numbers, and that the lesson embeds it.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { OPERATORS, CHAMPION, CANDIDATE, gate } = require(path.join(MS, "widgets", "gate-explorer.js"));

test("the five gated operators, without SRP", () => {
  assert.deepEqual(OPERATORS, ["ERCOT", "PJM", "PSCO", "NEVP", "CAISO"]);
  for (const op of OPERATORS) {
    assert.equal(typeof CHAMPION[op], "number");
    assert.equal(typeof CANDIDATE[op], "number");
  }
});

test("a 5% gate fails for NEVP, as the pipeline printed", () => {
  const g = gate(0.05);
  assert.equal(g.passed, false);
  assert.deepEqual(g.worse, ["NEVP"]);
  assert.equal(g.reason, "more than 5% worse than the champion for NEVP");
  const nevp = g.rows.find((r) => r.operator === "NEVP");
  assert.equal(nevp.limit.toFixed(3), "3.659");
});

test("a 10% gate passes the same candidate, as the pipeline printed", () => {
  const g = gate(0.10);
  assert.equal(g.passed, true);
  assert.equal(g.reason, "mean MAPE 3.852% beats the champion's 3.895%, and no gated operator is more than 10% worse");
});

test("the lesson's rounded numbers come out of the data", () => {
  const g = gate(0.05);
  const nevp = g.rows.find((r) => r.operator === "NEVP");
  assert.equal(nevp.champion.toFixed(2), "3.49");
  assert.equal(nevp.candidate.toFixed(2), "3.67");
  assert.equal(nevp.limit.toFixed(2), "3.66");
  assert.equal(g.meanCandidate.toFixed(3), "3.852");
  assert.equal(g.meanChampion.toFixed(3), "3.895");
});

test("NEVP is the operator that sets the pass point: 5% fails, 6% passes", () => {
  assert.equal(gate(0.06).passed, true);
  assert.deepEqual(gate(0.01).worse, ["ERCOT", "NEVP"]);
  assert.equal(gate(0).passed, false);
});

test("the lesson embeds the explorer and lists its files as resources", () => {
  const qmd = fs.readFileSync(path.join(MS, "running-the-reference-system.qmd"), "utf8");
  assert.match(qmd, /<div class="gate-explorer"[^>]*><\/div>/);
  assert.match(qmd, /resources:[\s\S]*widgets\/gate-explorer\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/gate-explorer\.css/);
});
