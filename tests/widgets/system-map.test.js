// The system map in What an ML System Is (paths/ml-systems/widgets/system-map.js).
// It carries no computed data, so this checks what a reader would notice: every part has all
// three lines of panel text, the boxes sit inside the drawing without overlapping, each part
// names where the path covers it, and the lesson embeds the widget and lists its files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const MS = path.join(__dirname, "..", "..", "paths", "ml-systems");
const { PARTS, VIEW, GROUPS, describe } = require(path.join(MS, "widgets", "system-map.js"));

test("every part has a unique id, a known group and all three lines of text", () => {
  const ids = new Set();
  for (const p of PARTS) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    assert.ok(GROUPS[p.group], `${p.id} has an unknown group`);
    for (const key of ["name", "does", "reference", "path"]) {
      assert.ok(typeof p[key] === "string" && p[key].trim().length > 0, `${p.id} is missing ${key}`);
      assert.ok(!p[key].includes("—"), `${p.id}.${key} has an em dash`);
    }
  }
});

test("each part says which stage or path covers it", () => {
  for (const p of PARTS) {
    assert.match(p.path, /[Ss]tage [1-8]\b|Machine Learning with Python|Who owns which part|Every stage/, `${p.id}.path`);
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

test("describe finds a part by id, and returns null for an unknown one", () => {
  assert.equal(describe("validation").name, "Validation");
  assert.equal(describe("nope"), null);
});

test("the lesson embeds the map and lists its files as resources", () => {
  const qmd = fs.readFileSync(path.join(MS, "what-an-ml-system-is.qmd"), "utf8");
  assert.match(qmd, /<div class="system-map"><\/div>/);
  assert.match(qmd, /widgets\/system-map\.js/);
  assert.match(qmd, /resources:[\s\S]*widgets\/system-map\.css/);
});
