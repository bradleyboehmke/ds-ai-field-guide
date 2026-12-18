// Gate explorer, for Running the Reference System.
//
// Markup:
//   <div class="gate-explorer" data-start="0.05"></div>
//
// The reference system's promotion gate, applied to the one candidate the lesson's Modify
// step trains (learning_rate 0.1) against the first champion (learning_rate 0.05). The reader
// moves max_worse_relative with a slider. Each gated operator's row shows the champion's and
// the candidate's MAPE, the limit (champion × (1 + max_worse_relative)) and whether the
// candidate stays within it. Underneath, the gate's two rules and the reason line the pipeline
// prints, worded as grid_forecast/evaluate.py words it.
//
// The MAPEs were recorded from grid-demand-forecasting at commit b28b8ae, by running the
// lesson notebook's Modify cells (pipeline.run() with learning_rate 0.1) and reading the
// run's mape.champion.* and mape.candidate.* metrics from MLflow. They match the lesson's numbers: NEVP 3.49% to 3.67% against a 5% limit of
// 3.66%, and a mean of 3.852% against 3.895%. Only the five gated operators count; SRP is
// left out of the gate (in_gate: false).
//
// The data and the gate are exported and tested in tests/widgets/.
(function () {
  const OPERATORS = ["ERCOT", "PJM", "PSCO", "NEVP", "CAISO"];
  // MAPE (%) by operator, to five decimals as MLflow logged them.
  const CHAMPION = { ERCOT: 3.38630, PJM: 3.28962, PSCO: 5.65715, NEVP: 3.48503, CAISO: 3.65494 };
  const CANDIDATE = { ERCOT: 3.42415, PJM: 3.21428, PSCO: 5.50203, NEVP: 3.66935, CAISO: 3.44881 };

  function mean(values) {
    return values.reduce(function (a, b) { return a + b; }, 0) / values.length;
  }

  // Python's f"{x:.0%}" for the reason line: 0.05 -> "5%".
  function pct0(x) {
    return Math.round(x * 100) + "%";
  }

  // The same rule as grid_forecast.evaluate.gate.
  function gate(maxWorseRelative) {
    const rows = OPERATORS.map(function (op) {
      const limit = CHAMPION[op] * (1 + maxWorseRelative);
      return { operator: op, champion: CHAMPION[op], candidate: CANDIDATE[op], limit: limit, within: CANDIDATE[op] <= limit };
    });
    const meanCandidate = mean(rows.map(function (r) { return r.candidate; }));
    const meanChampion = mean(rows.map(function (r) { return r.champion; }));
    const worse = rows.filter(function (r) { return !r.within; }).map(function (r) { return r.operator; });
    let passed, reason;
    if (meanCandidate >= meanChampion) {
      passed = false;
      reason = "mean MAPE " + meanCandidate.toFixed(3) + "% doesn't beat the champion's " + meanChampion.toFixed(3) + "%";
    } else if (worse.length) {
      passed = false;
      reason = "more than " + pct0(maxWorseRelative) + " worse than the champion for " + worse.join(", ");
    } else {
      passed = true;
      reason = "mean MAPE " + meanCandidate.toFixed(3) + "% beats the champion's " + meanChampion.toFixed(3) +
        "%, and no gated operator is more than " + pct0(maxWorseRelative) + " worse";
    }
    return { rows: rows, meanCandidate: meanCandidate, meanChampion: meanChampion, worse: worse, passed: passed, reason: reason };
  }

  function build(root) {
    const start = parseFloat(root.getAttribute("data-start") || "0.10");
    root.innerHTML =
      '<label class="ge-control"><span class="ge-label">max_worse_relative</span>' +
      '<input type="range" min="0" max="0.15" step="0.01" aria-label="max_worse_relative">' +
      '<output class="ge-value"></output></label>' +
      '<pre class="ge-code"></pre>' +
      '<div class="ge-wrap"><table class="ge-table"><thead><tr>' +
      '<th>Operator</th><th class="ge-num">Champion MAPE</th><th class="ge-num">Candidate MAPE</th><th class="ge-num">Limit</th><th>Within limit</th>' +
      '</tr></thead><tbody></tbody></table></div>' +
      '<p class="ge-rule ge-rule1"></p><p class="ge-rule ge-rule2"></p>' +
      '<p class="ge-verdict" aria-live="polite"></p>';
    const slider = root.querySelector("input");
    slider.value = String(start);

    function update() {
      const r = Number(slider.value);
      const g = gate(r);
      root.querySelector(".ge-value").textContent = r.toFixed(2) + " (" + pct0(r) + ")";
      root.querySelector(".ge-code").textContent = "# config/gate.yaml\nmax_worse_relative: " + r.toFixed(2);
      root.querySelector("tbody").innerHTML = g.rows.map(function (row) {
        return '<tr class="' + (row.within ? "" : "ge-bad") + '"><td>' + row.operator + "</td>" +
          '<td class="ge-num">' + row.champion.toFixed(3) + "%</td>" +
          '<td class="ge-num">' + row.candidate.toFixed(3) + "%</td>" +
          '<td class="ge-num">' + row.limit.toFixed(3) + "%</td>" +
          "<td>" + (row.within ? "✓ yes" : "✗ no") + "</td></tr>";
      }).join("");
      root.querySelector(".ge-rule1").innerHTML = "<strong>Rule 1, better on average:</strong> " +
        g.meanCandidate.toFixed(3) + "% against the champion's " + g.meanChampion.toFixed(3) + "%. " +
        (g.meanCandidate < g.meanChampion ? "✓ passes, whatever the slider says." : "✗ fails.");
      root.querySelector(".ge-rule2").innerHTML = "<strong>Rule 2, nobody much worse off:</strong> " +
        (g.worse.length ? "✗ " + g.worse.join(", ") + " goes over its limit." : "✓ every operator stays within its limit.");
      const verdict = root.querySelector(".ge-verdict");
      verdict.className = "ge-verdict " + (g.passed ? "ge-pass" : "ge-fail");
      verdict.textContent = "Gate: " + (g.passed ? "passed" : "failed") + ", because " + g.reason + ".";
    }
    slider.addEventListener("input", update);
    update();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { OPERATORS: OPERATORS, CHAMPION: CHAMPION, CANDIDATE: CANDIDATE, gate: gate };
  }
  if (typeof document !== "undefined") {
    const startAll = function () { document.querySelectorAll(".gate-explorer").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startAll);
    else startAll();
  }
})();
