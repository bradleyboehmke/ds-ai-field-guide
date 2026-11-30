// Markdown practice, for the Jupyter Notebooks lesson.
//
// Markup: <div class="markdown-practice"></div>
//
// The learner types Markdown on the left and sees it formatted on the right, as
// a text cell shows it after Shift + Enter. It handles the five things the lesson
// teaches: headings, bold and italics, lists, code names and equations. It's a
// small renderer, not a full Markdown engine.
(function () {
  const START = [
    "# Snack value",
    "",
    "Which combo gives the **most** calories per *dollar*?",
    "",
    "- Combo 1: 500 calories",
    "- Combo 2: 700 calories",
    "",
    "The value is `calories / price`, or $V = \\frac{C}{P}$."
  ].join("\n");

  // Each preset adds one example line to the end of the text.
  const PRESETS = [
    ["Heading", "## A section heading"],
    ["Bold", "This word is **bold**."],
    ["Italics", "This word is *italic*."],
    ["Bullets", "- popcorn\n- a drink"],
    ["Numbers", "1. Load the data\n2. Clean it"],
    ["Code name", "The column is `price`."],
    ["Equation", "$A = \\pi r^2$"]
  ];

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // A plain-text stand-in for LaTeX, used when the page has no MathJax.
  function simpleMath(tex) {
    return tex
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
      .replace(/\\pi/g, "π").replace(/\\times/g, "×").replace(/\\cdot/g, "·")
      .replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>").replace(/\^(\w)/g, "<sup>$1</sup>")
      .replace(/_\{([^{}]*)\}/g, "<sub>$1</sub>").replace(/_(\w)/g, "<sub>$1</sub>");
  }

  // Inline formatting on escaped text. Code and math are set aside first so the
  // stars inside them aren't read as bold or italics.
  function inline(text, useMathJax) {
    const kept = [];
    function keep(html) { kept.push(html); return "\u0000" + (kept.length - 1) + "\u0000"; }
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, function (_, c) { return keep("<code>" + c + "</code>"); });
    s = s.replace(/\$([^$]+)\$/g, function (_, m) {
      return keep(useMathJax ? "\\(" + m + "\\)" : '<span class="mdp-math">' + simpleMath(m) + "</span>");
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return kept[+i]; });
  }

  // Block structure: headings, bullet lists, numbered lists and paragraphs.
  // Lines with no blank line between them join into one paragraph.
  function render(src, useMathJax) {
    const out = [];
    let para = [], list = null;
    function flushPara() { if (para.length) { out.push("<p>" + inline(para.join(" "), useMathJax) + "</p>"); para = []; } }
    function flushList() { if (list) { out.push("<" + list.tag + ">" + list.items.join("") + "</" + list.tag + ">"); list = null; } }
    src.split("\n").forEach(function (line) {
      const heading = line.match(/^(#{1,3}) (.*)$/);
      const bullet = line.match(/^[-*] (.*)$/);
      const numbered = line.match(/^\d+\. (.*)$/);
      if (!line.trim()) { flushPara(); flushList(); return; }
      if (heading) {
        flushPara(); flushList();
        const level = heading[1].length;
        out.push("<h" + (level + 2) + ' class="mdp-h' + level + '">' + inline(heading[2], useMathJax) + "</h" + (level + 2) + ">");
        return;
      }
      const item = bullet || numbered;
      if (item) {
        flushPara();
        const tag = bullet ? "ul" : "ol";
        if (list && list.tag !== tag) flushList();
        if (!list) list = { tag: tag, items: [] };
        list.items.push("<li>" + inline(item[1], useMathJax) + "</li>");
        return;
      }
      flushList();
      para.push(line);
    });
    flushPara(); flushList();
    return out.join("");
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const buttons = el("div", "mdp-buttons");
    buttons.append(el("span", null, "Add:"));
    const panes = el("div", "mdp-panes");
    const left = el("div", "mdp-pane");
    const right = el("div", "mdp-pane");
    left.append(el("div", "mdp-label", "What you type"));
    right.append(el("div", "mdp-label", "What you see after Shift + Enter"));
    const input = el("textarea", "mdp-input");
    input.value = START;
    input.spellcheck = false;
    input.setAttribute("aria-label", "Markdown to format");
    const output = el("div", "mdp-output");
    output.setAttribute("aria-live", "polite");
    left.append(input);
    right.append(output);
    panes.append(left, right);
    const reset = el("button", "mdp-reset", "Start over");
    reset.type = "button";

    function update() {
      const mj = window.MathJax && typeof window.MathJax.typesetPromise === "function";
      output.innerHTML = render(input.value, mj);
      if (mj) window.MathJax.typesetPromise([output]).catch(function () {});
    }

    PRESETS.forEach(function (p) {
      const b = el("button", null, p[0]);
      b.type = "button";
      b.addEventListener("click", function () {
        input.value = input.value.replace(/\s*$/, "") + "\n\n" + p[1];
        update();
        input.focus();
      });
      buttons.append(b);
    });
    buttons.append(reset);
    reset.addEventListener("click", function () { input.value = START; update(); });
    input.addEventListener("input", update);

    root.append(buttons, panes);
    update();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { render: render };
  if (typeof document !== "undefined") document.querySelectorAll(".markdown-practice").forEach(build);
})();
