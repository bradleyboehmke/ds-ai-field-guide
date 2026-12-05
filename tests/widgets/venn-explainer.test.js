// The Venn Explainer (paths/wrangling/widgets/venn-explainer.js) against real
// Python. venn-explainer.expected.json holds the Sets lesson's week_9 list,
// each household's week_9.count(), and, for each set expression, with
// household 1758 where the lesson has it or moved into on_file, and for each
// view: the region's households, how many shopped, how many items they bought,
// both shares as f"{share:.0%}" formats them, the code strip and what it
// prints, the two bars' captions and the live text. Re-record it with
// `make widget-fixtures`, which also rewrites the Explainer's data line.
const assert = require("node:assert/strict");
const test = require("node:test");
const vx = require("../../paths/wrangling/widgets/venn-explainer.js");
const expected = require("./venn-explainer.expected.json");

test("the Explainer's data is what Python recorded", () => {
  assert.deepEqual(vx.DATA.week9, expected.week_9);
  assert.deepEqual(vx.DATA.onFile, expected.on_file);
  assert.equal(vx.DATA.mover, expected.mover);
  assert.deepEqual(vx.DATA.households, expected.data.households);
  assert.deepEqual(vx.DATA.counts, expected.data.counts);
  assert.deepEqual(vx.OPS, expected.ops);
});

test("every expression, both places for 1758 and both views are recorded", () => {
  assert.equal(expected.states.length, vx.OPS.length * 2 * vx.VIEWS.length);
});

for (const s of expected.states) {
  const name = `${s.op}, 1758 ${s.moved ? "on file" : "shoppers only"}, ${s.view}`;

  test(`${name}: households and items match Python`, () => {
    const r = vx.region(s.op, s.moved);
    assert.deepEqual(r.households, s.households);
    assert.equal(r.shoppersIn, s.shoppers_in);
    assert.equal(r.others, s.others);
    assert.equal(r.items, s.items);
  });

  test(`${name}: shares, captions, code strip, what it prints, live text`, () => {
    assert.deepEqual(vx.shares(s.op, s.moved), [s.pct_households, s.pct_items]);
    assert.deepEqual(vx.captions(s.op, s.moved), s.captions);
    assert.deepEqual(vx.code(s.op, s.moved), s.code);
    assert.equal(vx.output(s.op, s.moved), s.printed);
    assert.equal(vx.live(s.op, s.moved, s.view), s.live);
  });
}

test("the lesson's headline: half the households, a third of the items", () => {
  assert.deepEqual(vx.shares("shoppers & on_file", false), ["50%", "33%"]);
});

test("moving 1758 adds one household but five items", () => {
  const before = vx.region("shoppers & on_file", false), after = vx.region("shoppers & on_file", true);
  assert.equal(after.shoppersIn - before.shoppersIn, 1);
  assert.equal(after.items - before.items, 5);
});

test("each household's stack is one block per item: the stacks add up to week_9", () => {
  const total = Object.values(vx.DATA.counts).reduce((a, b) => a + b, 0);
  assert.equal(total, expected.week_9.length);
});
