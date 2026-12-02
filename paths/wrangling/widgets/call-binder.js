// Call binder, for the Writing Your Own Functions lesson.
//
//   <div class="call-binder" data-call="store_sales(transactions, 367, 48)"></div>
//
// Shows the lesson's function,
//
//   def store_sales(data, store, week, column='sales_value'):
//       rows = (data['store_id'] == store) & (data['week'] == week)
//       return data.loc[rows, column].sum()
//
// and a call the learner types or picks from presets. A table shows which
// argument each parameter gets, and whether it arrived by position, by keyword
// or from the default. Below it is what print() shows for the result, or the
// error Python raises: a SyntaxError for a positional argument after a keyword
// one, a NameError for an unknown name, the TypeErrors for missing, extra or
// doubled arguments, and the errors the body raises for a wrong `data` or
// `column`.
//
// It reads names, whole numbers, decimals and quoted text as arguments. For
// anything else, or a total outside its data, it says to try the notebook.
// Totals come from real pandas on data/transactions.csv for three stores (see
// scripts/build_widget_data.py), and the logic is tested against real Python
// (tests/widgets/call-binder.test.js).
(function () {
  const DATA = {"totals":{"367":{"sales_value":["23.47","148.74","189.14000000000001","119.02000000000001","239.74","221.4","195.01000000000002","145.01","269.39","215.32","272.29","162.93","166.27","236.59000000000003","111.11999999999999","404.0","211.24","163.76999999999998","99.82999999999998","226.34","139.58","149.0","227.24","131.32999999999998","229.49","178.47000000000003","196.85999999999999","163.98000000000002","283.75","175.27","151.16","285.03999999999996","214.46","160.68","224.05999999999997","109.23","115.28","120.69","227.74000000000004","218.57","146.82999999999998","193.53000000000003","214.17000000000002","234.44","185.91000000000003","153.11","208.4","191.96","222.36","165.09","265.84999999999997","164.09","153.3"],"retail_disc":["1.97","21.660000000000004","41.74","17.17","41.11","30.759999999999998","44.13999999999999","24.319999999999997","44.46000000000001","24.53","16.74","11.860000000000001","11.13","31.130000000000003","7.240000000000001","37.94","12.649999999999999","12.32","14.18","34.71","10.899999999999999","11.77","22.23","21.130000000000003","27.64","17.59","30.67","27.35","35.89","26.36","23.169999999999998","29.1","16.54","13.799999999999999","19.74","12.69","14.109999999999998","8.680000000000001","27.99","16.860000000000003","16.72","21.609999999999996","33.39","22.5","19.669999999999998","29.980000000000004","24.1","14.54","23.39","14.92","21.069999999999997","22.34","33.449999999999996"],"coupon_disc":["0.0","0.0","0.5","0.5","0.0","0.5","2.9","0.0","1.0","0.0","0.5","0.0","0.0","0.0","0.0","4.0","0.5","0.0","0.55","0.0","0.0","0.0","1.0","0.75","0.0","0.0","2.5","0.0","0.0","2.0","0.75","0.75","0.0","0.0","1.0","0.0","1.0","0.0","0.35","1.55","0.0","0.0","4.5","0.0","2.0","0.5","1.25","2.45","2.5","0.0","2.55","1.0","0.0"]},"406":{"sales_value":["0.0","168.9","193.14999999999998","213.53","211.48999999999998","165.47999999999996","116.88","114.57","129.55","165.60000000000002","81.14999999999999","181.51000000000002","184.91000000000003","147.98000000000002","87.20000000000002","167.77999999999997","143.40999999999997","207.61","122.53999999999999","223.15","278.23","246.01","88.64999999999999","87.0","85.60000000000001","96.25","195.65","151.44","118.22","117.84999999999998","116.13000000000001","256.56","189.4","184.13","268.90999999999997","179.26000000000002","77.27000000000001","132.3","159.76","120.52999999999997","123.73000000000002","194.60999999999999","119.77","193.42000000000002","161.42000000000002","137.41","110.83","179.51","211.35","193.85","245.56","167.98000000000002","154.54000000000002"],"retail_disc":["0.0","31.439999999999998","22.83","14.32","57.18","23.5","12.5","5.879999999999999","25.71","26.379999999999995","12.51","39.68","18.66","24.95","4.78","20.27","22.92","13.6","28.840000000000003","33.77","79.69999999999999","33.86","14.690000000000001","21.57","21.770000000000003","10.07","31.709999999999997","24.810000000000006","36.7","16.200000000000003","26.25","83.64","27.369999999999997","25.04","29.49","23.6","11.46","24.779999999999998","21.610000000000003","5.52","29.119999999999997","35.57","10.81","46.46000000000001","32.529999999999994","19.910000000000004","16.889999999999997","15.729999999999999","15.79","15.03","33.32","9.370000000000001","10.02"],"coupon_disc":["0.0","0.75","0.0","0.0","2.6","1.0","0.0","0.0","0.0","1.9","0.0","0.0","0.0","0.0","0.5","0.0","1.25","0.4","0.7","2.15","2.15","0.0","0.5","0.0","1.15","0.0","1.0","0.25","0.5","1.35","0.0","0.0","2.0","0.0","0.0","1.0","0.0","9.98","0.0","0.0","4.0","0.0","0.0","0.0","0.7","0.0","0.5","0.0","0.5","1.9","0.2","0.35","0.0"]},"356":{"sales_value":["31.790000000000003","125.06000000000002","96.11999999999999","103.17","72.82999999999998","108.24999999999999","130.38","92.50999999999999","112.31","133.42","115.19999999999999","91.47","114.73","101.79","138.11","183.84999999999997","123.27","50.690000000000005","117.82999999999998","132.81","87.2","90.66","167.17000000000002","89.2","103.50999999999999","73.61","119.53","81.49","114.62999999999998","95.96000000000001","91.49000000000001","72.15","73.42","87.39000000000001","65.95","65.52","121.47999999999999","65.57000000000001","53.05","106.83000000000001","132.18","170.89","112.53999999999999","57.85","109.07000000000001","102.79999999999998","65.43","111.4","90.61","82.41","89.52","157.14","126.52999999999999"],"retail_disc":["0.5700000000000001","21.200000000000003","15.8","27.230000000000004","7.15","22.609999999999996","16.83","12.31","29.65","18.08","22.290000000000003","18.009999999999998","21.39","9.08","25.71","23.380000000000003","38.519999999999996","12.6","16.09","12.91","21.0","41.35","19.74","21.729999999999997","9.110000000000001","12.14","27.930000000000003","25.92","12.1","26.990000000000002","17.369999999999997","18.24","14.11","21.64","9.99","17.02","31.540000000000003","13.600000000000001","8.44","18.32","19.1","18.59","29.319999999999997","10.81","17.53","9.15","11.93","17.859999999999996","17.279999999999998","27.16","18.310000000000002","29.369999999999997","21.419999999999998"],"coupon_disc":["0.0","0.55","0.0","0.0","1.69","1.0","0.0","0.35","0.55","0.5","1.0","1.55","0.0","0.0","0.0","0.75","0.0","0.0","0.0","0.0","0.0","0.0","0.0","0.0","0.0","2.82","0.0","0.0","1.0","0.0","0.0","0.0","1.0","1.0","4.52","0.0","0.9","0.5","0.0","0.0","0.5","10.0","0.0","0.0","0.9","0.0","1.0","0.0","2.5","0.0","0.55","1.0","0.0"]}},"storeIds":[12,19,26,27,42,45,46,55,62,65,108,112,115,128,132,134,136,154,160,176,184,189,197,208,215,219,224,244,250,265,276,286,288,289,292,293,295,296,297,298,299,300,304,306,309,310,311,313,315,316,317,318,319,320,321,322,323,324,327,329,330,333,334,335,337,338,339,340,341,343,345,346,352,354,355,356,358,359,360,361,362,363,364,365,366,367,368,369,370,372,374,375,379,380,381,382,384,388,389,391,396,400,401,402,403,404,406,408,410,412,414,415,420,421,422,424,427,429,432,433,436,438,439,441,442,443,445,446,447,448,450,486,498,514,518,535,542,550,563,567,569,580,616,621,622,625,627,634,635,644,648,656,660,668,669,670,673,681,687,695,704,707,714,720,721,725,732,736,739,752,753,762,771,773,779,784,788,795,1027,1039,1098,1132,1156,1210,1240,1247,1829,2538,2602,2761,2762,2764,2765,2783,2786,2799,2804,2805,2815,2816,2817,2840,2852,2858,2863,2865,2866,2875,2876,2880,2882,2883,2885,2888,2898,2903,2914,2918,2920,2924,2931,2933,2937,2941,2942,2945,2946,2950,2959,2961,2962,2971,2980,2987,2998,3000,3001,3015,3027,3036,3042,3072,3087,3101,3111,3126,3131,3175,3177,3181,3182,3197,3217,3233,3234,3235,3236,3238,3242,3253,3256,3262,3270,3271,3272,3274,3278,3283,3297,3311,3313,3316,3319,3327,3333,3359,3382,3383,3390,3403,3417,3418,3422,3465,3478,3479,3483,3487,3517,4443,30632,30685,30733,31401,31582,31642,31742,31762,31782,31822,31862,31863,32004,32064,32269,32310,33843,33863,33904,33923,34007,34011,34038,34280],"columns":["household_id","store_id","basket_id","product_id","quantity","sales_value","retail_disc","coupon_disc","coupon_match_disc","week","transaction_timestamp"]};

  const PARAMS = ["data", "store", "week", "column"];
  const REQUIRED = ["data", "store", "week"];
  const DEFAULTS = { column: "'sales_value'" };
  // The columns the widget holds totals for, the same for every store.
  const HELD_COLUMNS = Object.keys(DATA.totals[Object.keys(DATA.totals)[0]]);

  // a, a and b, or a, b and c.
  function andList(items) {
    return items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }
  const NOTE = "The widget only runs calls to store_sales() whose arguments are names, numbers or quoted text. Try this one in the notebook.";

  function note(text, bound) {
    return { bound: bound || null, output: null, error: null, note: text || NOTE };
  }
  function fail(error, bound) {
    return { bound: bound || null, output: null, error: error, note: null };
  }

  // Split the text between the parentheses at commas that aren't inside quotes.
  function splitArgs(inner) {
    const parts = [];
    let cur = "", quote = null;
    for (const ch of inner) {
      if (quote) { if (ch === quote) quote = null; cur += ch; continue; }
      if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
      if (ch === ",") { parts.push(cur); cur = ""; continue; }
      cur += ch;
    }
    if (quote) return null;
    parts.push(cur);
    const trimmed = parts.map(function (p) { return p.trim(); });
    if (trimmed.length === 1 && trimmed[0] === "") return [];
    if (trimmed.length > 1 && trimmed[trimmed.length - 1] === "") trimmed.pop(); // trailing comma
    return trimmed.some(function (p) { return p === ""; }) ? null : trimmed;
  }

  // One argument's value: a name, a whole number, a decimal or quoted text.
  function parseValue(text) {
    let m;
    if (/^-?\d+$/.test(text)) return { kind: "int", v: Number(text) };
    if (/^-?(\d+\.\d*|\.\d+)$/.test(text)) return { kind: "float", v: Number(text) };
    if ((m = text.match(/^'([^'"\\]*)'$/)) || (m = text.match(/^"([^'"\\]*)"$/))) return { kind: "str", v: m[1] };
    if (/^(True|False|None)$/.test(text)) return null;
    if (/^[A-Za-z_]\w*$/.test(text)) return { kind: "name", v: text };
    return null;
  }

  // How Python writes a number in an error message (repr).
  function numRepr(x) {
    if (x.kind === "int") return String(x.v);
    return Number.isInteger(x.v) ? x.v.toFixed(1) : String(x.v);
  }

  function parse(call) {
    const m = String(call).trim().match(/^store_sales\s*\(([\s\S]*)\)$/);
    if (!m) return null;
    const pieces = splitArgs(m[1]);
    if (!pieces) return null;
    const args = [];
    for (const p of pieces) {
      const kw = p.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+)$/);
      const text = kw ? kw[2].trim() : p;
      const value = parseValue(text);
      if (!value) return null;
      args.push({ keyword: kw ? kw[1] : null, text: text, value: value });
    }
    return args;
  }

  // Python's list of names in a "missing" message: 'a', 'a' and 'b', or 'a', 'b', and 'c'.
  function nameList(names) {
    const q = names.map(function (n) { return "'" + n + "'"; });
    if (q.length === 1) return q[0];
    if (q.length === 2) return q[0] + " and " + q[1];
    return q.slice(0, -1).join(", ") + ", and " + q[q.length - 1];
  }

  // Which week or store a value matches: a number with no fraction part matches
  // the int column; text never equals an int.
  function asWhole(value) {
    if ((value.kind === "int" || value.kind === "float") && Number.isInteger(value.v)) return value.v;
    return null;
  }

  function run(call) {
    const args = parse(call);
    if (!args) return note();

    // The parser's checks come first: a positional argument after a keyword
    // one, then a keyword given twice.
    let seenKeyword = false;
    for (const a of args) {
      if (a.keyword) seenKeyword = true;
      else if (seenKeyword) return fail("SyntaxError: positional argument follows keyword argument");
    }
    const kwNames = [];
    for (const a of args) {
      if (!a.keyword) continue;
      if (kwNames.indexOf(a.keyword) >= 0) return fail("SyntaxError: keyword argument repeated: " + a.keyword);
      kwNames.push(a.keyword);
    }

    // Python works out every argument before it matches any of them.
    for (const a of args) {
      if (a.value.kind === "name" && a.value.v !== "transactions") {
        return fail("NameError: name '" + a.value.v + "' is not defined");
      }
    }

    // Match arguments to parameters: positions first, then keywords, then defaults.
    const positional = args.filter(function (a) { return !a.keyword; });
    const slots = {};
    positional.forEach(function (a, i) {
      if (i < PARAMS.length) slots[PARAMS[i]] = { arg: a, how: "position " + (i + 1) };
    });
    for (const a of args) {
      if (!a.keyword) continue;
      if (PARAMS.indexOf(a.keyword) < 0) return fail("TypeError: store_sales() got an unexpected keyword argument '" + a.keyword + "'");
      if (slots[a.keyword]) return fail("TypeError: store_sales() got multiple values for argument '" + a.keyword + "'");
      slots[a.keyword] = { arg: a, how: "keyword" };
    }
    if (positional.length > PARAMS.length) {
      const takes = REQUIRED.length === PARAMS.length ? String(PARAMS.length)
        : "from " + REQUIRED.length + " to " + PARAMS.length;
      return fail("TypeError: store_sales() takes " + takes + " positional arguments but " + positional.length + " were given");
    }
    const missing = REQUIRED.filter(function (p) { return !slots[p]; });
    if (missing.length) {
      const s = missing.length === 1 ? "" : "s";
      return fail("TypeError: store_sales() missing " + missing.length + " required positional argument" + s + ": " + nameList(missing));
    }
    const bound = PARAMS.map(function (p) {
      if (slots[p]) return { param: p, arg: slots[p].arg.text, how: slots[p].how };
      return { param: p, arg: DEFAULTS[p], how: "default" };
    });
    const value = function (p) { return slots[p] ? slots[p].arg.value : { kind: "str", v: "sales_value" }; };

    // The body. data['store_id'] fails first when data isn't the DataFrame.
    const data = value("data");
    if (data.kind === "int" || data.kind === "float") return fail("TypeError: '" + data.kind + "' object is not subscriptable", bound);
    if (data.kind === "str") return fail("TypeError: string indices must be integers, not 'str'", bound);

    // data.loc[rows, column] fails when there's no such column, even with no rows.
    const column = value("column");
    if (column.kind === "str" && DATA.columns.indexOf(column.v) < 0) return fail("KeyError: '" + column.v + "'", bound);
    if (column.kind !== "str") return fail("KeyError: " + numRepr(column), bound);

    const store = asWhole(value("store"));
    const week = asWhole(value("week"));
    const noRows = store === null || DATA.storeIds.indexOf(store) < 0 || week === null || week < 1 || week > 53;
    const stored = DATA.totals[String(store)];
    if (!stored || !stored[column.v]) {
      if (noRows && HELD_COLUMNS.indexOf(column.v) >= 0) {
        return { bound: bound, output: "0.0", error: null, note: null };
      }
      return note("Python matches these arguments as shown. The widget only holds totals for stores " +
                  Object.keys(DATA.totals).join(", ") + " and the " + andList(HELD_COLUMNS) +
                  " columns, so run this call in the notebook to see its result.", bound);
    }
    return { bound: bound, output: noRows ? "0.0" : stored[column.v][week - 1], error: null, note: null };
  }

  const PRESETS = [
    ["by position", "store_sales(transactions, 367, 48)"],
    ["swapped", "store_sales(transactions, 48, 367)"],
    ["by keyword", "store_sales(transactions, week=48, store=367)"],
    ["change the default", "store_sales(transactions, 367, 48, column='retail_disc')"],
    ["store as text", "store_sales(transactions, '367', 48)"],
    ["one missing", "store_sales(transactions, 367)"],
    ["twice", "store_sales(transactions, 367, store=48)"],
    ["typo", "store_sales(transactions, 367, wek=48)"],
    ["keyword first", "store_sales(transactions, store=367, 48)"],
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { run: run, parse: parse, PRESETS: PRESETS, DATA: DATA };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const DEF = "def store_sales(data, store, week, column='sales_value'):\n" +
              "    rows = (data['store_id'] == store) & (data['week'] == week)\n" +
              "    return data.loc[rows, column].sum()";

  function build(root) {
    root.innerHTML = "";
    const defBlock = el("pre", "cb-def");
    defBlock.appendChild(el("code", null, DEF));
    root.appendChild(defBlock);

    const presets = el("div", "cb-presets");
    presets.appendChild(el("span", null, "Try:"));
    root.appendChild(presets);

    const form = el("form", "cb-form");
    const input = el("input", "cb-input");
    input.type = "text";
    input.spellcheck = false;
    input.setAttribute("aria-label", "A call to store_sales");
    input.value = root.dataset.call || PRESETS[0][1];
    const go = el("button", "cb-go", "Run");
    go.type = "submit";
    form.appendChild(input);
    form.appendChild(go);
    root.appendChild(form);

    const table = el("table", "cb-table");
    root.appendChild(table);
    const out = el("pre", "cb-out");
    root.appendChild(out);

    function render() {
      const r = run(input.value);
      table.innerHTML = "";
      const head = el("tr");
      ["Parameter", "gets", "how"].forEach(function (h) { head.appendChild(el("th", null, h)); });
      table.appendChild(head);
      PARAMS.forEach(function (p, i) {
        const tr = el("tr");
        const b = r.bound ? r.bound[i] : null;
        tr.appendChild(el("td", "cb-param", p));
        const td = el("td", "cb-arg");
        td.appendChild(el("code", null, b ? b.arg : "?"));
        tr.appendChild(td);
        const how = el("td", "cb-how");
        if (b) how.appendChild(el("span", "cb-tag cb-" + b.how.split(" ")[0], b.how));
        else how.textContent = r.error ? "not matched" : "";
        tr.appendChild(how);
        table.appendChild(tr);
      });
      out.className = "cb-out" + (r.error ? " err" : r.note ? " note" : "");
      out.textContent = r.error ? r.error : r.note ? r.note : "print() shows: " + r.output;
    }

    PRESETS.forEach(function (p) {
      const b = el("button", null, p[0]);
      b.type = "button";
      b.addEventListener("click", function () { input.value = p[1]; render(); });
      presets.appendChild(b);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    render();
  }

  function init() { document.querySelectorAll(".call-binder").forEach(build); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
