// English to Python, for the Introduction lesson.
//
// Markup: <div class="english-to-python"></div>
//
// The learner picks a plain-English question about the Ames Housing data and sees
// the pandas line that answers it. Matching colors pair each phrase with the code
// that does that job; hovering or focusing a piece highlights its partner. The
// answers were computed with pandas on data/ames_raw.csv (2,930 sales).
(function () {
  // Each piece is [text, pair id, role]. Pieces without a pair id are plain text.
  // Roles set the color: data (the table), column, calc (a calculation), group (group or filter).
  const QUESTIONS = [
    {
      label: "How many homes?",
      english: [["How many", "n", "calc"], [" "], ["homes", "d", "data"], [" sold?"]],
      python: [["len(", "n", "calc"], ["ames", "d", "data"], [")", "n", "calc"]],
      answer: "2930"
    },
    {
      label: "Average price",
      english: [["What was the "], ["average", "m", "calc"], [" "], ["sale price", "c", "column"], [" of the "], ["homes", "d", "data"], ["?"]],
      python: [["ames", "d", "data"], ['["SalePrice"]', "c", "column"], [".mean()", "m", "calc"]],
      answer: "180796.06"
    },
    {
      label: "Highest price",
      english: [["What was the "], ["highest", "m", "calc"], [" "], ["sale price", "c", "column"], ["?"]],
      python: [["ames", "d", "data"], ['["SalePrice"]', "c", "column"], [".max()", "m", "calc"]],
      answer: "755000"
    },
    {
      label: "Over $300,000",
      english: [["How many", "n", "calc"], [" "], ["homes", "d", "data"], [" "], ["sold for", "c", "column"], [" "], ["more than $300,000", "f", "group"], ["?"]],
      python: [["(", "n", "calc"], ["ames", "d", "data"], ['["SalePrice"]', "c", "column"], [" > 300000", "f", "group"], [").sum()", "n", "calc"]],
      answer: "230"
    },
    {
      label: "Priciest neighborhood",
      english: [["Which", "x", "calc"], [" "], ["neighborhood", "g", "group"], [" has the "], ["highest", "x", "calc"], [" "], ["median", "m", "calc"], [" "], ["price", "c", "column"], ["?"]],
      python: [["ames", "d", "data"], ['.groupby("Neighborhood")', "g", "group"], ['["SalePrice"]', "c", "column"], [".median()", "m", "calc"], [".idxmax()", "x", "calc"]],
      answer: "'StoneBr'  (Stone Brook)"
    }
  ];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function line(pieces, box) {
    pieces.forEach(function (p) {
      if (!p[1]) { box.append(document.createTextNode(p[0])); return; }
      const s = el("span", "e2p-piece e2p-" + p[2], p[0]);
      s.dataset.pair = p[1];
      s.tabIndex = 0;
      box.append(s);
    });
  }

  function build(root) {
    const buttons = el("div", "e2p-buttons");
    buttons.append(el("span", null, "Ask:"));
    const english = el("p", "e2p-english");
    const code = el("pre", "e2p-code");
    const python = el("code");
    code.append(python);
    const answer = el("p", "e2p-answer");
    const hint = el("p", "e2p-hint", "Matching colors show which words become which code. Point at a piece to see its partner.");

    function show(i) {
      const q = QUESTIONS[i];
      english.textContent = ""; python.textContent = "";
      line(q.english, english);
      line(q.python, python);
      answer.textContent = "";
      answer.append(el("span", "e2p-label", "Answer: "), el("code", null, q.answer));
      Array.from(buttons.querySelectorAll("button")).forEach(function (b, j) {
        b.setAttribute("aria-pressed", String(j === i));
      });
    }

    function highlight(pair, on) {
      root.querySelectorAll('.e2p-piece[data-pair="' + pair + '"]').forEach(function (s) {
        s.classList.toggle("e2p-on", on);
      });
    }
    ["mouseover", "focusin"].forEach(function (ev) {
      root.addEventListener(ev, function (e) {
        if (e.target.classList && e.target.classList.contains("e2p-piece")) highlight(e.target.dataset.pair, true);
      });
    });
    ["mouseout", "focusout"].forEach(function (ev) {
      root.addEventListener(ev, function (e) {
        if (e.target.classList && e.target.classList.contains("e2p-piece")) highlight(e.target.dataset.pair, false);
      });
    });

    QUESTIONS.forEach(function (q, i) {
      const b = el("button", null, q.label);
      b.type = "button";
      b.addEventListener("click", function () { show(i); });
      buttons.append(b);
    });

    root.append(buttons, english, code, answer, hint);
    show(0);
  }

  document.querySelectorAll(".english-to-python").forEach(build);
})();
