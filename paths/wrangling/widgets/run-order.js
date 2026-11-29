// Run-order explorer for the Jupyter Notebooks lesson.
//
// Markup: <div class="run-order"></div>
//
// A three-cell notebook. The learner runs cells in any order, restarts the
// kernel, or picks a preset. Each cell shows its execution count (In [n]) and
// the output Python would print, including the NameError when a cell runs
// before the cell that defines its names. A "Kernel memory" panel shows every
// variable the kernel holds, written the way Python's repr() writes it. The
// outputs were checked against real Python runs of the same three cells.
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

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { restart: restart, run: run, memory: memory, CELLS: CELLS };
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

  document.querySelectorAll(".run-order").forEach(build);
})();
