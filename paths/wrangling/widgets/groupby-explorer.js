// Groupby explorer, for the Summarizing Data lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="groupby-explorer" data-name="homes"
//        data-dtypes="object,int64,int64,int64"
//        data-group-cols="neighborhood,bedrooms" data-value-cols="sqft,price"
//        data-by="neighborhood"
//        data-csv="neighborhood,bedrooms,sqft,price&#10;NAmes,3,1656,215000&#10;..."></div>
//
// The reader picks how to group the small DataFrame (not at all, by each of
// data-group-cols, or by the first two together), one of data-value-cols, and a
// summary function.
// The widget shows the three steps of a grouped summary: the table with each
// row tinted by its group (split), each group's values and its one result
// (apply), and the line of pandas code with what pandas gives back (combine).
// With no grouping, the whole column collapses to one value, and the output is
// what print() shows. data-by picks the grouping it starts on.
//
// It isn't pandas. It prints a Series the way pandas 2 prints one, for text
// labels without spaces, whole numbers, and floats that need no more than six
// decimals to show, which is all the lesson needs. run(), groups(),
// groupValue() and groupLabel() are exported and tested against real pandas in
// tests/widgets/groupby-explorer.test.js.
(function () {
  const FUNCTIONS = ["sum", "mean", "median", "min", "max", "count"];
  const FLOAT_FUNCTIONS = ["mean", "median"];

  // A DataFrame with the default index 0, 1, 2...: column names, each column's
  // dtype, and its values (numbers for int64 columns, text otherwise).
  function parseCSV(text, dtypes) {
    const lines = text.trim().split("\n");
    const columns = lines[0].split(",");
    const rows = lines.slice(1).map(function (l) { return l.split(","); });
    const data = {}, types = {};
    columns.forEach(function (c, j) {
      types[c] = dtypes ? dtypes[j] : "object";
      data[c] = rows.map(function (row) { return types[c] === "int64" ? Number(row[j]) : row[j]; });
    });
    return { index: rows.map(function (_, i) { return i; }), columns: columns, dtypes: types, data: data };
  }

  // The choices the widget offers: no grouping, each grouping column, then the
  // first two together; and the number columns to summarize.
  function options(groupCols, valueCols) {
    const g = groupCols.split(",");
    const groupings = [null].concat(g);
    if (g.length >= 2) groupings.push(g.slice(0, 2));
    return { groupings: groupings, columns: valueCols.split(",") };
  }

  function asList(by) { return by === null ? [] : Array.isArray(by) ? by : [by]; }

  // pandas sorts group keys: numbers by value, text by character code.
  function compare(a, b) {
    if (typeof a === "number") return a - b;
    return a < b ? -1 : a > b ? 1 : 0;
  }

  // The groups pandas makes, in its order, each with its key (one value per
  // grouping column) and the labels of its rows, in their original order.
  function groups(df, by) {
    const cols = asList(by);
    if (cols.length === 0) return [{ key: [], labels: df.index.slice() }];
    const found = {};
    const out = [];
    df.index.forEach(function (label, i) {
      const key = cols.map(function (c) { return df.data[c][i]; });
      const id = JSON.stringify(key);
      if (!found[id]) { found[id] = { key: key, labels: [] }; out.push(found[id]); }
      found[id].labels.push(label);
    });
    return out.sort(function (a, b) {
      for (let k = 0; k < cols.length; k++) {
        const d = compare(a.key[k], b.key[k]);
        if (d !== 0) return d;
      }
      return 0;
    });
  }

  // One group's result, as a number.
  function groupValue(df, group, col, fn) {
    const xs = group.labels.map(function (l) { return df.data[col][df.index.indexOf(l)]; });
    const n = xs.length;
    const sorted = xs.slice().sort(function (a, b) { return a - b; });
    const sum = xs.reduce(function (a, b) { return a + b; }, 0);
    const mid = Math.floor(n / 2);
    return {
      sum: sum,
      mean: sum / n,
      median: n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      min: sorted[0],
      max: sorted[n - 1],
      count: n
    }[fn];
  }

  // Python prints a float with ".0" when it's a whole number.
  function pyFloat(x) { return Number.isInteger(x) ? x.toFixed(1) : String(x); }

  // The label the apply step shows for one group's result: a float rounded to
  // the six decimals pandas displays, as Python prints it; a whole number as is.
  function groupLabel(value, fn) {
    return FLOAT_FUNCTIONS.indexOf(fn) >= 0 ? pyFloat(Math.round(value * 1e6) / 1e6) : String(value);
  }

  // How many decimals a float needs, rounded to pandas' six, at least one.
  function decimals(x) {
    const s = x.toFixed(6).replace(/0+$/, "");
    return Math.max(1, s.length - s.indexOf(".") - 1);
  }

  // pandas prints every float in a Series with the same number of decimals:
  // as many as the value that needs the most, up to six.
  function formatValues(values, isFloat) {
    if (!isFloat) return values.map(String);
    const d = Math.max.apply(null, values.map(decimals));
    return values.map(function (x) { return x.toFixed(d); });
  }

  function widest(strings) {
    return Math.max.apply(null, strings.map(function (s) { return s.length; }));
  }

  // How pandas prints a grouped Series: the index name(s) on the first line,
  // labels left-aligned (a repeated outer label left blank), values
  // right-aligned four spaces past the longest one, then the Name and dtype.
  function groupedRepr(cols, groupList, values, name, dtype) {
    const vw = widest(values) + 4;
    const out = [];
    if (cols.length === 1) {
      const labels = groupList.map(function (g) { return String(g.key[0]); });
      const lw = widest(labels);
      out.push(cols[0]);
      labels.forEach(function (l, i) { out.push(l.padEnd(lw) + values[i].padStart(vw)); });
    } else {
      const widths = cols.map(function (c, k) {
        return Math.max(c.length, widest(groupList.map(function (g) { return String(g.key[k]); })));
      });
      out.push(cols.map(function (c, k) { return c.padEnd(widths[k]); }).join("  ").trimEnd());
      groupList.forEach(function (g, i) {
        const parts = g.key.map(function (v, k) {
          const shown = k < cols.length - 1 && i > 0 && groupList[i - 1].key[k] === v &&
            groupList[i - 1].key.slice(0, k).every(function (p, j) { return p === g.key[j]; });
          return (shown ? "" : String(v)).padEnd(widths[k]);
        });
        out.push(parts.join("  ") + values[i].padStart(vw));
      });
    }
    out.push("Name: " + name + ", dtype: " + dtype);
    return out.join("\n");
  }

  function byCode(cols) {
    if (cols.length === 1) return "'" + cols[0] + "'";
    return "[" + cols.map(function (c) { return "'" + c + "'"; }).join(", ") + "]";
  }

  // The code for one choice and what pandas gives back for it.
  function run(df, by, col, fn, name) {
    const cols = asList(by);
    const isFloat = FLOAT_FUNCTIONS.indexOf(fn) >= 0;
    const groupList = groups(df, by);
    const nums = groupList.map(function (g) { return groupValue(df, g, col, fn); });
    if (cols.length === 0) {
      return { code: name + "['" + col + "']." + fn + "()",
               output: isFloat ? pyFloat(nums[0]) : String(nums[0]), groups: groupList, values: nums };
    }
    return {
      code: name + ".groupby(" + byCode(cols) + ")['" + col + "']." + fn + "()",
      output: groupedRepr(cols, groupList, formatValues(nums, isFloat), col, isFloat ? "float64" : "int64"),
      groups: groupList, values: nums
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseCSV: parseCSV, options: options, groups: groups,
                       groupValue: groupValue, groupLabel: groupLabel, run: run, FUNCTIONS: FUNCTIONS };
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
    const dtypes = root.dataset.dtypes ? root.dataset.dtypes.split(",") : null;
    const df = parseCSV(root.dataset.csv.replace(/\r/g, ""), dtypes);
    const choices = options(root.dataset.groupCols, root.dataset.valueCols);
    const groupings = choices.groupings, numbers = choices.columns;
    let by = root.dataset.by === undefined ? null : root.dataset.by;
    let col = numbers[numbers.length - 1];
    let fn = "mean";

    function buttonBar(hint) {
      const b = el("div", "gbe-bar");
      b.appendChild(el("span", "gbe-hint", hint));
      root.appendChild(b);
      return b;
    }
    const byBar = buttonBar("Group by:");
    const colBar = buttonBar("Column:");
    const fnBar = buttonBar("Function:");
    const body = el("div", "gbe-body");
    const tableBox = el("div", "gbe-table");
    const stepsBox = el("div", "gbe-steps");
    body.appendChild(tableBox);
    body.appendChild(stepsBox);
    root.appendChild(body);
    const outBox = el("div", "gbe-out");
    root.appendChild(outBox);

    function sameGrouping(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
    const byButtons = groupings.map(function (g) {
      const b = el("button", "", g === null ? "no grouping" : byCode(asList(g)));
      b.addEventListener("click", function () { by = g; render(); });
      byBar.appendChild(b);
      return b;
    });
    const colButtons = numbers.map(function (c) {
      const b = el("button", "", "'" + c + "'");
      b.addEventListener("click", function () { col = c; render(); });
      colBar.appendChild(b);
      return b;
    });
    const fnButtons = FUNCTIONS.map(function (k) {
      const b = el("button", "", "." + k + "()");
      b.addEventListener("click", function () { fn = k; render(); });
      fnBar.appendChild(b);
      return b;
    });

    function render() {
      byButtons.forEach(function (b, i) { b.classList.toggle("gbe-on", sameGrouping(groupings[i], by)); });
      colButtons.forEach(function (b, i) { b.classList.toggle("gbe-on", numbers[i] === col); });
      fnButtons.forEach(function (b, i) { b.classList.toggle("gbe-on", FUNCTIONS[i] === fn); });
      const result = run(df, by, col, fn, name);
      const cols = asList(by);
      // The table's columns: the one being summarized, the grouping key(s), the rest.
      function columnClass(c) { return c === col ? "gbe-col" : cols.indexOf(c) >= 0 ? "gbe-key" : ""; }
      const groupOf = {};
      result.groups.forEach(function (g, gi) { g.labels.forEach(function (l) { groupOf[l] = gi; }); });

      // Split: the table, each row tinted by its group.
      tableBox.innerHTML = "";
      const table = el("table");
      const head = el("tr");
      head.appendChild(el("th", "", ""));
      df.columns.forEach(function (c) {
        head.appendChild(el("th", columnClass(c), c));
      });
      table.appendChild(head);
      df.index.forEach(function (label, i) {
        const tr = el("tr", cols.length ? "gbe-g" + (groupOf[label] % 4) : "");
        tr.appendChild(el("th", "gbe-label", String(label)));
        df.columns.forEach(function (c) {
          tr.appendChild(el("td", columnClass(c), String(df.data[c][i])));
        });
        table.appendChild(tr);
      });
      tableBox.appendChild(table);

      // Apply: each group's values and its one result.
      stepsBox.innerHTML = "";
      stepsBox.appendChild(el("p", "gbe-hint",
        cols.length ? result.groups.length + " groups, one ." + fn + "() each:"
                    : "No groups: ." + fn + "() runs on the whole column."));
      result.groups.forEach(function (g, gi) {
        const card = el("div", "gbe-group" + (cols.length ? " gbe-g" + (gi % 4) : ""));
        card.appendChild(el("span", "gbe-key-chip", cols.length ? g.key.join(", ") : "all rows"));
        const vals = g.labels.map(function (l) { return df.data[col][df.index.indexOf(l)]; });
        card.appendChild(el("span", "gbe-vals", vals.join(", ")));
        card.appendChild(el("span", "gbe-result", "→ " + groupLabel(result.values[gi], fn)));
        stepsBox.appendChild(card);
      });

      // Combine: the code and what pandas gives back.
      outBox.innerHTML = "";
      outBox.appendChild(el("pre", "gbe-code", cols.length ? result.code : "print(" + result.code + ")"));
      outBox.appendChild(el("pre", "gbe-repr", result.output));
    }
    render();
  }

  function init() { document.querySelectorAll(".groupby-explorer").forEach(build); }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
