// Subsetting explorer, for the Subsetting Data lesson.
//
// Markup: <div class="subset-explorer" data-set="columns"></div>
//   data-set picks the preset buttons: columns, filter, rows, both or assign.
//   "single" is a one-column filter builder instead. "assign" runs an
//   assignment on a fresh planes8 and shows planes8 before and after.
//
// Shows planes8 (rows 2931 to 2938 of planes.csv, five of its columns) as a
// table. The learner clicks a preset or types one line of pandas and runs it.
// The cells the line keeps light up in planes8, and the result appears below
// the way a notebook shows it: a DataFrame as a table, a Series or a single
// value as its printed text, and an error as the last line of pandas' message.
//
// It isn't pandas. It's a small evaluator for the subsetting this lesson
// teaches: planes8[...] with a column name, a list of names or a condition;
// comparisons with == != > >= < <=; conditions joined with & and |; and
// .loc[rows, columns] and .iloc[rows, columns] with a label or position, a
// slice, a list or a condition. Anything else gets a note to try it in the
// notebook. evaluate() is exported and tested against real pandas in
// tests/widgets/subset-explorer.test.js. assign() covers the assignments the
// lesson's last section teaches: .loc[...] = value, .iloc[...] = value, a whole
// column, and the chained planes8[condition]['column'] = value, with pandas
// 3's ChainedAssignmentError warning. It's tested in tests/widgets/subset-assign.test.js.
(function () {
  const COLUMNS = ["tailnum", "year", "manufacturer", "engines", "seats"];
  const DTYPES = { tailnum: "str", year: "float64", manufacturer: "str", engines: "int64", seats: "int64" };
  const INDEX = [2931, 2932, 2933, 2934, 2935, 2936, 2937, 2938];
  const DATA = [
    ["N905FJ", 1986, "AVIONS MARCEL DASSAULT", 3, 12],
    ["N905WN", 2008, "BOEING", 2, 140],
    ["N905XJ", 2007, "BOMBARDIER INC", 2, 95],
    ["N906AT", 2001, "BOEING", 2, 100],
    ["N906DA", 1995, "MCDONNELL DOUGLAS", 2, 142],
    ["N906DE", 1992, "MCDONNELL DOUGLAS CORPORATION", 2, 142],
    ["N906DL", 1987, "MCDONNELL DOUGLAS AIRCRAFT CO", 2, 142],
    ["N906FJ", 2003, "BOMBARDIER INC", 2, 95],
  ];
  const PRESET_SETS = {
    columns: ["planes8['year']", "planes8[['year']]", "planes8[['tailnum', 'seats']]",
              "planes8['tailnum', 'seats']", "planes8['Year']"],
    filter: ["planes8['year'] > 2000", "planes8[planes8['year'] > 2000]",
             "planes8[planes8['manufacturer'] == 'BOEING']", "planes8[planes8['manufacturer'] == 'boeing']",
             "planes8[(planes8['year'] > 2000) & (planes8['seats'] < 100)]",
             "planes8[(planes8['year'] < 1990) | (planes8['seats'] > 140)]",
             "planes8[(planes8['year'] > 2000) and (planes8['seats'] < 100)]"],
    rows: ["planes8.loc[2931]", "planes8.iloc[0]", "planes8.loc[0]", "planes8.loc[2931:2934]",
           "planes8.iloc[0:3]", "planes8.iloc[-1]", "planes8.iloc[[0, 4]]", "planes8.iloc[8]"],
    both: ["planes8.loc[planes8['year'] > 2000, ['tailnum', 'year']]",
           "planes8.loc[planes8['year'] > 2000, 'tailnum']", "planes8.loc[2931, 'year']",
           "planes8.loc[2931:2932, ['tailnum', 'seats']]", "planes8.iloc[0:3, [0, 4]]",
           "planes8.loc[:, 'tailnum':'manufacturer']", "planes8.iloc[0:3, 'year']"],
    assign: ["planes8[planes8['manufacturer'] == 'BOEING']['seats'] = 150",
             "planes8.loc[planes8['manufacturer'] == 'BOEING', 'seats'] = 150",
             "planes8.loc[2932, 'seats'] = 150", "planes8.iloc[1, 4] = 150",
             "planes8.loc[planes8['manufacturer'] == 'Boeing', 'seats'] = 150",
             "planes8.loc[planes8['year'] < 1990, 'year'] = 1990"],
  };
  const PRESETS = [].concat(PRESET_SETS.columns, PRESET_SETS.filter, PRESET_SETS.rows, PRESET_SETS.both);

  // The two ways evaluating a line stops: a line the explorer doesn't cover,
  // and an error pandas would raise, with the last line of its message.
  function Unsupported() {}
  function PandasError(text) { this.text = text; }
  const unsupported = function () { throw new Unsupported(); };
  const raisePandas = function (text) { throw new PandasError(text); };

  // ---------- tokens ----------
  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === " ") { i++; continue; }
      const two = src.slice(i, i + 2);
      if (["==", "!=", ">=", "<="].includes(two)) { out.push({ t: "op", v: two }); i += 2; continue; }
      if ("[](),:.&|<>-".includes(c)) { out.push({ t: "op", v: c }); i++; continue; }
      if (c === "'" || c === '"') {
        const j = src.indexOf(c, i + 1);
        if (j < 0) unsupported();
        out.push({ t: "str", v: src.slice(i + 1, j) }); i = j + 1; continue;
      }
      let m = /^\d+/.exec(src.slice(i));
      if (m) {
        if (/^[.\w]/.test(src.slice(i + m[0].length))) unsupported();   // floats and 1e3 aren't covered
        out.push({ t: "num", v: Number(m[0]) }); i += m[0].length; continue;
      }
      m = /^[A-Za-z_]\w*/.exec(src.slice(i));
      if (m) { out.push({ t: "name", v: m[0] }); i += m[0].length; continue; }
      unsupported();
    }
    return out;
  }

  // ---------- parser: Python's precedence for the operators it knows ----------
  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = function (v) { return toks[p] && toks[p].t === "op" && toks[p].v === v; };
    const isKeyword = function (v) { return toks[p] && toks[p].t === "name" && toks[p].v === v; };
    const expect = function (v) { if (!peek(v)) unsupported(); p++; };

    function boolOr() {
      let left = boolAnd();
      while (isKeyword("or")) { p++; left = { k: "boolop", op: "or", a: left, b: boolAnd() }; }
      return left;
    }
    function boolAnd() {
      let left = comparison();
      while (isKeyword("and")) { p++; left = { k: "boolop", op: "and", a: left, b: comparison() }; }
      return left;
    }
    function comparison() {
      const left = bitOr();
      const ops = ["==", "!=", ">=", "<=", ">", "<"];
      if (toks[p] && toks[p].t === "op" && ops.includes(toks[p].v)) {
        const op = toks[p++].v;
        const right = bitOr();
        if (toks[p] && toks[p].t === "op" && ops.includes(toks[p].v)) unsupported();   // chained comparisons
        return { k: "cmp", op: op, a: left, b: right };
      }
      return left;
    }
    function bitOr() {
      let left = bitAnd();
      while (peek("|")) { p++; left = { k: "bit", op: "|", a: left, b: bitAnd() }; }
      return left;
    }
    function bitAnd() {
      let left = unary();
      while (peek("&")) { p++; left = { k: "bit", op: "&", a: left, b: unary() }; }
      return left;
    }
    function unary() {
      if (peek("-")) {
        p++;
        if (!toks[p] || toks[p].t !== "num") unsupported();
        return { k: "num", v: -toks[p++].v };
      }
      return postfix(atom());
    }
    function atom() {
      const t = toks[p];
      if (!t) unsupported();
      if (t.t === "num") { p++; return { k: "num", v: t.v }; }
      if (t.t === "str") { p++; return { k: "str", v: t.v }; }
      if (t.t === "name") {
        if (["and", "or", "not"].includes(t.v)) unsupported();
        p++; return { k: "name", v: t.v };
      }
      if (peek("(")) { p++; const e = boolOr(); expect(")"); return e; }
      if (peek("[")) {
        p++;
        const items = [];
        while (!peek("]")) { items.push(boolOr()); if (!peek(",")) break; p++; }
        expect("]");
        return { k: "list", items: items };
      }
      return unsupported();
    }
    function postfix(node) {
      for (;;) {
        if (peek(".")) {
          p++;
          if (!toks[p] || toks[p].t !== "name") unsupported();
          node = { k: "attr", obj: node, name: toks[p++].v };
        } else if (peek("[")) {
          p++;
          const parts = [item()];
          while (peek(",")) { p++; parts.push(item()); }
          expect("]");
          node = { k: "sub", obj: node, parts: parts };
        } else if (peek("(")) {
          unsupported();   // method calls aren't covered
        } else {
          return node;
        }
      }
    }
    function item() {
      let start = null, stop = null;
      if (!peek(":")) {
        start = boolOr();
        if (!peek(":")) return start;
      }
      p++;
      if (!peek(",") && !peek("]")) stop = boolOr();
      if (peek(":")) unsupported();   // steps aren't covered
      return { k: "slice", start: start, stop: stop };
    }

    const tree = boolOr();
    if (p !== toks.length) unsupported();
    return tree;
  }

  // ---------- values ----------
  // frame: { t: "frame", rows: [labels], cols: [names] }, always cut from planes8.
  // series: { t: "series", index, values, name, dtype, rows, cols } (rows and
  //   cols are the planes8 cells it came from, for highlighting).
  const frame = function (rows, cols) { return { t: "frame", rows: rows, cols: cols }; };
  const cell = function (label, col) { return DATA[INDEX.indexOf(label)][COLUMNS.indexOf(col)]; };

  function pyStr(s) {
    if (s.includes("'") && !s.includes('"')) return '"' + s + '"';
    return "'" + s.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
  }
  function pyList(a) {
    return "[" + a.map(function (x) { return typeof x === "string" ? pyStr(x) : String(x); }).join(", ") + "]";
  }
  // A float64 value as pandas prints it: planes8's years are whole, so one decimal.
  const float64Text = function (v) { return v.toFixed(1); };
  // A planes8 cell as a table or a row Series shows it.
  const cellText = function (label, col) {
    const v = cell(label, col);
    return DTYPES[col] === "float64" ? float64Text(v) : String(v);
  };
  function show(v, dtype) {   // one value as pandas prints it in a Series
    if (typeof v === "boolean") return v ? "True" : "False";
    if (dtype === "float64") return float64Text(v);
    return String(v);
  }

  function colSeries(f, col) {
    return { t: "series", index: f.rows.slice(), values: f.rows.map(function (r) { return cell(r, col); }),
             name: col, dtype: DTYPES[col], rows: f.rows.slice(), cols: [col] };
  }
  function rowSeries(f, label, cols) {
    // A row Series takes one dtype for the columns picked: object if any is text
    // (each value shown as Python would), float64 if any is a float, else int64.
    const types = cols.map(function (c) { return DTYPES[c]; });
    const dtype = types.includes("str") ? "object" : types.includes("float64") ? "float64" : "int64";
    return { t: "series", index: cols.slice(),
             values: cols.map(function (c) { return dtype === "object" ? cellText(label, c) : cell(label, c); }),
             name: label, dtype: dtype, rows: [label], cols: cols.slice() };
  }
  function scalar(label, col) {
    const v = cell(label, col);
    const d = DTYPES[col];
    const text = d === "str" ? pyStr(v) : d === "float64" ? "np.float64(" + float64Text(v) + ")" : "np.int64(" + v + ")";
    return { t: "scalar", text: text, rows: [label], cols: [col] };
  }

  const isMask = function (v) { return v.t === "series" && v.dtype === "bool"; };
  function checkMask(f, m) {
    if (m.index.length !== f.rows.length || m.index.some(function (r, i) { return r !== f.rows[i]; })) unsupported();
  }

  // A list of labels looked up on one axis: pandas' two KeyError messages, for
  // none of them there and for some of them missing. dtype is the list's.
  function requireAll(keys, axisLabels, dtype, axisName) {
    const missing = keys.filter(function (k) { return !axisLabels.includes(k); });
    if (missing.length && missing.length === keys.length) {
      raisePandas("KeyError: " + pyStr("None of [Index(" + pyList(keys) + ", dtype='" + dtype + "')] are in the [" + axisName + "]"));
    }
    if (missing.length) raisePandas("KeyError: " + pyStr(pyList(missing) + " not in index"));
    return keys;
  }

  // Columns asked for by a list of names.
  function columnList(f, names) {
    if (names.some(function (n) { return typeof n !== "string"; })) unsupported();
    return requireAll(names, f.cols, "str", "columns");
  }

  // ---------- evaluator ----------
  function evalNode(n) {
    switch (n.k) {
      case "num": return { t: "int", v: n.v };
      case "str": return { t: "str", v: n.v };
      case "name": return n.v === "planes8" ? frame(INDEX.slice(), COLUMNS.slice()) : unsupported();
      case "list": return { t: "list", a: n.items.map(evalNode) };
      case "attr": {
        const obj = evalNode(n.obj);
        if (obj.t === "frame" && (n.name === "loc" || n.name === "iloc")) return { t: n.name, f: obj };
        return unsupported();
      }
      case "sub": return subscript(evalNode(n.obj), n.parts);
      case "cmp": return compare(evalNode(n.a), n.op, evalNode(n.b));
      case "bit": {
        const a = evalNode(n.a), b = evalNode(n.b);
        if (!isMask(a) || !isMask(b) || a.index.join() !== b.index.join()) unsupported();
        const vals = a.values.map(function (x, i) { return n.op === "&" ? x && b.values[i] : x || b.values[i]; });
        return { t: "series", index: a.index, values: vals, name: a.name === b.name ? a.name : null, dtype: "bool",
                 rows: a.rows, cols: a.cols.concat(b.cols.filter(function (c) { return !a.cols.includes(c); })) };
      }
      case "boolop": {
        const a = evalNode(n.a);
        if (a.t === "series") raisePandas("ValueError: The truth value of a Series is ambiguous. Use a.empty, a.item(), a.any() or a.all().");
        return unsupported();
      }
      default: return unsupported();
    }
  }

  // Each comparison a line makes, in order, so the page can mark the cells that
  // meet it: { column, text, rows } with rows the planes8 labels where it's True.
  // evaluate() resets it.
  let comparisonsMade = [];

  function compare(a, op, b) {
    if (a.t !== "series" || a.dtype === "bool" || a.cols.length !== 1 || a.rows.length !== a.index.length) unsupported();
    const numeric = a.dtype !== "str";
    if (numeric ? b.t !== "int" : b.t !== "str" || (op !== "==" && op !== "!=")) unsupported();
    const fn = { "==": function (x) { return x === b.v; }, "!=": function (x) { return x !== b.v; },
                 ">": function (x) { return x > b.v; }, ">=": function (x) { return x >= b.v; },
                 "<": function (x) { return x < b.v; }, "<=": function (x) { return x <= b.v; } }[op];
    const values = a.values.map(fn);
    comparisonsMade.push({ column: a.cols[0], text: "planes8[" + pyStr(a.cols[0]) + "] " + op + " " + (b.t === "str" ? pyStr(b.v) : String(b.v)),
                           rows: a.index.filter(function (r, i) { return values[i]; }) });
    return { t: "series", index: a.index, values: values, name: a.name, dtype: "bool", rows: a.rows, cols: a.cols };
  }

  function subscript(obj, parts) {
    if (obj.t === "frame") return frameGet(obj, parts);
    if (obj.t === "loc") return loc(obj.f, parts);
    if (obj.t === "iloc") return iloc(obj.f, parts);
    return unsupported();
  }

  // planes8[...]
  function frameGet(f, parts) {
    if (parts.length > 1) {   // planes8['a', 'b'] looks up one column named ('a', 'b')
      const keys = parts.map(evalNode);
      if (keys.some(function (k) { return k.t !== "str"; })) unsupported();
      return raisePandas("KeyError: (" + keys.map(function (k) { return pyStr(k.v); }).join(", ") + ")");
    }
    if (parts[0].k === "slice") unsupported();
    const key = evalNode(parts[0]);
    if (key.t === "str") {
      if (!f.cols.includes(key.v)) raisePandas("KeyError: " + pyStr(key.v));
      return colSeries(f, key.v);
    }
    if (key.t === "list") {
      return frame(f.rows, columnList(f, key.a.map(function (x) { return x.t === "str" ? x.v : 0; })));
    }
    if (isMask(key)) {
      checkMask(f, key);
      return frame(f.rows.filter(function (r, i) { return key.values[i]; }), f.cols);
    }
    return unsupported();
  }

  // Run the row part and the column part separately. When both would fail,
  // which error pandas reports isn't covered.
  function rowsAndColumns(rowFn, colFn) {
    let rows, cols, rErr = null, cErr = null;
    try { rows = rowFn(); } catch (e) { if (e instanceof PandasError) rErr = e; else throw e; }
    try { cols = colFn(); } catch (e) { if (e instanceof PandasError) cErr = e; else throw e; }
    if (rErr && cErr) unsupported();
    if (rErr) throw rErr;
    if (cErr) throw cErr;
    return [rows, cols];
  }

  function combine(f, rows, cols) {
    if (rows.single && cols.single) return scalar(rows.a[0], cols.a[0]);
    if (rows.single) return rowSeries(f, rows.a[0], cols.a);
    if (cols.single) {
      if (!rows.a.length) unsupported();   // an empty Series prints differently
      return colSeries(frame(rows.a, f.cols), cols.a[0]);
    }
    return frame(rows.a, cols.a);
  }
  const ALL = { k: "slice", start: null, stop: null };

  // A slice's start and stop, evaluated (null when left out). Each end must be
  // of type t ("int" or "str"); anything else isn't covered.
  function sliceEnds(node, t) {
    const ends = [node.start, node.stop].map(function (e) { return e ? evalNode(e) : null; });
    if (ends.some(function (e) { return e && e.t !== t; })) unsupported();
    return ends;
  }

  // .loc: labels. Slices include both ends.
  function loc(f, parts) {
    if (parts.length > 2) unsupported();
    const r = rowsAndColumns(function () { return locRows(f, parts[0]); },
                   function () { return locCols(f, parts[1] || ALL); });
    return combine(f, r[0], r[1]);
  }
  function locRows(f, node) {
    if (node.k === "slice") {
      for (let i = 1; i < f.rows.length; i++) if (f.rows[i] <= f.rows[i - 1]) unsupported();
      const [lo, hi] = sliceEnds(node, "int");
      return { a: f.rows.filter(function (r) { return (!lo || r >= lo.v) && (!hi || r <= hi.v); }) };
    }
    const key = evalNode(node);
    if (key.t === "int") {
      if (!f.rows.includes(key.v)) raisePandas("KeyError: " + key.v);
      return { a: [key.v], single: true };
    }
    if (key.t === "list") {
      if (!key.a.length || key.a.some(function (x) { return x.t !== "int"; })) unsupported();
      return { a: requireAll(key.a.map(function (x) { return x.v; }), f.rows, "int64", "index") };
    }
    if (isMask(key)) {
      checkMask(f, key);
      return { a: f.rows.filter(function (r, i) { return key.values[i]; }) };
    }
    return unsupported();
  }
  function locCols(f, node) {
    if (node.k === "slice") {
      const [lo, hi] = sliceEnds(node, "str");
      if ((lo && !f.cols.includes(lo.v)) || (hi && !f.cols.includes(hi.v))) unsupported();
      const i = lo ? f.cols.indexOf(lo.v) : 0, j = hi ? f.cols.indexOf(hi.v) : f.cols.length - 1;
      return { a: f.cols.slice(i, j + 1) };
    }
    const key = evalNode(node);
    if (key.t === "str") {
      if (!f.cols.includes(key.v)) raisePandas("KeyError: " + pyStr(key.v));
      return { a: [key.v], single: true };
    }
    if (key.t === "list") return { a: columnList(f, key.a.map(function (x) { return x.t === "str" ? x.v : 0; })) };
    return unsupported();
  }

  // .iloc: positions from 0. Slices leave out the end, as in Python.
  function iloc(f, parts) {
    if (parts.length > 2) unsupported();
    const rowSingle = parts[0].k === "num";
    const r = rowsAndColumns(function () { return positions(f.rows, parts[0], false, false); },
                   function () { return positions(f.cols, parts[1] || ALL, true, rowSingle); });
    return combine(f, r[0], r[1]);
  }
  // isCols: this is the column part. rowSingle: the row part is one position,
  // the only case whose out-of-bounds column message was recorded.
  function positions(axis, node, isCols, rowSingle) {
    const n = axis.length;
    if (node.k === "slice") {
      const [lo, hi] = sliceEnds(node, "int");
      const clip = function (x, d) { if (x === null) return d; const v = x.v < 0 ? x.v + n : x.v; return Math.min(Math.max(v, 0), n); };
      return { a: axis.slice(clip(lo, 0), clip(hi, n)) };
    }
    const key = evalNode(node);
    if (key.t === "int") {
      const i = key.v < 0 ? key.v + n : key.v;
      if (i < 0 || i >= n) {
        if (isCols) {
          if (!rowSingle) unsupported();
          raisePandas("IndexError: index " + key.v + " is out of bounds for axis 0 with size " + n);
        }
        raisePandas("IndexError: single positional indexer is out-of-bounds");
      }
      return { a: [axis[i]], single: true };
    }
    if (key.t === "list") {
      if (!key.a.length || key.a.some(function (x) { return x.t !== "int"; })) unsupported();
      const idx = key.a.map(function (x) { return x.v < 0 ? x.v + n : x.v; });
      if (idx.some(function (i) { return i < 0 || i >= n; })) raisePandas("IndexError: positional indexers are out-of-bounds");
      return { a: idx.map(function (i) { return axis[i]; }) };
    }
    if (key.t === "str" && isCols) {
      raisePandas("ValueError: Location based indexing can only have [integer, integer slice (START point is INCLUDED, END point is EXCLUDED), listlike of integers, boolean array] types");
    }
    return unsupported();
  }

  // ---------- output ----------
  function seriesText(s) {
    const labels = s.index.map(String);
    const vals = s.values.map(function (v) { return show(v, s.dtype); });
    const lw = Math.max.apply(null, labels.map(function (x) { return x.length; }));
    const vw = Math.max.apply(null, vals.map(function (x) { return x.length; }));
    const lines = labels.map(function (l, i) { return l.padEnd(lw) + "    " + vals[i].padStart(vw); });
    lines.push((s.name === null ? "" : "Name: " + s.name + ", ") + "dtype: " + s.dtype);
    return lines.join("\n");
  }

  // evaluate(line) -> { kind, text?, index?, columns?, values?, keep, conditions }
  //   kind: "frame", "series", "scalar", "error" or "unsupported".
  //   values: a frame's cells, row by row, as planes8 holds them.
  //   keep: the planes8 rows and columns the result came from, or null.
  //   conditions: each comparison in the line, { column, text, rows }, with
  //     rows the planes8 labels where it's True ([] unless kind is a result).
  function evaluate(line) {
    const r = evaluateValue(line);
    r.conditions = r.keep ? comparisonsMade : [];
    return r;
  }

  function evaluateValue(line) {
    let v;
    comparisonsMade = [];
    try {
      v = evalNode(parse(line.trim()));
    } catch (e) {
      if (e instanceof PandasError) return { kind: "error", text: e.text, keep: null };
      if (e instanceof Unsupported) return { kind: "unsupported", keep: null };
      throw e;
    }
    if (v.t === "frame") {
      const values = v.rows.map(function (r) { return v.cols.map(function (c) { return cell(r, c); }); });
      return { kind: "frame", index: v.rows, columns: v.cols, values: values, keep: { rows: v.rows, columns: v.cols } };
    }
    if (v.t === "series") return { kind: "series", text: seriesText(v), length: v.index.length, keep: { rows: v.rows, columns: v.cols } };
    if (v.t === "scalar") return { kind: "scalar", text: v.text, keep: { rows: v.rows, columns: v.cols } };
    return { kind: "unsupported", keep: null };
  }

  // The single-column filter builder's two lines, from its column, operator and
  // value. A text column's value is quoted; a number column's must be a whole
  // number, or there's no line to run (null).
  function buildFilter(column, op, raw) {
    const value = raw.trim();
    let rhs;
    if (DTYPES[column] === "str") rhs = pyStr(value);
    else if (/^-?\d+$/.test(value)) rhs = value;
    else return null;
    const mask = "planes8[" + pyStr(column) + "] " + op + " " + rhs;
    return { mask: mask, filter: "planes8[" + mask + "]" };
  }

  // ---------- assignment ----------
  // The line's one "=", outside quotes and not part of ==, !=, <= or >=:
  // [left, right], or null.
  function splitAssignment(line) {
    let quote = null, at = -1;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quote) { if (c === quote) quote = null; continue; }
      if (c === "'" || c === '"') { quote = c; continue; }
      if (c !== "=") continue;
      if (line[i + 1] === "=") { i++; continue; }
      if ("=!<>".includes(line[i - 1])) continue;
      if (at >= 0) return null;
      at = i;
    }
    return at < 0 ? null : [line.slice(0, at), line.slice(at + 1)];
  }
  const isPlanes8 = function (n) { return n.k === "name" && n.v === "planes8"; };
  const CAE = "ChainedAssignmentError: A value is being set on a copy of a DataFrame or Series through chained assignment.";

  // Which planes8 cells the left side points at, and whether it's chained:
  // { rows, cols, chained }. Throws Unsupported or PandasError.
  function assignTarget(lhs) {
    if (lhs.k !== "sub") unsupported();
    const obj = lhs.obj;
    if (obj.k === "attr" && isPlanes8(obj.obj) && (obj.name === "loc" || obj.name === "iloc")) {
      const f = frame(INDEX.slice(), COLUMNS.slice()), parts = lhs.parts;
      if (parts.length > 2) unsupported();
      const r = obj.name === "loc"
        ? rowsAndColumns(function () { return locRows(f, parts[0]); },
                         function () { return locCols(f, parts[1] || ALL); })
        : rowsAndColumns(function () { return positions(f.rows, parts[0], false, false); },
                         function () { return positions(f.cols, parts[1] || ALL, true, parts[0].k === "num"); });
      return { rows: r[0].a, cols: r[1].a, chained: false };
    }
    if (lhs.parts.length !== 1 || lhs.parts[0].k !== "str") unsupported();
    const col = lhs.parts[0].v;
    if (!COLUMNS.includes(col)) unsupported();   // pandas would add a column
    if (isPlanes8(obj)) return { rows: INDEX.slice(), cols: [col], chained: false };
    // Chained: planes8[condition]['col'] or planes8.loc[condition]['col'].
    // Other first steps (a slice, a label) can give a view, which isn't covered.
    if (obj.k !== "sub" || obj.parts.length !== 1 || obj.parts[0].k === "slice") unsupported();
    const base = obj.obj;
    if (!(isPlanes8(base) || (base.k === "attr" && base.name === "loc" && isPlanes8(base.obj)))) unsupported();
    const key = evalNode(obj.parts[0]);
    if (!isMask(key)) unsupported();
    return { rows: INDEX.filter(function (r, i) { return key.values[i]; }), cols: [col], chained: true };
  }

  // assign(line) -> { kind: "assign", warnings, after, target, changed, conditions }
  //   or { kind: "unsupported" }. Each line runs on a fresh planes8.
  //   warnings: what pandas warns, as "Category: first line".
  //   after: planes8's cells afterwards, row by row.
  //   target: the planes8 rows and columns the left side points at.
  //   changed: [label, column] for each cell whose value changed.
  function assign(line) {
    comparisonsMade = [];
    let t, value;
    try {
      const sides = splitAssignment(line.trim());
      if (!sides) unsupported();
      const rhs = parse(sides[1].trim());
      if (rhs.k !== "num" && rhs.k !== "str") unsupported();
      value = rhs.v;
      t = assignTarget(parse(sides[0].trim()));
    } catch (e) {
      // An error while finding the cells means pandas would add a row or column
      // (or fail some other way): either way, not covered.
      if (e instanceof Unsupported || e instanceof PandasError) return { kind: "unsupported" };
      throw e;
    }
    const fits = t.cols.every(function (c) { return DTYPES[c] === "str" ? typeof value === "string" : typeof value === "number"; });
    if (!fits) return { kind: "unsupported" };   // pandas would change the column's dtype
    const after = DATA.map(function (row) { return row.slice(); });
    const changed = [];
    if (!t.chained) {
      t.rows.forEach(function (r) {
        t.cols.forEach(function (c) {
          const i = INDEX.indexOf(r), j = COLUMNS.indexOf(c);
          if (after[i][j] !== value) changed.push([r, c]);
          after[i][j] = value;
        });
      });
    }
    // Under Copy-on-Write a chained assignment never reaches planes8, and pandas
    // warns every time, whichever rows the filter kept.
    return { kind: "assign", warnings: t.chained ? [CAE] : [], after: after, chained: t.chained,
             target: { rows: t.rows, columns: t.cols }, changed: changed, conditions: comparisonsMade };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { evaluate: evaluate, assign: assign, PRESETS: PRESETS, PRESET_SETS: PRESET_SETS,
                       INDEX: INDEX, buildFilter: buildFilter };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // A table of planes8 cells. keep lights up the cells a result kept and dims
  // the rest; conditions marks each cell a comparison tested with a check if it
  // meets the comparison and a cross if it doesn't.
  function tableFor(rows, cols, keep, conditions) {
    const tested = {};
    (conditions || []).forEach(function (c) { (tested[c.column] = tested[c.column] || []).push(c); });
    const t = el("table", "se-table");
    const head = el("tr");
    head.appendChild(el("th", "se-idx", ""));
    cols.forEach(function (c) {
      const th = el("th", null, c);
      if (keep && keep.columns.includes(c)) th.classList.add("se-keep-col");
      head.appendChild(th);
    });
    t.appendChild(el("thead")).appendChild(head);
    const body = t.appendChild(el("tbody"));
    rows.forEach(function (r) {
      const tr = body.appendChild(el("tr"));
      tr.appendChild(el("th", "se-idx", String(r)));
      cols.forEach(function (c) {
        const td = el("td", typeof cell(r, c) === "number" ? "se-num" : null, cellText(r, c));
        if (keep) td.classList.add(keep.rows.includes(r) && keep.columns.includes(c) ? "se-keep" : "se-drop");
        (tested[c] || []).forEach(function (cond) {
          const pass = cond.rows.includes(r);
          td.classList.add("se-tested");
          const mark = td.appendChild(el("span", pass ? "se-pass" : "se-fail", pass ? " \u2713" : " \u2717"));
          mark.title = cond.text + (pass ? " is True" : " is False");
        });
        tr.appendChild(td);
      });
    });
    return t;
  }
  const plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  // What a notebook shows for one line, appended to box.
  function showResult(box, line, r) {
    const head = box.appendChild(el("div", "se-in"));
    head.appendChild(el("span", "se-label", "In:"));
    head.appendChild(el("code", null, line));
    if (r.kind === "frame") {
      box.appendChild(el("div", "se-type", "DataFrame: " + plural(r.index.length, "row", "rows") + " \u00d7 " + plural(r.columns.length, "column", "columns")));
      const wrap = box.appendChild(el("div", "se-scroll"));
      wrap.appendChild(tableFor(r.index, r.columns, null));
    } else if (r.kind === "series") {
      box.appendChild(el("div", "se-type", "Series: " + plural(r.length, "value", "values")));
      box.appendChild(el("pre", "se-text", r.text));
    } else if (r.kind === "scalar") {
      box.appendChild(el("div", "se-type", "A single value"));
      box.appendChild(el("pre", "se-text", r.text));
    } else if (r.kind === "error") {
      box.appendChild(el("pre", "se-text se-err", r.text));
    } else {
      box.appendChild(el("p", "se-note", "This explorer only runs the subsetting in this lesson. Try that line in the companion notebook."));
    }
  }

  // The single-column filter: pick a column, a comparison and a value. Shows that
  // column with each value marked, then the mask and the filter it makes.
  function mountSingle(root) {
    root.innerHTML = "";
    root.appendChild(el("div", "se-label", "Filter planes8 on one column"));
    const form = root.appendChild(el("form", "se-form se-builder"));
    form.appendChild(el("code", "se-fixed", "planes8[planes8["));
    const colSel = form.appendChild(el("select", "se-input se-select"));
    ["year", "engines", "seats", "manufacturer"].forEach(function (c) {
      const o = colSel.appendChild(el("option", null, "'" + c + "'")); o.value = c;
    });
    form.appendChild(el("code", "se-fixed", "]"));
    const opSel = form.appendChild(el("select", "se-input se-select"));
    ["==", "!=", ">", ">=", "<", "<="].forEach(function (op) { opSel.appendChild(el("option", null, op)).value = op; });
    const val = form.appendChild(el("input", "se-input se-value"));
    val.type = "text"; val.spellcheck = false; val.autocomplete = "off";
    val.setAttribute("aria-label", "The value to compare with");
    form.appendChild(el("code", "se-fixed", "]"));
    const run = form.appendChild(el("button", "se-run", "Run"));
    run.type = "submit";
    const hint = root.appendChild(el("p", "se-note se-hint"));
    const body = root.appendChild(el("div", "se-single"));
    const colBox = body.appendChild(el("div", "se-scroll se-colbox"));
    const out = body.appendChild(el("div", "se-out se-single-out"));
    const defaults = { year: "2000", engines: "2", seats: "100", manufacturer: "BOEING" };

    function render() {
      const column = colSel.value;
      const text = DTYPES[column] === "str";
      hint.textContent = text
        ? "Text matches exactly, capitals and spaces included, and only == and != work on it here."
        : "Numbers: type a whole number.";
      colBox.innerHTML = ""; out.innerHTML = "";
      const lines = buildFilter(column, opSel.value, val.value);
      if (!lines) {
        colBox.appendChild(tableFor(INDEX, [column], null));
        out.appendChild(el("p", "se-note", "Type a whole number to compare with."));
        return;
      }
      const mask = evaluate(lines.mask);
      const filtered = evaluate(lines.filter);
      colBox.appendChild(el("div", "se-type", "planes8['" + column + "']"));
      colBox.appendChild(tableFor(INDEX, [column], mask.kind === "series" ? { rows: mask.conditions.length ? mask.conditions[0].rows : [], columns: [column] } : null, mask.conditions));
      showResult(out, lines.mask, mask);
      if (mask.kind === "series") showResult(out, lines.filter, filtered);
    }
    colSel.addEventListener("change", function () { val.value = defaults[colSel.value]; if (DTYPES[colSel.value] === "str" && "<>".includes(opSel.value[0])) opSel.value = "=="; render(); });
    opSel.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    colSel.value = "seats"; opSel.value = ">"; val.value = defaults.seats;
    render();
  }

  // planes8 after an assignment: the cells that changed are marked green.
  function tableAfter(after, changed) {
    const t = el("table", "se-table");
    const head = el("tr");
    head.appendChild(el("th", "se-idx", ""));
    COLUMNS.forEach(function (c) { head.appendChild(el("th", null, c)); });
    t.appendChild(el("thead")).appendChild(head);
    const body = t.appendChild(el("tbody"));
    INDEX.forEach(function (r, i) {
      const tr = body.appendChild(el("tr"));
      tr.appendChild(el("th", "se-idx", String(r)));
      COLUMNS.forEach(function (c, j) {
        const v = after[i][j];
        const td = el("td", typeof v === "number" ? "se-num" : null, DTYPES[c] === "float64" ? float64Text(v) : String(v));
        if (changed.some(function (x) { return x[0] === r && x[1] === c; })) td.classList.add("se-changed");
        tr.appendChild(td);
      });
    });
    return t;
  }

  // Assignment: each line runs on a fresh planes8. Shows planes8 with the cells
  // the line points at, the line and any warning, then planes8 afterwards.
  function mountAssign(root) {
    root.innerHTML = "";
    root.appendChild(el("div", "se-label", "planes8 before: the cells the line points at light up"));
    const source = root.appendChild(el("div", "se-scroll"));
    const legend = root.appendChild(el("p", "se-legend"));
    const buttons = root.appendChild(el("div", "se-buttons"));
    buttons.appendChild(el("span", "se-label", "Try:"));
    const form = root.appendChild(el("form", "se-form"));
    const input = el("input", "se-input");
    input.type = "text"; input.spellcheck = false; input.autocomplete = "off";
    input.setAttribute("aria-label", "An assignment to run on planes8");
    form.appendChild(input);
    const run = form.appendChild(el("button", "se-run", "Run"));
    run.type = "submit";
    const out = root.appendChild(el("div", "se-out"));
    out.setAttribute("aria-live", "polite");

    function render(line) {
      const r = line ? assign(line) : { kind: "none" };
      source.innerHTML = ""; out.innerHTML = "";
      const ok = r.kind === "assign";
      source.appendChild(tableFor(INDEX, COLUMNS, ok ? r.target : null, ok ? r.conditions : []));
      legend.textContent = ok && r.conditions.length ? "\u2713 meets the condition, \u2717 doesn't." : "";
      if (r.kind === "none") {
        out.appendChild(el("p", "se-note", "Pick a line above or type your own, then press Run. Each one starts from a fresh planes8. Predict whether planes8 changes first."));
        return;
      }
      const head = out.appendChild(el("div", "se-in"));
      head.appendChild(el("span", "se-label", "In:"));
      head.appendChild(el("code", null, line));
      if (!ok) {
        out.appendChild(el("p", "se-note", "This explorer only runs assignments to cells planes8 already has, with a whole number for a number column or text in quotes for a text column. Try that line in the companion notebook."));
        return;
      }
      if (r.warnings.length) {
        out.appendChild(el("pre", "se-text se-warn",
          CAE + "\nSuch chained assignment never works to update the original DataFrame or Series, because the intermediate object on which we are setting values always behaves as a copy (due to Copy-on-Write).\n\nTry using '.loc[row_indexer, col_indexer] = value' instead, to perform the assignment in a single step."));
      }
      const n = r.changed.length;
      let note = n ? plural(n, "cell", "cells") + " changed in planes8." : "Nothing in planes8 changed.";
      if (r.chained) note += " The filter made a new DataFrame, the line changed that one, and it was thrown away.";
      else if (!r.target.rows.length) note += " The condition matched no rows.";
      else if (!n) note += " Those cells already held that value.";
      out.appendChild(el("div", "se-type", "planes8 afterwards. " + note));
      out.appendChild(el("div", "se-scroll")).appendChild(tableAfter(r.after, r.changed));
    }

    PRESET_SETS.assign.forEach(function (p) {
      const b = buttons.appendChild(el("button", "se-try", p));
      b.type = "button";
      b.addEventListener("click", function () { input.value = p; render(p); });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); render(input.value.trim()); });
    render("");
  }

  function mount(root) {
    if (root.dataset.set === "single") return mountSingle(root);
    if (root.dataset.set === "assign") return mountAssign(root);
    const presets = PRESET_SETS[root.dataset.set] || PRESETS;
    root.innerHTML = "";
    root.appendChild(el("div", "se-label", "planes8: rows 2931 to 2938 of planes, five of its columns"));
    const source = root.appendChild(el("div", "se-scroll"));
    const legend = root.appendChild(el("p", "se-legend"));
    const buttons = root.appendChild(el("div", "se-buttons"));
    buttons.appendChild(el("span", "se-label", "Try:"));
    const form = root.appendChild(el("form", "se-form"));
    const input = el("input", "se-input");
    input.type = "text"; input.spellcheck = false; input.autocomplete = "off";
    input.setAttribute("aria-label", "A line of pandas to run on planes8");
    form.appendChild(input);
    const run = form.appendChild(el("button", "se-run", "Run"));
    run.type = "submit";
    const out = root.appendChild(el("div", "se-out"));
    out.setAttribute("aria-live", "polite");

    function render(line) {
      const r = line ? evaluate(line) : { kind: "none", keep: null };
      source.innerHTML = "";
      source.appendChild(tableFor(INDEX, COLUMNS, r.keep, r.conditions));
      legend.textContent = r.conditions && r.conditions.length
        ? "\u2713 meets the condition, \u2717 doesn't. " + (r.kind === "frame" ? "The rows kept are lit up." : "")
        : "";
      out.innerHTML = "";
      if (r.kind === "none") {
        out.appendChild(el("p", "se-note", "Pick a line above or type your own, then press Run. Predict which cells it keeps first."));
        return;
      }
      showResult(out, line, r);
    }

    presets.forEach(function (p) {
      const b = buttons.appendChild(el("button", "se-try", p));
      b.type = "button";
      b.addEventListener("click", function () { input.value = p; render(p); });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); render(input.value.trim()); });
    render("");
  }

  function start() { document.querySelectorAll(".subset-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
