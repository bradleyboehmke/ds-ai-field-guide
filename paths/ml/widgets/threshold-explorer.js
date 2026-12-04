// Threshold explorer, for the Evaluating Classification Models lesson.
//
// Markup:
//   <div class="threshold-explorer" data-mode="matrix"></div>
//   <div class="threshold-explorer" data-mode="threshold"></div>
//
// The lesson's twenty scored customers (`scores`): whether each defaulted, and the
// model's chance of default, sorted from highest to lowest. A threshold flags every
// customer at or above it. Each customer is marked as a catch (true positive), a false
// alarm (false positive), a miss (false negative) or a true negative, and the four
// counts fill a confusion matrix laid out as scikit-learn prints it.
//
// matrix mode: presets for the model at 50% and for "Always No", and the
// confusion_matrix() and accuracy lines with what Python prints.
// threshold mode: a slider from 0.05 to 0.95, presets that teach (50%, 30%, the
// lowest threshold that catches every defaulter, a strict 80%), and the precision,
// recall and accuracy lines with what Python prints.
//
// counts(), printed() and the data are exported and tested against scikit-learn in
// tests/widgets/threshold-explorer.test.js.
(function () {
  const DEFAULTED = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const CHANCE = [0.91, 0.74, 0.62, 0.55, 0.41, 0.33, 0.27, 0.21, 0.18, 0.15,
                  0.12, 0.10, 0.08, 0.07, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01];
  // A threshold above every chance flags no one: the "Always No" model.
  const ALWAYS_NO = 1;
  const PRESETS = {
    matrix: [
      { label: "Model at 50%", t: 0.5, note: "Two catches, two false alarms, two misses: 16 of 20 right." },
      { label: "Always No", t: ALWAYS_NO, note: "No one flagged. Still 16 of 20 right, the same accuracy, and not one defaulter found." }
    ],
    threshold: [
      { label: "50%", t: 0.5, note: "The default: half the defaulters caught, and half the flags right." },
      { label: "30%", t: 0.3, note: "One more catch for one more false alarm. Recall rises to 0.75; precision holds at 0.5." },
      { label: "18%", t: 0.18, note: "The highest threshold that catches all four defaulters, at the price of five false alarms." },
      { label: "80%", t: 0.8, note: "Strict: every flag is right, so precision is 1.0, but three defaulters slip through." }
    ]
  };

  function counts(t) {
    let tp = 0, fp = 0, fn = 0, tn = 0;
    for (let i = 0; i < CHANCE.length; i++) {
      const flag = CHANCE[i] >= t;
      if (flag && DEFAULTED[i]) tp++;
      else if (flag) fp++;
      else if (DEFAULTED[i]) fn++;
      else tn++;
    }
    return { tp: tp, fp: fp, fn: fn, tn: tn };
  }

  // Python's round(num / den, 2) for a fraction, then how print() shows the float.
  // Rounds half to even, as Python does when the value is exactly halfway.
  function pyRound2(num, den) {
    if (den === 0) return "0.0";
    const f = Math.floor((100 * num) / den), rem = 100 * num - f * den;
    const n = 2 * rem < den ? f : 2 * rem > den ? f + 1 : (f % 2 === 0 ? f : f + 1);
    const s = String(n / 100);
    return s.includes(".") ? s : s + ".0";
  }
  // How numpy prints a 2x2 integer array: every number padded to the widest one.
  function npMatrix(c) {
    const w = Math.max(...[c.tn, c.fp, c.fn, c.tp].map((v) => String(v).length));
    const p = (v) => String(v).padStart(w, " ");
    return ["[[" + p(c.tn) + " " + p(c.fp) + "]", " [" + p(c.fn) + " " + p(c.tp) + "]]"];
  }
  // What the widget's code prints. Precision is undefined when nothing is flagged;
  // scikit-learn warns and returns 0.0.
  function printed(mode, t) {
    const c = counts(t), n = c.tp + c.fp + c.fn + c.tn;
    const acc = "Accuracy: " + pyRound2(c.tp + c.tn, n);
    if (mode === "matrix") return npMatrix(c).concat([acc]);
    return [
      "Precision: " + pyRound2(c.tp, c.tp + c.fp),
      "Recall:    " + pyRound2(c.tp, c.tp + c.fn),
      acc
    ];
  }
  function codeLines(mode, t) {
    const lines = [t > 0.99 ? "predicted = [0] * 20    # Always No"
      : "predicted = (scores['chance'] >= " + t.toFixed(2).replace(/0$/, "") + ").astype(int)"];
    if (mode === "matrix") lines.push("print(confusion_matrix(scores['defaulted'], predicted))");
    else {
      lines.push("print('Precision:', round(precision_score(scores['defaulted'], predicted), 2))");
      lines.push("print('Recall:   ', round(recall_score(scores['defaulted'], predicted), 2))");
    }
    lines.push("print('Accuracy:', round(accuracy_score(scores['defaulted'], predicted), 2))");
    return lines;
  }

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const GROUP = { tp: "Catch", fp: "False alarm", fn: "Miss", tn: "True negative" };

  function init(root) {
    const mode = root.dataset.mode === "matrix" ? "matrix" : "threshold";
    const state = { t: 0.5, note: PRESETS[mode][0].note };
    const bar = h("div", "te-presets"); root.appendChild(bar);
    const strip = h("div", "te-strip"); root.appendChild(strip);
    let input = null, val = null;
    if (mode === "threshold") {
      const ctl = h("label", "te-slider");
      ctl.appendChild(h("span", "te-slabel", "Threshold"));
      input = document.createElement("input");
      Object.assign(input, { type: "range", min: 0.05, max: 0.95, step: 0.01 });
      val = h("span", "te-val");
      ctl.appendChild(input); ctl.appendChild(val); root.appendChild(ctl);
      input.addEventListener("input", () => { state.t = Number(input.value); state.note = null; render(); });
    }
    const grid = h("div", "te-grid"); root.appendChild(grid);
    const code = h("pre", "te-code"); root.appendChild(code);
    const note = h("p", "te-note"); root.appendChild(note);

    PRESETS[mode].forEach((p) => {
      const b = h("button", "te-chip", p.label); b.type = "button"; b.dataset.t = p.t;
      b.addEventListener("click", () => { state.t = p.t; state.note = p.note; render(); });
      bar.appendChild(b);
    });

    function cell(cls, label, n) {
      const d = h("div", "te-cell " + cls);
      d.appendChild(h("span", "te-cell-n", String(n)));
      d.appendChild(h("span", "te-cell-label", label));
      return d;
    }

    function render() {
      const t = state.t, c = counts(t);
      strip.innerHTML = "";
      if (t <= 0.99 && c.tp + c.fp === 0) strip.appendChild(h("span", "te-cut", "cutoff " + t.toFixed(2)));
      CHANCE.forEach((p, i) => {
        const flag = p >= t;
        const g = flag ? (DEFAULTED[i] ? "tp" : "fp") : (DEFAULTED[i] ? "fn" : "tn");
        const chip = h("span", "te-cust te-" + g);
        chip.title = (DEFAULTED[i] ? "Defaulted" : "Paid") + ", chance " + p.toFixed(2) + ": " + GROUP[g];
        chip.appendChild(h("span", "te-chance", p.toFixed(2)));
        chip.appendChild(h("span", "te-actual", DEFAULTED[i] ? "default" : "paid"));
        strip.appendChild(chip);
        const next = CHANCE[i + 1];
        if (t <= 0.99 && p >= t && (next === undefined || next < t)) strip.appendChild(h("span", "te-cut", "cutoff " + t.toFixed(2)));
      });

      grid.innerHTML = "";
      grid.appendChild(h("span", "te-corner", ""));
      grid.appendChild(h("span", "te-colhead", "Predicted 0 (No)"));
      grid.appendChild(h("span", "te-colhead", "Predicted 1 (Yes)"));
      grid.appendChild(h("span", "te-rowhead", "Paid (0)"));
      grid.appendChild(cell("te-tn", "true negatives", c.tn));
      grid.appendChild(cell("te-fp", "false alarms", c.fp));
      grid.appendChild(h("span", "te-rowhead", "Defaulted (1)"));
      grid.appendChild(cell("te-fn", "misses", c.fn));
      grid.appendChild(cell("te-tp", "catches", c.tp));

      code.innerHTML = "";
      code.appendChild(h("span", "te-in", codeLines(mode, t).join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "te-out", printed(mode, t).join("\n")));

      if (input) { input.value = t; val.textContent = t.toFixed(2); }
      bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.t) === t));
      note.textContent = state.note ||
        (c.tp + c.fp === 0 ? "No one flagged, so precision is undefined: scikit-learn warns and prints 0.0."
          : c.fn === 0 ? "Every defaulter caught. Raise the threshold and see what it costs in recall."
          : "Flagged " + (c.tp + c.fp) + " of 20: " + c.tp + " catches and " + c.fp + " false alarms.");
    }
    render();
  }

  function initAll() {
    document.querySelectorAll(".threshold-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DEFAULTED: DEFAULTED, CHANCE: CHANCE, PRESETS: PRESETS, counts: counts, printed: printed, codeLines: codeLines };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
