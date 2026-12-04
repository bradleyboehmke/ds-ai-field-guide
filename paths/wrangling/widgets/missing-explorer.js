// Missing-values explorer, for the Manipulating Data lesson.
//
// Markup: <div class="missing-explorer"></div>
//
// Shows homes6 (six Ames houses, rows 0, 1, 11, 27, 213 and 1940 of
// ames_raw.csv, five columns, names cleaned) as a table, with each missing
// value shown as NaN. The learner clicks a line of pandas. The missing cells
// the line acts on light up in homes6, the rows a dropna() drops fade out, and
// the result appears below the way a notebook shows it: a DataFrame as a
// table and a Series as its printed text.
//
// It isn't pandas. It runs only its preset lines, the isna(), dropna() and
// fillna() calls the lesson teaches; anything else gets a note to try it in the
// notebook. evaluate() is exported and tested against real pandas in
// tests/widgets/missing-explorer.test.js.
(function () {
  const COLUMNS = ["neighborhood", "lot_frontage", "garage_type", "pool_qc", "saleprice"];
  const DTYPES = { neighborhood: "str", lot_frontage: "float64", garage_type: "str", pool_qc: "str", saleprice: "int64" };
  const INDEX = [0, 1, 11, 27, 213, 1940];
  const DATA = [   // null is a missing value (NaN)
    ["NAmes", 141, "Attchd", null, 215000],
    ["NAmes", 80, "Attchd", null, 105000],
    ["Gilbert", null, "Attchd", null, 185000],
    ["NAmes", 70, null, null, 115000],
    ["SWISU", null, null, null, 93369],
    ["NAmes", 75, "Attchd", "TA", 153000],
  ];
  const PRESETS = [
    "homes6.isna().sum()",
    "homes6.isna()",
    "homes6.dropna()",
    "homes6.dropna(subset=['lot_frontage'])",
    "homes6.dropna(subset=['garage_type'])",
    "homes6.fillna(0)",
    "homes6.fillna({'garage_type': 'No garage', 'pool_qc': 'No pool'})",
    "homes6['lot_frontage'].fillna(0)",
    "homes6['lot_frontage'].fillna(homes6['lot_frontage'].median())",
  ];

  const cell = function (label, col) { return DATA[INDEX.indexOf(label)][COLUMNS.indexOf(col)]; };
  // The missing cells in some columns, row by row, as [label, column] pairs.
  function missingIn(cols) {
    const out = [];
    INDEX.forEach(function (r) { COLUMNS.forEach(function (c) { if (cols.includes(c) && cell(r, c) === null) out.push([r, c]); }); });
    return out;
  }
  function median(values) {
    const v = values.filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  function frameOf(rows, valueFn, dtypes) {
    return { kind: "frame", index: rows, columns: COLUMNS.slice(),
             dtypes: COLUMNS.map(function (c) { return dtypes ? dtypes[c] : DTYPES[c]; }),
             values: rows.map(function (r) { return COLUMNS.map(function (c) { return valueFn(r, c); }); }) };
  }
  function dropna(cols) {
    const kept = INDEX.filter(function (r) { return cols.every(function (c) { return cell(r, c) !== null; }); });
    const r = frameOf(kept, cell);
    r.dropped = INDEX.filter(function (x) { return !kept.includes(x); });
    r.marks = missingIn(cols);
    return r;
  }
  function fillna(fills) {   // fills: column -> value
    // A str column only holds text: filling its gaps with a number turns it into object.
    const dtypes = {};
    COLUMNS.forEach(function (c) {
      const mixed = DTYPES[c] === "str" && c in fills && typeof fills[c] !== "string" &&
        INDEX.some(function (row) { return cell(row, c) === null; });
      dtypes[c] = mixed ? "object" : DTYPES[c];
    });
    const r = frameOf(INDEX, function (row, c) { const v = cell(row, c); return v === null && c in fills ? fills[c] : v; }, dtypes);
    r.marks = missingIn(Object.keys(fills));
    return r;
  }

  // A number as pandas prints it in a float64 Series or column: the fewest
  // decimals (at least one) that show every value in the column exactly.
  function decimalsFor(values) {
    let d = 1;
    values.forEach(function (v) {
      if (typeof v !== "number") return;
      while (d < 6 && Number(v.toFixed(d)) !== v) d++;
    });
    return d;
  }
  function seriesText(labels, values, dtype, name) {
    const d = decimalsFor(values);
    const vals = values.map(function (v) { return v === null ? "NaN" : dtype === "float64" ? v.toFixed(d) : String(v); });
    const ls = labels.map(String);
    const lw = Math.max.apply(null, ls.map(function (x) { return x.length; }));
    const vw = Math.max.apply(null, vals.map(function (x) { return x.length; }));
    const lines = ls.map(function (l, i) { return l.padEnd(lw) + "    " + vals[i].padStart(vw); });
    return lines.join("\n") + "\n" + (name ? "Name: " + name + ", " : "") + "dtype: " + dtype;
  }
  function seriesFill(value) {
    const values = INDEX.map(function (r) { const v = cell(r, "lot_frontage"); return v === null ? value : v; });
    return { kind: "series", text: seriesText(INDEX, values, "float64", "lot_frontage"), marks: missingIn(["lot_frontage"]) };
  }

  const LINES = {
    "homes6.isna()": function () {
      const bools = {};
      COLUMNS.forEach(function (c) { bools[c] = "bool"; });
      const r = frameOf(INDEX, function (row, c) { return cell(row, c) === null; }, bools);
      r.marks = missingIn(COLUMNS);
      return r;
    },
    "homes6.isna().sum()": function () {
      const counts = COLUMNS.map(function (c) { return missingIn([c]).length; });
      return { kind: "series", text: seriesText(COLUMNS, counts, "int64", null), marks: missingIn(COLUMNS) };
    },
    "homes6.dropna()": function () { return dropna(COLUMNS); },
    "homes6.dropna(subset=['lot_frontage'])": function () { return dropna(["lot_frontage"]); },
    "homes6.dropna(subset=['garage_type'])": function () { return dropna(["garage_type"]); },
    "homes6.fillna(0)": function () {
      const fills = {};
      COLUMNS.forEach(function (c) { fills[c] = 0; });
      return fillna(fills);
    },
    "homes6.fillna({'garage_type': 'No garage', 'pool_qc': 'No pool'})": function () {
      return fillna({ garage_type: "No garage", pool_qc: "No pool" });
    },
    "homes6['lot_frontage'].fillna(0)": function () { return seriesFill(0); },
    "homes6['lot_frontage'].fillna(homes6['lot_frontage'].median())": function () {
      return seriesFill(median(INDEX.map(function (r) { return cell(r, "lot_frontage"); })));
    },
  };

  function evaluate(line) {
    const fn = LINES[line.trim()];
    return fn ? fn() : { kind: "unsupported" };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { evaluate: evaluate, PRESETS: PRESETS, INDEX: INDEX, COLUMNS: COLUMNS, cell: cell };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // One cell as a notebook shows it in a DataFrame table.
  function cellText(v, dtype, colValues) {
    if (v === null) return "NaN";
    if (v === true) return "True";
    if (v === false) return "False";
    if (dtype === "float64") return v.toFixed(decimalsFor(colValues));
    return String(v);
  }
  function tableFor(f, marks, dropped) {
    const marked = (marks || []).map(function (m) { return m.join(" "); });
    const t = el("table", "me-table");
    const head = t.appendChild(el("thead")).appendChild(el("tr"));
    head.appendChild(el("th"));
    f.columns.forEach(function (c) { head.appendChild(el("th", ["str", "object"].includes(f.dtypes[f.columns.indexOf(c)]) ? "" : "me-num", c)); });
    const body = t.appendChild(el("tbody"));
    f.index.forEach(function (r, i) {
      const tr = body.appendChild(el("tr", dropped && dropped.includes(r) ? "me-drop" : ""));
      tr.appendChild(el("th", "me-idx", String(r)));
      f.columns.forEach(function (c, j) {
        const v = f.values[i][j];
        const dtype = f.dtypes[j];
        const colValues = f.values.map(function (row) { return row[j]; });
        const cls = [typeof v === "string" || dtype === "str" || dtype === "object" ? "" : "me-num",
                     v === null ? "me-nan" : "", v === true ? "me-true" : "", v === false ? "me-false" : "",
                     marked.includes(r + " " + c) ? "me-mark" : ""].join(" ").trim();
        tr.appendChild(el("td", cls, cellText(v, dtype, colValues)));
      });
    });
    const wrap = el("div", "me-scroll");
    wrap.appendChild(t);
    return wrap;
  }
  const plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  function summary(line, r) {
    if (r.dropped) {
      return "Kept " + plural(r.index.length, "row", "rows") + " of 6. The highlighted NaN cells decide which rows go: "
        + (r.dropped.length ? "rows " + r.dropped.join(", ") + " are dropped." : "none are dropped.");
    }
    if (line.indexOf("isna") >= 0) return "The highlighted cells are the " + plural(r.marks.length, "missing value", "missing values") + " pandas finds.";
    return "The highlighted cells are the " + plural(r.marks.length, "missing value", "missing values") + " this line fills. Every other cell keeps its value.";
  }

  function mount(root) {
    const original = frameOf(INDEX, cell);
    root.appendChild(el("div", "me-label", "homes6"));
    const dataBox = root.appendChild(el("div"));
    dataBox.appendChild(tableFor(original));
    const legend = root.appendChild(el("p", "me-legend"));
    const buttons = root.appendChild(el("div", "me-buttons"));
    buttons.appendChild(el("span", "me-label", "Try:"));
    const out = root.appendChild(el("div", "me-out"));
    out.appendChild(el("p", "me-note", "Click a line to run it on homes6."));

    function render(line) {
      const r = evaluate(line);
      dataBox.replaceChildren(tableFor(original, r.marks, r.dropped));
      out.replaceChildren();
      const inLine = out.appendChild(el("div", "me-in"));
      inLine.appendChild(el("span", "me-label", "In"));
      inLine.appendChild(el("code", null, line));
      if (r.kind === "unsupported") {
        legend.textContent = "";
        out.appendChild(el("p", "me-note", "This explorer runs only the lines on its buttons. Try this one in the notebook."));
        return;
      }
      legend.textContent = summary(line, r);
      if (r.kind === "frame") {
        out.appendChild(el("div", "me-type", "A DataFrame, " + plural(r.index.length, "row", "rows") + ":"));
        out.appendChild(tableFor(r));
      } else {
        out.appendChild(el("div", "me-type", "A Series:"));
        out.appendChild(el("pre", "me-text", r.text));
      }
    }
    PRESETS.forEach(function (p) {
      const b = buttons.appendChild(el("button", "me-try", p));
      b.type = "button";
      b.addEventListener("click", function () { render(p); });
    });
  }

  function start() { document.querySelectorAll(".missing-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
