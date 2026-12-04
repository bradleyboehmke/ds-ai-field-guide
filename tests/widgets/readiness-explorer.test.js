// The readiness explorer (paths/ml/widgets/readiness-explorer.js), for Before You Build.
// Split mode: which rows land in the test set, and what each split gets wrong.
// Leak mode: which columns a model may use at the moment it predicts.
const assert = require("node:assert/strict");
const test = require("node:test");
const { ROWS, splitRows, diagnose, COLUMNS, PREDICT_DAY, checkColumn, score } =
  require("../../paths/ml/widgets/readiness-explorer.js");

const testRows = (a) => ROWS.filter((r, i) => a[i] === "test");
const trainRows = (a) => ROWS.filter((r, i) => a[i] === "train");

test("the data is four customers over three months", () => {
  assert.equal(ROWS.length, 12);
  assert.deepEqual([...new Set(ROWS.map((r) => r.customer))], ["A", "B", "C", "D"]);
  assert.deepEqual([...new Set(ROWS.map((r) => r.month))], [1, 2, 3]);
});

test("a time split tests on the last month only, so no test row is older than training", () => {
  const a = splitRows("time");
  assert.ok(testRows(a).every((r) => r.month === 3));
  assert.ok(trainRows(a).every((r) => r.month < 3));
  const d = diagnose(a);
  assert.equal(d.olderTestRows, 0);
  assert.deepEqual(d.sharedCustomers, ["A", "B", "C", "D"]);
});

test("a customer split keeps each customer on one side", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const a = splitRows("customer", seed);
    const d = diagnose(a);
    assert.deepEqual(d.sharedCustomers, []);
    assert.equal(testRows(a).length, 3, "one customer's three months");
  }
});

test("a random split tests on three rows, and repeats for the same seed", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const a = splitRows("random", seed);
    assert.equal(testRows(a).length, 3);
    assert.deepEqual(splitRows("random", seed), a);
  }
  // Different seeds give different splits.
  const seen = new Set();
  for (let seed = 1; seed <= 8; seed++) seen.add(splitRows("random", seed).join());
  assert.ok(seen.size > 1);
});

test("diagnose counts test rows older than the newest training month", () => {
  const a = ROWS.map((r) => (r.customer === "A" && r.month === 1 ? "test" : "train"));
  const d = diagnose(a);
  assert.equal(d.olderTestRows, 1);
  assert.deepEqual(d.sharedCustomers, ["A"]);
  assert.equal(d.testSize, 1);
});

test("a column is safe exactly when it's known by the moment of prediction", () => {
  assert.ok(COLUMNS.some((c) => c.kind === "safe"));
  assert.ok(COLUMNS.filter((c) => c.kind !== "safe").length >= 3);
  for (const c of COLUMNS) {
    assert.equal(c.kind === "safe", c.knownDay <= PREDICT_DAY, c.name);
    assert.ok(["safe", "target", "timing", "availability"].includes(c.kind), c.name);
  }
});

test("checkColumn grades keep and drop", () => {
  for (const c of COLUMNS) {
    const keepRight = c.kind === "safe";
    assert.equal(checkColumn(c.name, "keep").correct, keepRight, c.name);
    assert.equal(checkColumn(c.name, "drop").correct, !keepRight, c.name);
    assert.ok(checkColumn(c.name, "keep").why.length > 20);
  }
  assert.throws(() => checkColumn("no_such_column", "keep"));
  assert.throws(() => checkColumn(COLUMNS[0].name, "maybe"));
});

test("score counts right picks and names the leaks kept", () => {
  const keepAll = Object.fromEntries(COLUMNS.map((c) => [c.name, "keep"]));
  const s = score(keepAll);
  assert.equal(s.total, COLUMNS.length);
  assert.equal(s.right, COLUMNS.filter((c) => c.kind === "safe").length);
  assert.deepEqual(s.leaksKept, COLUMNS.filter((c) => c.kind !== "safe").map((c) => c.name));
  const perfect = Object.fromEntries(COLUMNS.map((c) => [c.name, c.kind === "safe" ? "keep" : "drop"]));
  assert.deepEqual(score(perfect), { right: COLUMNS.length, total: COLUMNS.length, leaksKept: [] });
});
