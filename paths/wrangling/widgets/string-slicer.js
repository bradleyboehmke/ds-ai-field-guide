// String slicer for the Python Basics lesson.
//
// Markup: <div class="string-slicer" data-text="banana" data-start="1" data-stop="4"></div>
//
// The learner types a string and a start, stop and step (any may be blank, as in
// Python). Each character is drawn with its positive index above and negative
// index below; the characters the slice picks are highlighted and numbered in
// the order Python takes them. The slice follows Python's rules exactly,
// including negative indexes, out-of-range values and negative steps.
(function () {
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Python's slice semantics (CPython PySlice_AdjustIndices).
  function pySlice(n, start, stop, step) {
    if (step === 0) return null;
    const lower = step > 0 ? 0 : -1;
    const upper = step > 0 ? n : n - 1;
    function adjust(v, dflt) {
      if (v === null) return dflt;
      if (v < 0) return Math.max(v + n, lower);
      return Math.min(v, upper);
    }
    const s = adjust(start, step > 0 ? lower : upper);
    const e = adjust(stop, step > 0 ? upper : lower);
    const out = [];
    for (let i = s; step > 0 ? i < e : i > e; i += step) out.push(i);
    return out;
  }

  function parse(v) {
    v = v.trim();
    if (v === "" || v === "-") return null;
    const x = Number(v);
    return Number.isInteger(x) ? x : NaN;
  }

  function pyRepr(s) {
    return "'" + s.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
  }

  function build(root) {
    const text = el("input"); text.type = "text"; text.value = root.dataset.text || "banana"; text.maxLength = 16;
    const start = el("input"); start.value = root.dataset.start || "";
    const stop = el("input"); stop.value = root.dataset.stop || "";
    const step = el("input"); step.value = root.dataset.step || "";
    [start, stop, step].forEach(function (i) { i.type = "text"; i.inputMode = "numeric"; i.placeholder = "blank"; i.size = 4; });

    const expr = el("div", "ss-expr");
    const q = el("span", "ss-q", '"');
    expr.append(q, text, el("span", "ss-q", '"'), el("span", "ss-p", "["), start, el("span", "ss-p", ":"),
                stop, el("span", "ss-p", ":"), step, el("span", "ss-p", "]"));

    const presets = el("div", "ss-presets");
    presets.append(el("span", null, "Try:"));
    [["first 3", "", "3", ""], ["middle", "1", "4", ""], ["last 3", "-3", "", ""],
     ["every other", "", "", "2"], ["reversed", "", "", "-1"]].forEach(function (p) {
      const b = el("button", null, p[0]); b.type = "button";
      b.addEventListener("click", function () { start.value = p[1]; stop.value = p[2]; step.value = p[3]; update(); });
      presets.append(b);
    });

    const strip = el("div", "ss-strip");
    const result = el("p", "ss-result");
    const legend = el("p", "ss-legend", "Numbers above are positions from the start; below, from the end. Picked characters are highlighted and numbered in the order Python takes them. A dashed box marks the stop position, which is never included.");
    root.append(expr, presets, strip, result, legend);

    function update() {
      const s = text.value;
      const n = s.length;
      const a = parse(start.value), b = parse(stop.value), c = parse(step.value);
      strip.replaceChildren();
      for (let i = 0; i < n; i++) {
        const cell = el("div", "ss-cell");
        cell.append(el("span", "ss-pos", String(i)), el("span", "ss-ch", s[i] === " " ? "␣" : s[i]),
                    el("span", "ss-neg", String(i - n)));
        strip.append(cell);
      }
      if ([a, b, c].some(Number.isNaN)) {
        result.className = "ss-result bad";
        result.textContent = "Indexes must be whole numbers (or blank).";
        return;
      }
      const picked = pySlice(n, a, b, c === null ? 1 : c);
      if (picked === null) {
        result.className = "ss-result bad";
        result.textContent = "ValueError: slice step cannot be zero";
        return;
      }
      picked.forEach(function (i, k) {
        const cell = strip.children[i];
        cell.classList.add("on");
        cell.append(el("span", "ss-order", String(k + 1)));
      });
      const stepVal = c === null ? 1 : c;
      if (b !== null && stepVal > 0) {
        const stopIdx = b < 0 ? b + n : b;
        if (stopIdx >= 0 && stopIdx < n) strip.children[stopIdx].classList.add("stop");
      }
      result.className = "ss-result";
      result.replaceChildren(el("span", "ss-label", "Result: "),
        el("code", null, pyRepr(picked.map(function (i) { return s[i]; }).join(""))),
        el("span", "ss-note", picked.length ? "  (" + picked.length + " character" + (picked.length === 1 ? "" : "s") + ")" : "  (empty: the slice picked nothing)"));
    }

    [text, start, stop, step].forEach(function (i) { i.addEventListener("input", update); });
    update();
  }

  document.querySelectorAll(".string-slicer").forEach(build);
})();
