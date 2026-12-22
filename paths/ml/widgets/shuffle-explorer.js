// Shuffle explorer, for the Feature Importance lesson.
//
// Markup:
//   <div class="shuffle-explorer"></div>
//
// Shows permutation importance one shuffle at a time. The model is the lesson's depth 2
// tree, fit on the ten homes from the Decision Trees lesson: living area <= 1,537.5,
// then overall quality <= 4.5 (small homes) or <= 7 (large homes). It's scored on the
// lesson's ten new homes. The learner picks a column, overall_qual or living_area, and
// clicks Shuffle. The table shows the ten homes with the shuffled column highlighted,
// each home's prediction (with the old one beside it when it changed), and its sale
// price. The code block shows the shuffle as an explicit order, so it's exactly what
// Python would run, and prints the RMSE before and after and the increase. A running
// list keeps every shuffle's increase and their average, which is what
// permutation_importance() reports with n_repeats.
//
// Shuffles come from the widget's own random numbers, so they won't match pandas'
// .sample(random_state=...). predict(), rmse(), shuffleCode() and printed() are
// exported and tested against scikit-learn in tests/widgets/shuffle-explorer.test.js.
(function () {
  // The ten homes the tree is fit on.
  const TRAIN_QUAL = [3, 6, 5, 5, 4, 4, 5, 6, 8, 6];
  const TRAIN_AREA = [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991];
  const TRAIN_PRICE = [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000];
  // The ten new homes it's scored on.
  const QUAL = [4, 7, 5, 6, 7, 5, 6, 6, 5, 8];
  const AREA = [1040, 1080, 1172, 1229, 1277, 1375, 1504, 1671, 2016, 2031];
  const PRICE = [90000, 139000, 128000, 124000, 167000, 187000, 166000, 170000, 131000, 237000];
  const COLUMNS = ["overall_qual", "living_area"];

  function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }

  // The depth 2 tree's rules. Each leaf predicts the average price of the training
  // homes that land in it.
  function leafOf(q, a) {
    if (a <= 1537.5) return q <= 4.5 ? 0 : 1;
    return q <= 7 ? 2 : 3;
  }
  const LEAF_VALUE = [0, 1, 2, 3].map((leaf) =>
    mean(TRAIN_PRICE.filter((_, i) => leafOf(TRAIN_QUAL[i], TRAIN_AREA[i]) === leaf)));
  function predict(q, a) { return LEAF_VALUE[leafOf(q, a)]; }

  function rmse(qual, area) {
    let s = 0;
    PRICE.forEach((p, i) => { s += (p - predict(qual[i], area[i])) ** 2; });
    return Math.sqrt(s / PRICE.length);
  }
  const BEFORE = rmse(QUAL, AREA);

  // Python's round() to a whole number: halves go to the even neighbour.
  function pyRound(v) {
    const f = Math.floor(v), diff = v - f;
    if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(v);
  }

  // The column's values after a shuffle: position i gets the value at order[i].
  function shuffled(column, order) {
    const src = column === "overall_qual" ? QUAL : AREA;
    return order.map((k) => src[k]);
  }
  function rmseAfter(column, order) {
    const vals = shuffled(column, order);
    return column === "overall_qual" ? rmse(vals, AREA) : rmse(QUAL, vals);
  }

  // The code the widget shows. `new_homes`, `tree`, `cols` and `before` are defined
  // in the lesson.
  function shuffleCode(column, order) {
    return [
      "shuffled = new_homes.copy()",
      "shuffled['" + column + "'] = new_homes['" + column + "'].values[[" + order.join(", ") + "]]",
      "after = root_mean_squared_error(shuffled['sale_price'], tree.predict(shuffled[cols]))",
      "print('RMSE before:', round(before))",
      "print('RMSE after:', round(after))",
      "print('Increase:', round(after - before))"
    ];
  }
  function printed(column, order) {
    const after = rmseAfter(column, order);
    return [
      "RMSE before: " + pyRound(BEFORE),
      "RMSE after: " + pyRound(after),
      "Increase: " + pyRound(after - BEFORE)
    ];
  }

  // A small seeded random number generator (mulberry32), so a page shows the same
  // first shuffles each time it loads.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Fisher-Yates: every order of the ten positions is equally likely.
  function randomOrder(rand) {
    const order = PRICE.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  // ---- drawing ----
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const money = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const IDENTITY = PRICE.map((_, i) => i);

  function init(root) {
    const rand = rng(7);
    let column = "living_area";
    let order = IDENTITY;
    const history = { overall_qual: [], living_area: [] };

    const bar = h("div", "se-controls");
    bar.appendChild(h("span", "se-label", "Shuffle"));
    const chips = COLUMNS.map((c) => {
      const b = h("button", "se-chip", c); b.type = "button";
      b.addEventListener("click", () => { column = c; order = IDENTITY; render(); });
      bar.appendChild(b);
      return [c, b];
    });
    const go = h("button", "se-chip se-go", "Shuffle"); go.type = "button";
    const reset = h("button", "se-chip", "Reset"); reset.type = "button";
    bar.appendChild(go); bar.appendChild(reset);
    root.appendChild(bar);

    const wrap = h("div", "se-wrap");
    const table = h("table", "se-table");
    wrap.appendChild(table);
    root.appendChild(wrap);
    const pre = h("pre", "se-code"); root.appendChild(pre);
    const runs = h("p", "se-runs"); root.appendChild(runs);
    const note = h("p", "se-note"); root.appendChild(note);

    go.addEventListener("click", () => {
      order = randomOrder(rand);
      history[column].push(rmseAfter(column, order) - BEFORE);
      render();
    });
    reset.addEventListener("click", () => {
      history.overall_qual = []; history.living_area = []; order = IDENTITY; render();
    });

    function render() {
      chips.forEach(([c, b]) => b.classList.toggle("on", c === column));
      const qual = column === "overall_qual" ? shuffled(column, order) : QUAL;
      const area = column === "living_area" ? shuffled(column, order) : AREA;
      table.innerHTML = "";
      const head = h("tr");
      ["overall_qual", "living_area", "prediction", "sale_price"].forEach((t) => {
        const th = h("th", t === column ? "se-hot" : "", t); head.appendChild(th);
      });
      const thead = h("thead"); thead.appendChild(head); table.appendChild(thead);
      const body = h("tbody");
      PRICE.forEach((p, i) => {
        const tr = h("tr");
        const moved = order[i] !== i;
        const cq = h("td", column === "overall_qual" ? "se-hot" + (moved ? " se-moved" : "") : "", String(qual[i]));
        const ca = h("td", column === "living_area" ? "se-hot" + (moved ? " se-moved" : "") : "", area[i].toLocaleString("en-US"));
        const now = predict(qual[i], area[i]), was = predict(QUAL[i], AREA[i]);
        const cp = h("td", now !== was ? "se-changed" : "", money(now));
        if (now !== was) cp.appendChild(h("span", "se-was", " was " + money(was)));
        const cs = h("td", "", money(p));
        [cq, ca, cp, cs].forEach((c) => tr.appendChild(c));
        body.appendChild(tr);
      });
      table.appendChild(body);

      if (order === IDENTITY) {
        pre.textContent = "print('RMSE before:', round(before))\n";
        pre.appendChild(h("span", "se-out", "RMSE before: " + pyRound(BEFORE)));
      } else {
        pre.textContent = shuffleCode(column, order).join("\n") + "\n";
        pre.appendChild(h("span", "se-out", printed(column, order).join("\n")));
      }

      const parts = COLUMNS.filter((c) => history[c].length).map((c) =>
        c + ": " + history[c].length + " shuffle" + (history[c].length > 1 ? "s" : "") +
        ", average increase " + money(mean(history[c])));
      runs.textContent = parts.length ? parts.join(" · ") : "No shuffles yet. Each shuffle's increase in RMSE is kept here, with the average for each column.";

      if (order === IDENTITY) {
        note.textContent = "These are the real values. The tree misses by " + money(BEFORE) + " on a typical home. Pick a column, predict how much worse it'll get, then shuffle.";
      } else {
        const changed = PRICE.filter((_, i) => predict(qual[i], area[i]) !== predict(QUAL[i], AREA[i])).length;
        note.textContent = changed === 0
          ? "No prediction changed: this shuffle didn't move any home across one of the tree's cuts. That's why one shuffle isn't enough."
          : changed + " of the 10 predictions changed. Only a value that crosses one of the tree's cuts can change a prediction.";
      }
    }
    render();
  }

  const api = { QUAL, AREA, PRICE, TRAIN_QUAL, TRAIN_AREA, TRAIN_PRICE, LEAF_VALUE, BEFORE,
    predict, rmse, rmseAfter, shuffled, shuffleCode, printed, pyRound, randomOrder, rng };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".shuffle-explorer").forEach(init);
  });
})();
