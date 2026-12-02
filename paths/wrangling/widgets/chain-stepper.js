// Chain stepper, for the Method Chaining lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="chain-stepper" data-chain="steps" data-start="3"></div>
//
// data-chain picks one of the chains in CHAINS below: "steps" (drop, dropna,
// rename), "order" (a median flag and a year filter, in either order) or
// "check" (a filter with a typo, and the fixed version). A chain with more
// than one version gets a button for each. data-start picks the line selected
// first (0 is the starting table).
//
// The reader clicks a line of the chain and sees the table that line hands to
// the next one, built on the eight Ames homes in CSV. The rows and columns the
// step removed stay in view, faded and struck through; a new column is green,
// and a renamed one shows its old name. Under the table is what `.pipe(peek)`
// would print at that line: its shape, and for a flag step, the median it
// compared with. Lines below the selected one are dimmed: they haven't run.
//
// It isn't pandas: it runs only these chains, with no box to type in, so the
// lesson points to the notebook for anything else. parseCSV() and runChain()
// are exported and tested against real pandas in tests/widgets/chain-stepper.test.js.
(function () {
  const CSV = "Order,PID,Lot Frontage,Year Built,Sale Condition,SalePrice\n" +
    "1,526301100,141.0,1960,Normal,215000\n2,526350040,80.0,1961,Normal,105000\n" +
    "7,527127150,41.0,2001,Normal,213500\n12,527165230,,1992,Normal,185000\n" +
    "16,527216070,47.0,2003,Normal,538000\n18,527258010,88.0,2010,Partial,394432\n" +
    "23,527368020,,2000,Normal,216000\n25,527402250,,1971,Normal,149900\n";
  const DTYPES = ["int64", "int64", "float64", "int64", "object", "int64"];
  const DROP_IDS = { op: "drop", columns: ["Order", "PID"] };
  const FLAG = { op: "assign_above", name: "above_median", column: "SalePrice", stat: "median" };
  const NEWER = { op: "loc", column: "Year Built", cmp: ">=", value: 2000 };
  const NO_FRONTAGE = { op: "dropna", subset: ["Lot Frontage"] };
  const RENAME = { op: "rename", columns: { SalePrice: "price" } };
  const CHAINS = {
    steps: [{ label: "the chain", steps: [DROP_IDS, NO_FRONTAGE, RENAME] }],
    order: [
      { label: "flag, then filter", steps: [DROP_IDS, FLAG, NEWER] },
      { label: "filter, then flag", steps: [DROP_IDS, NEWER, FLAG] }
    ],
    check: [
      { label: "as written", steps: [DROP_IDS, NO_FRONTAGE,
        { op: "loc", column: "Sale Condition", cmp: "==", value: "normal" }, RENAME] },
      { label: "fixed", steps: [DROP_IDS, NO_FRONTAGE,
        { op: "loc", column: "Sale Condition", cmp: "==", value: "Normal" }, RENAME] }
    ]
  };

  // A DataFrame with the default index 0, 1, 2...: column names, dtypes, and
  // values (numbers for int64 and float64 columns, NaN for an empty float cell).
  function parseCSV(text, dtypes) {
    const lines = text.trim().split("\n");
    const columns = lines[0].split(",");
    const rows = lines.slice(1).map(function (l) { return l.split(","); });
    const data = {}, types = {};
    columns.forEach(function (c, j) {
      types[c] = dtypes[j];
      data[c] = rows.map(function (row) {
        const s = row[j];
        if (types[c] === "object") return s;
        return s === "" ? NaN : Number(s);
      });
    });
    return { index: rows.map(function (_, i) { return i; }), columns: columns, dtypes: types, data: data };
  }

  function copy(df) {
    const data = {};
    df.columns.forEach(function (c) { data[c] = df.data[c].slice(); });
    return { index: df.index.slice(), columns: df.columns.slice(), dtypes: Object.assign({}, df.dtypes), data: data };
  }

  function keepRows(df, keep) {
    const out = copy(df);
    out.index = df.index.filter(function (_, i) { return keep[i]; });
    df.columns.forEach(function (c) { out.data[c] = df.data[c].filter(function (_, i) { return keep[i]; }); });
    return out;
  }

  function median(xs) {
    const s = xs.filter(function (x) { return !Number.isNaN(x); }).sort(function (a, b) { return a - b; });
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  // Python's repr of a str, list of str, dict of str, or a number.
  function pyLit(v) {
    if (typeof v === "string") return "'" + v + "'";
    if (Array.isArray(v)) return "[" + v.map(pyLit).join(", ") + "]";
    if (typeof v === "object") {
      return "{" + Object.keys(v).map(function (k) { return pyLit(k) + ": " + pyLit(v[k]); }).join(", ") + "}";
    }
    return String(v);
  }
  // Python prints a float with ".0" when it's a whole number.
  function pyFloat(x) { return Number.isInteger(x) ? x.toFixed(1) : String(x); }

  function code(step) {
    switch (step.op) {
      case "drop": return ".drop(columns=" + pyLit(step.columns) + ")";
      case "dropna": return ".dropna(subset=" + pyLit(step.subset) + ")";
      case "rename": return ".rename(columns=" + pyLit(step.columns) + ")";
      case "loc": return ".loc[lambda d: d[" + pyLit(step.column) + "] " + step.cmp + " " + pyLit(step.value) + "]";
      case "assign_above":
        return ".assign(" + step.name + "=lambda d: d[" + pyLit(step.column) + "] > d[" +
          pyLit(step.column) + "]." + step.stat + "())";
    }
    throw new Error("unknown step " + step.op);
  }

  // One step: the table it hands on, and the median a flag step used.
  function apply(df, step) {
    if (step.op === "drop") {
      const out = copy(df);
      out.columns = df.columns.filter(function (c) { return step.columns.indexOf(c) < 0; });
      return { df: out };
    }
    if (step.op === "dropna") {
      return { df: keepRows(df, df.index.map(function (_, i) {
        return step.subset.every(function (c) { return !Number.isNaN(df.data[c][i]); });
      })) };
    }
    if (step.op === "rename") {
      const out = copy(df);
      out.columns = df.columns.map(function (c) { return step.columns[c] || c; });
      out.data = {}; out.dtypes = {};
      df.columns.forEach(function (c, j) { out.data[out.columns[j]] = df.data[c]; out.dtypes[out.columns[j]] = df.dtypes[c]; });
      return { df: out };
    }
    if (step.op === "loc") {
      const test = step.cmp === ">=" ? function (x) { return x >= step.value; }
                                     : function (x) { return x === step.value; };
      return { df: keepRows(df, df.data[step.column].map(test)) };
    }
    if (step.op === "assign_above") {
      const m = median(df.data[step.column]);
      const out = copy(df);
      out.columns.push(step.name);
      out.dtypes[step.name] = "bool";
      out.data[step.name] = df.data[step.column].map(function (x) { return x > m; });
      return { df: out, stat: pyFloat(m) };
    }
    throw new Error("unknown step " + step.op);
  }

  function cell(v, dtype) {
    if (dtype === "bool") return v ? "True" : "False";
    if (dtype === "float64") return Number.isNaN(v) ? "NaN" : pyFloat(v);
    return String(v);
  }

  function snapshot(df) {
    return {
      index: df.index.slice(),
      columns: df.columns.slice(),
      cells: df.index.map(function (_, i) {
        return df.columns.map(function (c) { return cell(df.data[c][i], df.dtypes[c]); });
      }),
      shape: "(" + df.index.length + ", " + df.columns.length + ")"
    };
  }

  // Every table in the chain, starting with `name` itself, each with its code
  // line, what it changed compared with the table before it (rows and columns
  // removed, columns added, columns renamed old -> new), and for a flag step
  // the median it compared with. `df` is kept for drawing.
  function runChain(start, steps, name) {
    const out = [Object.assign({ code: name, df: start }, snapshot(start))];
    let df = start;
    steps.forEach(function (step) {
      const r = apply(df, step);
      const next = r.df;
      const renamed = {};
      if (next.columns.length === df.columns.length) {
        df.columns.forEach(function (c, j) { if (next.columns[j] !== c) renamed[c] = next.columns[j]; });
      }
      const newNames = Object.keys(renamed).map(function (k) { return renamed[k]; });
      const rec = Object.assign({ code: code(step), df: next, prev: df }, snapshot(next), {
        rows_removed: df.index.filter(function (l) { return next.index.indexOf(l) < 0; }),
        cols_removed: df.columns.filter(function (c) { return next.columns.indexOf(c) < 0 && !(c in renamed); }),
        cols_added: next.columns.filter(function (c) { return df.columns.indexOf(c) < 0 && newNames.indexOf(c) < 0; }),
        renamed: renamed
      });
      if (r.stat !== undefined) rec.stat = r.stat;
      out.push(rec);
      df = next;
    });
    return out;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { CSV: CSV, DTYPES: DTYPES, CHAINS: CHAINS, parseCSV: parseCSV, runChain: runChain };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const variants = CHAINS[root.dataset.chain] || CHAINS.steps;
    const start = parseCSV(CSV, DTYPES);
    let v = 0;
    let at = Math.min(Number(root.dataset.start || 0), variants[0].steps.length);

    const bar = el("div", "cs-bar");
    if (variants.length > 1) {
      bar.appendChild(el("span", "cs-hint", "Version:"));
      root.appendChild(bar);
    }
    const variantButtons = variants.map(function (c, i) {
      const b = el("button", "cs-variant", c.label);
      b.addEventListener("click", function () { v = i; render(); });
      bar.appendChild(b);
      return b;
    });
    root.appendChild(el("p", "cs-hint", "Click a line to see the table it hands to the next line."));
    const codeBox = el("div", "cs-code");
    root.appendChild(codeBox);
    const title = el("p", "cs-title");
    root.appendChild(title);
    const tableBox = el("div", "cs-table");
    root.appendChild(tableBox);
    const outBox = el("div", "cs-out");
    root.appendChild(outBox);

    function render() {
      variantButtons.forEach(function (b, i) { b.classList.toggle("cs-on", i === v); });
      const tables = runChain(start, variants[v].steps, root.dataset.name || "homes");
      const t = tables[at];

      // The chain, one button per line; lines below the selected one haven't run.
      codeBox.innerHTML = "";
      codeBox.appendChild(el("div", "cs-paren", "("));
      tables.forEach(function (s, i) {
        const b = el("button", "cs-line" + (i === at ? " cs-on" : i > at ? " cs-later" : ""), s.code);
        b.setAttribute("aria-pressed", i === at ? "true" : "false");
        b.addEventListener("click", function () { at = i; render(); });
        codeBox.appendChild(b);
      });
      codeBox.appendChild(el("div", "cs-paren", ")"));

      title.textContent = at === 0 ? "The table the chain starts from:"
                                   : "What line " + at + " hands to the next line:";

      // The table: what this step hands on, with what it removed still in view.
      const prev = at === 0 ? t.df : t.prev;
      const removedRows = t.rows_removed || [], removedCols = t.cols_removed || [];
      const added = t.cols_added || [], renamed = t.renamed || {};
      const shownCols = prev.columns.concat(added);
      const table = el("table");
      const head = el("tr");
      head.appendChild(el("th", "", ""));
      shownCols.forEach(function (c) {
        const th = el("th", removedCols.indexOf(c) >= 0 ? "cs-gone" : added.indexOf(c) >= 0 ? "cs-new" : "");
        if (renamed[c]) {
          th.className = "cs-renamed";
          th.appendChild(el("span", "", renamed[c]));
          th.appendChild(el("span", "cs-was", "was " + c));
        } else th.textContent = c.replace(/_/g, "_\u200b");  // let a long name wrap after "_"
        head.appendChild(th);
      });
      table.appendChild(head);
      prev.index.forEach(function (label, i) {
        const kept = t.df.index.indexOf(label);
        const tr = el("tr", kept < 0 ? "cs-gone-row" : "");
        tr.appendChild(el("th", "cs-label", (kept < 0 ? "✗ " : "") + label));
        shownCols.forEach(function (c) {
          const src = added.indexOf(c) >= 0 ? t.df : prev;
          const j = src === t.df ? kept : i;
          const val = j < 0 ? "" : cell(src.data[c][j], src.dtypes[c]);
          const cls = removedCols.indexOf(c) >= 0 ? "cs-gone" : added.indexOf(c) >= 0 ? "cs-new" : "";
          tr.appendChild(el("td", cls + (val === "NaN" ? " cs-nan" : ""), val));
        });
        table.appendChild(tr);
      });
      tableBox.innerHTML = "";
      tableBox.appendChild(table);

      // What changed, what .pipe(peek) prints here, and a flag step's median.
      outBox.innerHTML = "";
      const notes = [];
      if (removedRows.length) notes.push("removed " + removedRows.length + " row" + (removedRows.length > 1 ? "s" : "") + " (✗)");
      if (removedCols.length) notes.push("removed " + removedCols.join(", "));
      if (added.length) notes.push("added " + added.join(", "));
      Object.keys(renamed).forEach(function (k) { notes.push("renamed " + k + " to " + renamed[k]); });
      if (at > 0) outBox.appendChild(el("p", "cs-note", notes.length ? "This line " + notes.join("; ") + "." : "This line changed nothing."));
      if (t.stat !== undefined) {
        outBox.appendChild(el("p", "cs-note cs-stat", "The median it compared with: " + t.stat +
          ", from the " + prev.index.length + " rows that reached this line."));
      }
      // A True/False column's count, read off the cells the table shows.
      t.columns.forEach(function (c, j) {
        if (t.df.dtypes[c] !== "bool") return;
        const yes = t.cells.filter(function (row) { return row[j] === "True"; }).length;
        outBox.appendChild(el("p", "cs-note", c + " is True for " + yes + " of " + t.cells.length + " rows."));
      });
      outBox.appendChild(el("p", "cs-hint", "Its shape, rows and columns:"));
      outBox.appendChild(el("pre", "cs-peek", t.shape));
    }
    render();
  }

  function init() { document.querySelectorAll(".chain-stepper").forEach(build); }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
