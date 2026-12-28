// The Codespace run in Running the Reference System (paths/ml-systems/widgets/codespace-run.js).
// It carries no computed data, so this checks what a reader would notice: the three commands match
// the ones the lesson asks you to type, each has all its text, every column has a program and an
// output, the boxes sit inside the drawing without overlapping, and the lesson embeds the widget.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { COMMANDS, PARTS, LINKS, VIEW, describeCommand, describePart } = require(path.join(MS, "widgets", "codespace-run.js"));
const qmd = fs.readFileSync(path.join(MS, "running-the-reference-system.qmd"), "utf8");

test("the three commands are the ones the lesson asks you to type, in its order", () => {
  assert.deepEqual(COMMANDS.map((c) => c.id), ["pipeline", "mlflow", "batch"]);
  let last = -1;
  for (const c of COMMANDS) {
    const at = qmd.indexOf(c.type);
    assert.ok(at > last, `the lesson doesn't ask for "${c.type}" after the command before it`);
    last = at;
  }
});

test("every command and part has its text, with no em dashes", () => {
  for (const c of COMMANDS) {
    for (const key of ["short", "type", "chip", "behind", "see"]) {
      assert.ok(typeof c[key] === "string" && c[key].trim(), `${c.id} is missing ${key}`);
      assert.ok(!c[key].includes("—"), `${c.id}.${key} has an em dash`);
    }
    assert.ok(c.chip.length * 7 <= 196, `${c.id}'s chip text is too wide`);
  }
  for (const p of PARTS) {
    for (const key of ["name", "does"]) {
      assert.ok(typeof p[key] === "string" && p[key].trim(), `${p.id} is missing ${key}`);
      assert.ok(!p[key].includes("—"), `${p.id}.${key} has an em dash`);
    }
  }
});

test("each command has a program, an output and a link to the registry", () => {
  assert.ok(describePart("registry"));
  for (const c of COMMANDS) {
    assert.equal(describePart(`p-${c.id}`).kind, "program");
    assert.equal(describePart(`o-${c.id}`).kind, "output");
    assert.equal(LINKS.filter((l) => l.cmd === c.id).length, 1, `${c.id} link`);
  }
});

test("boxes sit inside the drawing and don't overlap", () => {
  for (const p of PARTS) {
    assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= VIEW.width && p.y + p.h <= VIEW.height, `${p.id} is outside the view`);
  }
  for (let i = 0; i < PARTS.length; i++) {
    for (let j = i + 1; j < PARTS.length; j++) {
      const a = PARTS[i], b = PARTS[j];
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.ok(!overlap, `${a.id} overlaps ${b.id}`);
    }
  }
});

test("the lookups find by id, and return null for an unknown one", () => {
  assert.equal(describeCommand("mlflow").n, 2);
  assert.equal(describeCommand("nope"), null);
  assert.equal(describePart("nope"), null);
});

test("the lesson embeds the widget and lists its files as resources", () => {
  assert.match(qmd, /<div class="codespace-run"><\/div>/);
  assert.match(qmd, /widgets\/codespace-run\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/codespace-run\.css/);
});
