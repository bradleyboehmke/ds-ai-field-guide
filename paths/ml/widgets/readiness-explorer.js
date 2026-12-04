// Readiness explorer, for Before You Build (leak mode) and Evaluating Regression
// Models (split mode).
//
// Markup:
//   <div class="readiness-explorer" data-mode="split"></div>
//   <div class="readiness-explorer" data-mode="leak"></div>
//
// data-mode="split": twelve rows of a subscription table, four customers over three
// months, in a grid. The learner picks a random split, a split by time, or a split
// by customer, and the grid marks each row train or test. Underneath, two checks
// say what that split gets wrong: test rows older than the newest training month
// (the model learned from their future), and customers on both sides (the model
// can recognize a customer instead of learning a pattern).
//
// data-mode="leak": a loan model that decides at the moment someone applies. The
// learner marks each column keep or drop, then checks. Each column is marked right
// or wrong, with when its value becomes known on a timeline from the application
// to a year later, and why.
//
// The data and the grading functions are exported and tested in tests/widgets/.
(function () {
  const MONTHS = { 1: "Sep", 2: "Oct", 3: "Nov" };
  const MONTH_IDS = [1, 2, 3];
  const CUSTOMERS = ["A", "B", "C", "D"];
  const LAST_MONTH = MONTH_IDS[MONTH_IDS.length - 1];

  // One row per customer per month. canceled_next is what the model would predict.
  const ROWS = [];
  CUSTOMERS.forEach(function (customer) {
    MONTH_IDS.forEach(function (month) {
      const canceled = (customer === "B" || customer === "D") && month === LAST_MONTH;
      ROWS.push({ customer: customer, month: month, canceled_next: canceled ? "yes" : "no" });
    });
  });

  // A small seeded generator, so "Shuffle again" walks through repeatable splits.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Returns "train" or "test" for each row, in ROWS order.
  function splitRows(method, seed) {
    seed = seed || 1;
    if (method === "time") return ROWS.map(function (r) { return r.month === LAST_MONTH ? "test" : "train"; });
    if (method === "customer") {
      const held = CUSTOMERS[(seed - 1) % CUSTOMERS.length];
      return ROWS.map(function (r) { return r.customer === held ? "test" : "train"; });
    }
    if (method === "random") {
      const rand = mulberry32(seed * 7919);
      const order = ROWS.map(function (_, i) { return i; });
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = order[i]; order[i] = order[j]; order[j] = t;
      }
      const test = new Set(order.slice(0, 3));
      return ROWS.map(function (_, i) { return test.has(i) ? "test" : "train"; });
    }
    throw new Error("Unknown split: " + method);
  }

  function diagnose(assign) {
    const train = ROWS.filter(function (_, i) { return assign[i] === "train"; });
    const test = ROWS.filter(function (_, i) { return assign[i] === "test"; });
    const newestTrain = Math.max.apply(null, train.map(function (r) { return r.month; }));
    const olderTestRows = test.filter(function (r) { return r.month < newestTrain; }).length;
    const trainCustomers = new Set(train.map(function (r) { return r.customer; }));
    const shared = [...new Set(test.map(function (r) { return r.customer; }))]
      .filter(function (c) { return trainCustomers.has(c); }).sort();
    return { olderTestRows: olderTestRows, sharedCustomers: shared, testSize: test.length };
  }

  // The leak mode's loan model decides on the day someone applies (day 0).
  const PREDICT_DAY = 0;
  const COLUMNS = [
    { name: "annual_income", desc: "income the applicant reported on the form", knownDay: 0, kind: "safe",
      why: "It's on the application, so it's there on the day the model decides." },
    { name: "credit_score_at_application", desc: "credit score pulled when they applied", knownDay: 0, kind: "safe",
      why: "Pulled at application time, so the model has it when it decides." },
    { name: "loan_amount", desc: "how much they asked to borrow", knownDay: 0, kind: "safe",
      why: "It's part of the request itself." },
    { name: "years_at_employer", desc: "from the application form", knownDay: 0, kind: "safe",
      why: "It's on the form, so it's known at the moment of the decision." },
    { name: "income_verified", desc: "result of the bank's income check, finished about 30 days after applying", knownDay: 30, kind: "availability",
      why: "It's a real fact about the applicant, but it arrives a month after the decision. A model that needs it can't decide on the spot." },
    { name: "missed_payments_first_6_months", desc: "missed payments in the loan's first six months", knownDay: 180, kind: "timing",
      why: "It's measured after the loan is made. Borrowers who default miss payments first, so it nearly gives away the answer." },
    { name: "account_status", desc: "current, late or charged off, as of today", knownDay: 365, kind: "target",
      why: "Charged off means the borrower defaulted. This column holds the answer the model is supposed to predict." },
    { name: "credit_score_today", desc: "credit score pulled this week, for every past applicant", knownDay: 365, kind: "timing",
      why: "Today's score reflects what happened after the loan, defaults included. At application time, only the old score exists." }
  ];

  // The widget's timeline runs from the application to a year later.
  const TIMELINE_DAYS = 365;

  // A column is fair to use only if it's known by the moment of prediction.
  function shouldKeep(c) { return c.knownDay <= PREDICT_DAY; }

  function findColumn(name) {
    const c = COLUMNS.find(function (c) { return c.name === name; });
    if (!c) throw new Error("Unknown column: " + name);
    return c;
  }

  function checkColumn(name, choice) {
    if (choice !== "keep" && choice !== "drop") throw new Error("Choice must be keep or drop");
    const c = findColumn(name);
    return { correct: (choice === "keep") === shouldKeep(c), kind: c.kind, knownDay: c.knownDay, why: c.why };
  }

  // picks: { column name: "keep" | "drop" }
  function score(picks) {
    let right = 0;
    const leaksKept = [];
    COLUMNS.forEach(function (c) {
      if (checkColumn(c.name, picks[c.name]).correct) right += 1;
      if (!shouldKeep(c) && picks[c.name] === "keep") leaksKept.push(c.name);
    });
    return { right: right, total: COLUMNS.length, leaksKept: leaksKept };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(text, cls) {
    const b = el("button", cls, text);
    b.type = "button";
    return b;
  }

  function buildSplit(root) {
    let method = "random";
    let seed = 1;
    const controls = el("div", "re-controls");
    const methods = { random: "Random", time: "By time", customer: "By customer" };
    const methodButtons = {};
    Object.keys(methods).forEach(function (m) {
      const b = button(methods[m], "re-pill");
      b.addEventListener("click", function () { method = m; seed = 1; render(); });
      methodButtons[m] = b;
      controls.append(b);
    });
    const shuffle = button("Shuffle again", "re-pill re-shuffle");
    shuffle.addEventListener("click", function () { seed += 1; render(); });
    controls.append(shuffle);

    const table = el("table", "re-grid");
    const legend = el("p", "re-legend");
    legend.append(el("span", "re-key re-train", "train"), document.createTextNode(" "),
      el("span", "re-key re-test", "test"),
      document.createTextNode(" Each cell is one customer's month. The value is whether they canceled the next month."));
    const checks = el("ul", "re-checks");
    checks.setAttribute("aria-live", "polite");
    root.append(controls, table, legend, checks);

    function render() {
      Object.keys(methodButtons).forEach(function (m) { methodButtons[m].classList.toggle("active", m === method); });
      shuffle.hidden = method === "time";
      const assign = splitRows(method, seed);
      table.replaceChildren();
      const head = el("tr");
      head.append(el("th", null, "customer"));
      MONTH_IDS.forEach(function (m) { head.append(el("th", null, MONTHS[m])); });
      table.append(head);
      CUSTOMERS.forEach(function (cust) {
        const tr = el("tr");
        tr.append(el("th", null, cust));
        MONTH_IDS.forEach(function (m) {
          const i = ROWS.findIndex(function (r) { return r.customer === cust && r.month === m; });
          const td = el("td", "re-" + assign[i], ROWS[i].canceled_next);
          td.title = cust + ", " + MONTHS[m] + ": " + assign[i];
          tr.append(td);
        });
        table.append(tr);
      });
      const d = diagnose(assign);
      checks.replaceChildren();
      const older = el("li", d.olderTestRows ? "bad" : "ok");
      older.textContent = d.olderTestRows
        ? "✗ " + d.olderTestRows + " of " + d.testSize + " test rows come from a month before the newest training month. The model learned from their future."
        : "✓ Every test row is newer than all the training rows, like predicting next month for real.";
      const shared = el("li", d.sharedCustomers.length ? "warn" : "ok");
      shared.textContent = d.sharedCustomers.length
        ? "Customers on both sides: " + d.sharedCustomers.join(", ") + ". Fine if the model will score these same customers later; a problem if it's meant for new ones."
        : "✓ No customer is on both sides, so the test shows how the model does on customers it has never seen.";
      checks.append(older, shared);
    }
    render();
  }

  function buildLeak(root) {
    const picks = {};
    let checked = false;
    const intro = el("p", "re-legend", "The model decides on the day someone applies. Keep the columns it can use then; drop the rest.");
    const list = el("div", "re-cols");
    const actions = el("div", "re-controls");
    const check = button("Check my picks", "re-pill");
    const reset = button("Start over", "re-pill");
    actions.append(check, reset);
    const summary = el("p", "re-summary");
    summary.setAttribute("aria-live", "polite");
    root.append(intro, list, actions, summary);

    function render() {
      list.replaceChildren();
      COLUMNS.forEach(function (c) {
        const row = el("div", "re-col");
        const name = el("div", "re-col-name");
        name.append(el("code", null, c.name), el("span", "re-col-desc", c.desc));
        const toggle = el("div", "re-toggle");
        ["keep", "drop"].forEach(function (choice) {
          const b = button(choice === "keep" ? "Keep" : "Drop", "re-pill");
          b.classList.toggle("active", picks[c.name] === choice);
          b.disabled = checked;
          b.addEventListener("click", function () { picks[c.name] = choice; render(); });
          toggle.append(b);
        });
        row.append(name, toggle);
        if (checked) {
          const r = checkColumn(c.name, picks[c.name] || "keep");
          row.classList.add(r.correct ? "ok" : "bad");
          const bar = el("div", "re-time");
          const dot = el("span", "re-dot " + (shouldKeep(c) ? "safe" : "late"));
          dot.style.left = (100 * Math.min(c.knownDay, TIMELINE_DAYS) / TIMELINE_DAYS) + "%";
          bar.append(el("span", "re-now"), dot);
          const when = c.knownDay <= PREDICT_DAY ? "known at application" : "known about " + (c.knownDay >= TIMELINE_DAYS ? "a year" : c.knownDay + " days") + " later";
          const note = el("p", "re-why");
          note.append(el("strong", null, (r.correct ? "✓ " : "✗ ") + (shouldKeep(c) ? "Keep" : "Drop") + ", " + when + ". "), document.createTextNode(c.why));
          row.append(bar, note);
        }
        list.append(row);
      });
      check.disabled = checked || Object.keys(picks).length < COLUMNS.length;
      check.textContent = Object.keys(picks).length < COLUMNS.length
        ? "Check my picks (" + Object.keys(picks).length + " of " + COLUMNS.length + " marked)"
        : "Check my picks";
      summary.textContent = "";
      if (checked) {
        const s = score(picks);
        summary.textContent = s.right + " of " + s.total + " right. " + (s.leaksKept.length
          ? "Leaks kept: " + s.leaksKept.join(", ") + ". Each would make the model look better in testing than it can be on the day it decides."
          : "No leaks kept.");
      }
    }
    check.addEventListener("click", function () { checked = true; render(); });
    reset.addEventListener("click", function () {
      checked = false;
      Object.keys(picks).forEach(function (k) { delete picks[k]; });
      render();
    });
    render();
  }

  function build(root) {
    if (root.dataset.mode === "leak") buildLeak(root);
    else buildSplit(root);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { ROWS: ROWS, splitRows: splitRows, diagnose: diagnose, COLUMNS: COLUMNS,
      PREDICT_DAY: PREDICT_DAY, checkColumn: checkColumn, score: score };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".readiness-explorer").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
