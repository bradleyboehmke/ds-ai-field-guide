// Error explorer, for the Evaluating Regression Models lesson.
//
// Markup:
//   <div class="error-explorer"></div>
//
// The eight ad weeks from the lesson, with the predictions of the line fitted to
// them. The learner picks a week and drags its actual sales up or down, or starts
// from a preset (as recorded, one big surprise, a low surprise, small misses). The
// predictions stay where the line put them, so only the misses change. Each week
// shows its miss as a bar, beside its squared miss, so one big miss can be seen to
// dominate the squares. Underneath is the code that prints MAE, RMSE and R², with
// what Python prints for the current values.
//
// predictions(), metrics() and printed() are exported and tested against
// scikit-learn in tests/widgets/error-explorer.test.js.
(function () {
  const AD = [500, 800, 1000, 1200, 1500, 1800, 2000, 2300];
  const RECORDED = [4400, 5600, 4900, 5300, 6300, 5800, 7100, 7800];
  const PRESETS = {
    recorded: { label: "As recorded", y: RECORDED.slice(),
      note: "The line's real misses: none bigger than $782, so RMSE sits a little above MAE." },
    "big surprise": { label: "One big surprise", y: [4400, 5600, 4900, 8300, 6300, 5800, 7100, 7800],
      note: "One week $2,700 above the line. MAE nearly doubles, RMSE more than doubles, and R² falls to 0.34." },
    "low surprise": { label: "A low surprise", y: [4400, 5600, 4900, 5300, 6300, 2800, 7100, 7800],
      note: "One week far below the line. Squared, its miss outweighs the other seven weeks together." },
    "small misses": { label: "Small misses", y: [4500, 5000, 5200, 5500, 6000, 6500, 6900, 7400],
      note: "Every week close to the line: MAE and RMSE nearly agree, and R² is close to 1." }
  };
  const ORDER = ["recorded", "big surprise", "low surprise", "small misses"];

  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }

  // The line LinearRegression fits to the recorded weeks, and its predictions.
  function predictions() {
    const mx = mean(AD), my = mean(RECORDED);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < AD.length; i++) { sxy += (AD[i] - mx) * (RECORDED[i] - my); sxx += (AD[i] - mx) ** 2; }
    const slope = sxy / sxx, intercept = my - slope * mx;
    return AD.map((x) => intercept + slope * x);
  }

  function metrics(y, pred) {
    const n = y.length, my = mean(y);
    let abs = 0, sq = 0, tot = 0;
    for (let i = 0; i < n; i++) {
      const e = y[i] - pred[i];
      abs += Math.abs(e); sq += e * e; tot += (y[i] - my) ** 2;
    }
    // scikit-learn's r2_score gives 1.0 for a perfect fit and 0.0 when the actual values don't vary.
    const r2 = tot === 0 ? (sq === 0 ? 1 : 0) : 1 - sq / tot;
    return { mae: abs / n, rmse: Math.sqrt(sq / n), r2: r2 };
  }

  // What the lesson's three print lines show: round() to a whole number, and R² to 2 places.
  function pyRound0(v) { return String(Math.round(v)); }
  function pyRound2(v) {
    const r = Math.round(v * 100) / 100;
    if (r === 0) return v < 0 ? "-0.0" : "0.0";
    const s = String(r);
    return s.includes(".") ? s : s + ".0";
  }
  function printed(y, pred) {
    const m = metrics(y, pred);
    return ["MAE:  " + pyRound0(m.mae), "RMSE: " + pyRound0(m.rmse), "R²:   " + pyRound2(m.r2)];
  }

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const money = (v) => (v < 0 ? "−$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US");

  function init(root) {
    const pred = predictions();
    const state = { y: RECORDED.slice(), week: 3 };
    const bar = h("div", "ee-presets"); root.appendChild(bar);
    const table = h("div", "ee-table"); root.appendChild(table);
    const ctl = h("label", "ee-slider");
    const ctlLabel = h("span", "ee-slabel"); ctl.appendChild(ctlLabel);
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: 2000, max: 10000, step: 100 });
    const ctlVal = h("span", "ee-val");
    ctl.appendChild(input); ctl.appendChild(ctlVal); root.appendChild(ctl);
    const code = h("pre", "ee-code"); root.appendChild(code);
    const note = h("p", "ee-note"); root.appendChild(note);
    let presetNote = PRESETS.recorded.note, active = "recorded";

    function render() {
      table.innerHTML = "";
      const head = h("div", "ee-row ee-head");
      ["Week", "Actual", "Predicted", "Miss", "Squared miss"].forEach((t) => head.appendChild(h("span", null, t)));
      table.appendChild(head);
      const errs = state.y.map((v, i) => v - pred[i]);
      const maxAbs = Math.max(...errs.map(Math.abs), 1), maxSq = maxAbs * maxAbs;
      errs.forEach((e, i) => {
        const row = h("button", "ee-row" + (i === state.week ? " on" : ""));
        row.type = "button";
        row.setAttribute("aria-label", "Week " + (i + 1) + ": actual " + money(state.y[i]) + ", miss " + money(e));
        row.appendChild(h("span", null, String(i + 1)));
        row.appendChild(h("span", null, money(state.y[i])));
        row.appendChild(h("span", "ee-muted", money(pred[i])));
        const missCell = h("span", "ee-bar-cell");
        const mb = h("span", "ee-bar ee-miss"); mb.style.width = (Math.abs(e) / maxAbs * 65) + "%";
        missCell.appendChild(mb); missCell.appendChild(h("span", "ee-bar-label", money(e)));
        row.appendChild(missCell);
        const sqCell = h("span", "ee-bar-cell");
        const sb = h("span", "ee-bar ee-sq"); sb.style.width = (e * e / maxSq * 100) + "%";
        sqCell.appendChild(sb);
        row.appendChild(sqCell);
        row.addEventListener("click", () => { state.week = i; render(); });
        table.appendChild(row);
      });
      ctlLabel.textContent = "Week " + (state.week + 1) + " actual";
      input.value = state.y[state.week];
      ctlVal.textContent = money(state.y[state.week]);
      code.innerHTML = "";
      code.appendChild(h("span", "ee-in",
        "print('MAE: ', round(mean_absolute_error(actual, predicted)))\n" +
        "print('RMSE:', round(root_mean_squared_error(actual, predicted)))\n" +
        "print('R²:  ', round(r2_score(actual, predicted), 2))"));
      code.appendChild(document.createTextNode("\n"));
      code.appendChild(h("span", "ee-out", printed(state.y, pred).join("\n")));
      note.textContent = active ? presetNote : "Squares grow fast: a miss twice as big has a squared miss four times as big.";
      bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.key === active));
    }
    ORDER.forEach((k) => {
      const b = h("button", "ee-chip", PRESETS[k].label); b.type = "button"; b.dataset.key = k;
      b.addEventListener("click", () => { state.y = PRESETS[k].y.slice(); active = k; presetNote = PRESETS[k].note; render(); });
      bar.appendChild(b);
    });
    input.addEventListener("input", () => { state.y[state.week] = Number(input.value); active = null; render(); });
    render();
  }

  function initAll() {
    document.querySelectorAll(".error-explorer").forEach((root) => {
      if (root.dataset.ready) return;
      root.dataset.ready = "1";
      init(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { AD: AD, RECORDED: RECORDED, PRESETS: PRESETS, ORDER: ORDER, predictions: predictions, metrics: metrics, printed: printed };
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
