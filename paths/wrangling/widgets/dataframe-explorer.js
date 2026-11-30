// DataFrame explorer, for the Deeper Dive on DataFrames lesson.
//
// Markup:
//   <div class="dataframe-explorer" data-name="airlines" data-index-col="carrier"
//        data-csv="carrier,name&#10;9E,Endeavor Air Inc.&#10;..."></div>
//
// Shows a small DataFrame as a table. Click a column name to pull that column out,
// or click an index label to pull that row out, and the widget shows the line of
// pandas code and the Series pandas prints for it, with its type and shape. A
// button runs set_index() on data-index-col (and reset_index() to undo it), so the
// reader sees the row labels change and the .loc lookup change with them.
//
// It isn't pandas. It formats a Series the way pandas 2 prints one, for text
// columns without commas or quotes and up to 60 rows, which is all the lesson
// needs. column(), row(), setIndex() and resetIndex() are exported and tested
// against real pandas in tests/widgets/dataframe-explorer.test.js.
(function () {
  // A DataFrame: row labels, an optional index name, column names, and the values.
  function parseCSV(text) {
    const lines = text.trim().split("\n");
    const columns = lines[0].split(",");
    const rows = lines.slice(1).map(function (l) { return l.split(","); });
    const data = {};
    columns.forEach(function (c, j) { data[c] = rows.map(function (r) { return r[j]; }); });
    return { index: rows.map(function (_, i) { return i; }), indexName: null, columns: columns, data: data };
  }

  function setIndex(df, col) {
    const data = {};
    const columns = df.columns.filter(function (c) { return c !== col; });
    columns.forEach(function (c) { data[c] = df.data[c].slice(); });
    return { index: df.data[col].slice(), indexName: col, columns: columns, data: data };
  }

  function resetIndex(df) {
    if (df.indexName === null) return df;
    const data = {};
    data[df.indexName] = df.index.slice();
    df.columns.forEach(function (c) { data[c] = df.data[c].slice(); });
    return { index: df.index.map(function (_, i) { return i; }), indexName: null,
             columns: [df.indexName].concat(df.columns), data: data };
  }

  // How pandas prints a Series of text: an index-name line if the index has a
  // name, the labels left-aligned, the values right-aligned four spaces past the
  // longest one, then the Name and dtype line.
  function seriesRepr(labels, values, indexName, name) {
    const lw = Math.max.apply(null, labels.map(function (l) { return String(l).length; }));
    const vw = Math.max.apply(null, values.map(function (v) { return v.length; })) + 4;
    const out = [];
    if (indexName !== null) out.push(indexName);
    labels.forEach(function (l, i) { out.push(String(l).padEnd(lw) + values[i].padStart(vw)); });
    out.push("Name: " + name + ", dtype: object");
    return out.join("\n");
  }

  function pyLabel(l) { return typeof l === "number" ? String(l) : "'" + l + "'"; }

  function column(df, col, name) {
    return {
      code: name + "['" + col + "']",
      repr: seriesRepr(df.index, df.data[col], df.indexName, col),
      shape: "(" + df.index.length + ",)"
    };
  }

  function row(df, i, name) {
    const label = df.index[i];
    return {
      code: name + ".loc[" + pyLabel(label) + "]",
      repr: seriesRepr(df.columns, df.columns.map(function (c) { return df.data[c][i]; }), null, String(label)),
      shape: "(" + df.columns.length + ",)"
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseCSV: parseCSV, setIndex: setIndex, resetIndex: resetIndex,
                       column: column, row: row, seriesRepr: seriesRepr };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root) {
    const name = root.dataset.name || "df";
    const indexCol = root.dataset.indexCol;
    const original = parseCSV(root.dataset.csv.replace(/\r/g, ""));
    let df = original;
    // What the reader clicked: { kind: "column", key: a column name } or
    // { kind: "row", key: a row position }, or null.
    let picked = null;
    const isPicked = function (kind, key) { return picked !== null && picked.kind === kind && picked.key === key; };

    const bar = el("div", "dfe-bar");
    const toggle = el("button", "dfe-toggle");
    bar.appendChild(toggle);
    const hint = el("span", "dfe-hint", "Click a column name or a row label.");
    bar.appendChild(hint);
    const wrap = el("div", "dfe-body");
    const tableBox = el("div", "dfe-table");
    const outBox = el("div", "dfe-out");
    wrap.appendChild(tableBox);
    wrap.appendChild(outBox);
    root.appendChild(bar);
    root.appendChild(wrap);

    function pick(p) { picked = p; render(); }

    function render() {
      const indexed = df.indexName !== null;
      toggle.textContent = indexed ? name + " = " + name + ".reset_index()"
                                   : name + " = " + name + ".set_index('" + indexCol + "')";
      tableBox.innerHTML = "";
      const t = el("table");
      const head = el("tr");
      const corner = el("th", "dfe-corner", indexed ? df.indexName : "");
      head.appendChild(corner);
      df.columns.forEach(function (c) {
        const th = el("th");
        const b = el("button", "dfe-col", c);
        if (isPicked("column", c)) th.className = "dfe-picked";
        b.addEventListener("click", function () { pick({ kind: "column", key: c }); });
        th.appendChild(b);
        head.appendChild(th);
      });
      t.appendChild(head);
      df.index.forEach(function (label, i) {
        const tr = el("tr");
        if (isPicked("row", i)) tr.className = "dfe-picked-row";
        const th = el("th", "dfe-label");
        const b = el("button", "dfe-row", String(label));
        b.addEventListener("click", function () { pick({ kind: "row", key: i }); });
        th.appendChild(b);
        tr.appendChild(th);
        df.columns.forEach(function (c) {
          const td = el("td", isPicked("column", c) ? "dfe-picked" : "", df.data[c][i]);
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      tableBox.appendChild(t);

      outBox.innerHTML = "";
      if (!picked) {
        outBox.appendChild(el("p", "dfe-empty", "The Series pandas gives back shows up here."));
        return;
      }
      const r = picked.kind === "column" ? column(df, picked.key, name) : row(df, picked.key, name);
      outBox.appendChild(el("pre", "dfe-code", r.code));
      outBox.appendChild(el("pre", "dfe-repr", r.repr));
      const meta = el("p", "dfe-meta");
      meta.appendChild(el("code", "", "type()"));
      meta.appendChild(document.createTextNode(" pandas.core.series.Series · "));
      meta.appendChild(el("code", "", ".shape"));
      meta.appendChild(document.createTextNode(" " + r.shape));
      outBox.appendChild(meta);
    }

    toggle.addEventListener("click", function () {
      df = df.indexName === null ? setIndex(df, indexCol) : resetIndex(df);
      if (picked && picked.kind === "column" && df.columns.indexOf(picked.key) < 0) picked = null;
      render();
    });
    render();
  }

  function init() { document.querySelectorAll(".dataframe-explorer").forEach(build); }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
