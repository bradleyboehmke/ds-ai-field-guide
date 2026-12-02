// Run-order explorer, for the Jupyter Notebooks and the Packages, Libraries,
// and Modules lessons. One script, four modes:
//
//   <div class="run-order"></div>
//     A three-cell notebook. The learner runs cells in any order, restarts the
//     kernel, or picks a preset. Each cell shows its execution count (In [n]) and
//     the output Python would print, including the NameError when a cell runs
//     before the cell that defines its names. A "Kernel memory" panel shows every
//     variable the kernel holds, written the way Python's repr() writes it.
//
//   <div class="run-order" data-mode="display"></div>
//     One cell. Checkboxes wrap lines 3 and 4 in print() and add a last line,
//     `price`. Each line is marked with whether it shows anything, and the
//     output is what Jupyter shows under the cell.
//
//   <div class="run-order" data-mode="imports"></div>
//     Two cells: an import picked from a list, and a call to statistics.median
//     written one of three ways. The memory panel lists the names the imports
//     made, and marks whether the name the call needs is there.
//
//   <div class="run-order" data-mode="install" data-env="laptop"></div>
//     Three cells (import seaborn, import janitor, %pip install pyjanitor) on
//     Colab or a laptop with plain Python. Panels show what's installed and what's
//     imported. Restart forgets imports; "tomorrow" also wipes Colab's installs.
//
// Outputs and errors are tested against real Python and IPython runs
// (tests/widgets/run-order.test.js). The pip cell's download messages aren't
// reproduced: the widget describes them in a note instead.
(function () {
  const CELLS = [
    "price = 7.50\ncalories = 500",
    "value = calories / price\nprint(round(value, 2))",
    "price = 9.00\ncalories = 700",
  ];

  // Python writes a float with at least one decimal place: 9.0, not 9.
  function pyRepr(x) {
    if (x.float) return Number.isInteger(x.v) ? x.v.toFixed(1) : String(x.v);
    return String(x.v);
  }

  // The kernel: variables in memory, in the order they were first defined.
  function restart() {
    return { vars: {}, order: [], count: 0,
             cells: CELLS.map(function () { return { count: null, output: null, error: false }; }) };
  }

  function clone(s) {
    return { vars: Object.assign({}, s.vars), order: s.order.slice(), count: s.count,
             cells: s.cells.map(function (c) { return Object.assign({}, c); }) };
  }

  function set(s, name, v, float) {
    if (!(name in s.vars)) s.order.push(name);
    s.vars[name] = { v: v, float: float };
  }

  function run(state, i) {
    const s = clone(state);
    s.count += 1;
    const cell = { count: s.count, output: null, error: false };
    if (i === 0) {
      set(s, "price", 7.5, true); set(s, "calories", 500, false);
    } else if (i === 2) {
      set(s, "price", 9, true); set(s, "calories", 700, false);
    } else {
      // Python evaluates calories before price, so it names calories first.
      const missing = ["calories", "price"].find(function (n) { return !(n in s.vars); });
      if (missing) {
        cell.output = "NameError: name '" + missing + "' is not defined";
        cell.error = true;
      } else {
        const value = s.vars.calories.v / s.vars.price.v;
        set(s, "value", value, true);
        cell.output = String(Math.round(value * 100) / 100);
      }
    }
    s.cells[i] = cell;
    return s;
  }

  function memory(s) {
    return s.order.map(function (n) { return [n, pyRepr(s.vars[n])]; });
  }

  // ---------- display mode: what a single cell shows ----------
  // One cell from the lesson. The learner wraps lines 3 and 4 in print() and
  // adds a fifth line, `price`. Jupyter shows what print() wrote, then the value
  // of the last line, if the last line is a bare expression.
  const DISPLAY_LINES = [
    { code: "price = 7.50" },
    { code: "calories = 500" },
    { code: "calories * price", value: "3750.0", choice: "printProduct" },
    { code: "calories / price", value: "66.66666666666667", choice: "printValue" },
    { code: "price", value: "7.5", choice: "addPrice", optional: true },
  ];

  function displayCell(choices) {
    const lines = DISPLAY_LINES.filter(function (l) { return !l.optional || choices[l.choice]; });
    const prints = [];
    let value = null;
    const source = lines.map(function (l, i) {
      const printed = !l.optional && l.value && choices[l.choice];
      if (printed) prints.push(l.value);
      if (i === lines.length - 1 && l.value && !printed) value = l.value;
      return printed ? "print(" + l.code + ")" : l.code;
    });
    return { source: source.join("\n"), lines: source, prints: prints, value: value };
  }

  // ---------- imports and install modes: a kernel that only knows imports ----------
  // Understands `import m`, `import m as a`, `from m import f`, `%pip install p`,
  // and a call like `statistics.median([2, 4, 9])` or `median([...])`.
  // `installed` lists the third-party packages in the environment; the standard
  // library (here, statistics) is always there. pyjanitor installs as
  // "pyjanitor" and imports as "janitor".
  const STDLIB = ["statistics"];
  const PIP_TO_IMPORT = { pyjanitor: "janitor", seaborn: "seaborn" };

  function importKernel(installed) {
    return { names: [], installed: (installed || ["seaborn"]).slice() };
  }

  function median(nums) {
    const s = nums.slice().sort(function (a, b) { return a - b; }), n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }

  function importStep(state, src) {
    const s = { names: state.names.map(function (p) { return p.slice(); }), installed: state.installed.slice() };
    const result = function (value, error, note) { return { state: s, value: value, error: error || null, note: note || null }; };
    function bind(name, what) {
      const i = s.names.findIndex(function (p) { return p[0] === name; });
      if (i >= 0) s.names[i][1] = what; else s.names.push([name, what]);
    }
    function findModule(mod) {
      if (STDLIB.indexOf(mod) >= 0 || s.installed.some(function (p) { return PIP_TO_IMPORT[p] === mod; })) return null;
      return "ModuleNotFoundError: No module named '" + mod + "'";
    }
    let m;
    if ((m = src.match(/^%pip install (\S+)$/))) {
      if (s.installed.indexOf(m[1]) < 0) s.installed.push(m[1]);
      return result(null, null, "pip downloads " + m[1] + " and installs it into this environment. Its messages end with \"Successfully installed " + m[1] + "\" and a version number.");
    }
    if ((m = src.match(/^import (\w+)(?: as (\w+))?$/))) {
      const missing = findModule(m[1]);
      if (missing) return result(null, missing);
      bind(m[2] || m[1], "the " + m[1] + " module");
      return result(null, null);
    }
    if ((m = src.match(/^from (\w+) import (\w+)$/))) {
      const missing = findModule(m[1]);
      if (missing) return result(null, missing);
      bind(m[2], "the " + m[2] + " function from " + m[1]);
      return result(null, null);
    }
    if ((m = src.match(/^(?:(\w+)\.)?(\w+)\(\[([\d, ]+)\]\)$/))) {
      const name = m[1] || m[2];
      const bound = s.names.find(function (p) { return p[0] === name; });
      if (!bound) return result(null, "NameError: name '" + name + "' is not defined");
      const nums = m[3].split(",").map(Number);
      return result(String(median(nums)), null);
    }
    throw new Error("importStep can't run: " + src);
  }

  // Where the notebook runs. Colab comes with seaborn (and hundreds more) but not
  // pyjanitor; a plain Python install on a laptop has no third-party packages.
  const ENVS = {
    colab: { label: "Colab", installed: ["seaborn"],
             later: "New session tomorrow", fresh: true },
    laptop: { label: "Your laptop (plain Python)", installed: [],
              later: "Restart and come back tomorrow", fresh: false },
  };

  // The next session forgets every import. On Colab it also runs on a fresh
  // machine, so anything installed with %pip is gone; a laptop keeps its installs.
  function nextSession(state, env) {
    return importKernel(ENVS[env].fresh ? ENVS[env].installed : state.installed);
  }

  const IMPORT_OPTIONS = ["import statistics", "import statistics as st", "from statistics import median"];
  const CALL_OPTIONS = ["statistics.median([2, 4, 9])", "st.median([2, 4, 9])", "median([2, 4, 9])"];
  const INSTALL_CELLS = ["import seaborn as sns", "import janitor", "%pip install pyjanitor"];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { restart: restart, run: run, memory: memory, CELLS: CELLS,
                       displayCell: displayCell, importKernel: importKernel, importStep: importStep,
                       ENVS: ENVS, nextSession: nextSession,
                       IMPORT_OPTIONS: IMPORT_OPTIONS, CALL_OPTIONS: CALL_OPTIONS, INSTALL_CELLS: INSTALL_CELLS };
    return;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(label, onClick, cls) {
    const b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  function build(root) {
    let state = restart();
    let log = [];

    const presets = el("div", "ro-presets");
    presets.append(el("span", null, "Try:"));
    [["Top to bottom", [0, 1, 2]], ["Cell 2 first", [1]],
     ["Change a value, then rerun cell 2", [0, 1, 2, 1]]].forEach(function (p) {
      presets.append(button(p[0], function () {
        state = restart(); log = [];
        p[1].forEach(function (i) { state = run(state, i); log.push(i + 1); });
        render();
      }));
    });

    const nb = el("div", "ro-notebook");
    const views = CELLS.map(function (src, i) {
      const row = el("div", "ro-cell");
      const prompt = el("span", "ro-prompt");
      const runBtn = button("Run", function () {
        state = run(state, i); log.push(i + 1); render();
      }, "ro-run");
      runBtn.setAttribute("aria-label", "Run cell " + (i + 1));
      const body = el("div", "ro-body");
      const code = el("pre", "ro-code", src);
      const out = el("pre", "ro-out");
      body.append(code, out);
      row.append(runBtn, prompt, body);
      nb.append(row);
      return { prompt: prompt, out: out };
    });

    const side = el("div", "ro-side");
    const memTitle = el("p", "ro-label", "Kernel memory");
    const mem = el("pre", "ro-mem");
    const orderLine = el("p", "ro-log");
    side.append(memTitle, mem, orderLine);

    const controls = el("div", "ro-controls");
    controls.append(
      button("Restart", function () { state = restart(); log = []; render(); }),
      button("Restart and run all", function () {
        state = restart(); log = [];
        CELLS.forEach(function (_, i) { state = run(state, i); log.push(i + 1); });
        render();
      })
    );

    const grid = el("div", "ro-grid");
    grid.append(nb, side);
    root.append(presets, grid, controls);

    function render() {
      state.cells.forEach(function (c, i) {
        views[i].prompt.textContent = "In [" + (c.count === null ? " " : c.count) + "]:";
        views[i].out.textContent = c.output === null ? "" : c.output;
        views[i].out.classList.toggle("err", c.error);
        views[i].out.hidden = c.output === null;
      });
      const m = memory(state);
      mem.textContent = m.length
        ? m.map(function (p) { return p[0] + " = " + p[1]; }).join("\n")
        : "(empty: nothing has run since the last restart)";
      orderLine.textContent = log.length ? "Run order: " + log.join(", ") : "Run order: nothing yet";
    }
    render();
  }


  function choiceSelect(options, value, onChange, label) {
    const sel = el("select", "ro-select");
    sel.setAttribute("aria-label", label);
    options.forEach(function (o, i) { const op = el("option", null, o); op.value = i; sel.append(op); });
    sel.value = value;
    sel.addEventListener("change", function () { onChange(Number(sel.value)); });
    return sel;
  }

  function buildDisplay(root) {
    const choices = { printProduct: false, printValue: false, addPrice: false };
    const opts = el("div", "ro-presets");
    opts.append(el("span", null, "Change the cell:"));
    [["printProduct", "print() line 3"], ["printValue", "print() line 4"], ["addPrice", "add a last line, price"]]
      .forEach(function (c) {
        const lab = el("label", "ro-check");
        const box = el("input"); box.type = "checkbox";
        box.addEventListener("change", function () { choices[c[0]] = box.checked; render(); });
        lab.append(box, document.createTextNode(" " + c[1]));
        opts.append(lab);
      });
    const cell = el("div", "ro-cell ro-single");
    const prompt = el("span", "ro-prompt", "In [1]:");
    const body = el("div", "ro-body");
    const code = el("div", "ro-lines");
    const out = el("pre", "ro-out");
    body.append(code, out);
    cell.append(prompt, body);
    root.append(opts, cell);

    function render() {
      const r = displayCell(choices);
      code.textContent = "";
      r.lines.forEach(function (line, i) {
        const last = i === r.lines.length - 1;
        const isPrint = line.indexOf("print(") === 0;
        const shows = isPrint || (last && r.value !== null);
        const row = el("div", "ro-line" + (shows ? " shows" : ""));
        row.append(el("code", null, line),
                   el("span", "ro-mark", isPrint ? "✓ print() shows it" : shows ? "✓ last line: shown" :
                     line.indexOf(" = ") > 0 ? "runs, shows nothing" : "✗ runs, not shown"));
        code.append(row);
      });
      const lines = r.prints.slice();
      if (r.value !== null) lines.push(r.value);
      out.textContent = lines.join("\n");
    }
    render();
  }

  // A notebook of cells that run against importStep's kernel.
  function buildKernelCells(root, cellViews, panels, getKernel, setKernel, onRun) {
    let count = 0;
    function runCell(i) {
      const r = importStep(getKernel(), cellViews[i].source());
      setKernel(r.state);
      count += 1;
      cellViews[i].prompt.textContent = "In [" + count + "]:";
      cellViews[i].out.textContent = r.error || r.note || r.value || "";
      cellViews[i].out.classList.toggle("err", !!r.error);
      cellViews[i].out.classList.toggle("note", !!r.note);
      cellViews[i].out.hidden = !(r.error || r.note || r.value);
      if (onRun) onRun();
      panels();
    }
    function clear() {
      count = 0;
      cellViews.forEach(function (v) { v.prompt.textContent = "In [ ]:"; v.out.textContent = ""; v.out.hidden = true; });
      panels();
    }
    return { runCell: runCell, clear: clear };
  }

  function cellRow(nb, i, codeNode, runCell) {
    const row = el("div", "ro-cell");
    const runBtn = button("Run", function () { runCell(i); }, "ro-run");
    runBtn.setAttribute("aria-label", "Run cell " + (i + 1));
    const prompt = el("span", "ro-prompt", "In [ ]:");
    const body = el("div", "ro-body");
    const out = el("pre", "ro-out"); out.hidden = true;
    body.append(codeNode, out);
    row.append(runBtn, prompt, body);
    nb.append(row);
    return { prompt: prompt, out: out };
  }


  function buildImports(root) {
    let kernel = importKernel();
    const pick = [0, 0];
    const nb = el("div", "ro-notebook");
    const views = [];
    const runner = { runCell: function (i) { cells.runCell(i); } };
    [IMPORT_OPTIONS, CALL_OPTIONS].forEach(function (opts, i) {
      const sel = choiceSelect(opts, 0, function (v) { pick[i] = v; panels(); }, "Code for cell " + (i + 1));
      views.push(cellRow(nb, i, sel, runner.runCell));
      views[i].source = function () { return opts[pick[i]]; };
      views[i].select = sel;
    });
    const side = el("div", "ro-side");
    const mem = el("pre", "ro-mem");
    const need = el("p", "ro-need");
    side.append(el("p", "ro-label", "Names the kernel knows"), mem, need);
    const cells = buildKernelCells(root, views, panels, function () { return kernel; }, function (k) { kernel = k; });

    function panels() {
      mem.textContent = kernel.names.length
        ? kernel.names.map(function (p) { return p[0] + "  →  " + p[1]; }).join("\n")
        : "(no names yet: nothing imported since the last restart)";
      const name = CALL_OPTIONS[pick[1]].split(/[.(]/)[0];
      const has = kernel.names.some(function (p) { return p[0] === name; });
      need.textContent = (has ? "✓ " : "✗ ") + "Cell 2 needs the name " + name + (has ? ", and the kernel has it." : ", and the kernel doesn't have it.");
      need.classList.toggle("err", !has);
    }
    function preset(imp, call, order) {
      kernel = importKernel(); cells.clear();
      pick[0] = imp; pick[1] = call; views[0].select.value = imp; views[1].select.value = call;
      order.forEach(cells.runCell);
    }
    const presets = el("div", "ro-presets");
    presets.append(el("span", null, "Try:"));
    presets.append(
      button("Import, then call", function () { preset(0, 0, [0, 1]); }),
      button("Call before importing", function () { preset(0, 0, [1]); }),
      button("Alias, then the full name", function () { preset(1, 0, [0, 1]); }),
      button("from ... import, then a dot", function () { preset(2, 0, [0, 1]); }));
    const controls = el("div", "ro-controls");
    controls.append(button("Restart", function () { kernel = importKernel(); cells.clear(); }));
    const grid = el("div", "ro-grid");
    grid.append(nb, side);
    root.append(presets, grid, controls);
    panels();
  }

  function buildInstall(root) {
    let env = ENVS[root.dataset.env] ? root.dataset.env : "colab";
    let kernel = importKernel(ENVS[env].installed);
    const nb = el("div", "ro-notebook");
    const runner = function (i) { cells.runCell(i); };
    const views = INSTALL_CELLS.map(function (src, i) {
      const v = cellRow(nb, i, el("pre", "ro-code", src), runner);
      v.source = function () { return src; };
      return v;
    });
    const side = el("div", "ro-side");
    const inst = el("pre", "ro-mem ro-installed");
    const mem = el("pre", "ro-mem");
    side.append(el("p", "ro-label", "Installed in this environment (third-party)"), inst,
                el("p", "ro-label", "Imported in this session"), mem);
    const cells = buildKernelCells(root, views, panels, function () { return kernel; }, function (k) { kernel = k; });

    function panels() {
      inst.textContent = kernel.installed.length
        ? kernel.installed.join("\n") + (env === "colab" ? "\n(and hundreds more)" : "")
        : "(none: only Python's built-ins and standard library)";
      mem.textContent = kernel.names.length
        ? kernel.names.map(function (p) { return p[0] + "  →  " + p[1]; }).join("\n")
        : "(nothing imported yet)";
      later.textContent = ENVS[env].later;
    }
    const envSel = el("select", "ro-select");
    envSel.setAttribute("aria-label", "Where the notebook runs");
    Object.keys(ENVS).forEach(function (k) { const o = el("option", null, ENVS[k].label); o.value = k; envSel.append(o); });
    envSel.value = env;
    envSel.addEventListener("change", function () { env = envSel.value; kernel = importKernel(ENVS[env].installed); cells.clear(); });
    const where = el("div", "ro-presets");
    const whereLab = el("label", "ro-where", "Running in: ");
    whereLab.append(envSel);
    where.append(whereLab);

    function preset(order, tomorrow) {
      kernel = importKernel(ENVS[env].installed); cells.clear();
      order.forEach(cells.runCell);
      if (tomorrow) { kernel = nextSession(kernel, env); cells.clear(); cells.runCell(1); }
    }
    const presets = el("div", "ro-presets");
    presets.append(el("span", null, "Try:"));
    presets.append(
      button("Import before installing", function () { preset([0, 1]); }),
      button("Install, then import", function () { preset([2, 1]); }),
      button("Install today, import tomorrow", function () { preset([2, 1], true); }));
    const later = button("", function () { kernel = nextSession(kernel, env); cells.clear(); });
    const controls = el("div", "ro-controls");
    // Restarting the kernel keeps the machine, so installs stay, on Colab too.
    controls.append(button("Restart kernel", function () { kernel = nextSession(kernel, "laptop"); cells.clear(); }), later);
    const grid = el("div", "ro-grid");
    grid.append(nb, side);
    root.append(where, presets, grid, controls);
    panels();
  }

  // Wait for the page, so embeds further down than the script are found too.
  function init() {
    document.querySelectorAll(".run-order").forEach(function (root) {
      const mode = root.dataset.mode;
      if (mode === "display") buildDisplay(root);
      else if (mode === "imports") buildImports(root);
      else if (mode === "install") buildInstall(root);
      else build(root);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
