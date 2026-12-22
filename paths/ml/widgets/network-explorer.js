// Network explorer, for How Neural Networks Learn.
//
// Markup:
//   <div class="network-explorer" data-weights="widgets/network-explorer-weights.json"
//        data-sample="0"></div>
//   (data-sample: the MNIST test image to open on; data-weights defaults to the path above)
//
// Draw a digit on the 28 by 28 grid, or pick one of the sample test digits, and watch the
// lesson's network read it: Flatten, a Dense layer of 128 relu units, then a Dense layer of
// 10 softmax units. The 128 hidden activations show as a grid of cells, brighter for a
// bigger activation and blank at 0, and the 10 probabilities as bars, the largest marked.
// Under them is the lesson's forward pass for the digit on screen, the line of Python per
// step, and what it prints.
//
// The weights come from the lesson's trained model, written to the weights file (rounded to
// 4 decimal places, stored times 10,000) by tests/widgets/network_reference.py, which also
// records what Keras gives for each sample and a few drawn-style digits.
// tests/widgets/network-explorer.test.js checks forward(), the code lines and what they
// print against those recordings.
(function () {
  const SIZE = 28;
  const HIDDEN = 128;
  const OUT = 10;

  // ---- Logic (exported for the tests) ----

  // pixels: 784 numbers from 0 to 255, row by row. Returns the hidden activations, the
  // probabilities and the predicted digit, as the lesson's NumPy forward pass computes them.
  function forward(net, pixels) {
    const s = net.scale;
    const hidden = new Array(HIDDEN);
    for (let j = 0; j < HIDDEN; j++) hidden[j] = net.b1[j];
    for (let i = 0; i < SIZE * SIZE; i++) {
      const x = pixels[i] / 255;
      if (x === 0) continue;
      const row = i * HIDDEN;
      for (let j = 0; j < HIDDEN; j++) hidden[j] += x * net.W1[row + j];
    }
    for (let j = 0; j < HIDDEN; j++) hidden[j] = Math.max(0, hidden[j] / s);
    const z = new Array(OUT);
    for (let k = 0; k < OUT; k++) {
      let sum = net.b2[k] / s;
      for (let j = 0; j < HIDDEN; j++) sum += hidden[j] * net.W2[j * OUT + k] / s;
      z[k] = sum;
    }
    const top = Math.max.apply(null, z);
    const e = z.map(function (v) { return Math.exp(v - top); });
    const total = e.reduce(function (a, b) { return a + b; }, 0);
    const probs = e.map(function (v) { return v / total; });
    let predicted = 0;
    probs.forEach(function (p, k) { if (p > probs[predicted]) predicted = k; });
    return { hidden: hidden, probs: probs, predicted: predicted };
  }

  // Python's round(x, n) as print shows it: half to even, and a whole number keeps ".0".
  function pyRound(x, n) {
    const m = Math.pow(10, n);
    const scaled = x * m;
    const f = Math.floor(scaled);
    let r = scaled - f === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(scaled);
    let s = (r / m).toFixed(n).replace(/0+$/, "");
    if (s.endsWith(".")) s += "0";
    return s;
  }

  // index: a sample's MNIST test index, or null for a drawing.
  function codeLines(index) {
    return [
      index === null ? "digit = np.array(drawing) / 255   # your 28 by 28 drawing" : "digit = test_images[" + index + "]",
      "hidden = np.maximum(0, digit.reshape(784) @ W1 + b1)",
      "probs = softmax(hidden @ W2 + b2)",
      "print('Predicted digit:', probs.argmax())",
      "print('Chance:', round(float(probs.max()), 3))",
    ];
  }
  function printed(out) {
    return ["Predicted digit: " + out.predicted, "Chance: " + pyRound(out.probs[out.predicted], 3)];
  }

  // ---- Page ----

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function build(root, net) {
    const pixels = new Array(SIZE * SIZE).fill(0);
    let index = null;

    const hint = el("p", "ne-hint", "Draw a digit in the box, or pick a test digit. The network reads it as you draw.");
    const samples = el("div", "ne-controls");
    const sampleButtons = net.samples.map(function (s, k) {
      const tricky = k === net.samples.length - 1;
      const b = el("button", "ne-pill", tricky ? "A tricky " + s.label : "Test " + s.label);
      b.type = "button";
      b.addEventListener("click", function () { load(s); });
      samples.appendChild(b);
      return { button: b, sample: s };
    });
    const clear = el("button", "ne-pill ne-clear", "Clear");
    clear.type = "button";
    clear.addEventListener("click", function () { pixels.fill(0); index = null; update(); });
    samples.appendChild(clear);

    const row = el("div", "ne-row");
    const drawPanel = el("div", "ne-panel");
    drawPanel.appendChild(el("div", "ne-label", "digit (28 \u00d7 28)"));
    const canvas = el("canvas", "ne-canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Drawing area, 28 by 28 pixels. Draw with a mouse, pen or finger.");
    drawPanel.appendChild(canvas);
    row.appendChild(drawPanel);

    const hiddenPanel = el("div", "ne-panel");
    hiddenPanel.appendChild(el("div", "ne-label", "hidden layer (128 relu units)"));
    const hiddenGrid = el("div", "ne-hidden");
    const cells = [];
    for (let j = 0; j < HIDDEN; j++) {
      const c = el("div", "ne-unit");
      hiddenGrid.appendChild(c);
      cells.push(c);
    }
    hiddenPanel.appendChild(hiddenGrid);
    const activeNote = el("div", "ne-small");
    hiddenPanel.appendChild(activeNote);
    row.appendChild(hiddenPanel);

    const outPanel = el("div", "ne-panel ne-out");
    outPanel.appendChild(el("div", "ne-label", "output (10 softmax units)"));
    const bars = [];
    for (let k = 0; k < OUT; k++) {
      const line = el("div", "ne-bar-row");
      line.appendChild(el("span", "ne-digit", String(k)));
      const track = el("div", "ne-track");
      const fill = el("div", "ne-fill");
      track.appendChild(fill);
      line.appendChild(track);
      const pct = el("span", "ne-pct", "");
      line.appendChild(pct);
      outPanel.appendChild(line);
      bars.push({ line: line, fill: fill, pct: pct });
    }
    row.appendChild(outPanel);

    const code = el("div", "ne-code");
    const codeIn = el("pre", "ne-in");
    const codeOut = el("pre", "ne-out-text");
    code.appendChild(codeIn);
    code.appendChild(codeOut);
    const live = el("p", "ne-live");
    live.setAttribute("aria-live", "polite");

    root.innerHTML = "";
    [hint, samples, row, live, code].forEach(function (n) { root.appendChild(n); });

    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(SIZE, SIZE);

    function paintCanvas() {
      for (let i = 0; i < SIZE * SIZE; i++) {
        const v = pixels[i];
        image.data[i * 4] = v; image.data[i * 4 + 1] = v; image.data[i * 4 + 2] = v; image.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    }

    let pending = false;
    function update() {
      if (pending) return;
      pending = true;
      const run = function () {
        pending = false;
        paintCanvas();
        const out = forward(net, pixels);
        const top = Math.max.apply(null, out.hidden) || 1;
        let active = 0;
        out.hidden.forEach(function (v, j) {
          if (v > 0) active++;
          cells[j].style.opacity = v > 0 ? String(0.15 + 0.85 * v / top) : "0";
          cells[j].title = "unit " + j + ": " + v.toFixed(2);
        });
        activeNote.textContent = active + " of 128 units above 0";
        out.probs.forEach(function (p, k) {
          bars[k].fill.style.width = (100 * p).toFixed(1) + "%";
          bars[k].pct.textContent = (100 * p).toFixed(1) + "%";
          bars[k].line.classList.toggle("ne-top", k === out.predicted);
        });
        sampleButtons.forEach(function (sb) {
          const on = sb.sample.index === index;
          sb.button.classList.toggle("active", on);
          sb.button.setAttribute("aria-pressed", on ? "true" : "false");
        });
        codeIn.textContent = codeLines(index).join("\n");
        codeOut.textContent = printed(out).join("\n");
        const label = index === null ? "Your drawing" : "Test image " + index + " (a " +
          net.samples.find(function (s) { return s.index === index; }).label + ")";
        live.textContent = label + ": read as " + out.predicted + ", chance " +
          pyRound(out.probs[out.predicted], 3) + ". " + active + " of 128 hidden units above 0.";
      };
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(run); else run();
    }

    function load(s) {
      for (let i = 0; i < SIZE * SIZE; i++) pixels[i] = s.pixels[i];
      index = s.index;
      update();
    }

    // A soft round brush, about MNIST's stroke width: full at the center, fading at the edge.
    function brush(px, py) {
      const R = 1.6;
      let changed = false;
      for (let r = Math.floor(py - 2); r <= Math.ceil(py + 2); r++) {
        for (let c = Math.floor(px - 2); c <= Math.ceil(px + 2); c++) {
          if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) continue;
          const d = Math.hypot(r + 0.5 - py, c + 0.5 - px);
          const v = Math.round(255 * Math.max(0, Math.min(1, (R + 0.5 - d))));
          const i = r * SIZE + c;
          if (v > pixels[i]) { pixels[i] = v; changed = true; }
        }
      }
      if (changed) { index = null; update(); }
    }
    let drawing = false;
    let last = null;
    function at(e) {
      const box = canvas.getBoundingClientRect();
      return [(e.clientX - box.left) / box.width * SIZE, (e.clientY - box.top) / box.height * SIZE];
    }
    function stroke(p) {
      if (last) {
        const steps = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) * 2);
        for (let t = 1; t <= steps; t++) brush(last[0] + (p[0] - last[0]) * t / steps, last[1] + (p[1] - last[1]) * t / steps);
      } else brush(p[0], p[1]);
      last = p;
    }
    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      drawing = true;
      last = null;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety */ }
      stroke(at(e));
    });
    canvas.addEventListener("pointermove", function (e) { if (drawing) stroke(at(e)); });
    ["pointerup", "pointercancel"].forEach(function (t) {
      canvas.addEventListener(t, function () { drawing = false; last = null; });
    });

    const start = net.samples.find(function (s) { return String(s.index) === root.dataset.sample; });
    if (start) load(start); else update();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { forward: forward, pyRound: pyRound, codeLines: codeLines, printed: printed };
  }
  if (typeof document !== "undefined") {
    const cache = {};
    const mount = function (root) {
      const url = root.dataset.weights || "widgets/network-explorer-weights.json";
      cache[url] = cache[url] || fetch(url).then(function (r) { return r.json(); });
      root.textContent = "Loading the network's weights\u2026";
      cache[url].then(function (net) { build(root, net); },
        function () { root.textContent = "The network's weights didn't load. Try reloading the page."; });
    };
    const start = function () { document.querySelectorAll(".network-explorer").forEach(mount); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
