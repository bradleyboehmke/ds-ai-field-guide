// The Markdown practice widget's renderer (paths/wrangling/widgets/markdown-practice.js).
const assert = require("node:assert/strict");
const test = require("node:test");
const { render } = require("../../paths/wrangling/widgets/markdown-practice.js");

const cases = [
  ["# T", '<h3 class="mdp-h1">T</h3>'],
  ["a **b** *c*", "<p>a <strong>b</strong> <em>c</em></p>"],
  ["- x\n- y", "<ul><li>x</li><li>y</li></ul>"],
  ["1. x\n2. y", "<ol><li>x</li><li>y</li></ol>"],
  ["`a*b*c`", "<p><code>a*b*c</code></p>"],
  ["line one\nline two", "<p>line one line two</p>"],
  ["<b>hi</b>", "<p>&lt;b&gt;hi&lt;/b&gt;</p>"],
  ["$A = \\pi r^2$", '<p><span class="mdp-math">A = π r<sup>2</sup></span></p>'],
  ["#nospace", "<p>#nospace</p>"],
];
for (const [src, html] of cases) {
  test(JSON.stringify(src), () => assert.equal(render(src, false), html));
}
