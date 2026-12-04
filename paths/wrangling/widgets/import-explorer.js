// Import explorer, for the Importing Data lesson.
//
// Markup (one script serves every embed on the page):
//   <div class="import-explorer" data-mode="paths"></div>
//
// data-mode picks what the reader does:
//   paths   pick a working directory and a path. The folders are drawn with the
//           working directory and the file the path finds marked, then the
//           lines os.path.isabs(), os.path.join() and pd.read_csv() and what
//           they give, FileNotFoundError included.
//   dtypes  edit a small CSV and tick the columns to read as text. Shows the
//           read_csv() line, df.dtypes, and the DataFrame with every cell pandas
//           shows differently from the file marked.
//   sheets  pick a sheet_name for data/products.xlsx. Shows the workbook's tabs
//           with the one read marked, the read_excel() line and the shape.
//
// It isn't Python. resolvePath() walks a fixed set of folders the way the
// operating system does and covers plain relative and absolute paths (no ~,
// backslashes or web addresses). readCSV() follows pandas' type guessing for
// unquoted whole numbers, decimals under a million, True and False, text and
// pandas' missing-value markers (blank, NA, n/a, null and so on). readExcel()
// covers the products workbook. Anything else gets a note to try it in the
// notebook. All three are exported and tested against real Python and pandas
// in tests/widgets/import-explorer.test.js.
(function () {
  // ---------- paths ----------
  const DIRS = ["/", "/Users", "/Users/you", "/Users/you/project", "/Users/you/project/notebooks",
                "/Users/you/project/data", "/content"];
  const FILES = { "/Users/you/project/notebooks/analysis.ipynb": null,
                  "/Users/you/project/data/planes.csv": [3322, 9], "/content/planes.csv": [3322, 9] };
  const CWDS = ["/Users/you/project", "/Users/you/project/notebooks", "/Users/you/project/data", "/content"];
  const PATH_PRESETS = ["data/planes.csv", "../data/planes.csv", "planes.csv",
                        "/Users/you/project/data/planes.csv", "/content/planes.csv", "/Users/you/Downloads/planes.csv"];

  function Unsupported() {}
  const unsupported = function () { throw new Unsupported(); };

  const parent = function (dir) { return dir === "/" ? "/" : dir.slice(0, dir.lastIndexOf("/")) || "/"; };
  const child = function (dir, name) { return dir === "/" ? "/" + name : dir + "/" + name; };

  // os.path.normpath(os.path.join(cwd, path)): text only, no disk.
  function normJoin(cwd, path) {
    const full = path.startsWith("/") ? path : cwd + "/" + path;
    const out = [];
    full.split("/").forEach(function (part) {
      if (part === "" || part === ".") return;
      if (part === "..") out.pop();
      else out.push(part);
    });
    return "/" + out.join("/");
  }

  // Walk the path one folder at a time, as the operating system does. A name
  // must exist before ".." can step back out of it. lower: match ignoring case.
  function walk(cwd, path, lower) {
    const same = function (a, b) { return lower ? a.toLowerCase() === b.toLowerCase() : a === b; };
    const find = function (list, p) { return list.find(function (x) { return same(x, p); }); };
    let cur = path.startsWith("/") ? "/" : cwd;
    const parts = path.split("/").filter(function (x) { return x !== "" && x !== "."; });
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === "..") { cur = parent(cur); continue; }
      const next = child(cur, parts[i]);
      const dir = find(DIRS, next);
      if (dir) { cur = dir; continue; }
      const file = find(Object.keys(FILES), next);
      if (file && i === parts.length - 1) return { file: file, reached: cur };
      if (file) unsupported();   // a file used as a folder: NotADirectoryError
      return { missing: true, reached: cur };
    }
    return { dir: cur, reached: cur };
  }

  // resolvePath(cwd, path) -> { kind: "read", isabs, joined, shape | error,
  //   found, reached } or { kind: "unsupported" }.
  //   found: the file read, or null. reached: the last folder the walk got to.
  function resolvePath(cwd, path) {
    try {
      if (!path || path !== path.trim() || /[~\\:'"]/.test(path)) unsupported();
      const exact = walk(cwd, path, false);
      const loose = walk(cwd, path, true);
      // Capitals that differ: Colab says no, but Macs and Windows usually say yes.
      if ((exact.file || null) !== (loose.file || null) || (exact.dir || null) !== (loose.dir || null)) unsupported();
      const out = { kind: "read", isabs: path.startsWith("/"), joined: normJoin(cwd, path),
                    found: null, reached: exact.reached };
      if (exact.file) {
        if (!FILES[exact.file]) unsupported();   // not a CSV
        out.found = exact.file;
        out.shape = FILES[exact.file].slice();
      } else if (exact.dir) {
        out.error = "IsADirectoryError: [Errno 21] Is a directory: '" + path + "'";
      } else {
        out.error = "FileNotFoundError: [Errno 2] No such file or directory: '" + path + "'";
      }
      return out;
    } catch (e) {
      if (e instanceof Unsupported) return { kind: "unsupported" };
      throw e;
    }
  }

  // ---------- dtypes ----------
  // The values pandas reads as missing by default.
  const NA = ["", "#N/A", "#N/A N/A", "#NA", "-1.#IND", "-1.#QNAN", "-NaN", "-nan", "1.#IND", "1.#QNAN",
              "<NA>", "N/A", "NA", "NULL", "NaN", "None", "n/a", "nan", "null"];
  const TRUE = ["True", "TRUE", "true"], FALSE = ["False", "FALSE", "false"];
  const INT = /^[+-]?\d+$/, DEC = /^[+-]?(\d+\.\d*|\.\d+|\d+)$/;

  // A float64 column as pandas shows it: every value with the same number of
  // decimals, the fewest that show them all, at most 6 and at least 1.
  function floatTexts(values) {
    const nums = values.filter(function (v) { return v !== null; });
    if (nums.some(function (x) { return Math.abs(x) >= 1e6 || (x !== 0 && Math.abs(x) < 1e-4); })) unsupported();
    let d = 1;
    nums.forEach(function (x) {
      const frac = x.toFixed(6).split(".")[1].replace(/0+$/, "");
      d = Math.max(d, frac.length);
    });
    return values.map(function (x) { return x === null ? "NaN" : x.toFixed(d); });
  }

  // One column: its dtype and what a notebook shows for each value.
  function guessColumn(raw, asText) {
    const isNA = raw.map(function (v) { return NA.includes(v); });
    const kept = raw.filter(function (v, i) { return !isNA[i]; });
    const shown = function (f) { return raw.map(function (v, i) { return isNA[i] ? "NaN" : f(v); }); };
    if (asText) return { dtype: "str", texts: shown(String) };
    if (kept.some(function (v) { return /^[+-]?[\d.]*[eE]/.test(v) || /^[+-]?(inf|infinity)$/i.test(v); })) unsupported();
    if (!kept.length) return { dtype: "float64", texts: floatTexts(raw.map(function () { return null; })) };
    if (kept.every(function (v) { return INT.test(v); })) {
      if (kept.some(function (v) { return v.replace(/^[+-]?0*/, "").length > 15; })) unsupported();
      if (kept.length === raw.length) return { dtype: "int64", texts: raw.map(function (v) { return String(Number(v) || 0); }) };
    }
    if (kept.every(function (v) { return DEC.test(v); })) {
      return { dtype: "float64", texts: floatTexts(raw.map(function (v, i) { return isNA[i] ? null : Number(v); })) };
    }
    if (kept.every(function (v) { return TRUE.includes(v) || FALSE.includes(v); })) {
      const texts = shown(function (v) { return TRUE.includes(v) ? "True" : "False"; });
      return { dtype: kept.length === raw.length ? "bool" : "object", texts: texts };
    }
    return { dtype: "str", texts: shown(String) };
  }

  // readCSV(text, strColumns) -> { kind: "frame", header, dtypesRepr, shape,
  //   columns: {name: [shown values]}, differs: {name: [bool]}, raw } or
  //   { kind: "unsupported" }. differs marks a value shown differently from the file.
  function readCSV(text, strColumns) {
    try {
      const lines = text.replace(/\r/g, "").split("\n").filter(function (l) { return l !== ""; });
      if (lines.length < 2 || /["']/.test(text)) unsupported();
      const split = function (l) {
        const cells = l.split(",");
        if (cells.some(function (c) { return c !== c.trim(); })) unsupported();
        return cells;
      };
      const header = split(lines[0]);
      if (header.some(function (h) { return !h; }) || new Set(header).size !== header.length) unsupported();
      const rows = lines.slice(1).map(split);
      if (rows.some(function (r) { return r.length !== header.length; })) unsupported();
      const columns = {}, differs = {}, raw = {}, types = [];
      header.forEach(function (h, j) {
        raw[h] = rows.map(function (r) { return r[j]; });
        const g = guessColumn(raw[h], strColumns.includes(h));
        columns[h] = g.texts;
        differs[h] = g.texts.map(function (t, i) { return t !== raw[h][i]; });
        types.push(g.dtype);
      });
      const lw = Math.max.apply(null, header.map(function (h) { return h.length; }));
      const vw = Math.max.apply(null, types.map(function (t) { return t.length; })) + 4;
      const repr = header.map(function (h, j) { return h.padEnd(lw) + types[j].padStart(vw); });
      repr.push("dtype: object");
      return { kind: "frame", header: header, dtypes: types, dtypesRepr: repr.join("\n"),
               shape: [rows.length, header.length], columns: columns, differs: differs, raw: raw };
    } catch (e) {
      if (e instanceof Unsupported) return { kind: "unsupported" };
      throw e;
    }
  }

  const HOUSES = "pid,year_built,neighborhood,price\n0526301100,1960,NAmes,215000\n0526350040,,NAmes,105000\n0526351010,1958,NAmes,172000\n0527105010,1997,Gilbert,189900";
  const CSV_PRESETS = [
    { label: "As saved", csv: HOUSES, str: [] },
    { label: "pid as text", csv: HOUSES, str: ["pid"] },
    { label: "Fill in the year", csv: HOUSES.replace("0526350040,,", "0526350040,1961,"), str: [] },
    { label: "A price written n/a", csv: HOUSES.replace("NAmes,172000", "NAmes,n/a"), str: [] },
    { label: "A price written unknown", csv: HOUSES.replace("NAmes,172000", "NAmes,unknown"), str: [] },
    { label: "A neighborhood called NA", csv: HOUSES.replace("1960,NAmes", "1960,NA"), str: ["pid", "neighborhood"] },
  ];

  // ---------- sheets ----------
  const WORKBOOK = "data/products.xlsx";
  const SHEETS = [{ name: "metadata", shape: [0, 0] }, { name: "products data", shape: [151141, 5] },
                  { name: "grocery list", shape: [0, 0] }];
  const SHEET_CHOICES = [null, 0, 1, 2, 3, "metadata", "products data", "Products data"];
  const pyValue = function (v) { return typeof v === "string" ? "'" + v + "'" : String(v); };

  // readExcel(sheetName) -> { code, sheet, shape | error }. sheet: the position
  // of the sheet read, or null. sheetName null means leaving it out.
  function readExcel(name) {
    const code = "pd.read_excel('" + WORKBOOK + "'" + (name === null ? "" : ", sheet_name=" + pyValue(name)) + ")";
    let i;
    if (name === null) i = 0;
    else if (typeof name === "number") {
      i = name < 0 ? name + SHEETS.length : name;
      if (i >= SHEETS.length) {
        return { code: code, sheet: null, error: "ValueError: Worksheet index " + name + " is invalid, " + SHEETS.length + " worksheets found" };
      }
      if (i < 0) return { code: code, sheet: null, unsupported: true };
    } else {
      i = SHEETS.findIndex(function (s) { return s.name === name; });
      if (i < 0) return { code: code, sheet: null, error: "ValueError: Worksheet named '" + name + "' not found" };
    }
    return { code: code, sheet: i, shape: SHEETS[i].shape.slice() };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { resolvePath: resolvePath, readCSV: readCSV, readExcel: readExcel, CWDS: CWDS,
                       PATH_PRESETS: PATH_PRESETS, CSV_PRESETS: CSV_PRESETS, SHEETS: SHEETS };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const commas = function (n) { return n.toLocaleString("en-US"); };
  const shapeText = function (s) { return "(" + s[0] + ", " + s[1] + ")"; };
  const NOTE = "This explorer doesn't cover that. Try it in the companion notebook.";

  // One line of code and what it gives, the way a notebook cell shows it.
  function cellOut(box, code, result, isError) {
    box.appendChild(el("pre", "ie-code", code));
    box.appendChild(el("pre", "ie-result" + (isError ? " ie-err" : ""), result));
  }

  // ----- paths -----
  const TREE = [
    ["/Users/you/project", 0, "project/"], ["/Users/you/project/notebooks", 1, "notebooks/"],
    ["/Users/you/project/notebooks/analysis.ipynb", 2, "analysis.ipynb"],
    ["/Users/you/project/data", 1, "data/"], ["/Users/you/project/data/planes.csv", 2, "planes.csv"],
    ["/content", 0, "/content/  (Colab)"], ["/content/planes.csv", 1, "planes.csv  (uploaded)"],
  ];

  function mountPaths(root) {
    const controls = root.appendChild(el("div", "ie-controls"));
    const cwdRow = controls.appendChild(el("label", "ie-row"));
    cwdRow.appendChild(el("span", "ie-label", "Working directory"));
    const cwdSel = cwdRow.appendChild(el("select", "ie-input"));
    CWDS.forEach(function (c) { cwdSel.appendChild(el("option", null, c)).value = c; });
    const form = controls.appendChild(el("form", "ie-row"));
    form.appendChild(el("code", "ie-fixed", "pd.read_csv('"));
    const input = form.appendChild(el("input", "ie-input ie-path"));
    input.type = "text"; input.spellcheck = false; input.autocomplete = "off";
    input.setAttribute("aria-label", "The path to read");
    form.appendChild(el("code", "ie-fixed", "')"));
    form.appendChild(el("button", "ie-run", "Run")).type = "submit";
    const buttons = root.appendChild(el("div", "ie-buttons"));
    buttons.appendChild(el("span", "ie-label", "Try:"));
    const body = root.appendChild(el("div", "ie-split"));
    const tree = body.appendChild(el("div", "ie-tree"));
    const out = body.appendChild(el("div", "ie-out"));
    out.setAttribute("aria-live", "polite");

    function render() {
      const cwd = cwdSel.value, path = input.value;
      const r = resolvePath(cwd, path);
      tree.innerHTML = "";
      tree.appendChild(el("div", "ie-label", "The folders"));
      TREE.forEach(function (t) {
        const row = tree.appendChild(el("div", "ie-node"));
        row.style.paddingLeft = (t[1] * 1.1) + "rem";
        const name = row.appendChild(el("span", "ie-name", t[2]));
        if (t[0] === cwd) { name.classList.add("ie-cwd"); row.appendChild(el("span", "ie-tag", "working directory")); }
        if (r.kind === "read" && r.found === t[0]) { name.classList.add("ie-found"); row.appendChild(el("span", "ie-tag ie-tag-found", "read this")); }
      });
      out.innerHTML = "";
      cellOut(out, "os.getcwd()", "'" + cwd + "'");
      if (r.kind !== "read") { out.appendChild(el("p", "ie-note", NOTE + " This one only reads plain paths to the files drawn here.")); return; }
      cellOut(out, "os.path.isabs('" + path + "')", r.isabs ? "True" : "False");
      cellOut(out, "os.path.normpath(os.path.join(os.getcwd(), '" + path + "'))", "'" + r.joined + "'");
      if (r.shape) cellOut(out, "pd.read_csv('" + path + "').shape", shapeText(r.shape));
      else {
        cellOut(out, "pd.read_csv('" + path + "')", r.error, true);
        if (r.error.startsWith("FileNotFoundError")) {
          out.appendChild(el("p", "ie-note", r.joined.startsWith("/Users/you/Downloads")
            ? "That folder isn't on this computer: there's nothing at " + r.joined + "."
            : "There's nothing at " + r.joined + "."));
        }
      }
    }
    PATH_PRESETS.forEach(function (p) {
      const b = buttons.appendChild(el("button", "ie-try", "'" + p + "'"));
      b.type = "button";
      b.addEventListener("click", function () { input.value = p; render(); });
    });
    cwdSel.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    cwdSel.value = "/Users/you/project/notebooks"; input.value = "data/planes.csv";
    render();
  }

  // ----- dtypes -----
  function mountDtypes(root) {
    const buttons = root.appendChild(el("div", "ie-buttons"));
    buttons.appendChild(el("span", "ie-label", "Try:"));
    const body = root.appendChild(el("div", "ie-split"));
    const left = body.appendChild(el("div"));
    left.appendChild(el("div", "ie-label", "houses.csv, the file as text (edit it)"));
    const area = left.appendChild(el("textarea", "ie-input ie-csv"));
    area.spellcheck = false; area.rows = 6;
    area.setAttribute("aria-label", "The CSV file's text");
    left.appendChild(el("div", "ie-label", "Read as text, with dtype="));
    const ticks = left.appendChild(el("div", "ie-ticks"));
    const out = body.appendChild(el("div", "ie-out"));
    out.setAttribute("aria-live", "polite");
    let asText = [];

    function drawTicks(header) {
      ticks.innerHTML = "";
      header.forEach(function (h) {
        const lab = ticks.appendChild(el("label", "ie-tick"));
        const box = lab.appendChild(el("input"));
        box.type = "checkbox"; box.checked = asText.includes(h);
        box.addEventListener("change", function () {
          asText = box.checked ? asText.concat([h]) : asText.filter(function (x) { return x !== h; });
          render();
        });
        lab.appendChild(el("code", null, h));
      });
    }

    function render() {
      const r = readCSV(area.value, asText);
      const header = (area.value.split("\n")[0] || "").split(",").filter(Boolean);
      asText = asText.filter(function (h) { return header.includes(h); });
      drawTicks(header);
      out.innerHTML = "";
      const dtype = asText.length ? ", dtype={" + asText.map(function (h) { return "'" + h + "': str"; }).join(", ") + "}" : "";
      out.appendChild(el("pre", "ie-code", "df = pd.read_csv('houses.csv'" + dtype + ")"));
      if (r.kind !== "frame") {
        out.appendChild(el("p", "ie-note", NOTE + " It reads values without quotes or spaces around them, a header with a name for every column, and the same number of values on every line."));
        return;
      }
      cellOut(out, "df.dtypes", r.dtypesRepr);
      out.appendChild(el("pre", "ie-code", "df"));
      const wrap = out.appendChild(el("div", "ie-scroll"));
      const t = wrap.appendChild(el("table", "ie-table"));
      const head = t.appendChild(el("tr"));
      head.appendChild(el("th", "ie-idx", ""));
      r.header.forEach(function (h) { head.appendChild(el("th", null, h)); });
      for (let i = 0; i < r.shape[0]; i++) {
        const tr = t.appendChild(el("tr"));
        tr.appendChild(el("th", "ie-idx", String(i)));
        r.header.forEach(function (h, j) {
          const td = tr.appendChild(el("td", r.dtypes[j] === "str" || r.dtypes[j] === "object" || r.dtypes[j] === "bool" ? null : "ie-num", r.columns[h][i]));
          if (r.differs[h][i]) {
            td.classList.add("ie-changed");
            td.title = "The file says " + (r.raw[h][i] === "" ? "nothing (a blank)" : r.raw[h][i]);
          }
        });
      }
      const n = r.header.reduce(function (a, h) { return a + r.differs[h].filter(Boolean).length; }, 0);
      out.appendChild(el("p", "ie-note", n
        ? "Marked: " + n + (n === 1 ? " value" : " values") + " pandas shows differently from the file. Hover or tap one to see the file's text."
        : "Every value shows exactly as the file has it."));
    }
    CSV_PRESETS.forEach(function (p) {
      const b = buttons.appendChild(el("button", "ie-try", p.label));
      b.type = "button";
      b.addEventListener("click", function () { area.value = p.csv; asText = p.str.slice(); render(); });
    });
    area.addEventListener("input", render);
    area.value = CSV_PRESETS[0].csv;
    render();
  }

  // ----- sheets -----
  function mountSheets(root) {
    const form = root.appendChild(el("div", "ie-row"));
    form.appendChild(el("code", "ie-fixed", "pd.read_excel('" + WORKBOOK + "'"));
    const sel = form.appendChild(el("select", "ie-input"));
    SHEET_CHOICES.forEach(function (c, i) {
      sel.appendChild(el("option", null, c === null ? ")   (no sheet_name)" : ", sheet_name=" + pyValue(c) + ")")).value = String(i);
    });
    sel.setAttribute("aria-label", "The sheet_name to read");
    const tabs = root.appendChild(el("div", "ie-tabs"));
    const out = root.appendChild(el("div", "ie-out"));
    out.setAttribute("aria-live", "polite");

    function render() {
      const r = readExcel(SHEET_CHOICES[Number(sel.value)]);
      tabs.innerHTML = "";
      SHEETS.forEach(function (s, i) {
        const tab = tabs.appendChild(el("div", "ie-tab" + (r.sheet === i ? " ie-tab-read" : "")));
        tab.appendChild(el("div", "ie-tab-name", s.name));
        tab.appendChild(el("div", "ie-tab-info", "position " + i + " · " + (s.shape[0] ? commas(s.shape[0]) + " products" : "empty")));
      });
      out.innerHTML = "";
      if (r.unsupported) { out.appendChild(el("p", "ie-note", NOTE)); return; }
      if (r.error) { cellOut(out, "products = " + r.code, r.error, true); return; }
      cellOut(out, "products = " + r.code + "\nproducts.shape", shapeText(r.shape));
    }
    sel.addEventListener("change", render);
    render();
  }

  function init() {
    document.querySelectorAll(".import-explorer").forEach(function (root) {
      const mode = root.dataset.mode;
      if (mode === "paths") mountPaths(root);
      else if (mode === "dtypes") mountDtypes(root);
      else if (mode === "sheets") mountSheets(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
