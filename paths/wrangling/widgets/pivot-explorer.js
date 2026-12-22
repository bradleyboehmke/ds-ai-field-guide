// Pivot explorer, for the Reshaping Data lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="pivot-explorer" data-mode="pivot"></div>   long to wide: .pivot() and pivot_table()
//   <div class="pivot-explorer" data-mode="melt"></div>    wide to long: .melt(), with and without reset_index()
// Optional: data-call="sum" (pivot mode) opens on a call instead of an empty grid.
//
// pivot mode shows items, eight items bought in two departments over two
// months, or totals, the same rows summed to one per department and month.
// Each sales value is a tile. Pick a call and the tiles fly to their
// (department, month) cell. .pivot() on items stacks more than one tile in a
// cell, so those cells flash red and pandas' real ValueError shows; each
// aggfunc collapses every stack to one number. Below the grid, the check:
// do the cells add up to the data?
//
// melt mode shows the lesson's small table as a grid, wide, with department
// as the index. Tick reset_index() and id_vars, and each cell's tile flies to
// its row of the long table. Without reset_index(), melt() never sees the
// index, so the departments are gone (or, with id_vars, it can't find them).
//
// It isn't pandas. It reshapes only these tables, with the calls on its
// controls. codeFor() and run() are exported and tested against real pandas
// in tests/widgets/pivot-explorer.test.js.
(function () {
  const ITEMS = {
    index: [0, 1, 2, 3, 4, 5, 6, 7],
    columns: ["department", "month", "sales_value"], dtypes: ["object", "int64", "float64"],
    values: [["PRODUCE", 1, 1.27], ["MEAT", 1, 5.99], ["PRODUCE", 1, 0.97], ["PRODUCE", 2, 2.5],
             ["MEAT", 1, 8.49], ["PRODUCE", 1, 0.19], ["MEAT", 2, 6.79], ["PRODUCE", 2, 0.9]],
  };
  // The lesson's small table: two departments, three months of real totals.
  const SMALL = [["PRODUCE", 1, 26639], ["PRODUCE", 2, 23452], ["PRODUCE", 3, 26344],
                 ["MEAT", 1, 25136], ["MEAT", 2, 23746], ["MEAT", 3, 24947]];

  // pandas' grouped sum and mean add with Kahan compensation; so does this,
  // so the grid's cells match pandas to the last bit. (The check's totals are
  // plain sums, shown rounded to 2 decimals as the lesson prints them.)
  function kahan(vals) {
    let sum = 0, comp = 0;
    vals.forEach(function (v) { const y = v - comp; const t = sum + y; comp = t - sum - y; sum = t; });
    return sum;
  }
  const byKey = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };

  // The rows that share each (department, month) cell, departments and months sorted as pandas sorts them.
  function cellsOf(T) {
    const depts = Array.from(new Set(T.values.map(function (r) { return r[0]; }))).sort(byKey);
    const months = Array.from(new Set(T.values.map(function (r) { return r[1]; }))).sort(function (a, b) { return a - b; });
    const cells = depts.map(function (d) {
      return months.map(function (m) {
        return T.index.filter(function (i) { return T.values[i][0] === d && T.values[i][1] === m; });
      });
    });
    return { depts: depts, months: months, cells: cells };
  }

  const itemCells = cellsOf(ITEMS);
  const TOTALS = { columns: ITEMS.columns, dtypes: ITEMS.dtypes, index: [], values: [] };
  itemCells.depts.forEach(function (d, di) {
    itemCells.months.forEach(function (m, mi) {
      TOTALS.index.push(TOTALS.values.length);
      TOTALS.values.push([d, m, kahan(itemCells.cells[di][mi].map(function (i) { return ITEMS.values[i][2]; }))]);
    });
  });
  const WIDE = { index: ["MEAT", "PRODUCE"], columns: [1, 2, 3], dtypes: ["int64", "int64", "int64"] };
  WIDE.values = WIDE.index.map(function (d) {
    return WIDE.columns.map(function (m) { return SMALL.find(function (r) { return r[0] === d && r[1] === m; })[2]; });
  });
  const TABLES = { items: ITEMS, totals: TOTALS, wide: WIDE };

  // A float64 column as a notebook prints it: six decimals, then trailing
  // zeros trimmed from every value alike, keeping at least one decimal.
  function floatColumn(values) {
    let s = values.map(function (v) { return v === null ? null : v.toFixed(6); });
    const nums = function () { return s.filter(function (x) { return x !== null; }); };
    while (nums().length && nums().every(function (x) { return x.endsWith("0") && !x.endsWith(".0"); })) {
      s = s.map(function (x) { return x === null ? null : x.slice(0, -1); });
    }
    return s.map(function (x) { return x === null ? "NaN" : x; });
  }
  // Each cell as the notebook prints it, column by column.
  function shownFor(values, dtypes) {
    const cols = dtypes.map(function (dt, j) {
      const col = values.map(function (r) { return r[j]; });
      return dt === "float64" ? floatColumn(col) : col.map(String);
    });
    return values.map(function (_, i) { return cols.map(function (c) { return c[i]; }); });
  }
  // str(round(x, 2)), as Python prints it.
  function round2(x) {
    const r = Number(x.toFixed(2));
    return Number.isInteger(r) ? r.toFixed(1) : String(r);
  }

  const CALLS = ["pivot", "sum", "mean", "size", "default"];
  const PIVOT_ARGS = "index='department', columns='month', values='sales_value'";
  const MELT_ARGS = "var_name='month', value_name='sales'";
  const MELT_ERROR = "KeyError: \"The following id_vars or value_vars are not present in the DataFrame: ['department']\"";

  // The line of pandas the settings write.
  // pivot opts: { table ("items" | "totals"), call (one of CALLS) }
  // melt opts:  { reset, idVars }
  function codeFor(mode, opts) {
    if (mode === "melt") {
      return "wide" + (opts.reset ? ".reset_index()" : "") + ".melt("
        + (opts.idVars ? "id_vars='department', " : "") + MELT_ARGS + ")";
    }
    if (opts.call === "pivot") return opts.table + ".pivot(" + PIVOT_ARGS + ")";
    if (opts.call === "default") return opts.table + ".pivot_table(" + PIVOT_ARGS + ")";
    return opts.table + ".pivot_table(" + PIVOT_ARGS + ", aggfunc='" + opts.call + "')";
  }

  function runPivot(opts) {
    const T = TABLES[opts.table];
    const c = cellsOf(T);
    const collisions = c.cells.map(function (row) { return row.map(function (rows) { return rows.length > 1; }); });
    const base = { cells: c.cells, collisions: collisions, depts: c.depts, months: c.months };
    if (opts.call === "pivot" && collisions.some(function (row) { return row.includes(true); })) {
      return Object.assign(base, { kind: "error", error: "ValueError: Index contains duplicate entries, cannot reshape" });
    }
    const agg = function (rows) {
      const vals = rows.map(function (i) { return T.values[i][2]; });
      if (opts.call === "size") return vals.length;
      if (opts.call === "pivot") return vals[0];
      if (opts.call === "sum") return kahan(vals);
      return kahan(vals) / vals.length;   // mean, and pivot_table's default
    };
    const values = c.cells.map(function (row) { return row.map(agg); });
    const dtypes = c.months.map(function () { return opts.call === "size" ? "int64" : "float64"; });
    let grid = 0;
    values.forEach(function (row) { row.forEach(function (v) { grid += v; }); });
    let data = 0;
    T.values.forEach(function (r) { data += r[2]; });
    const check = opts.call === "size"
      ? { grid: String(grid), data: String(T.values.length) }
      : { grid: round2(grid), data: round2(data) };
    return Object.assign(base, {
      kind: "frame", index: c.depts, indexName: "department", columns: c.months, columnsName: "month",
      dtypes: dtypes, values: values, shown: shownFor(values, dtypes),
      check: check, checkPasses: check.grid === check.data,
    });
  }

  function runMelt(opts) {
    if (opts.idVars && !opts.reset) return { kind: "error", error: MELT_ERROR };
    // The columns melt() sees: reset_index() turns the department index into one.
    const melted = (opts.reset && !opts.idVars ? ["department"] : []).concat(WIDE.columns);
    const values = [], sources = [];
    melted.forEach(function (m) {
      WIDE.index.forEach(function (d, i) {
        const v = m === "department" ? d : WIDE.values[i][WIDE.columns.indexOf(m)];
        values.push((opts.idVars ? [d] : []).concat([m, v]));
        sources.push(m === "department" ? "index|" + d : d + "|" + m);
      });
    });
    // After reset_index() the column names mix 'department' with the months,
    // so the month column is object; so is sales if the names were melted too.
    const dtypes = (opts.idVars ? ["object"] : []).concat([
      opts.reset ? "object" : "int64", melted.includes("department") ? "object" : "int64"]);
    return {
      kind: "frame", index: values.map(function (_, i) { return i; }), indexName: null,
      columns: (opts.idVars ? ["department"] : []).concat(["month", "sales"]), columnsName: null,
      dtypes: dtypes, values: values, shown: shownFor(values, dtypes), sources: sources,
    };
  }

  function run(mode, opts) { return mode === "melt" ? runMelt(opts) : runPivot(opts); }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { codeFor: codeFor, run: run, TABLES: TABLES };
    return;
  }

  // ---------- page ----------
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";   // the Explainers' cubic ease-in-out
  const FLY_MS = 700, STAGGER_MS = 45;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const deptClass = function (d) { return d === "PRODUCE" ? "pe-produce" : "pe-meat"; };

  // Tiles fly from where they were on screen (or, new, from their source in
  // the input table) to where the new render put them. A tile already in
  // place doesn't move; one caught mid-flight carries on from where it is.
  function snapshot(root) {
    const at = new Map();
    root.querySelectorAll("[data-fly]").forEach(function (t) { at.set(t.dataset.fly, t.getBoundingClientRect()); });
    return at;
  }
  function fly(root, before) {
    let longest = 0;
    if (reduced()) return longest;
    let n = 0;
    root.querySelectorAll("[data-fly]").forEach(function (t) {
      const src = before.get(t.dataset.fly) || (function () {
        const s = root.querySelector('[data-src="' + t.dataset.from + '"]');
        return s ? s.getBoundingClientRect() : null;
      })();
      if (!src) return;
      const dest = t.getBoundingClientRect();
      const dx = src.left - dest.left, dy = src.top - dest.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const delay = Math.min(n++, 8) * STAGGER_MS;
      t.animate([{ transform: "translate(" + dx + "px, " + dy + "px)" }, { transform: "none" }],
        { duration: FLY_MS, delay: delay, easing: EASE, fill: "backwards" });
      longest = Math.max(longest, FLY_MS + delay);
    });
    return longest;
  }

  function choiceRow(parent, label, choices, current, onPick) {
    const row = parent.appendChild(el("div", "pe-group"));
    row.appendChild(el("span", "pe-label", label));
    choices.forEach(function (c) {
      const b = row.appendChild(el("button", "pe-choice", c[1]));
      b.type = "button";
      b.setAttribute("aria-pressed", String(current() === c[0]));
      b.addEventListener("click", function () { onPick(c[0]); });
      b.dataset.value = c[0];
    });
    return function () {
      row.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(current() === b.dataset.value)); });
    };
  }
  function checkRow(parent, label, get, set) {
    const lab = parent.appendChild(el("label", "pe-check"));
    const box = lab.appendChild(el("input"));
    box.type = "checkbox";
    box.checked = get();
    box.addEventListener("change", function () { set(box.checked); });
    lab.appendChild(el("code", null, label));
  }
  function inLine(code, label) {
    const line = el("div", "pe-in");
    line.appendChild(el("span", "pe-label", label || "In"));
    line.appendChild(el("code", null, code));
    return line;
  }
  // A table with pandas' header: the column index's name in the corner, and
  // the row index's name on a line of its own.
  function frameTable(f, cellFor, rowClass, tag) {
    const t = el("table", "pe-table");
    const head = t.appendChild(el("thead"));
    const top = head.appendChild(el("tr"));
    top.appendChild(el("th", "pe-corner", f.columnsName || ""));
    f.columns.forEach(function (c, j) { top.appendChild(el("th", f.dtypes[j] === "object" ? "" : "pe-num", String(c))); });
    if (tag) top.appendChild(el("th"));
    if (f.indexName) {
      const second = head.appendChild(el("tr"));
      second.appendChild(el("th", "pe-corner", f.indexName));
      f.columns.forEach(function () { second.appendChild(el("th")); });
    }
    const body = t.appendChild(el("tbody"));
    f.index.forEach(function (label, i) {
      const tr = body.appendChild(el("tr", rowClass ? rowClass(i) : ""));
      const th = tr.appendChild(el("th", "pe-idx", String(label)));
      if (f.indexName === "department") th.dataset.src = "index|" + label;
      f.columns.forEach(function (_, j) {
        const td = tr.appendChild(el("td", f.dtypes[j] === "object" ? "" : "pe-num"));
        cellFor(td, i, j);
      });
      if (tag) tr.appendChild(el("td", "pe-flag", tag(i)));
    });
    const wrap = el("div", "pe-scroll");
    wrap.appendChild(t);
    return wrap;
  }
  // A tile is a source (src: where tiles fly from) or a destination (key:
  // which tile it is, from: the source it flies from the first time).
  function tile(text, cls, src, key, from) {
    const s = el("span", "pe-tile " + (cls || ""), text);
    if (src) s.dataset.src = src;
    if (key) { s.dataset.fly = key; s.dataset.from = from; }
    return s;
  }

  // ---------- pivot mode ----------
  const CALL_LABELS = [["pivot", ".pivot()"], ["sum", "aggfunc='sum'"], ["mean", "aggfunc='mean'"],
                       ["size", "aggfunc='size'"], ["default", "leave out aggfunc"]];

  const SILENT_MEAN = "No aggfunc, so pandas takes the mean, with no warning. ";
  function pivotNote(opts, r) {
    const T = TABLES[opts.table];
    const shownVals = shownFor(T.values, T.dtypes).map(function (row) { return row[2]; });
    if (!opts.call) return "Pick a call. Each row of " + opts.table + " goes to the cell for its department and month.";
    if (r.kind === "error") {
      const stacks = [];
      r.cells.forEach(function (row, di) { row.forEach(function (rows, mi) {
        if (rows.length > 1) stacks.push("(" + r.depts[di] + ", " + r.months[mi] + ") gets " + rows.length);
      }); });
      const list = stacks.length > 1 ? stacks.slice(0, -1).join(", ") + " and " + stacks[stacks.length - 1] : stacks[0];
      return "More than one row is aimed at a cell: " + list + ". .pivot() only moves values, so it stops rather than pick one.";
    }
    // The cell with the most rows shows the sum.
    let best = [0, 0];
    r.cells.forEach(function (row, di) { row.forEach(function (rows, mi) {
      if (rows.length > r.cells[best[0]][best[1]].length) best = [di, mi];
    }); });
    const rows = r.cells[best[0]][best[1]];
    const name = r.depts[best[0]] + ", " + r.months[best[1]];
    const out = r.shown[best[0]][best[1]];
    const terms = rows.map(function (i) { return shownVals[i]; }).join(" + ");
    if (opts.call === "pivot") return "One row per cell, so .pivot() moves each value into place.";
    if (rows.length === 1 && opts.call !== "size") {
      return (opts.call === "default" ? SILENT_MEAN : "")
        + "One row per cell, so the " + (opts.call === "sum" ? "sum" : "mean") + " of each cell is its one value, as with .pivot().";
    }
    if (opts.call === "size") return "Each cell counts its rows: " + name + " has " + out + ".";
    if (opts.call === "sum") return "Each cell adds its rows: " + name + " is " + terms + " = " + out + ".";
    const mean = "Each cell averages its rows: " + name + " is " + (rows.length > 1 ? "(" + terms + ") / " + rows.length : terms) + " = " + out + ".";
    return opts.call === "default" ? SILENT_MEAN + mean : mean;
  }
  function checkText(opts, r) {
    if (r.kind !== "frame") return null;
    if (opts.call === "size") {
      return "Check: the cells add up to " + r.check.grid + ", and " + opts.table + " has " + r.check.data + " rows.";
    }
    const col = opts.table + "['sales_value']";
    if (r.checkPasses) return "Check: the cells add up to " + r.check.grid + ", and " + col + " adds up to " + r.check.data + ".";
    return "Check: the cells add up to " + r.check.grid + ", but " + col + " adds up to " + r.check.data
      + ". Averages don't add up to a total.";
  }

  function mountPivot(root) {
    const opts = { table: "items", call: CALLS.includes(root.dataset.call) ? root.dataset.call : null };
    let collapsed = false;
    const controls = root.appendChild(el("div", "pe-controls"));
    const refresh = [
      choiceRow(controls, "Table:", [["items", "items"], ["totals", "totals"]], function () { return opts.table; },
        function (v) { opts.table = v; render(true); }),
      choiceRow(controls, "Call:", CALL_LABELS, function () { return opts.call; },
        function (v) { opts.call = v; render(true); }),
    ];
    const input = root.appendChild(el("div", "pe-input"));
    const out = root.appendChild(el("div", "pe-out"));
    const note = root.appendChild(el("p", "pe-note"));
    note.setAttribute("aria-live", "polite");
    const checkLine = root.appendChild(el("p", "pe-check-line"));
    checkLine.setAttribute("aria-live", "polite");

    function render(animate) {
      refresh.forEach(function (f) { f(); });
      const before = animate ? snapshot(root) : new Map();
      const T = TABLES[opts.table];
      const r = opts.call ? runPivot(opts) : null;
      // A row shares a cell when .pivot() fails and its cell is one that collides.
      const clashRow = function (i) {
        if (!r || r.kind !== "error") return false;
        return r.cells.some(function (row, di) {
          return row.some(function (rows, mi) { return r.collisions[di][mi] && rows.includes(i); });
        });
      };
      const tiles = shownFor(T.values, T.dtypes).map(function (row) { return row[2]; });

      input.replaceChildren(el("div", "pe-label", opts.table));
      const f = { index: T.index, columns: T.columns, dtypes: T.dtypes, columnsName: null, indexName: null };
      input.appendChild(frameTable(f, function (td, i, j) {
        if (j < 2) { td.textContent = String(T.values[i][j]); return; }
        td.appendChild(tile(tiles[i], deptClass(T.values[i][0]), opts.table + ":" + i));
      }, function (i) { return deptClass(T.values[i][0]); },
      function (i) { return clashRow(i) ? "shares a cell" : ""; }));

      out.replaceChildren(inLine(opts.call ? codeFor("pivot", opts) : "# pick a call above"));
      let nowCollapsed = false;
      if (r) {
        // The grid the rows are aimed at, each cell holding its stack of tiles
        // and, when pandas returns a grid, the number it prints there.
        const grid = { index: r.depts, indexName: "department", columns: r.months, columnsName: "month",
                       dtypes: r.months.map(function () { return "float64"; }) };
        const agg = r.kind === "frame" && opts.call !== "pivot";
        nowCollapsed = agg;
        const stage = frameTable(grid, function (td, di, mi) {
          td.className = "pe-cell" + (r.collisions[di][mi] && r.kind === "error" ? " pe-clash" : "");
          const stack = td.appendChild(el("span", "pe-stack"));
          r.cells[di][mi].forEach(function (i) {
            stack.appendChild(tile(tiles[i], deptClass(r.depts[di]), null, opts.table + ":" + i, opts.table + ":" + i));
          });
          if (agg) td.appendChild(el("span", "pe-result", r.shown[di][mi]));
        });
        stage.classList.add("pe-stage");
        if (agg) stage.classList.add("pe-agg");
        out.appendChild(el("div", "pe-label", r.kind === "error" ? "Where each row is headed" : "Out"));
        out.appendChild(stage);
        if (r.kind === "error") out.appendChild(el("pre", "pe-error", r.error));
      }
      note.textContent = pivotNote(opts, r || {});
      const check = r && checkText(opts, r);
      checkLine.textContent = check || "";
      checkLine.className = "pe-check-line" + (check ? (r.checkPasses ? " pe-pass" : " pe-fail") : "");

      // Tiles land, then stacks collapse (or clash). Settle at once when nothing flies.
      const stage = out.querySelector(".pe-stage");
      const wait = animate ? fly(root, before) : 0;
      const settle = function () { if (stage) stage.classList.add("pe-settled"); };
      if (!stage) { /* nothing to settle */ }
      else if (reduced() || (!wait && collapsed === nowCollapsed)) settle();
      else if (wait) setTimeout(settle, wait);
      else requestAnimationFrame(function () { requestAnimationFrame(settle); });
      collapsed = nowCollapsed;
    }
    render(false);
  }

  // ---------- melt mode ----------
  function meltNote(opts, r) {
    if (r.kind === "error") return "id_vars names columns, and department is the index here, not a column. reset_index() would make it one.";
    const n = r.index.length;
    if (!opts.reset) return n + " rows, one per cell, but melt() ignores the index, so nothing says whose sales they are. No error says so either.";
    if (!opts.idVars) return n + " rows: with no id_vars, department is melted like a month, so its names land in the sales column.";
    return n + " rows, one per cell: 2 departments times 3 months, each keeping its department.";
  }

  function mountMelt(root) {
    const opts = { reset: true, idVars: true };   // opens on the line that works
    const controls = root.appendChild(el("div", "pe-controls"));
    const flags = controls.appendChild(el("div", "pe-group"));
    checkRow(flags, ".reset_index()", function () { return opts.reset; }, function (v) { opts.reset = v; render(true); });
    checkRow(flags, "id_vars='department'", function () { return opts.idVars; }, function (v) { opts.idVars = v; render(true); });
    const input = root.appendChild(el("div", "pe-input"));
    const out = root.appendChild(el("div", "pe-out"));
    const note = root.appendChild(el("p", "pe-note"));
    note.setAttribute("aria-live", "polite");

    function render(animate) {
      const before = animate ? snapshot(root) : new Map();
      const r = runMelt(opts);
      input.replaceChildren(inLine("wide = small.pivot(index='department', columns='month', values='sales')", "Setup"));
      // The table melt() sees: wide, or wide.reset_index() with department as a column.
      const deptCls = r.kind === "error" ? "pe-dept-missing" : !opts.reset ? "pe-dept-dropped" : opts.idVars ? "pe-dept-kept" : "pe-dept-melted";
      const deptTag = { "pe-dept-missing": "the index, not a column", "pe-dept-dropped": "the index: melt() ignores it",
                        "pe-dept-kept": "id_vars: kept on every row", "pe-dept-melted": "melted like a month" }[deptCls];
      input.appendChild(el("div", "pe-label", opts.reset ? "wide.reset_index()" : "wide"));
      if (opts.reset) {
        const f = { index: [0, 1], columns: ["department"].concat(WIDE.columns), columnsName: "month", indexName: null,
                    dtypes: ["object"].concat(WIDE.dtypes) };
        input.appendChild(frameTable(f, function (td, i, j) {
          const d = WIDE.index[i];
          if (j === 0) { td.className = deptCls; td.appendChild(tile(d, deptClass(d), "index|" + d)); return; }
          td.appendChild(tile(String(WIDE.values[i][j - 1]), deptClass(d), d + "|" + WIDE.columns[j - 1]));
        }));
      } else {
        const f = { index: WIDE.index, columns: WIDE.columns, columnsName: "month", indexName: "department", dtypes: WIDE.dtypes };
        const t = frameTable(f, function (td, i, j) {
          const d = WIDE.index[i];
          td.appendChild(tile(String(WIDE.values[i][j]), deptClass(d), d + "|" + WIDE.columns[j]));
        });
        t.querySelectorAll("th.pe-idx").forEach(function (th) { th.classList.add(deptCls); });
        input.appendChild(t);
      }
      input.appendChild(el("p", "pe-dept-note " + deptCls, "department: " + deptTag));

      out.replaceChildren(inLine(codeFor("melt", opts)));
      if (r.kind === "error") {
        out.appendChild(el("pre", "pe-error", r.error));
      } else {
        out.appendChild(el("div", "pe-label", "Out"));
        out.appendChild(frameTable(r, function (td, i, j) {
          const text = r.shown[i][j];
          const src = r.sources[i];
          const d = src.split("|")[src.startsWith("index|") ? 1 : 0];
          if (r.columns[j] === "sales") td.appendChild(tile(text, deptClass(d), null, "out:" + src, src));
          else if (r.columns[j] === "department") td.appendChild(tile(text, deptClass(d), null, "id:" + src, "index|" + d));
          else td.textContent = text;
        }));
      }
      note.textContent = meltNote(opts, r);
      if (animate) fly(root, before);
    }
    render(false);
  }

  function start() {
    document.querySelectorAll(".pivot-explorer").forEach(function (root) {
      if (root.dataset.mode === "melt") mountMelt(root);
      else mountPivot(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
