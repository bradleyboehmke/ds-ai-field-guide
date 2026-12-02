// Summary explorer, for the Summarizing Data lesson.
//
// Markup (one script serves every embed on the page; load it once):
//   <div class="summary-explorer" data-mode="column"></div>
//   <div class="summary-explorer" data-mode="agg"></div>
//
// Shows hawaii['cases_2021']: Hawaii's nine rows of data/colleges.csv, two of
// them blank (NaN), three of them a real 0.
// - "column" mode: the reader picks one summary (.sum(), .mean(), .median(),
//   .min(), .max(), .count() or .size). The cells that went into the answer
//   light up, the blanks it skipped are struck through, and for .min() and
//   .max() the rows holding the answer are flagged. Below are the line of code
//   and what print() shows.
// - "agg" mode: the reader ticks several summaries and sees the
//   .agg([...]) line and the Series it gives back, one row per summary.
//
// It isn't pandas. It runs only these summaries on this one column, and prints
// floats with up to six decimals, the way pandas 2 does. summarize() and
// aggregate() are exported and tested against real pandas in
// tests/widgets/summary-explorer.test.js.
(function () {
  const NAME = "hawaii";
  const COLUMN = "cases_2021";
  const LABELS = [410, 411, 412, 413, 414, 415, 416, 417, 418];
  const COLLEGES = [
    "Brigham Young University-Hawaii",
    "Chaminade University of Honolulu",
    "Hawaii Pacific University",
    "Kapiolani Community College",
    "Leeward Community College",
    "University of Hawaii Maui College",
    "University of Hawaii at Hilo",
    "University of Hawaii at Manoa",
    "University of Hawaii-West Oahu",
  ];
  const VALUES = [47, null, null, 0, 1, 0, 6, 37, 0];   // null is a blank (NaN)
  const FUNCTIONS = ["sum", "mean", "median", "min", "max", "count", "size"];
  const COUNTS = ["count", "size"];   // the two that give whole numbers

  // One summary's value, as a number.
  function value(fn) {
    const xs = VALUES.filter(function (v) { return v !== null; });
    const sorted = xs.slice().sort(function (a, b) { return a - b; });
    const n = xs.length, mid = Math.floor(n / 2);
    const sum = xs.reduce(function (a, b) { return a + b; }, 0);
    return {
      sum: sum, mean: sum / n,
      median: n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      min: sorted[0], max: sorted[n - 1],
      count: n, size: VALUES.length,
    }[fn];
  }

  // A float as Python prints it: ".0" on a whole number, otherwise up to 17 digits.
  function pyFloat(x) { return Number.isInteger(x) ? x.toFixed(1) : String(x); }

  // How many decimals pandas shows for a float, at most six, at least one.
  function decimals(x) {
    const s = x.toFixed(6).replace(/0+$/, "");
    return Math.max(1, s.length - s.indexOf(".") - 1);
  }

  // One summary on its own: the code, what print() shows, and the row labels
  // it used, skipped, and (for min and max) picked as the answer.
  function summarize(fn) {
    const v = value(fn);
    const used = LABELS.filter(function (_, i) { return fn === "size" || VALUES[i] !== null; });
    return {
      code: NAME + "['" + COLUMN + "']." + fn + (fn === "size" ? "" : "()"),
      output: COUNTS.indexOf(fn) >= 0 ? String(v) : pyFloat(v),
      value: v,
      used: used,
      skipped: LABELS.filter(function (l) { return used.indexOf(l) < 0; }),
      picked: fn === "min" || fn === "max"
        ? LABELS.filter(function (_, i) { return VALUES[i] === v; }) : [],
    };
  }

  // Several summaries at once, with .agg([...]): one row per summary, in the
  // order listed. The Series is int64 only when every summary is a count.
  function aggregate(fns) {
    const isInt = fns.every(function (f) { return COUNTS.indexOf(f) >= 0; });
    const nums = fns.map(value);
    const d = isInt ? 0 : Math.max.apply(null, nums.map(decimals));
    const vals = nums.map(function (x) { return isInt ? String(x) : x.toFixed(d); });
    const lw = Math.max.apply(null, fns.map(function (f) { return f.length; }));
    const vw = Math.max.apply(null, vals.map(function (s) { return s.length; }));
    const lines = fns.map(function (f, i) { return f.padEnd(lw) + "    " + vals[i].padStart(vw); });
    lines.push("Name: " + COLUMN + ", dtype: " + (isInt ? "int64" : "float64"));
    return {
      code: NAME + "['" + COLUMN + "'].agg([" + fns.map(function (f) { return "'" + f + "'"; }).join(", ") + "])",
      output: lines.join("\n"),
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { LABELS: LABELS, COLLEGES: COLLEGES, VALUES: VALUES, FUNCTIONS: FUNCTIONS,
                       summarize: summarize, aggregate: aggregate };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const shown = function (v) { return v === null ? "NaN" : v.toFixed(1); };

  // The column as a table: label, college, value. marks is a summarize() result.
  function table(marks, fn) {
    const t = el("table", "se-table");
    const head = t.appendChild(el("thead")).appendChild(el("tr"));
    head.appendChild(el("th"));
    head.appendChild(el("th", "", "college"));
    head.appendChild(el("th", "se-num", COLUMN));
    head.appendChild(el("th", "se-flag"));
    const body = t.appendChild(el("tbody"));
    LABELS.forEach(function (l, i) {
      const tr = body.appendChild(el("tr"));
      tr.appendChild(el("th", "se-idx", String(l)));
      tr.appendChild(el("td", "se-college", COLLEGES[i]));
      const cls = ["se-num", VALUES[i] === null ? "se-nan" : ""];
      let flag = "";
      if (marks) {
        if (marks.used.indexOf(l) >= 0) cls.push("se-used");
        if (marks.skipped.indexOf(l) >= 0) { cls.push("se-skip"); flag = "skipped"; }
        if (marks.picked.indexOf(l) >= 0) { cls.push("se-pick"); flag = "← " + fn; }
      }
      tr.appendChild(el("td", cls.join(" ").trim(), shown(VALUES[i])));
      tr.appendChild(el("td", "se-flag", flag));
    });
    const wrap = el("div", "se-scroll");
    wrap.appendChild(t);
    return wrap;
  }

  function legend(fn, r) {
    const n = r.used.length;
    if (fn === "size") return ".size counts every row, blanks included: all " + n + " cells.";
    const skipped = "The " + r.skipped.length + " blanks are skipped.";
    if (fn === "count") return ".count() counts the " + n + " values that aren't blank. " + skipped;
    if (fn === "mean") return ".mean() adds the " + n + " values and divides by " + n + ", not by " + LABELS.length + ". " + skipped;
    if (fn === "min" || fn === "max") {
      return "." + fn + "() looks at the " + n + " values that aren't blank; " + r.picked.length +
        (r.picked.length === 1 ? " row holds" : " rows hold") + " the answer. " + skipped;
    }
    return "." + fn + "() uses the " + n + " highlighted values. " + skipped;
  }

  function mount(root) {
    const mode = root.dataset.mode === "agg" ? "agg" : "column";
    root.appendChild(el("div", "se-label", NAME + "['" + COLUMN + "']"));
    const dataBox = root.appendChild(el("div"));
    const note = root.appendChild(el("p", "se-legend"));
    const bar = root.appendChild(el("div", "se-bar"));
    bar.appendChild(el("span", "se-label", mode === "agg" ? "Tick summaries:" : "Summary:"));
    const out = root.appendChild(el("div", "se-out"));
    const chosen = mode === "agg" ? ["mean", "count", "size"] : ["mean"];

    const buttons = FUNCTIONS.map(function (f) {
      const b = bar.appendChild(el("button", "", mode === "agg" ? "'" + f + "'" : "." + f + (f === "size" ? "" : "()")));
      b.type = "button";
      b.addEventListener("click", function () {
        if (mode === "column") chosen.splice(0, chosen.length, f);
        else if (chosen.indexOf(f) >= 0) chosen.splice(chosen.indexOf(f), 1);
        else chosen.push(f);
        chosen.sort(function (a, b) { return FUNCTIONS.indexOf(a) - FUNCTIONS.indexOf(b); });
        render();
      });
      return b;
    });

    function render() {
      buttons.forEach(function (b, i) {
        const on = chosen.indexOf(FUNCTIONS[i]) >= 0;
        b.classList.toggle("se-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      out.replaceChildren();
      if (mode === "column") {
        const fn = chosen[0];
        const r = summarize(fn);
        dataBox.replaceChildren(table(r, fn));
        note.textContent = legend(fn, r);
        out.appendChild(el("pre", "se-code", "print(" + r.code + ")"));
        out.appendChild(el("pre", "se-repr", r.output));
        return;
      }
      dataBox.replaceChildren(table(null));
      if (chosen.length === 0) {
        note.textContent = "";
        out.appendChild(el("p", "se-note", "Tick at least one summary."));
        return;
      }
      const r = aggregate(chosen);
      note.textContent = "Each summary in the list gives one row of the result, labeled with its name, in the order the list names them.";
      out.appendChild(el("pre", "se-code", r.code));
      out.appendChild(el("pre", "se-repr", r.output));
    }
    render();
  }

  function start() { document.querySelectorAll(".summary-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
