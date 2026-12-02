// Column explorer, for the Manipulating Data lesson.
//
// Markup: <div class="column-explorer" data-mode="rename"></div>
//   data-mode="rename"      Renaming columns: two checkboxes add or drop
//                           `ames =` and `columns=` in a .rename() line. Shows
//                           what the line gives back and what `ames` holds after.
//   data-mode="arithmetic"  Creating and changing columns: a column, an
//                           operator, and a number or a second column build
//                           one line of arithmetic, worked row by row on the
//                           first six homes.
//   data-mode="replace"     Replacing values: tick which garage types go in
//                           the dictionary, and see .replace() and .map() side
//                           by side, with how many NaN each leaves.
//
// Each mode shows the data, marks what the line touches, then the cells of code
// built from the controls and what pandas shows for them. It isn't pandas: it
// runs only what its controls can build, and a number it can't read gets a note
// to try it in the notebook. run() is exported and tested against real pandas
// in tests/widgets/column-explorer.test.js.
(function () {
  // ---------- data (from data/ames_raw.csv) ----------
  const RAW_TAIL = ["Sale Type", "Sale Condition", "SalePrice"];   // the last 3 of 82 columns
  const RAW_ROWS = [["WD ", "Normal", 215000], ["WD ", "Normal", 105000], ["WD ", "Normal", 172000]];
  const NUM_COLS = ["saleprice", "gr_liv_area", "lot_area", "year_built"];   // all int64
  const HOMES = {   // the first six homes, names cleaned
    saleprice: [215000, 105000, 172000, 244000, 189900, 195500],
    gr_liv_area: [1656, 896, 1329, 2110, 1629, 1604],
    lot_area: [31770, 11622, 14267, 11160, 13830, 9978],
    year_built: [1960, 1961, 1958, 1968, 1997, 1998],
  };
  // garage_type's values in the order they first appear in the file, with counts.
  const GARAGE = [["Attchd", 1731], ["BuiltIn", 186], ["Basment", 36], ["Detchd", 782],
                  [null, 157], ["CarPort", 15], ["2Types", 23]];
  // The dictionary's entries, in the order the line writes them.
  const WORDS = [["Attchd", "Attached"], ["Detchd", "Detached"], ["BuiltIn", "Built-in"],
                 ["Basment", "Basement"], ["2Types", "Two types"], ["CarPort", "Carport"]];

  const PRESETS = {
    rename: [],
    arithmetic: [
      { left: "saleprice", op: "/", right: { number: "1000" } },
      { left: "saleprice", op: "/", right: { column: "gr_liv_area" } },
      { left: "lot_area", op: "-", right: { number: "50" } },
      { left: "saleprice", op: "+", right: { column: "gr_liv_area" } },
    ],
    replace: [
      { keys: ["Attchd", "Detchd"] },
      { keys: WORDS.map(function (w) { return w[0]; }) },
      { keys: [] },
    ],
  };

  // ---------- printing values the way pandas does ----------
  // A float64 column: 6 decimals with the zeros every value shares trimmed
  // (at least one decimal kept), or scientific notation when a value is tiny,
  // or large and long. Non-negative values get a leading space for the sign.
  function floatStrings(values) {
    const finite = values.filter(function (v) { return isFinite(v); });
    const abs = finite.map(Math.abs);
    let fixed = values.map(function (v) { return isFinite(v) ? v.toFixed(6) : (v > 0 ? "inf" : "-inf"); });
    const isNum = values.map(function (v) { return isFinite(v); });
    while (fixed.every(function (s, i) { return !isNum[i] || (s.endsWith("0") && !/\.\d$/.test(s)); })
           && fixed.some(function (s, i) { return isNum[i]; })) {
      fixed = fixed.map(function (s, i) { return isNum[i] ? s.slice(0, -1) : s; });
    }
    const maxlen = Math.max.apply(null, fixed.map(function (s, i) { return isNum[i] ? (values[i] < 0 ? s.length : s.length + 1) : 0; }));
    const small = abs.some(function (a) { return a > 0 && a < 1e-6; });
    const large = abs.some(function (a) { return a > 1e6; });
    if (small || (large && maxlen > 12)) {
      fixed = values.map(function (v) {
        if (!isFinite(v)) return v > 0 ? "inf" : "-inf";
        return v.toExponential(6).replace(/e([+-])(\d)$/, "e$10$2");
      });
    }
    return fixed.map(function (s) { return s.startsWith("-") ? s : " " + s; });
  }
  function valueStrings(values, dtype) {
    return dtype === "float64" ? floatStrings(values)
      : values.map(function (v) { return v < 0 ? String(v) : " " + String(v); });
  }
  // A Series' repr: labels on the left, values right-aligned, then the footer.
  function seriesText(labels, values, dtype, name, indexName) {
    const vs = valueStrings(values, dtype);
    const ls = labels.map(function (l) { return l === null ? "NaN" : String(l); });
    const lw = Math.max.apply(null, ls.map(function (x) { return x.length; }));
    const vw = Math.max.apply(null, vs.map(function (x) { return x.length; }));
    const lines = ls.map(function (l, i) { return l.padEnd(lw) + "   " + vs[i].padStart(vw); });
    return (indexName ? indexName + "\n" : "") + lines.join("\n") + "\n"
      + (name ? "Name: " + name + ", " : "") + "dtype: " + dtype;
  }
  const quote = function (s) { return "'" + s + "'"; };

  // ---------- rename ----------
  function runRename(state) {
    const call = "ames.rename(" + (state.columns ? "columns=" : "") + "{'SalePrice': 'price'})";
    const returned = state.columns ? ["Sale Type", "Sale Condition", "price"] : RAW_TAIL.slice();
    const after = state.assign ? returned : RAW_TAIL;
    return {
      kind: "rename",
      cells: [
        { code: (state.assign ? "ames = " : "") + call,
          out: state.assign ? null : { kind: "frame", ncols: 82, index: [0, 1, 2], columns: returned,
                                       values: RAW_ROWS.map(function (r) { return r.slice(); }) } },
        { code: "ames.columns[-3:]",
          out: { kind: "text", text: "Index([" + after.map(quote).join(", ") + "], dtype='object')" } },
      ],
      renamed: state.columns ? ["SalePrice"] : [],
      kept: Boolean(state.assign && state.columns),
      searched: state.columns ? "columns" : "index",
    };
  }

  // ---------- arithmetic ----------
  // A number as Python reads it: digits with optional _ separators and an
  // optional decimal part. Anything else (1e5, 10**3, words) isn't handled here.
  function readNumber(text) {
    const t = String(text).trim();
    if (!/^-?\d+(_\d+)*(\.\d+)?$/.test(t)) return null;
    const v = Number(t.replace(/_/g, ""));
    if (Math.abs(v) > 1e9) return null;
    return { value: v, isFloat: t.indexOf(".") >= 0, text: t };
  }
  const OPS = {
    "+": function (a, b) { return a + b; },
    "-": function (a, b) { return a - b; },
    "*": function (a, b) { return a * b; },
    "/": function (a, b) { return a / b; },
  };
  function runArithmetic(state) {
    const left = state.left;
    if (!NUM_COLS.includes(left) || !OPS[state.op]) return { kind: "unsupported" };
    let rightValues, rightText, isFloat = false, name = left;
    if (state.right.column !== undefined) {
      if (!NUM_COLS.includes(state.right.column)) return { kind: "unsupported" };
      rightValues = HOMES[state.right.column];
      rightText = "ames[" + quote(state.right.column) + "]";
      if (state.right.column !== left) name = null;
    } else {
      const n = readNumber(state.right.number);
      if (!n) return { kind: "unsupported" };
      rightValues = HOMES[left].map(function () { return n.value; });
      rightText = n.text;
      isFloat = n.isFloat;
    }
    const dtype = isFloat || state.op === "/" ? "float64" : "int64";
    const values = HOMES[left].map(function (a, i) { return OPS[state.op](a, rightValues[i]); });
    const strings = valueStrings(values, dtype);
    const code = "ames[" + quote(left) + "] " + state.op + " " + rightText;
    return {
      kind: "arithmetic",
      cells: [{ code: code, out: { kind: "text", text: seriesText([0, 1, 2, 3, 4, 5], values, dtype, name) } }],
      columns: state.right.column !== undefined && state.right.column !== left ? [left, state.right.column] : [left],
      rows: HOMES[left].map(function (a, i) {
        const b = state.right.column !== undefined ? String(rightValues[i]) : rightText;
        return { label: i, calc: state.op + " " + b, result: strings[i].trim() };
      }),
    };
  }

  // ---------- replace ----------
  function valueCounts(pairs) {   // pairs: [label, count] in first-appearance order
    const merged = [];
    pairs.forEach(function (p) {
      const hit = merged.find(function (m) { return m[0] === p[0]; });
      if (hit) hit[1] += p[1]; else merged.push(p.slice());
    });
    const sorted = merged.map(function (m, i) { return [m, i]; })
      .sort(function (a, b) { return b[0][1] - a[0][1] || a[1] - b[1]; })
      .map(function (x) { return x[0]; });
    return { text: seriesText(sorted.map(function (m) { return m[0]; }), sorted.map(function (m) { return m[1]; }),
                              "int64", "count", "garage_type"),
             missing: (merged.find(function (m) { return m[0] === null; }) || [null, 0])[1] };
  }
  function runReplace(state) {
    const keys = state.keys || [];
    const dict = WORDS.filter(function (w) { return keys.includes(w[0]); });
    const word = {};
    dict.forEach(function (w) { word[w[0]] = w[1]; });
    const replaced = valueCounts(GARAGE.map(function (g) { return [g[0] in word ? word[g[0]] : g[0], g[1]]; }));
    const mapped = valueCounts(GARAGE.map(function (g) { return [g[0] !== null && g[0] in word ? word[g[0]] : null, g[1]]; }));
    return {
      kind: "replace",
      cells: [
        { code: "garage_words = {" + dict.map(function (w) { return quote(w[0]) + ": " + quote(w[1]); }).join(", ") + "}", out: null },
        { code: "ames['garage_type'].replace(garage_words).value_counts(dropna=False)", out: { kind: "text", text: replaced.text } },
        { code: "ames['garage_type'].map(garage_words).value_counts(dropna=False)", out: { kind: "text", text: mapped.text } },
      ],
      listed: dict.map(function (w) { return w[0]; }),
      missing: { replace: replaced.missing, map: mapped.missing },
    };
  }

  function run(mode, state) {
    if (mode === "rename") return runRename(state);
    if (mode === "arithmetic") return runArithmetic(state);
    if (mode === "replace") return runReplace(state);
    return { kind: "unsupported" };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { run: run, PRESETS: PRESETS };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function code(text) { return el("code", null, text); }
  function scroll(child) { const w = el("div", "ce-scroll"); w.appendChild(child); return w; }
  // A table: head is a list of {text, cls}; rows a list of {label, cells: [{text, cls}], cls}.
  function table(head, rows) {
    const t = el("table", "ce-table");
    const tr = t.appendChild(el("thead")).appendChild(el("tr"));
    head.forEach(function (h) { tr.appendChild(el("th", h.cls || "", h.text)); });
    const body = t.appendChild(el("tbody"));
    rows.forEach(function (r) {
      const row = body.appendChild(el("tr", r.cls || ""));
      row.appendChild(el("th", "ce-idx" + (r.labelCls ? " " + r.labelCls : ""), r.label));
      r.cells.forEach(function (c) { const td = row.appendChild(el("td", c.cls || "", c.text)); if (c.node) td.replaceChildren(c.node); });
    });
    return scroll(t);
  }
  function cellBox(n, cellCode) {
    const box = el("div", "ce-cell");
    const inLine = box.appendChild(el("div", "ce-in"));
    inLine.appendChild(el("span", "ce-label", "In [" + n + "]"));
    inLine.appendChild(code(cellCode));
    return box;
  }
  function pre(text) { return el("pre", "ce-text", text); }
  function checkbox(labelNodes, checked, onChange) {
    const label = el("label", "ce-check");
    const box = label.appendChild(el("input"));
    box.type = "checkbox";
    box.checked = checked;
    box.addEventListener("change", function () { onChange(box.checked); });
    labelNodes.forEach(function (n) { label.appendChild(typeof n === "string" ? document.createTextNode(n) : n); });
    return label;
  }
  function select(options, value, onChange) {
    const s = el("select", "ce-select");
    options.forEach(function (o) { const opt = s.appendChild(el("option", null, o)); opt.value = o; });
    s.value = value;
    s.addEventListener("change", function () { onChange(s.value); });
    return s;
  }

  // Renaming: does the change stick?
  function mountRename(root) {
    const state = { assign: false, columns: true };
    const controls = root.appendChild(el("div", "ce-controls"));
    controls.appendChild(checkbox([code("ames ="), " assign the result back"], state.assign, function (v) { state.assign = v; render(); }));
    controls.appendChild(checkbox([code("columns="), " say the names are column names"], state.columns, function (v) { state.columns = v; render(); }));
    root.appendChild(el("div", "ce-label", "ames, first 3 rows, last 3 of 82 columns"));
    const data = root.appendChild(el("div"));
    const legend = root.appendChild(el("p", "ce-legend"));
    const out = root.appendChild(el("div", "ce-out"));

    function frameTable(columns, values, marks) {
      return table([{ text: "" }].concat(columns.map(function (c, j) {
        return { text: c, cls: [j === 2 ? "ce-num" : "", marks.header && c === marks.header ? "ce-mark" : ""].join(" ").trim() };
      })), values.map(function (r, i) {
        return { label: String(i), labelCls: marks.index ? "ce-mark" : "",
                 cells: r.map(function (v) { return { text: String(v), cls: typeof v === "number" ? "ce-num" : "" }; }) };
      }));
    }
    function render() {
      const r = run("rename", state);
      data.replaceChildren(frameTable(RAW_TAIL, RAW_ROWS, r.searched === "columns" ? { header: "SalePrice" } : { index: true }));
      legend.textContent = r.searched === "columns"
        ? "With columns=, pandas looks for SalePrice among the column names (marked) and renames it."
        : "Without columns=, pandas looks for SalePrice among the row labels (marked). No row is labelled SalePrice, so nothing changes, and there's no error.";
      out.replaceChildren();
      const c1 = out.appendChild(cellBox(1, r.cells[0].code));
      const o = r.cells[0].out;
      if (o) {
        c1.appendChild(el("div", "ce-type", "A new DataFrame (first 3 rows, last 3 of " + o.ncols + " columns):"));
        c1.appendChild(frameTable(o.columns, o.values, { header: r.renamed.length ? "price" : null }));
      } else {
        c1.appendChild(el("div", "ce-type", "An assignment shows nothing. The name ames now points at the new table."));
      }
      const c2 = out.appendChild(cellBox(2, r.cells[1].code));
      c2.appendChild(pre(r.cells[1].out.text));
      out.appendChild(el("p", "ce-verdict " + (r.kept ? "ce-good" : "ce-bad"),
        r.kept ? "The change stuck: ames now has a price column."
          : state.assign ? "ames was reassigned, but to a table with the same names: still SalePrice."
          : "ames still says SalePrice. The new table was shown, then thrown away."));
    }
    render();
  }

  // Creating and changing columns: a number or a column, row by row.
  function mountArithmetic(root) {
    const state = JSON.parse(JSON.stringify(PRESETS.arithmetic[0]));
    let lastNumber = "1000", lastColumn = "gr_liv_area";
    const controls = root.appendChild(el("div", "ce-controls ce-builder"));
    const presets = root.appendChild(el("div", "ce-buttons"));
    root.appendChild(el("div", "ce-label", "The first 6 of 2,930 homes in ames"));
    const data = root.appendChild(el("div"));
    const legend = root.appendChild(el("p", "ce-legend"));
    const out = root.appendChild(el("div", "ce-out"));

    function buildControls() {
      controls.replaceChildren();
      controls.appendChild(el("span", "ce-label", "ames["));
      controls.appendChild(select(NUM_COLS, state.left, function (v) { state.left = v; render(); }));
      controls.appendChild(el("span", "ce-label", "]"));
      controls.appendChild(select(["+", "-", "*", "/"], state.op, function (v) { state.op = v; render(); }));
      const kind = select(["a number", "a column"], state.right.column !== undefined ? "a column" : "a number", function (v) {
        state.right = v === "a column" ? { column: lastColumn } : { number: lastNumber };
        buildControls(); render();
      });
      controls.appendChild(kind);
      if (state.right.column !== undefined) {
        controls.appendChild(select(NUM_COLS, state.right.column, function (v) { state.right = { column: v }; lastColumn = v; render(); }));
      } else {
        const box = controls.appendChild(el("input", "ce-number"));
        box.type = "text";
        box.inputMode = "decimal";
        box.value = state.right.number;
        box.setAttribute("aria-label", "the number");
        box.addEventListener("input", function () { state.right = { number: box.value }; lastNumber = box.value; render(); });
      }
    }
    PRESETS.arithmetic.forEach(function (p) {
      const b = presets.appendChild(el("button", "ce-try", run("arithmetic", p).cells[0].code));
      b.type = "button";
      b.addEventListener("click", function () { Object.assign(state, JSON.parse(JSON.stringify(p))); buildControls(); render(); });
    });

    function render() {
      const r = run("arithmetic", state);
      out.replaceChildren();
      if (r.kind === "unsupported") {
        data.replaceChildren();
        legend.textContent = "";
        out.appendChild(el("p", "ce-note", "This explorer reads plain numbers such as 1000, 1_000 or 1.5, up to a billion. Try anything else in the notebook."));
        return;
      }
      const cols = r.columns;
      const head = [{ text: "" }].concat(cols.map(function (c) { return { text: c, cls: "ce-num ce-mark" }; }),
        [{ text: "each row", cls: "ce-num ce-calc" }, { text: "new column", cls: "ce-num ce-new" }]);
      data.replaceChildren(table(head, r.rows.map(function (row, i) {
        return { label: String(i), cells: cols.map(function (c) { return { text: String(HOMES[c][i]), cls: "ce-num ce-mark" }; })
          .concat([{ text: row.calc, cls: "ce-num ce-calc" }, { text: row.result, cls: "ce-num ce-new" }]) };
      })));
      legend.textContent = state.right.column !== undefined
        ? "Two columns pair up row by row: each home's " + cols[0] + " with that same home's " + (cols[1] || cols[0]) + "."
        : "A single number goes with every row: the same " + state.right.number.trim() + " in all six.";
      const c = out.appendChild(cellBox(1, r.cells[0].code));
      c.appendChild(el("div", "ce-type", "A Series (first 6 of 2,930 rows):"));
      c.appendChild(pre(r.cells[0].out.text));
    }
    buildControls();
    render();
  }

  // Replacing values: .replace() and .map() with the same dictionary.
  function mountReplace(root) {
    const state = { keys: PRESETS.replace[0].keys.slice() };
    const presets = root.appendChild(el("div", "ce-buttons"));
    root.appendChild(el("div", "ce-label", "ames['garage_type'].value_counts(dropna=False), and which go in the dictionary"));
    const data = root.appendChild(el("div"));
    const legend = root.appendChild(el("p", "ce-legend"));
    const out = root.appendChild(el("div", "ce-out"));
    [["the two from the lesson", PRESETS.replace[0]], ["all six", PRESETS.replace[1]], ["none", PRESETS.replace[2]]].forEach(function (p) {
      const b = presets.appendChild(el("button", "ce-try", p[0]));
      b.type = "button";
      b.addEventListener("click", function () { state.keys = p[1].keys.slice(); render(); });
    });

    function render() {
      const r = run("replace", state);
      const word = {};
      WORDS.forEach(function (w) { word[w[0]] = w[1]; });
      const order = GARAGE.slice().sort(function (a, b) { return b[1] - a[1]; });
      data.replaceChildren(table(
        [{ text: "garage_type" }, { text: "count", cls: "ce-num" }, { text: "in garage_words" }],
        order.map(function (g) {
          const listed = g[0] !== null && r.listed.includes(g[0]);
          let node;
          if (g[0] === null) node = el("span", "ce-muted", "not a key");
          else node = checkbox([code(quote(g[0]) + ": " + quote(word[g[0]]))], listed, function (v) {
            state.keys = WORDS.map(function (w) { return w[0]; }).filter(function (k) { return k === g[0] ? v : state.keys.includes(k); });
            render();
          });
          return { label: g[0] === null ? "NaN" : g[0], labelCls: listed ? "ce-mark" : (g[0] === null ? "ce-nan" : ""),
                   cells: [{ text: String(g[1]), cls: "ce-num" + (listed ? " ce-mark" : "") }, { node: node }] };
        })));
      legend.textContent = r.listed.length === WORDS.length
        ? "The dictionary lists every garage type, so the two methods agree."
        : "Marked: the types the dictionary lists. The other " + (WORDS.length - r.listed.length) + " aren't in it. Predict what each method does with them.";
      out.replaceChildren();
      out.appendChild(cellBox(1, r.cells[0].code));
      const pair = out.appendChild(el("div", "ce-pair"));
      [[2, ".replace()", r.missing.replace], [3, ".map()", r.missing.map]].forEach(function (x) {
        const side = pair.appendChild(cellBox(x[0], r.cells[x[0] - 1].code));
        side.appendChild(pre(r.cells[x[0] - 1].out.text));
        const extra = x[2] - 157;
        side.appendChild(el("p", "ce-verdict " + (extra ? "ce-bad" : "ce-good"),
          x[1] + ": " + x[2].toLocaleString("en-US") + " missing" + (extra ? ", " + extra.toLocaleString("en-US") + " more than the 157 it started with." : ", the same 157 it started with.")));
      });
    }
    render();
  }

  const MOUNT = { rename: mountRename, arithmetic: mountArithmetic, replace: mountReplace };
  function start() {
    document.querySelectorAll(".column-explorer").forEach(function (root) {
      const m = MOUNT[root.dataset.mode];
      if (m) m(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
