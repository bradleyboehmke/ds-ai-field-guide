// Pipeline explorer, for the Preprocessing with Pipelines lesson.
//
// Markup:
//   <div class="pipeline-explorer"></div>
//
// The six training homes and two new homes from the lesson, in one table. The
// learner steps through the preprocessing a pipeline does: the raw data, filling in
// missing values (a median for the numbers, the constant 'None' for a missing garage
// type), one-hot encoding the garage type, and scaling the numbers. Each step marks
// the cells it changed, shows its scikit-learn code and what that code prints, and
// lists what the step learned and from which rows.
//
// A second control picks what each step is fitted on: the training homes only, as a
// pipeline does, or all eight homes, the leak. With all eight, the new homes help set
// the median, the categories and the scaling, and the new homes' own rows change.
//
// fitAll(), transformAll(), stepCode() and stepPrinted() are exported and tested
// against scikit-learn in tests/widgets/pipeline-explorer.test.js.
(function () {
  const HOMES = {
    living_area: [1656, 896, 1187, 894, 864, 1155],
    lot_frontage: [141, 80, null, 65, 70, 88],
    garage_type: ["Attchd", "Attchd", "Attchd", "Detchd", null, "Detchd"]
  };
  const NEW_HOMES = {
    living_area: [3279, 1502],
    lot_frontage: [47, null],
    garage_type: ["BuiltIn", "Attchd"]
  };
  const NUMERIC = ["living_area", "lot_frontage"];
  const STEPS = ["raw", "impute", "onehot", "scale"];

  function rows(fit) {
    const n = HOMES.living_area.length + (fit === "all" ? NEW_HOMES.living_area.length : 0);
    const col = (c) => HOMES[c].concat(NEW_HOMES[c]).slice(0, n);
    return { living_area: col("living_area"), lot_frontage: col("lot_frontage"), garage_type: col("garage_type") };
  }

  // The median of the values that aren't missing, as SimpleImputer computes it.
  function median(values) {
    const v = values.filter((x) => x !== null).sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  function mean(a) { let s = 0; for (const x of a) s += x; return s / a.length; }
  // StandardScaler's scale_: the standard deviation that divides by n, not n - 1.
  function std(a) { const m = mean(a); let s = 0; for (const x of a) s += (x - m) ** 2; return Math.sqrt(s / a.length); }

  // Everything each step learns, fitted on the training homes ("train") or on all
  // eight homes ("all").
  function fitAll(fit) {
    const r = rows(fit);
    const medians = NUMERIC.map((c) => median(r[c]));
    const filled = NUMERIC.map((c, k) => r[c].map((x) => (x === null ? medians[k] : x)));
    const garage = r.garage_type.map((g) => (g === null ? "None" : g));
    const categories = Array.from(new Set(garage)).sort();
    return { medians: medians, categories: categories, means: filled.map(mean), stds: filled.map(std) };
  }

  // All eight homes after a step, using what was learned. Each row is an object of
  // column name to value; one-hot columns are named garage_type_<category>.
  function transformAll(step, learned) {
    const r = rows("all");
    const out = [];
    for (let i = 0; i < r.living_area.length; i++) {
      const row = {};
      NUMERIC.forEach((c, k) => {
        let v = r[c][i];
        if (step !== "raw" && v === null) v = learned.medians[k];
        if (step === "scale") v = (v - learned.means[k]) / learned.stds[k];
        row[c] = v;
      });
      let g = r.garage_type[i];
      if (step !== "raw" && g === null) g = "None";
      if (step === "raw" || step === "impute") row.garage_type = g;
      else learned.categories.forEach((cat) => { row["garage_type_" + cat] = g === cat ? 1 : 0; });
      out.push(row);
    }
    return out;
  }

  // Python's repr of a float, and of a list of floats or strings.
  function pyFloat(v) { const s = String(v); return /[.eE]/.test(s) || /inf|nan/i.test(s) ? s : s + ".0"; }
  function pyList(a) { return "[" + a.map((v) => (typeof v === "string" ? "'" + v + "'" : pyFloat(v))).join(", ") + "]"; }
  // NumPy's .round(1): multiply, round half to even, divide.
  function npRound1(v) {
    const y = v * 10, f = Math.floor(y), d = y - f;
    const r = d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1);
    return r / 10;
  }

  // The code each step shows. The tests run these lines, in order, in Python.
  function stepCode(step, fit) {
    const data = fit === "all" ? "all_homes" : "homes";
    if (step === "raw") return fit === "all"
      ? ["all_homes = pd.concat([homes, new_homes])   # the 6 training homes and the 2 new ones"]
      : ["homes       # the 6 training homes", "new_homes   # the 2 homes to price"];
    if (step === "impute") return [
      "num_imputer = SimpleImputer(strategy='median').fit(" + data + "[['living_area', 'lot_frontage']])",
      "cat_imputer = SimpleImputer(strategy='constant', fill_value='None').fit(" + data + "[['garage_type']])",
      "print('Medians:', num_imputer.statistics_.tolist())"
    ];
    if (step === "onehot") return [
      "encoder = OneHotEncoder(handle_unknown='ignore', sparse_output=False)",
      "encoder.fit(cat_imputer.transform(" + data + "[['garage_type']]))",
      "print('Categories:', encoder.categories_[0].tolist())"
    ];
    return [
      "scaler = StandardScaler().fit(num_imputer.transform(" + data + "[['living_area', 'lot_frontage']]))",
      "print('Means:', scaler.mean_.round(1).tolist())",
      "print('Standard deviations:', scaler.scale_.round(1).tolist())"
    ];
  }

  // What that code prints.
  function stepPrinted(step, fit) {
    const l = fitAll(fit);
    if (step === "impute") return ["Medians: " + pyList(l.medians)];
    if (step === "onehot") return ["Categories: " + pyList(l.categories)];
    if (step === "scale") return ["Means: " + pyList(l.means.map(npRound1)), "Standard deviations: " + pyList(l.stds.map(npRound1))];
    return [];
  }

  // ---- page ----
  const LABELS = { raw: "1. Raw data", impute: "2. Fill in missing", onehot: "3. One-hot encode", scale: "4. Scale" };
  const NOTES = {
    raw: "Two gaps in lot_frontage and one in garage_type. In Ames, a missing garage type means the home has no garage.",
    impute: "Each missing lot_frontage gets the median the imputer learned. The missing garage type becomes the category 'None'. The imputer learned a median for living_area too, ready for a new home with a gap there.",
    onehot: "One 0/1 column per category the encoder learned. New home A has a 'BuiltIn' garage, which no training home has, so with handle_unknown='ignore' it gets a 0 in every garage column (dashed).",
    onehotAll: "One 0/1 column per category the encoder learned. Fitted on all 8 homes, the encoder saw new home A's 'BuiltIn' garage, so it gets a column no training home needs.",
    scale: "Each number becomes how many standard deviations it sits from the training mean. New home A's living area is far above any training home, so its value is far from 0."
  };

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function show(v) {
    if (v === null) return "NaN";
    if (typeof v === "string") return v;
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  }

  function learnedLines(step, fit) {
    const l = fitAll(fit);
    const from = fit === "all" ? "all 8 homes, new ones included" : "the 6 training homes";
    const out = [];
    if (step === "raw") return ["Nothing learned yet."];
    out.push("Learned from " + from + ":");
    out.push("median living_area " + l.medians[0] + ", median lot_frontage " + l.medians[1]);
    if (step === "onehot" || step === "scale") out.push("garage categories: " + l.categories.join(", "));
    if (step === "scale") out.push("means " + l.means.map((v) => v.toFixed(1)).join(" and ") + ", standard deviations " + l.stds.map((v) => v.toFixed(1)).join(" and "));
    return out;
  }

  function init(root) {
    let step = "raw", fit = "train";
    const bar1 = h("div", "pe-controls");
    bar1.appendChild(h("span", "pe-label", "Step"));
    STEPS.forEach((s) => {
      const b = h("button", "pe-chip", LABELS[s]); b.type = "button"; b.dataset.step = s;
      b.addEventListener("click", () => { step = s; render(); });
      bar1.appendChild(b);
    });
    const bar2 = h("div", "pe-controls");
    bar2.appendChild(h("span", "pe-label", "Fit on"));
    [["train", "Training homes only"], ["all", "All 8 homes (leak)"]].forEach(([k, t]) => {
      const b = h("button", "pe-chip", t); b.type = "button"; b.dataset.fit = k;
      b.addEventListener("click", () => { fit = k; render(); });
      bar2.appendChild(b);
    });
    root.appendChild(bar1);
    root.appendChild(bar2);
    const wrap = h("div", "pe-table-wrap"); root.appendChild(wrap);
    const learned = h("div", "pe-learned"); root.appendChild(learned);
    const pre = h("pre", "pe-code"); root.appendChild(pre);
    const note = h("p", "pe-note"); root.appendChild(note);

    function render() {
      bar1.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.step === step));
      bar2.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.fit === fit));
      const l = fitAll(fit);
      const table = transformAll(step, l);
      const before = STEPS.indexOf(step) > 0 ? transformAll(STEPS[STEPS.indexOf(step) - 1], l) : null;
      const cols = Object.keys(table[0]);
      const t = h("table", "pe-table");
      const head = h("tr");
      head.appendChild(h("th", null, ""));
      cols.forEach((c) => {
        const th = h("th");
        if (c.startsWith("garage_type_")) { th.appendChild(document.createTextNode("garage_type_")); th.appendChild(document.createElement("br")); th.appendChild(document.createTextNode(c.slice(12))); }
        else th.textContent = c;
        head.appendChild(th);
      });
      t.appendChild(head);
      const nTrain = HOMES.living_area.length;
      table.forEach((row, i) => {
        const tr = h("tr", i < nTrain ? "pe-train" : "pe-new" + (fit === "all" ? " pe-used" : ""));
        if (i === nTrain) tr.classList.add("pe-first-new");
        tr.appendChild(h("th", null, i < nTrain ? "home " + i : "new " + "AB"[i - nTrain]));
        cols.forEach((c) => {
          const td = h("td", null, show(row[c]));
          const changed = before && (!(c in before[i]) || before[i][c] !== row[c]);
          if (changed) td.classList.add("pe-changed");
          if (row[c] === null) td.classList.add("pe-missing");
          if (step === "onehot" || step === "scale") {
            if (c.startsWith("garage_type_") && i >= nTrain && cols.filter((k) => k.startsWith("garage_type_")).every((k) => row[k] === 0)) td.classList.add("pe-unknown");
          }
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      wrap.innerHTML = "";
      wrap.appendChild(t);
      learned.innerHTML = "";
      learnedLines(step, fit).forEach((line, k) => learned.appendChild(h(k ? "div" : "strong", null, line)));
      pre.innerHTML = "";
      pre.appendChild(h("span", "pe-in", stepCode(step, fit).join("\n")));
      const printed = stepPrinted(step, fit);
      if (printed.length) { pre.appendChild(document.createTextNode("\n")); pre.appendChild(h("span", "pe-out", printed.join("\n"))); }
      let text = step === "onehot" && fit === "all" ? NOTES.onehotAll : NOTES[step];
      if (fit === "all" && step !== "raw") text += " With all 8 homes, the new homes helped set these numbers: a leak. Compare them with the training-only fit.";
      note.textContent = text;
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".pipeline-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      HOMES: HOMES, NEW_HOMES: NEW_HOMES, STEPS: STEPS, median: median, fitAll: fitAll, transformAll: transformAll,
      stepCode: stepCode, stepPrinted: stepPrinted, pyList: pyList, npRound1: npRound1
    };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
