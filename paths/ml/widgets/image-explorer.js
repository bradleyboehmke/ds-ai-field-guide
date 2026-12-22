// Image explorer, for Deep Learning for Images.
//
// Markup:
//   <div class="image-explorer" data-mode="pixels"></div>
//   <div class="image-explorer" data-mode="flatten"></div>
//   <div class="image-explorer" data-mode="filter"></div>
//
// All three modes use the lesson's `seven`: an 8 by 8 grayscale image of a 7, with
// pixel values 0 (black), 128 (gray) and 255 (white).
//
// data-mode="pixels": the image as a grid of shaded cells with their numbers. Click a
// pixel to see the line that reads it, `seven[row, col]`, and what Python prints, both
// as stored (0 to 255) and scaled by 255 (0 to 1).
//
// data-mode="flatten": the same grid, and underneath it the 64 values in the order
// `seven.flatten()` lays them out. Click a pixel to mark it and its four neighbors in
// both views: the neighbors to the left and right stay next to it, but the ones above
// and below land 8 places away. That's what a dense layer sees.
//
// data-mode="filter": pick a 3 by 3 filter (vertical edge or horizontal edge) and
// click a cell of the 6 by 6 output to see the window of the image it covers, the
// nine products, and the line that computes it, with its output. The output cells are
// shaded orange for positive sums and pink for negative ones.
//
// The image, filters and the functions that produce the code and the printed output
// are exported and tested against numpy in tests/widgets/.
(function () {
  const SEVEN = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 255, 255, 255, 255, 255, 128, 0],
    [0, 0, 0, 0, 0, 255, 128, 0],
    [0, 0, 0, 0, 128, 255, 0, 0],
    [0, 0, 0, 0, 255, 128, 0, 0],
    [0, 0, 0, 128, 255, 0, 0, 0],
    [0, 0, 0, 255, 128, 0, 0, 0],
    [0, 0, 0, 255, 0, 0, 0, 0],
  ];
  const SIZE = 8;
  const FILTERS = {
    vertical: { label: "Vertical edge", rows: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
    horizontal: { label: "Horizontal edge", rows: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  };
  const OUT = SIZE - 2;

  // Python's repr of a float: JavaScript's shortest round-trip digits are the same,
  // but whole numbers keep a ".0".
  function pyFloat(x) {
    const s = String(x);
    return /[.e]/.test(s) ? s : s + ".0";
  }

  function pixelCode(r, c) {
    return ["print(seven[" + r + ", " + c + "])", "print(seven[" + r + ", " + c + "] / 255)"];
  }
  function pixelPrinted(r, c) {
    return [String(SEVEN[r][c]), pyFloat(SEVEN[r][c] / 255)];
  }

  // The flat positions of a pixel and its neighbors (null where the neighbor is off the image).
  function neighbors(r, c) {
    const at = function (rr, cc) {
      return rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE ? rr * SIZE + cc : null;
    };
    return { self: at(r, c), above: at(r - 1, c), below: at(r + 1, c), left: at(r, c - 1), right: at(r, c + 1) };
  }
  function flattenCode(r, c) {
    const i = r * SIZE + c;
    return ["flat = seven.flatten()", "print(flat[" + i + "])", "print(seven[" + r + ", " + c + "])"];
  }
  function flattenPrinted(r, c) {
    return [String(SEVEN[r][c]), String(SEVEN[r][c])];
  }

  function windowAt(r, c) {
    return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return SEVEN[r + i][c + j]; }); });
  }
  function convAt(name, r, c) {
    const k = FILTERS[name].rows;
    let sum = 0;
    windowAt(r, c).forEach(function (row, i) { row.forEach(function (v, j) { sum += v * k[i][j]; }); });
    return sum;
  }
  function featureMap(name) {
    const out = [];
    for (let r = 0; r < OUT; r++) {
      const row = [];
      for (let c = 0; c < OUT; c++) row.push(convAt(name, r, c));
      out.push(row);
    }
    return out;
  }
  function filterCode(name, r, c) {
    return ["window = seven[" + r + ":" + (r + 3) + ", " + c + ":" + (c + 3) + "]", "print((window * " + name + ").sum())"];
  }
  function filterPrinted(name, r, c) {
    return [String(convAt(name, r, c))];
  }

  // ---- Page ----

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function shade(v) {
    return "rgb(" + v + "," + v + "," + v + ")";
  }
  function codeBlock(code, printed) {
    const box = el("div", "ie-code");
    box.appendChild(el("pre", "ie-in", code.join("\n")));
    box.appendChild(el("pre", "ie-out", printed.join("\n")));
    return box;
  }
  function imageGrid(onPick, marks) {
    const grid = el("div", "ie-grid");
    grid.setAttribute("role", "grid");
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = SEVEN[r][c];
        const b = el("button", "ie-px" + (v > 100 ? " ie-light" : ""), String(v));
        b.type = "button";
        b.style.background = shade(v);
        b.setAttribute("aria-label", "row " + r + ", column " + c + ": " + v);
        const m = marks && marks(r, c);
        if (m) b.classList.add(m);
        b.addEventListener("click", function () { onPick(r, c); });
        grid.appendChild(b);
      }
    }
    return grid;
  }

  function buildPixels(root) {
    let pick = [1, 3];
    function render() {
      root.innerHTML = "";
      root.appendChild(el("p", "ie-hint", "Click a pixel. Black is 0, white is 255."));
      root.appendChild(imageGrid(function (r, c) { pick = [r, c]; render(); },
        function (r, c) { return r === pick[0] && c === pick[1] ? "ie-self" : null; }));
      root.appendChild(codeBlock(pixelCode(pick[0], pick[1]), pixelPrinted(pick[0], pick[1])));
    }
    render();
  }

  function buildFlatten(root) {
    let pick = [3, 4];
    function render() {
      const n = neighbors(pick[0], pick[1]);
      const roles = {};
      ["above", "below", "left", "right"].forEach(function (k) { if (n[k] !== null) roles[n[k]] = k; });
      roles[n.self] = "self";
      root.innerHTML = "";
      root.appendChild(el("p", "ie-hint", "Click a pixel. Its neighbors are marked in the grid and in the flattened row."));
      root.appendChild(imageGrid(function (r, c) { pick = [r, c]; render(); }, function (r, c) {
        const role = roles[r * SIZE + c];
        return role === "self" ? "ie-self" : role ? "ie-near" : null;
      }));
      const strip = el("div", "ie-strip");
      for (let i = 0; i < SIZE * SIZE; i++) {
        const v = SEVEN[Math.floor(i / SIZE)][i % SIZE];
        const cell = el("div", "ie-flat" + (v > 100 ? " ie-light" : ""));
        cell.style.background = shade(v);
        cell.title = "flat[" + i + "] = " + v;
        if (roles[i] === "self") cell.classList.add("ie-self");
        else if (roles[i]) cell.classList.add("ie-near");
        if (roles[i]) cell.appendChild(el("span", "ie-idx", String(i)));
        strip.appendChild(cell);
      }
      root.appendChild(strip);
      const parts = ["above", "left", "right", "below"].filter(function (k) { return n[k] !== null; })
        .map(function (k) { return k + " is flat[" + n[k] + "]"; });
      root.appendChild(el("p", "ie-note", "This pixel is flat[" + n.self + "]. " + parts.join(", ") + "."));
      root.appendChild(codeBlock(flattenCode(pick[0], pick[1]), flattenPrinted(pick[0], pick[1])));
    }
    render();
  }

  function buildFilter(root) {
    let name = "vertical";
    let pick = [0, 3];
    function render() {
      root.innerHTML = "";
      const controls = el("div", "ie-controls");
      Object.keys(FILTERS).forEach(function (k) {
        const b = el("button", "ie-pill" + (k === name ? " active" : ""), FILTERS[k].label);
        b.type = "button";
        b.addEventListener("click", function () { name = k; render(); });
        controls.appendChild(b);
      });
      root.appendChild(controls);
      const row = el("div", "ie-row");
      const left = el("div", "ie-panel");
      left.appendChild(el("div", "ie-label", "seven"));
      left.appendChild(imageGrid(function () {}, function (r, c) {
        return r >= pick[0] && r < pick[0] + 3 && c >= pick[1] && c < pick[1] + 3 ? "ie-win" : null;
      }));
      row.appendChild(left);
      const mid = el("div", "ie-panel");
      mid.appendChild(el("div", "ie-label", name));
      const kgrid = el("div", "ie-kernel");
      FILTERS[name].rows.forEach(function (kr) { kr.forEach(function (v) { kgrid.appendChild(el("div", "ie-k", String(v))); }); });
      mid.appendChild(kgrid);
      row.appendChild(mid);
      const right = el("div", "ie-panel");
      right.appendChild(el("div", "ie-label", "output (click a cell)"));
      const map = featureMap(name);
      const ogrid = el("div", "ie-out-grid");
      map.forEach(function (mr, r) {
        mr.forEach(function (v, c) {
          const b = el("button", "ie-o" + (v > 0 ? " ie-pos" : v < 0 ? " ie-neg" : ""), String(v));
          b.type = "button";
          if (r === pick[0] && c === pick[1]) b.classList.add("ie-self");
          b.setAttribute("aria-label", "output row " + r + ", column " + c + ": " + v);
          b.addEventListener("click", function () { pick = [r, c]; render(); });
          ogrid.appendChild(b);
        });
      });
      right.appendChild(ogrid);
      row.appendChild(right);
      root.appendChild(row);
      const w = windowAt(pick[0], pick[1]);
      const k = FILTERS[name].rows;
      const terms = [];
      w.forEach(function (wr, i) { wr.forEach(function (v, j) { if (v !== 0 && k[i][j] !== 0) terms.push(v + " × " + k[i][j]); }); });
      root.appendChild(el("p", "ie-note", terms.length
        ? "Nonzero products: " + terms.join(" + ") + " = " + convAt(name, pick[0], pick[1]) + "."
        : "Every product is 0: the window is all one shade, or the filter's zeros cover the bright pixels."));
      root.appendChild(codeBlock(filterCode(name, pick[0], pick[1]), filterPrinted(name, pick[0], pick[1])));
    }
    render();
  }

  function build(root) {
    if (root.dataset.mode === "flatten") buildFlatten(root);
    else if (root.dataset.mode === "filter") buildFilter(root);
    else buildPixels(root);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { SEVEN: SEVEN, FILTERS: FILTERS, pyFloat: pyFloat, pixelCode: pixelCode,
      pixelPrinted: pixelPrinted, neighbors: neighbors, flattenCode: flattenCode, flattenPrinted: flattenPrinted,
      convAt: convAt, featureMap: featureMap, filterCode: filterCode, filterPrinted: filterPrinted };
  }
  if (typeof document !== "undefined") {
    const start = function () { document.querySelectorAll(".image-explorer").forEach(build); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
