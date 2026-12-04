// Join explorer, for the Relational Data lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="join-explorer" data-mode="how"></div>     pick how=
//   <div class="join-explorer" data-mode="names"></div>   keys with different names
//   <div class="join-explorer" data-mode="check"></div>   duplicate keys, indicator, validate
//
// Shows the lesson's small tables: purchases on the left, and households (or
// households_b with the key renamed, or households_dup with household 2 entered
// twice) on the right. The reader sets the join with buttons, and the widget
// writes the .merge() line from them. Each input row is tinted by whether its
// key is in the other table (green) or not (orange in purchases, pink in the
// right table), crossed out when the join drops it, and tagged when it turns
// into more than one result row. Below, the line and what pandas gives back:
// the result as a table, with NaN where a row had no match, or the error.
//
// It isn't pandas. It joins only these tables, on their one key column, with
// the arguments on its buttons. codeFor() and run() are exported and tested
// against real pandas in tests/widgets/join-explorer.test.js.
(function () {
  const TABLES = {
    purchases: { columns: ["household_id", "sales_value"], dtypes: ["int64", "float64"],
                 rows: [[1, 5.99], [1, 1.0], [2, 3.49], [4, 2.5]] },
    households: { columns: ["household_id", "age"], dtypes: ["int64", "str"],
                  rows: [[1, "65+"], [2, "45-54"], [3, "25-34"]] },
    households_b: { columns: ["hshd_id", "age"], dtypes: ["int64", "str"],
                    rows: [[1, "65+"], [2, "45-54"], [3, "25-34"]] },
    households_dup: { columns: ["household_id", "age"], dtypes: ["int64", "str"],
                      rows: [[1, "65+"], [2, "45-54"], [2, "45-54"], [3, "25-34"]] },
  };
  const HOWS = ["inner", "left", "right", "outer"];
  const KEY_ARGS = {
    on: "on='household_id'",
    both: "left_on='household_id', right_on='hshd_id'",
    none: null,
  };

  // The line of pandas the settings write.
  // opts: { right, key ("on" | "both" | "none"), how, indicator, validate }
  function codeFor(opts) {
    const args = [opts.right];
    if (KEY_ARGS[opts.key]) args.push(KEY_ARGS[opts.key]);
    args.push("how='" + opts.how + "'");
    if (opts.indicator) args.push("indicator=True");
    if (opts.validate) args.push("validate='many_to_one'");
    return "purchases.merge(" + args.join(", ") + ")";
  }

  // Which column is the key on each side, or the error pandas raises.
  function keysFor(opts, L, R) {
    if (opts.key === "on") {
      if (!R.columns.includes("household_id")) return { error: "KeyError: 'household_id'" };
      return { left: "household_id", right: "household_id", shared: true };
    }
    if (opts.key === "both") {
      if (!R.columns.includes("hshd_id")) return { error: "KeyError: 'hshd_id'" };
      return { left: "household_id", right: "hshd_id", shared: false };
    }
    const common = L.columns.filter(function (c) { return R.columns.includes(c); });
    if (!common.length) {
      return { error: "MergeError: No common columns to perform merge on. Merge options: "
        + "left_on=None, right_on=None, left_index=False, right_index=False" };
    }
    return { left: common[0], right: common[0], shared: true };
  }

  function run(opts) {
    const L = TABLES.purchases;
    const R = TABLES[opts.right];
    const keys = keysFor(opts, L, R);
    const lk = keys.error ? null : L.rows.map(function (r) { return r[L.columns.indexOf(keys.left)]; });
    const rk = keys.error ? null : R.rows.map(function (r) { return r[R.columns.indexOf(keys.right)]; });
    const base = { leftMatched: null, rightMatched: null, rightDup: R.rows.map(function () { return false; }) };
    if (keys.error) return Object.assign(base, { kind: "error", error: keys.error });

    base.leftMatched = lk.map(function (k) { return rk.includes(k); });
    base.rightMatched = rk.map(function (k) { return lk.includes(k); });
    base.rightDup = rk.map(function (k) { return rk.filter(function (x) { return x === k; }).length > 1; });
    if (opts.validate && base.rightDup.includes(true)) {
      // pandas lists the repeated keys (each one after its first, up to five) under
      // the key's name, as a one-column table with no index, then " ...".
      const repeats = rk.filter(function (k, i) { return rk.indexOf(k) < i; }).slice(0, 5).map(String);
      const w = Math.max.apply(null, [keys.right.length].concat(repeats.map(function (s) { return s.length; })));
      const table = [" " + keys.right.padStart(w)].concat(repeats.map(function (s) { return " " + s.padStart(w); }));
      return Object.assign(base, { kind: "error",
        error: "MergeError: Merge keys are not unique in right dataset; not a many-to-one merge\n\n" +
               "Duplicates in right:\n " + table.join("\n") + " ..." });
    }

    // Pairs of (left row, right row), null where a row had no match.
    const pairs = [];
    const matches = function (i) { return rk.map(function (k, j) { return k === lk[i] ? j : -1; }).filter(function (j) { return j >= 0; }); };
    if (opts.how === "right") {
      rk.forEach(function (k, j) {
        const ls = lk.map(function (x, i) { return x === k ? i : -1; }).filter(function (i) { return i >= 0; });
        if (ls.length) ls.forEach(function (i) { pairs.push([i, j]); });
        else pairs.push([null, j]);
      });
    } else {
      lk.forEach(function (k, i) {
        const js = matches(i);
        if (js.length) js.forEach(function (j) { pairs.push([i, j]); });
        else if (opts.how !== "inner") pairs.push([i, null]);
      });
      if (opts.how === "outer") {
        base.rightMatched.forEach(function (m, j) { if (!m) pairs.push([null, j]); });
        const keyOf = function (p) { return p[0] !== null ? lk[p[0]] : rk[p[1]]; };
        pairs.sort(function (a, b) { return keyOf(a) - keyOf(b); });   // stable: ties keep their order
      }
    }

    // Columns: with one shared key it appears once, first; otherwise both sides keep theirs.
    const cols = [];
    L.columns.forEach(function (c, ci) { cols.push({ name: c, dtype: L.dtypes[ci], get: function (p) {
      if (p[0] !== null) return L.rows[p[0]][ci];
      return keys.shared && c === keys.left ? rk[p[1]] : null;
    } }); });
    R.columns.forEach(function (c, ci) {
      if (keys.shared && c === keys.right) return;
      cols.push({ name: c, dtype: R.dtypes[ci], get: function (p) { return p[1] !== null ? R.rows[p[1]][ci] : null; } });
    });
    const origin = pairs.map(function (p) { return p[0] === null ? "right_only" : p[1] === null ? "left_only" : "both"; });
    let values = pairs.map(function (p) { return cols.map(function (c) { return c.get(p); }); });
    const dtypes = cols.map(function (c, ci) {
      const hasNaN = values.some(function (row) { return row[ci] === null; });
      return c.dtype === "int64" && hasNaN ? "float64" : c.dtype;
    });
    const columns = cols.map(function (c) { return c.name; });
    if (opts.indicator) {
      columns.push("_merge");
      dtypes.push("category");
      values = values.map(function (row, i) { return row.concat([origin[i]]); });
    }
    const count = function (side, n) {
      const out = new Array(n).fill(0);
      pairs.forEach(function (p) { if (p[side] !== null) out[p[side]]++; });
      return out;
    };
    return Object.assign(base, {
      kind: "frame", index: pairs.map(function (_, i) { return i; }), columns: columns, dtypes: dtypes,
      values: values, origin: origin,
      leftCounts: count(0, L.rows.length), rightCounts: count(1, R.rows.length),
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { codeFor: codeFor, run: run, TABLES: TABLES };
    return;
  }

  // ---------- page ----------
  const MODES = {
    how: { start: { right: "households", key: "on", how: "inner", indicator: false, validate: false },
           controls: ["how"] },
    names: { start: { right: "households_b", key: "both", how: "left", indicator: false, validate: false },
             controls: ["key", "how"] },
    check: { start: { right: "households_dup", key: "on", how: "left", indicator: false, validate: false },
             controls: ["right", "how", "flags"] },
  };
  const CHOICES = {
    how: HOWS.map(function (h) { return [h, "how='" + h + "'"]; }),
    key: [["both", "left_on= and right_on="], ["on", "on='household_id'"], ["none", "leave out on"]],
    right: [["households", "households"], ["households_dup", "households_dup"]],
  };

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // A number as a notebook shows it in a float64 column: every value with the
  // fewest decimals (at least one) that show them all exactly.
  function decimalsFor(values) {
    let d = 1;
    values.forEach(function (v) {
      if (typeof v !== "number") return;
      while (d < 6 && Number(v.toFixed(d)) !== v) d++;
    });
    return d;
  }
  function cellText(v, dtype, colValues) {
    if (v === null) return "NaN";
    if (dtype === "float64") return v.toFixed(decimalsFor(colValues));
    return String(v);
  }
  // A DataFrame as a table. rowClass(i) and tag(i) add each row's tint and a note.
  function tableFor(columns, dtypes, rows, rowClass, tag) {
    const t = el("table", "je-table");
    const head = t.appendChild(el("thead")).appendChild(el("tr"));
    head.appendChild(el("th"));
    columns.forEach(function (c, j) { head.appendChild(el("th", dtypes[j] === "str" || dtypes[j] === "object" || dtypes[j] === "category" ? "" : "je-num", c)); });
    if (tag) head.appendChild(el("th"));
    const body = t.appendChild(el("tbody"));
    rows.forEach(function (row, i) {
      const tr = body.appendChild(el("tr", rowClass ? rowClass(i) : ""));
      tr.appendChild(el("th", "je-idx", String(i)));
      row.forEach(function (v, j) {
        const num = dtypes[j] === "int64" || dtypes[j] === "float64";
        const colValues = rows.map(function (r) { return r[j]; });
        tr.appendChild(el("td", [num ? "je-num" : "", v === null ? "je-nan" : ""].join(" ").trim(), cellText(v, dtypes[j], colValues)));
      });
      if (tag) tr.appendChild(el("td", "je-tag", tag(i)));
    });
    const wrap = el("div", "je-scroll");
    wrap.appendChild(t);
    return wrap;
  }
  const plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  function inputTable(name, T, matched, counts, side, dup) {
    const box = el("div", "je-input");
    box.appendChild(el("div", "je-label", name));
    const rowClass = function (i) {
      if (!matched) return "";
      const cls = [matched[i] ? "je-both" : side === 0 ? "je-left" : "je-right"];
      if (counts && counts[i] === 0) cls.push("je-drop");
      if (dup && dup[i]) cls.push("je-dup");
      return cls.join(" ");
    };
    const tag = function (i) {
      if (dup && dup[i] && !counts) return "repeated key";
      if (!counts) return "";
      if (counts[i] === 0) return "dropped";
      if (counts[i] > 1) return "→ " + counts[i] + " rows";
      return "";
    };
    box.appendChild(tableFor(T.columns, T.dtypes, T.rows, rowClass, tag));
    return box;
  }

  function summary(opts, r) {
    if (r.kind === "error") {
      if (r.rightDup.includes(true)) return "validate='many_to_one' says each key may appear only once in " + opts.right + ". Household 2 appears twice, so pandas stops instead of joining.";
      if (opts.key === "on") return "There's no household_id column in " + opts.right + ", so pandas can't find the key on the right.";
      return "With on left out, pandas joins on the columns with the same name in both tables, and these tables have none.";
    }
    const parts = ["The result has " + plural(r.index.length, "row", "rows") + "."];
    const dropped = r.leftCounts.filter(function (c) { return c === 0; }).length + r.rightCounts.filter(function (c) { return c === 0; }).length;
    if (dropped) parts.push(plural(dropped, "row is", "rows are") + " dropped because " + (dropped === 1 ? "its" : "their") + " key isn't in the other table.");
    const fanned = r.leftCounts.map(function (c, i) { return [c, i]; }).filter(function (x) { return x[0] > 1; });
    fanned.forEach(function (x) {
      parts.push("Purchase " + x[1] + " matched " + x[0] + " rows of " + opts.right + ", so it appears " + x[0] + " times.");
    });
    if (r.origin.includes("left_only") || r.origin.includes("right_only")) parts.push("Unmatched rows get NaN in the other table's columns.");
    return parts.join(" ");
  }

  function mount(root) {
    const mode = MODES[root.dataset.mode] || MODES.how;
    const opts = Object.assign({}, mode.start);
    if (root.dataset.how) opts.how = root.dataset.how;

    const controls = root.appendChild(el("div", "je-controls"));
    const inputs = root.appendChild(el("div", "je-inputs"));
    const legend = root.appendChild(el("p", "je-legend"));
    const out = root.appendChild(el("div", "je-out"));

    function group(name) {
      const row = controls.appendChild(el("div", "je-group"));
      if (name === "flags") {
        [["indicator", "indicator=True"], ["validate", "validate='many_to_one'"]].forEach(function (f) {
          const lab = row.appendChild(el("label", "je-check"));
          const box = lab.appendChild(el("input"));
          box.type = "checkbox";
          box.checked = opts[f[0]];
          box.addEventListener("change", function () { opts[f[0]] = box.checked; render(); });
          lab.appendChild(el("code", null, f[1]));
        });
        return;
      }
      row.appendChild(el("span", "je-label", { how: "How:", key: "Key:", right: "Right table:" }[name]));
      CHOICES[name].forEach(function (c) {
        const b = row.appendChild(el("button", "je-choice", c[1]));
        b.type = "button";
        b.dataset.value = c[0];
        b.addEventListener("click", function () { opts[name] = c[0]; render(); });
      });
    }
    mode.controls.forEach(group);

    function render() {
      controls.querySelectorAll("button.je-choice").forEach(function (b) {
        const name = Object.keys(CHOICES).find(function (k) { return CHOICES[k].some(function (c) { return c[0] === b.dataset.value; }) && mode.controls.includes(k); });
        b.setAttribute("aria-pressed", String(opts[name] === b.dataset.value));
      });
      const r = run(opts);
      const ok = r.kind === "frame";
      inputs.replaceChildren(
        inputTable("purchases", TABLES.purchases, r.leftMatched, ok ? r.leftCounts : null, 0, null),
        inputTable(opts.right, TABLES[opts.right], r.rightMatched, ok ? r.rightCounts : null, 1, r.kind === "error" ? r.rightDup : null));
      legend.replaceChildren();
      if (r.leftMatched) {
        [["je-both", "key in both"], ["je-left", "only in purchases"], ["je-right", "only in " + opts.right]].forEach(function (k) {
          const s = legend.appendChild(el("span", "je-key " + k[0]));
          s.appendChild(el("span", "je-swatch"));
          s.appendChild(document.createTextNode(k[1]));
        });
      }
      out.replaceChildren();
      const inLine = out.appendChild(el("div", "je-in"));
      inLine.appendChild(el("span", "je-label", "In"));
      inLine.appendChild(el("code", null, codeFor(opts)));
      out.appendChild(el("p", "je-note", summary(opts, r)));
      if (ok) {
        out.appendChild(tableFor(r.columns, r.dtypes, r.values, function (i) {
          return { both: "je-both", left_only: "je-left", right_only: "je-right" }[r.origin[i]];
        }));
      } else {
        out.appendChild(el("pre", "je-error", r.error));
      }
    }
    render();
  }

  function start() { document.querySelectorAll(".join-explorer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
