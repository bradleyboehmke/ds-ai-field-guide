// Problem sorter, for the Introduction to ML and AI lesson.
//
// Markup:
//   <div class="problem-sorter" data-mode="supervised"></div>   regression or classification
//   <div class="problem-sorter" data-mode="all"></div>          adds clustering and "no model needed"
//
// The learner reads one business request at a time and picks the kind of problem
// it is. The widget then marks the phrase that gives it away (what the request
// asks to predict, or that there's nothing to predict), says whether the pick was
// right, which kind of learning it is, and why. A running score sits underneath.
// grade() and the scenario data are exported and tested in tests/widgets/.
(function () {
  const CHOICE_LABELS = {
    regression: "Regression",
    classification: "Classification",
    clustering: "Clustering",
    summary: "No model: summarize"
  };

  // Each scenario's text is a list of pieces; the piece marked "clue" is highlighted
  // after the learner answers.
  const SCENARIOS = {
    spend: {
      text: [["A bank wants to predict "], ["how many dollars", "clue"], [" each cardholder will spend next month."]],
      answer: "regression",
      why: "Dollars spent is a number that can land anywhere in a range, so this predicts a number."
    },
    spam: {
      text: [["An email service wants to label each new email as "], ["spam or not spam", "clue"], ["."]],
      answer: "classification",
      why: "There are two possible answers, and each email gets one of them. That's a category, not a number."
    },
    minutes: {
      text: [["A streaming service wants to predict "], ["how many minutes", "clue"], [" a new subscriber will watch in their first week."]],
      answer: "regression",
      why: "Minutes watched is a number, and 212 minutes is a meaningful answer between 200 and 225."
    },
    risk: {
      text: [["Nurses have graded past patients as "], ["low, medium or high risk", "clue"], [", and a hospital wants new patients graded the same way."]],
      answer: "classification",
      why: "Three named groups are categories, even though they have an order, and past patients already carry those grades to learn from."
    },
    fraud: {
      text: [["An insurer wants to predict whether each new claim is "], ["fraudulent or legitimate", "clue"], ["."]],
      answer: "classification",
      why: "Each claim gets one of two labels, and past claims already carry those labels to learn from."
    },
    orders: {
      text: [["A warehouse wants to predict "], ["how many orders", "clue"], [" it will ship tomorrow, so it can schedule staff."]],
      answer: "regression",
      why: "A count of orders is a number. Predicting it from past days with known counts is supervised regression."
    },
    default: {
      text: [["A lender wants to predict whether each applicant "], ["will default or repay", "clue"], [", using past loans whose outcomes are known."]],
      answer: "classification",
      why: "Default or repay is a category with two values, and the past loans supply the labels."
    },
    viewers: {
      text: [["A streaming service has viewing data but no customer segments, and wants to "], ["find groups of viewers who watch alike", "clue"], ["."]],
      answer: "clustering",
      why: "There's no column of right answers to learn from. The goal is to discover groups, which is unsupervised."
    },
    articles: {
      text: [["A news site has 50,000 untagged articles and wants to "], ["group them by topic", "clue"], [" without naming the topics first."]],
      answer: "clustering",
      why: "No article has a topic label yet, so nothing supervises the model. It groups articles that use similar words."
    },
    regions: {
      text: [["Executives want to know "], ["which regions sold the most last quarter", "clue"], ["."]],
      answer: "summary",
      why: "That's already in the data. Group sales by region and sort them. Nothing needs predicting or discovering."
    },
    renewals: {
      text: [["A manager asks "], ["what share of customers renewed last year", "clue"], ["."]],
      answer: "summary",
      why: "One division answers it: renewals over customers. A model would add cost and nothing else."
    }
  };

  const LEARNING_LABELS = {
    supervised: "supervised learning",
    unsupervised: "unsupervised learning",
    "no model": "no model needed"
  };

  const MODES = {
    supervised: { choices: ["regression", "classification"], ids: ["spend", "spam", "minutes", "risk", "fraud"] },
    all: { choices: ["regression", "classification", "clustering", "summary"], ids: ["viewers", "regions", "orders", "default", "articles", "renewals"] }
  };

  function learningType(answer) {
    if (answer === "regression" || answer === "classification") return "supervised";
    if (answer === "clustering") return "unsupervised";
    return "no model";
  }

  function grade(modeName, id, choice) {
    const mode = MODES[modeName];
    if (!mode) throw new Error("Unknown mode: " + modeName);
    if (!mode.ids.includes(id)) throw new Error("Scenario " + id + " isn't in mode " + modeName);
    if (!mode.choices.includes(choice)) throw new Error("Mode " + modeName + " doesn't offer " + choice);
    const s = SCENARIOS[id];
    return { choice: choice, correct: choice === s.answer, answer: s.answer, learning: learningType(s.answer), why: s.why };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const modeName = MODES[root.dataset.mode] ? root.dataset.mode : "all";
    const mode = MODES[modeName];
    let index = 0;
    const results = {};

    const head = el("div", "ps-head");
    const counter = el("span", "ps-counter");
    const scoreBox = el("span", "ps-score");
    head.append(counter, scoreBox);
    const scenario = el("p", "ps-scenario");
    const choices = el("div", "ps-choices");
    const verdict = el("div", "ps-verdict");
    verdict.setAttribute("aria-live", "polite");
    const nav = el("div", "ps-nav");
    const prev = el("button", null, "Previous");
    const next = el("button", null, "Next request");
    prev.type = next.type = "button";
    nav.append(prev, next);
    root.append(head, scenario, choices, verdict, nav);

    function render() {
      const id = mode.ids[index];
      const s = SCENARIOS[id];
      const done = results[id];
      counter.textContent = "Request " + (index + 1) + " of " + mode.ids.length;
      const right = Object.values(results).filter((r) => r.correct).length;
      scoreBox.textContent = right + " right of " + Object.keys(results).length + " answered";

      scenario.replaceChildren();
      s.text.forEach(function (p) {
        if (p[1] === "clue" && done) scenario.append(el("mark", "ps-clue", p[0]));
        else scenario.append(document.createTextNode(p[0]));
      });

      choices.replaceChildren();
      mode.choices.forEach(function (c) {
        const b = el("button", "ps-choice", CHOICE_LABELS[c]);
        b.type = "button";
        if (done) {
          b.disabled = true;
          if (c === done.answer) b.classList.add("ps-right");
          else if (c === done.choice) b.classList.add("ps-wrong");
        }
        b.addEventListener("click", function () {
          results[id] = grade(modeName, id, c);
          render();
        });
        choices.append(b);
      });

      verdict.replaceChildren();
      verdict.className = "ps-verdict";
      if (done) {
        verdict.classList.add(done.correct ? "ok" : "bad");
        const label = CHOICE_LABELS[done.answer];
        const tag = LEARNING_LABELS[done.learning];
        verdict.append(el("strong", null, (done.correct ? "✓ Right: " : "✗ Not quite: it's ") + label.toLowerCase() + " (" + tag + "). "));
        verdict.append(document.createTextNode(done.why));
      } else {
        verdict.append(el("span", "ps-hint", "Pick one. Look for what the request asks you to predict, if anything."));
      }
      prev.disabled = index === 0;
      next.disabled = index === mode.ids.length - 1;
    }

    prev.addEventListener("click", function () { index -= 1; render(); });
    next.addEventListener("click", function () { index += 1; render(); });
    render();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MODES: MODES, SCENARIOS: SCENARIOS, grade: grade, learningType: learningType };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".problem-sorter").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
