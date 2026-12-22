// Threshold explorer, for the Evaluating Classification Models lesson.
//
// Markup:
//   <div class="threshold-explorer" data-mode="matrix"></div>
//   <div class="threshold-explorer" data-mode="threshold"></div>
//   <div class="threshold-explorer" data-mode="roc" data-preset="lesson"></div>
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
// roc mode is an Explainer for "Ranking customers by risk": AUC as the squares under
// the ROC staircase. The twenty customers sit as dots on a 0-1 chance axis (defaulters
// in red, payers in grey) with the 0.50 cutoff; below, the 4 x 16 grid has one square per
// defaulter-and-payer pair, and the staircase walks down the ranked list, up for a
// defaulter and right for a payer, with tied chances as one diagonal step. The area under
// it fills, so a pair in the right order is a filled square and a tie a half one. Readers
// drag a dot (or Tab to it and use the arrow keys) and the ranking re-sorts; hovering a
// square rings its two customers; "Walk the list" replays the staircase. data-preset is
// "lesson" (55/64), "perfect", "reversed" (1 - chance), "halved" (AUC stays, recall at
// 0.50 falls to 0) or "tie" (a defaulter level with a payer counts half). A preset's
// chances come from DATA, which scripts/build_widget_data.py writes from
// tests/widgets/classification.expected.json, recorded with roc_auc_score and roc_curve;
// a dragged state's AUC is the pair count rocHalves(), tested against roc_auc_score.
//
// counts(), printed() and the data are exported and tested against scikit-learn in
// tests/widgets/threshold-explorer.test.js, the roc mode's logic as `roc`.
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

  // ---------- roc mode (an Explainer) ----------
  // A preset's chances, AUC, ROC points and recall at 0.5, recorded with roc_auc_score,
  // roc_curve and recall_score by tests/widgets/classification_reference.py. Written by
  // scripts/build_widget_data.py threshold-explorer; don't edit by hand.
  const DATA = {"roc":{"lesson":{"chance":[0.91,0.74,0.62,0.55,0.41,0.33,0.27,0.21,0.18,0.15,0.12,0.1,0.08,0.07,0.05,0.04,0.03,0.02,0.02,0.01],"auc":0.859375,"fpr":[0.0,0.0,0.0625,0.0625,0.125,0.1875,0.1875,0.25,0.3125,0.3125,0.375,0.4375,0.5,0.5625,0.625,0.6875,0.75,0.8125,0.9375,1.0],"tpr":[0.0,0.25,0.25,0.5,0.5,0.5,0.75,0.75,0.75,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],"recall":0.5},"perfect":{"chance":[0.91,0.74,0.86,0.55,0.41,0.82,0.27,0.21,0.78,0.15,0.12,0.1,0.08,0.07,0.05,0.04,0.03,0.02,0.02,0.01],"auc":1.0,"fpr":[0.0,0.0,0.0,0.0,0.0,0.0625,0.125,0.1875,0.25,0.3125,0.375,0.4375,0.5,0.5625,0.625,0.6875,0.75,0.8125,0.9375,1.0],"tpr":[0.0,0.25,0.5,0.75,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],"recall":1.0},"reversed":{"chance":[0.08999999999999997,0.26,0.38,0.44999999999999996,0.5900000000000001,0.6699999999999999,0.73,0.79,0.8200000000000001,0.85,0.88,0.9,0.92,0.9299999999999999,0.95,0.96,0.97,0.98,0.98,0.99],"auc":0.140625,"fpr":[0.0,0.0625,0.1875,0.25,0.3125,0.375,0.4375,0.5,0.5625,0.625,0.6875,0.6875,0.75,0.8125,0.8125,0.875,0.9375,0.9375,1.0,1.0],"tpr":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.25,0.25,0.25,0.5,0.5,0.5,0.75,0.75,1.0],"recall":0.5},"halved":{"chance":[0.455,0.37,0.31,0.275,0.205,0.165,0.135,0.105,0.09,0.075,0.06,0.05,0.04,0.035,0.025,0.02,0.015,0.01,0.01,0.005],"auc":0.859375,"fpr":[0.0,0.0,0.0625,0.0625,0.125,0.1875,0.1875,0.25,0.3125,0.3125,0.375,0.4375,0.5,0.5625,0.625,0.6875,0.75,0.8125,0.9375,1.0],"tpr":[0.0,0.25,0.25,0.5,0.5,0.5,0.75,0.75,0.75,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],"recall":0.0},"tie":{"chance":[0.91,0.74,0.62,0.55,0.41,0.33,0.27,0.21,0.15,0.15,0.12,0.1,0.08,0.07,0.05,0.04,0.03,0.02,0.02,0.01],"auc":0.8515625,"fpr":[0.0,0.0,0.0625,0.0625,0.125,0.1875,0.1875,0.25,0.3125,0.375,0.4375,0.5,0.5625,0.625,0.6875,0.75,0.8125,0.9375,1.0],"tpr":[0.0,0.25,0.25,0.5,0.5,0.5,0.75,0.75,0.75,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],"recall":0.5}}};

  const ROC_CUT = 0.5;
  // base: what the chances start from. "scores" is the lesson's column; "halved" and
  // "reversed" are one pandas expression on it. edits are .loc lines on top of the base.
  const ROC_PRESETS = [
    { key: "lesson", label: "the lesson's twenty", base: "scores", edits: {} },
    { key: "perfect", label: "perfect ranking", base: "scores", edits: { 2: 0.86, 5: 0.82, 8: 0.78 } },
    { key: "reversed", label: "reversed", base: "reversed", edits: {} },
    { key: "halved", label: "halve every chance", base: "halved", edits: {} },
    { key: "tie", label: "a tie", base: "scores", edits: { 8: 0.15 } }
  ];
  const ROC_NOTES = {
    lesson: "The lesson's twenty. 55 of the 64 pairs have the defaulter ranked higher. The 9 empty squares are payers ranked above a defaulter: one above 0.62, three above 0.33 and five above 0.18.",
    perfect: "The three lower defaulters move above the riskiest payer, to 0.86, 0.82 and 0.78. The curve climbs straight up first and fills all 64 squares: AUC 1.0.",
    reversed: "Every chance flipped to 1 − chance, so the list runs upside down. Only the 9 pairs that were in the wrong order are now in the right one: 9 of 64.",
    halved: "Every chance halved. The order hasn't changed, so the same 55 squares fill and AUC stays 0.859. But no one reaches 0.50 any more, so recall at that cutoff falls from 0.5 to 0.",
    tie: "The defaulter at 0.18 moves down to 0.15, level with a payer. That pair is neither right nor wrong: the curve crosses its square diagonally, and it counts as half. 54.5 of 64."
  };
  const ROC_BASES = {
    scores: { line: null, chance: function () { return CHANCE.slice(); } },
    halved: { line: "chance = scores['chance'] / 2", chance: function () { return CHANCE.map(function (v) { return v / 2; }); } },
    reversed: { line: "chance = 1 - scores['chance']", chance: function () { return CHANCE.map(function (v) { return 1 - v; }); } }
  };

  function rocFind(key) { return ROC_PRESETS.find(function (p) { return p.key === key; }); }
  // The chances a preset's code builds, worked out here. The page loads DATA's recorded
  // copy instead; the tests check the two agree.
  function rocBuild(key) {
    const p = rocFind(key), c = ROC_BASES[p.base].chance();
    Object.keys(p.edits).forEach(function (i) { c[Number(i)] = p.edits[i]; });
    return c;
  }
  // A state is { key, base, chance }: the preset it came from, what its chances start
  // from, and the twenty chances on screen, in the lesson's row order.
  function rocPreset(key) {
    const p = rocFind(key) || ROC_PRESETS[0], rec = DATA.roc && DATA.roc[p.key];
    return { key: p.key, base: p.base, chance: rec ? rec.chance.slice() : rocBuild(p.key) };
  }

  // Row numbers ranked from the highest chance down. Equal chances keep row order.
  function rocRank(chance, want) {
    const rows = [];
    for (let i = 0; i < chance.length; i++) if (DEFAULTED[i] === want) rows.push(i);
    return rows.sort(function (a, b) { return chance[b] - chance[a] || a - b; });
  }

  // The 4 × 16 pairs: grid[r][c] is the r-th riskiest defaulter against the c-th
  // riskiest payer. 1 when the defaulter's chance is higher, 0.5 for a tie, 0 when lower.
  function rocPairs(chance) {
    const d = rocRank(chance, 1), p = rocRank(chance, 0);
    return { defaulters: d, payers: p, grid: d.map(function (i) {
      return p.map(function (j) { return chance[i] > chance[j] ? 1 : chance[i] === chance[j] ? 0.5 : 0; });
    }) };
  }
  // Pairs in the right order, counted in halves: AUC = halves ÷ 128.
  function rocHalves(chance) {
    let n = 0;
    rocPairs(chance).grid.forEach(function (row) { row.forEach(function (v) { n += 2 * v; }); });
    return n;
  }
  function rocAuc(chance) { return rocHalves(chance) / 128; }

  // The walk down the list: one step per customer, riskiest first. A defaulter steps up
  // (one more caught), a payer steps right (one more false alarm). Customers with equal
  // chances share a threshold, so their group is one straight, diagonal step, as
  // roc_curve draws it; each customer in it moves a share of the way along. Returns 21
  // points as [payers flagged, defaulters caught], and who each step is.
  function rocWalk(chance) {
    const order = chance.map(function (_, i) { return i; })
      .sort(function (a, b) { return chance[b] - chance[a] || a - b; });
    const pts = [[0, 0]], who = [];
    let fp = 0, tp = 0, k = 0;
    while (k < order.length) {
      let end = k;
      while (end + 1 < order.length && chance[order[end + 1]] === chance[order[k]]) end++;
      const group = order.slice(k, end + 1);
      let a = 0, b = 0;
      group.forEach(function (i) { if (DEFAULTED[i]) a++; else b++; });
      group.forEach(function (i, n) {
        const f = (n + 1) / group.length;
        pts.push([fp + b * f, tp + a * f]);
        who.push(i);
      });
      fp += b; tp += a; k = end + 1;
    }
    return { points: pts, who: who };
  }
  // The ROC curve's corners, one per distinct chance, as roc_curve(drop_intermediate=False)
  // gives them: false alarm rate and recall.
  function rocCurve(chance) {
    const w = rocWalk(chance), fpr = [0], tpr = [0];
    w.points.forEach(function (pt, n) {
      if (n === 0) return;
      const i = w.who[n - 1], next = w.who[n];
      if (next !== undefined && chance[next] === chance[i]) return;
      fpr.push(pt[0] / 16); tpr.push(pt[1] / 4);
    });
    return { fpr: fpr, tpr: tpr };
  }
  // Who the 0.50 cutoff flags: defaulters caught and payers flagged.
  function rocAtCut(chance) {
    let tp = 0, fp = 0;
    chance.forEach(function (v, i) { if (v >= ROC_CUT) { if (DEFAULTED[i]) tp++; else fp++; } });
    return { tp: tp, fp: fp };
  }

  // How Python prints a float: repr, with ".0" on whole numbers.
  function pyFloat(v) {
    const s = String(v);
    return /[.e]/.test(s) ? s : s + ".0";
  }
  // round(num / den, digits) for whole num and den, half to even as Python rounds
  // (num / den is exact in binary here, so a halfway value really is halfway).
  function pyRoundFrac(num, den, digits) {
    const k = Math.pow(10, digits), f = Math.floor((num * k) / den), rem = num * k - f * den;
    const n = 2 * rem < den ? f : 2 * rem > den ? f + 1 : (f % 2 === 0 ? f : f + 1);
    return pyFloat(n / k);
  }
  function rocAucText(chance) { return pyRoundFrac(rocHalves(chance), 128, 3); }
  // A count of pairs, in halves, as people write it: 55, 54.5.
  function rocCount(halves) { return halves % 2 ? String((halves - 1) / 2) + ".5" : String(halves / 2); }
  // A chance as the canvas shows it: two places, or three when halving made them.
  function rocChance(v) {
    const r = Math.round(v * 1000) / 1000;
    return Math.abs(r * 100 - Math.round(r * 100)) < 1e-9 ? r.toFixed(2) : r.toFixed(3);
  }

  function rocCode(s) {
    const base = ROC_BASES[s.base], start = base.chance();
    const edited = [];
    s.chance.forEach(function (v, i) { if (v !== start[i]) edited.push(i); });
    const print = function (col) { return "print(round(roc_auc_score(scores['defaulted'], " + col + "), 3))"; };
    if (!base.line && edited.length === 0) return [print("scores['chance']")];
    const lines = [base.line || "chance = scores['chance'].copy()"];
    edited.forEach(function (i) { lines.push("chance.loc[" + i + "] = " + pyFloat(s.chance[i])); });
    lines.push(print("chance"));
    return lines;
  }
  function rocPrinted(s) { return [rocAucText(s.chance)]; }

  function rocGauge(s) {
    const n = rocHalves(s.chance);
    return "AUC = " + rocCount(n) + " ÷ 64 = " + rocAucText(s.chance);
  }
  function rocLive(s) {
    const g = rocPairs(s.chance);
    let ties = 0;
    g.grid.forEach(function (row) { row.forEach(function (v) { if (v === 0.5) ties++; }); });
    const c = rocAtCut(s.chance);
    return rocGauge(s) + ": " + rocCount(rocHalves(s.chance)) + " of 64 defaulter-and-payer pairs in the right order" +
      (ties ? ", with " + ties + (ties === 1 ? " tie" : " ties") + " counted as half" : "") +
      ". At the 0.50 cutoff: " + c.tp + " of 4 defaulters caught (recall " + pyRoundFrac(c.tp, 4, 2) +
      "), " + c.fp + " of 16 who paid flagged.";
  }

  const ROC = { DATA: DATA, PRESETS: ROC_PRESETS, NOTES: ROC_NOTES, CUT: ROC_CUT, build: rocBuild, preset: rocPreset,
                rank: rocRank, pairs: rocPairs, halves: rocHalves, auc: rocAuc, walk: rocWalk, curve: rocCurve,
                atCut: rocAtCut, pyFloat: pyFloat, pyRoundFrac: pyRoundFrac, chanceText: rocChance,
                code: rocCode, printed: rocPrinted, gauge: rocGauge, live: rocLive };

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

  // ---------- roc mode: the page ----------
  const NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const W = 600, H = 424;
  const SX0 = 84, SX1 = 584, DY = 60, PY = 116, AXY = 128, ROW = 10;
  const GX0 = 84, GW = 320, GX1 = GX0 + GW, GY0 = 182, GH = 200, GY1 = GY0 + GH, CW = GW / 16, RH = GH / 4;
  const sx = function (v) { return SX0 + v * (SX1 - SX0); };
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  let rocMounted = 0;

  // Where each dot sits: its chance across, and a row in its lane so dots closer
  // than a dot's width stack instead of hiding each other.
  function dotRows(chance) {
    const y = new Array(chance.length);
    [1, 0].forEach(function (want) {
      const rows = [];
      chance.map(function (_, i) { return i; }).filter(function (i) { return DEFAULTED[i] === want; })
        .sort(function (a, b) { return chance[a] - chance[b] || a - b; })
        .forEach(function (i) {
          const x = sx(chance[i]);
          let r = 0;
          while (r < 4 && (rows[r] !== undefined && x - rows[r] < 9.5)) r++;
          rows[r] = x;
          y[i] = (want ? DY : PY) - r * ROW;
        });
    });
    return y;
  }

  function initRoc(root) {
    const id = ++rocMounted;
    const start = rocFind(root.dataset.preset) ? root.dataset.preset : "lesson";
    let state = rocPreset(start), drawn = null, anim = 0, dragging = null, focusDot = null, hover = null, walking = false;

    const bar = h("div", "te-presets"); root.appendChild(bar);
    const presetButtons = ROC_PRESETS.map(function (p) {
      const b = h("button", "te-chip", p.label); b.type = "button"; b.dataset.key = p.key;
      b.addEventListener("click", function () { load(p.key); });
      bar.appendChild(b);
      return b;
    });
    const bar2 = h("div", "te-presets");
    const walkButton = h("button", "te-chip", "Walk the list"); walkButton.type = "button";
    const resetButton = h("button", "te-chip", "reset"); resetButton.type = "button";
    bar2.appendChild(walkButton); bar2.appendChild(resetButton); root.appendChild(bar2);
    walkButton.addEventListener("click", function () { walk(); });
    resetButton.addEventListener("click", function () { load(state.key); });

    const chart = s("svg", { viewBox: "0 0 " + W + " " + H, class: "te-roc", role: "group",
      "aria-label": "The twenty customers on a chance-of-default axis, and the ROC curve over the grid of 64 defaulter-and-payer pairs, with the squares under it filled",
      "aria-describedby": "te-roc-live-" + id });
    const axis = s("g", { class: "te-roc-axis", "aria-hidden": "true" });
    const gridBg = s("rect", { x: GX0, y: GY0, width: GW, height: GH, class: "te-roc-above", "aria-hidden": "true" });
    const area = s("polygon", { class: "te-roc-area", "aria-hidden": "true" });
    const cells = s("g", { class: "te-roc-cells", "aria-hidden": "true" });
    const diag = s("line", { x1: GX0, y1: GY1, x2: GX1, y2: GY0, class: "te-roc-diag", "aria-hidden": "true" });
    const curve = s("polyline", { class: "te-roc-curve", "aria-hidden": "true" });
    const cutDot = s("circle", { r: 6, class: "te-roc-cutpt", "aria-hidden": "true" });
    const cutLine = s("line", { x1: sx(ROC_CUT), x2: sx(ROC_CUT), y1: 22, y2: AXY, class: "te-roc-cutline", "aria-hidden": "true" });
    const dots = s("g");
    const side = s("g", { class: "te-roc-side", "aria-hidden": "true" });
    [axis, gridBg, area, cells, diag, curve, cutDot, cutLine, dots, side].forEach(function (e) { chart.appendChild(e); });
    root.appendChild(chart);

    const gauge = h("p", "te-gauge"); root.appendChild(gauge);
    const code = h("pre", "te-code"); root.appendChild(code);
    const note = h("p", "te-note"); root.appendChild(note);
    const hint = h("p", "te-hint"); hint.id = "te-roc-hint-" + id; root.appendChild(hint);
    hint.textContent = "Drag a customer's dot along the chance axis, or Tab to it and use the left and right arrows: 0.01 a press, 0.1 with Shift. Hover a square to see its pair. A focused dot lights up its own pairs.";
    const live = h("p", "te-live"); live.id = "te-roc-live-" + id; live.setAttribute("aria-live", "polite"); root.appendChild(live);

    // Axes, drawn once.
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
      axis.appendChild(s("line", { x1: sx(t), x2: sx(t), y1: AXY, y2: AXY + 4, class: "te-roc-tick" }));
      axis.appendChild(s("text", { x: sx(t), y: AXY + 16, "text-anchor": "middle" }, String(t)));
      axis.appendChild(s("text", { x: GX0 + t * GW, y: GY1 + 15, "text-anchor": "middle" }, String(t)));
      axis.appendChild(s("text", { x: GX0 - 6, y: GY1 - t * GH + 4, "text-anchor": "end" }, String(t)));
    });
    axis.appendChild(s("line", { x1: SX0, x2: SX1, y1: AXY, y2: AXY, class: "te-roc-tick" }));
    axis.appendChild(s("text", { x: SX1, y: AXY + 30, "text-anchor": "end", class: "te-roc-label" }, "chance of default →"));
    axis.appendChild(s("text", { x: SX0 - 12, y: DY + 4, "text-anchor": "end", class: "te-roc-lane te-roc-lane-d" }, "defaulted"));
    axis.appendChild(s("text", { x: SX0 - 12, y: PY + 4, "text-anchor": "end", class: "te-roc-lane" }, "paid"));
    axis.appendChild(s("text", { x: sx(ROC_CUT), y: 16, "text-anchor": "middle", class: "te-roc-cuttext" }, "cutoff 0.50"));
    axis.appendChild(s("text", { x: GX0 + GW / 2, y: GY1 + 32, "text-anchor": "middle", class: "te-roc-label" }, "false alarm rate (16 who paid) →"));
    axis.appendChild(s("text", { transform: "translate(" + (GX0 - 36) + " " + (GY0 + GH / 2) + ") rotate(-90)", "text-anchor": "middle", class: "te-roc-label" }, "recall (4 defaulters) →"));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 16; c++) {
        const cell = s("rect", { x: GX0 + c * CW, y: GY1 - (r + 1) * RH, width: CW, height: RH, class: "te-roc-cell" });
        cell.dataset.r = r; cell.dataset.c = c;
        cells.appendChild(cell);
      }
    }
    // The side panel: a key, and the hovered pair.
    const key = [["te-roc-key-in", "right order: 1"], ["te-roc-key-tie", "tie: ½"], ["te-roc-key-out", "wrong order: 0"]];
    key.forEach(function (k, n) {
      side.appendChild(s("rect", { x: 428, y: GY0 + 4 + n * 22, width: 14, height: 14, class: k[0] }));
      side.appendChild(s("text", { x: 448, y: GY0 + 15 + n * 22 }, k[1]));
    });
    side.appendChild(s("circle", { cx: 435, cy: GY0 + 82, r: 5, class: "te-roc-cutpt" }));
    side.appendChild(s("text", { x: 448, y: GY0 + 86 }, "cutoff 0.50"));
    const info = [0, 1, 2].map(function (n) { const t = s("text", { x: 428, y: GY0 + 128 + n * 18, class: "te-roc-info" }); side.appendChild(t); return t; });

    const dotEls = CHANCE.map(function (_, i) {
      const g = s("g", { class: "te-roc-dot " + (DEFAULTED[i] ? "te-roc-d" : "te-roc-p"), tabindex: "0", role: "img",
        "aria-roledescription": "movable point", "aria-describedby": hint.id });
      g.dataset.i = i;
      g.appendChild(s("circle", { r: 12, class: "te-roc-hit" }));
      g.appendChild(s("circle", { r: 4.5, class: "te-roc-mark" }));
      dots.appendChild(g);
      return g;
    });

    // What's on screen: dot positions, the walk's 21 points and the cutoff's point, in pixels.
    function target() {
      const ys = dotRows(state.chance), w = rocWalk(state.chance), c = rocAtCut(state.chance);
      return { x: state.chance.map(sx), y: ys,
               pts: w.points.map(function (p) { return [GX0 + p[0] * CW, GY1 - p[1] * RH]; }),
               cut: [GX0 + c.fp * CW, GY1 - c.tp * RH] };
    }

    // upto: how many steps of the walk to draw (20 is all of it).
    function paint(g, upto) {
      const n = upto === undefined ? 20 : upto, whole = Math.floor(n), part = n - whole;
      const pts = g.pts.slice(0, whole + 1);
      if (part > 0 && whole < 20) {
        const a = g.pts[whole], b = g.pts[whole + 1];
        pts.push([a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]);
      }
      curve.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" "));
      const last = pts[pts.length - 1];
      area.setAttribute("points", pts.concat([[last[0], GY1]]).map(function (p) { return p.join(","); }).join(" "));
      cutDot.setAttribute("cx", g.cut[0]); cutDot.setAttribute("cy", g.cut[1]);
      cutDot.style.display = n >= 20 ? "" : "none";
      for (let i = 0; i < 20; i++) dotEls[i].setAttribute("transform", "translate(" + g.x[i] + "," + g.y[i] + ")");
    }

    function cellsFor(pairs) {
      // Marks for the hover and focus links: which cells belong to the focused customer.
      const hl = {};
      if (focusDot !== null) {
        const r = pairs.defaulters.indexOf(focusDot), c = pairs.payers.indexOf(focusDot);
        for (let k = 0; k < 16 && r >= 0; k++) hl[r + ":" + k] = true;
        for (let k = 0; k < 4 && c >= 0; k++) hl[k + ":" + c] = true;
      }
      cells.childNodes.forEach(function (cell) {
        const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
        cell.classList.toggle("te-roc-hl", !!hl[r + ":" + c]);
        cell.classList.toggle("te-roc-hover", !!hover && hover.r === r && hover.c === c);
        cell.classList.toggle("te-roc-tiecell", pairs.grid[r][c] === 0.5);
      });
    }

    function links() {
      const pairs = rocPairs(state.chance);
      cellsFor(pairs);
      const ring = {};
      if (hover) { ring[pairs.defaulters[hover.r]] = true; ring[pairs.payers[hover.c]] = true; }
      dotEls.forEach(function (d, i) { d.classList.toggle("te-roc-ring", !!ring[i]); });
      if (hover) {
        const di = pairs.defaulters[hover.r], pi = pairs.payers[hover.c], v = pairs.grid[hover.r][hover.c];
        info[0].textContent = "defaulter at " + rocChance(state.chance[di]);
        info[1].textContent = "paid at " + rocChance(state.chance[pi]);
        info[2].textContent = v === 1 ? "right order: 1" : v === 0.5 ? "tie: ½" : "wrong order: 0";
      } else {
        info[0].textContent = "Hover a square"; info[1].textContent = "to see its pair."; info[2].textContent = "";
      }
    }

    function readout(announce) {
      const p = rocFind(state.key), rec = rocPreset(state.key).chance;
      const edited = rec.some(function (v, i) { return v !== state.chance[i]; });
      gauge.textContent = rocGauge(state);
      code.innerHTML = "";
      code.appendChild(h("span", "te-in", rocCode(state).join("\n")));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "te-out", rocPrinted(state).join("\n")));
      note.textContent = edited ? "Your edited chances, starting from " + p.label + ". A dot that passes another customer's flips their square; one that moves without passing anyone leaves AUC alone." : ROC_NOTES[state.key];
      dotEls.forEach(function (d, i) {
        d.setAttribute("aria-label", (DEFAULTED[i] ? "Defaulted" : "Paid") + ", row " + i + ", chance " + rocChance(state.chance[i]));
      });
      presetButtons.forEach(function (b) {
        const on = b.dataset.key === state.key && !edited;
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      });
      links();
      if (announce) live.textContent = rocLive(state);
    }

    function stop() { cancelAnimationFrame(anim); walking = false; walkButton.setAttribute("aria-pressed", "false"); }

    function animate(to) {
      stop();
      const from = drawn;
      if (!from || reduced()) { paint(to); drawn = to; return; }
      const t0 = performance.now(), dur = 700;
      function step(now) {
        const t = ease(Math.min(1, (now - t0) / dur));
        const lerp = function (a, b) { return a + (b - a) * t; };
        const g = { x: to.x.map(function (v, i) { return lerp(from.x[i], v); }),
                    y: to.y.map(function (v, i) { return lerp(from.y[i], v); }),
                    pts: to.pts.map(function (p, i) { return [lerp(from.pts[i][0], p[0]), lerp(from.pts[i][1], p[1])]; }),
                    cut: [lerp(from.cut[0], to.cut[0]), lerp(from.cut[1], to.cut[1])] };
        paint(g); drawn = t < 1 ? g : to;
        if (t < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    // Replay the walk down the list, one customer at a time, lighting each as it steps.
    function walk() {
      stop();
      const to = target();
      drawn = to;
      if (reduced()) { paint(to); return; }
      const order = rocWalk(state.chance).who, t0 = performance.now(), dur = 2400;
      walking = true; walkButton.setAttribute("aria-pressed", "true");
      live.textContent = "Walking down the list from the riskiest customer: up for each defaulter, right for each customer who paid.";
      function step(now) {
        const t = Math.min(1, (now - t0) / dur), n = t * 20;
        paint(to, n);
        const cur = Math.min(19, Math.floor(n));
        dotEls.forEach(function (d, i) { d.classList.toggle("te-roc-now", t < 1 && order[cur] === i); });
        if (t < 1) anim = requestAnimationFrame(step);
        else { stop(); live.textContent = rocLive(state); }
      }
      anim = requestAnimationFrame(step);
    }

    function load(key) {
      state = rocPreset(key);
      hover = null;
      readout(true);
      animate(target());
    }

    // Edits redraw at once: the reader's hand is the motion.
    function change(announce) {
      stop();
      dotEls.forEach(function (d) { d.classList.remove("te-roc-now"); });
      const to = target();
      paint(to); drawn = to;
      readout(announce);
    }
    function setChance(i, v) { state.chance[i] = Math.max(0, Math.min(1, Math.round(v * 100) / 100)); }

    function toSvg(evt) {
      const m = chart.getScreenCTM().inverse(), p = chart.createSVGPoint();
      p.x = evt.clientX; p.y = evt.clientY;
      return p.matrixTransform(m);
    }
    function dotOf(t) { const g = t.closest && t.closest(".te-roc-dot"); return g ? Number(g.dataset.i) : null; }

    chart.addEventListener("pointerdown", function (evt) {
      if (!evt.isPrimary || evt.button !== 0) return;
      const i = dotOf(evt.target);
      if (i === null) return;
      evt.preventDefault();
      dragging = i;
      chart.setPointerCapture(evt.pointerId);
      dotEls[i].focus({ preventScroll: true });
    });
    chart.addEventListener("pointermove", function (evt) {
      if (dragging !== null) {
        setChance(dragging, (toSvg(evt).x - SX0) / (SX1 - SX0));
        change(false);
        return;
      }
      const cell = evt.target.closest && evt.target.closest(".te-roc-cell");
      const next = cell ? { r: Number(cell.dataset.r), c: Number(cell.dataset.c) } : null;
      if ((next && (!hover || hover.r !== next.r || hover.c !== next.c)) || (!next && hover)) { hover = next; links(); }
    });
    chart.addEventListener("pointerleave", function () { if (hover) { hover = null; links(); } });
    function drop() { if (dragging === null) return; dragging = null; readout(true); }
    chart.addEventListener("pointerup", drop);
    chart.addEventListener("pointercancel", drop);
    chart.addEventListener("focusin", function (evt) { const i = dotOf(evt.target); focusDot = i; links(); });
    chart.addEventListener("focusout", function () { focusDot = null; links(); });
    chart.addEventListener("keydown", function (evt) {
      const i = dotOf(evt.target);
      if (i === null) return;
      const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[evt.key];
      if (!dir) return;
      evt.preventDefault();
      // Step to the next hundredth, or tenth with Shift, so 0.455 goes to 0.46 or 0.45.
      const by = evt.shiftKey ? 10 : 1, v = state.chance[i] * 100;
      const next = dir > 0 ? Math.floor((v + 1e-6) / by) * by + by : Math.ceil((v - 1e-6) / by) * by - by;
      setChance(i, next / 100);
      change(true);
    });

    load(start);
  }

  function initAll() {
    document.querySelectorAll(".threshold-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      if (root.dataset.mode === "roc") initRoc(root);
      else init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DEFAULTED: DEFAULTED, CHANCE: CHANCE, PRESETS: PRESETS, counts: counts, printed: printed, codeLines: codeLines,
                       roc: ROC };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
