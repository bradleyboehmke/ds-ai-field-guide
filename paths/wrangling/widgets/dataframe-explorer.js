// DataFrame explorer, for the Deeper Dive on DataFrames lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="dataframe-explorer" data-mode="columns" data-name="homes"
//        data-dtypes="object,object,int64,int64,int64"
//        data-csv="pid,neighborhood,...&#10;0526301100,NAmes,..."></div>
//
// data-mode picks what the reader does with the small DataFrame it shows:
//   columns  click a column name to pull out that column, homes['price'].
//   rows     click an index label to pull out that row, homes.loc[0]. With
//            data-index-col, a button runs set_index() on that column (and
//            reset_index() to undo it), so the labels and the .loc line change.
//   methods  pick a number column and a method, homes['price'].mean(), and see
//            the value print() would show.
// The widget shows the line of pandas code and what pandas gives back.
//
// It isn't pandas. It prints a Series the way pandas 2 prints one, for text
// without commas or quotes, whole numbers and up to 60 rows, which is all the
// lesson needs. column(), row(), setIndex(), resetIndex() and method() are
// exported and tested against real pandas in tests/widgets/dataframe-explorer.test.js.
(function () {
  // A DataFrame: row labels, an optional index name, column names, each
  // column's dtype, and the values (as text, the way the CSV holds them).
  function parseCSV(text, dtypes) {
    const lines = text.trim().split("\n");
    const columns = lines[0].split(",");
    const rows = lines.slice(1).map(function (l) { return l.split(","); });
    const data = {}, types = {};
    columns.forEach(function (c, j) {
      data[c] = rows.map(function (r) { return r[j]; });
      types[c] = dtypes ? dtypes[j] : "object";
    });
    return { index: rows.map(function (_, i) { return i; }), indexName: null,
             columns: columns, dtypes: types, data: data };
  }

  function copyColumns(df, columns) {
    const data = {}, types = {};
    columns.forEach(function (c) { data[c] = df.data[c].slice(); types[c] = df.dtypes[c]; });
    return { data: data, dtypes: types };
  }

  function setIndex(df, col) {
    const columns = df.columns.filter(function (c) { return c !== col; });
    const kept = copyColumns(df, columns);
    return { index: df.data[col].slice(), indexName: col, columns: columns,
             dtypes: kept.dtypes, data: kept.data };
  }

  function resetIndex(df) {
    if (df.indexName === null) return df;
    const columns = [df.indexName].concat(df.columns);
    const kept = copyColumns(df, df.columns);
    kept.data[df.indexName] = df.index.slice();
    // The labels came from a column; in this lesson that's always a text column.
    kept.dtypes[df.indexName] = "object";
    return { index: df.index.map(function (_, i) { return i; }), indexName: null,
             columns: columns, dtypes: kept.dtypes, data: kept.data };
  }

  // How pandas prints a Series: an index-name line if the index has a name, the
  // labels left-aligned, the values right-aligned four spaces past the longest
  // one, then the Name and dtype line.
  function seriesRepr(labels, values, indexName, name, dtype) {
    const lw = Math.max.apply(null, labels.map(function (l) { return String(l).length; }));
    const vw = Math.max.apply(null, values.map(function (v) { return v.length; })) + 4;
    const out = [];
    if (indexName !== null) out.push(indexName);
    labels.forEach(function (l, i) { out.push(String(l).padEnd(lw) + values[i].padStart(vw)); });
    out.push("Name: " + name + ", dtype: " + dtype);
    return out.join("\n");
  }

  function pyLabel(l) { return typeof l === "number" ? String(l) : "'" + l + "'"; }

  function column(df, col, name) {
    return {
      code: name + "['" + col + "']",
      repr: seriesRepr(df.index, df.data[col], df.indexName, col, df.dtypes[col]),
      shape: "(" + df.index.length + ",)"
    };
  }

  function row(df, i, name) {
    const label = df.index[i];
    // A row mixes the columns' types: all whole numbers stay int64, anything
    // else makes the row object.
    const allInts = df.columns.every(function (c) { return df.dtypes[c] === "int64"; });
    return {
      code: name + ".loc[" + pyLabel(label) + "]",
      repr: seriesRepr(df.columns, df.columns.map(function (c) { return df.data[c][i]; }),
                       null, String(label), allInts ? "int64" : "object"),
      shape: "(" + df.columns.length + ",)"
    };
  }

  // Python prints a float with ".0" when it's a whole number.
  function pyFloat(x) { return Number.isInteger(x) ? x.toFixed(1) : String(x); }

  const METHODS = ["sum", "mean", "median", "min", "max", "count", "idxmax", "idxmin"];

  // What print(<name>['<col>'].<m>()) shows, for a column of whole numbers.
  function method(df, col, m, name) {
    const xs = df.data[col].map(Number);
    const n = xs.length;
    const sum = xs.reduce(function (a, b) { return a + b; }, 0);
    const sorted = xs.slice().sort(function (a, b) { return a - b; });
    const pick = function (better) {
      let best = 0;
      xs.forEach(function (x, i) { if (better(x, xs[best])) best = i; });
      return String(df.index[best]);   // the first label, if values tie
    };
    const value = {
      sum: function () { return String(sum); },
      mean: function () { return pyFloat(sum / n); },
      median: function () {
        const mid = Math.floor(n / 2);
        return pyFloat(n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
      },
      min: function () { return String(sorted[0]); },
      max: function () { return String(sorted[n - 1]); },
      count: function () { return String(n); },
      idxmax: function () { return pick(function (x, b) { return x > b; }); },
      idxmin: function () { return pick(function (x, b) { return x < b; }); }
    }[m]();
    return { code: name + "['" + col + "']." + m + "()", value: value };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseCSV: parseCSV, setIndex: setIndex, resetIndex: resetIndex,
                       column: column, row: row, method: method, METHODS: METHODS,
                       seriesRepr: seriesRepr };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function meta(shape) {
    const p = el("p", "dfe-meta");
    p.appendChild(el("code", "", "type()"));
    p.appendChild(document.createTextNode(" pandas.core.series.Series · "));
    p.appendChild(el("code", "", ".shape"));
    p.appendChild(document.createTextNode(" " + shape));
    return p;
  }

  function buildTable(root) {
    const mode = root.dataset.mode || "columns";
    const name = root.dataset.name || "df";
    const indexCol = root.dataset.indexCol;
    const dtypes = root.dataset.dtypes ? root.dataset.dtypes.split(",") : null;
    let df = parseCSV(root.dataset.csv.replace(/\r/g, ""), dtypes);
    // What the reader clicked: a column name (columns mode) or a row position
    // (rows mode), or null.
    let picked = null;

    const bar = el("div", "dfe-bar");
    const toggle = el("button", "dfe-toggle");
    if (mode === "rows" && indexCol) bar.appendChild(toggle);
    bar.appendChild(el("span", "dfe-hint",
      mode === "rows" ? "Click a row label on the left." : "Click a column name."));
    // The table takes the full width, with what pandas gives back underneath.
    const wrap = el("div", "dfe-body dfe-stack");
    const tableBox = el("div", "dfe-table");
    const outBox = el("div", "dfe-out");
    wrap.appendChild(tableBox);
    wrap.appendChild(outBox);
    root.appendChild(bar);
    root.appendChild(wrap);

    function render() {
      const indexed = df.indexName !== null;
      toggle.textContent = indexed ? name + " = " + name + ".reset_index()"
                                   : name + " = " + name + ".set_index('" + indexCol + "')";
      tableBox.innerHTML = "";
      const t = el("table");
      const head = el("tr");
      head.appendChild(el("th", "dfe-corner", indexed ? df.indexName : ""));
      df.columns.forEach(function (c) {
        const th = el("th", mode === "columns" && picked === c ? "dfe-picked" : "");
        if (mode === "columns") {
          const b = el("button", "dfe-col", c);
          b.addEventListener("click", function () { picked = c; render(); });
          th.appendChild(b);
        } else {
          th.textContent = c;
        }
        head.appendChild(th);
      });
      t.appendChild(head);
      df.index.forEach(function (label, i) {
        const tr = el("tr", mode === "rows" && picked === i ? "dfe-picked-row" : "");
        const th = el("th", "dfe-label");
        if (mode === "rows") {
          const b = el("button", "dfe-row", String(label));
          b.addEventListener("click", function () { picked = i; render(); });
          th.appendChild(b);
        } else {
          th.textContent = String(label);
        }
        tr.appendChild(th);
        df.columns.forEach(function (c) {
          tr.appendChild(el("td", mode === "columns" && picked === c ? "dfe-picked" : "", df.data[c][i]));
        });
        t.appendChild(tr);
      });
      tableBox.appendChild(t);

      outBox.innerHTML = "";
      if (picked === null) {
        outBox.appendChild(el("p", "dfe-empty", "The Series pandas gives back shows up here."));
        return;
      }
      const r = mode === "columns" ? column(df, picked, name) : row(df, picked, name);
      outBox.appendChild(el("pre", "dfe-code", r.code));
      outBox.appendChild(el("pre", "dfe-repr", r.repr));
      outBox.appendChild(meta(r.shape));
    }

    toggle.addEventListener("click", function () {
      df = df.indexName === null ? setIndex(df, indexCol) : resetIndex(df);
      render();
    });
    render();
  }

  function buildMethods(root) {
    const name = root.dataset.name || "df";
    const dtypes = root.dataset.dtypes ? root.dataset.dtypes.split(",") : null;
    const df = parseCSV(root.dataset.csv.replace(/\r/g, ""), dtypes);
    const numbers = df.columns.filter(function (c) { return df.dtypes[c] === "int64"; });
    let col = numbers[numbers.length - 1];
    let m = null;

    const colBar = el("div", "dfe-bar");
    colBar.appendChild(el("span", "dfe-hint", "Column:"));
    const methodBar = el("div", "dfe-bar");
    methodBar.appendChild(el("span", "dfe-hint", "Method:"));
    const wrap = el("div", "dfe-body");
    const seriesBox = el("div", "dfe-series");
    const outBox = el("div", "dfe-out");
    wrap.appendChild(seriesBox);
    wrap.appendChild(outBox);
    root.appendChild(colBar);
    root.appendChild(methodBar);
    root.appendChild(wrap);

    const colButtons = numbers.map(function (c) {
      const b = el("button", "dfe-col", "'" + c + "'");
      b.addEventListener("click", function () { col = c; render(); });
      colBar.appendChild(b);
      return b;
    });
    const methodButtons = METHODS.map(function (k) {
      const b = el("button", "dfe-method", "." + k + "()");
      b.addEventListener("click", function () { m = k; render(); });
      methodBar.appendChild(b);
      return b;
    });

    function render() {
      colButtons.forEach(function (b, i) { b.classList.toggle("dfe-on", numbers[i] === col); });
      methodButtons.forEach(function (b, i) { b.classList.toggle("dfe-on", METHODS[i] === m); });
      seriesBox.innerHTML = "";
      const s = column(df, col, name);
      seriesBox.appendChild(el("pre", "dfe-code", s.code));
      seriesBox.appendChild(el("pre", "dfe-repr", s.repr));
      outBox.innerHTML = "";
      if (m === null) {
        outBox.appendChild(el("p", "dfe-empty", "Pick a method to run it on this Series."));
        return;
      }
      const r = method(df, col, m, name);
      outBox.appendChild(el("pre", "dfe-code", "print(" + r.code + ")"));
      outBox.appendChild(el("pre", "dfe-repr", r.value));
    }
    render();
  }

  function init() {
    document.querySelectorAll(".dataframe-explorer").forEach(function (root) {
      if (root.dataset.mode === "methods") buildMethods(root);
      else buildTable(root);
    });
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
