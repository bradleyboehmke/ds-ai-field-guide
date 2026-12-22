// Venn Explainer, for the Sets lesson.
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="venn-explainer" data-op="shoppers & on_file" data-view="list"></div>
//
// A set keeps "who" and loses "how much". The two circles are shoppers and
// on_file, as in the lesson's Venn illustration, and each household is a
// stack of blocks, one per item it bought in week_9 (1758's stack is five
// tall). The four expression buttons light a region; below the canvas a
// households bar and an items bar show its share of each, side by side: half
// the shoppers have demographics, but they bought a third of the items. The
// set() toggle squashes every stack to one chip, which is all a set keeps.
// Household 1758 can be dragged from shoppers-only into the overlap (or moved
// with the arrow keys, or the "1758 on file" button), which is
// on_file = set([..., 1758]): one more household, five more items.
//
// data-op picks the lit expression (one of OPS) and data-view the opening
// drawing ("list" or "set").
//
// Every number comes from real Python. tests/widgets/venn_reference.py runs
// the lesson's own lines and records the regions, item counts, shares, the
// code strip and what it prints. The DATA line is written by
// scripts/build_widget_data.py from tests/widgets/venn-explainer.expected.json
// (`make widget-fixtures`). region(), shares(), captions(), code(), output()
// and live() are exported and tested in tests/widgets/venn-explainer.test.js.
(function () {
  const DATA = {"week9":[1758,1758,1758,1758,212,212,533,533,1382,1604,1758,1507],"onFile":[212,614,1382,1604,2221],"mover":1758,"households":[212,533,614,1382,1507,1604,1758,2221],"counts":{"212":2,"533":2,"614":0,"1382":1,"1507":1,"1604":1,"1758":5,"2221":0}};

  const OPS = ["shoppers & on_file", "shoppers - on_file", "on_file - shoppers", "shoppers | on_file"];
  const VIEWS = ["list", "set"];
  const SHOPPERS = DATA.households.filter(function (h) { return DATA.counts[h] > 0; });

  function onFile(moved) { return moved ? DATA.onFile.concat([DATA.mover]) : DATA.onFile.slice(); }

  // Where a household sits: "left" (shoppers only), "both" or "right" (on file only).
  function place(h, moved) {
    const shop = SHOPPERS.indexOf(h) >= 0, file = onFile(moved).indexOf(h) >= 0;
    return shop && file ? "both" : shop ? "left" : "right";
  }

  // The places each expression keeps.
  const LIT = {
    "shoppers & on_file": ["both"], "shoppers - on_file": ["left"],
    "on_file - shoppers": ["right"], "shoppers | on_file": ["left", "both", "right"],
  };

  // The region an expression gives: its households, sorted, how many shopped,
  // how many didn't, and how many of week_9's items they bought.
  function region(op, moved) {
    const households = DATA.households.filter(function (h) { return LIT[op].indexOf(place(h, moved)) >= 0; });
    const shoppersIn = households.filter(function (h) { return DATA.counts[h] > 0; }).length;
    const items = households.reduce(function (a, h) { return a + DATA.counts[h]; }, 0);
    return { households: households, shoppersIn: shoppersIn, others: households.length - shoppersIn, items: items };
  }

  // v to d decimals as Python's format() gives it, ties to the even digit.
  function fixed(v, d) {
    const s = v.toFixed(d);
    const e = Math.abs(v).toFixed(100), cut = e.indexOf(".") + 1 + d;
    if (!/^50*$/.test(e.slice(cut))) return s;
    const down = e.slice(0, d === 0 ? cut - 1 : cut);
    const last = Number(down[down.length - 1]);
    return last % 2 === 0 ? (v < 0 ? "-" : "") + down : s;
  }
  // f"{share:.0%}"
  function percent(k, n) { return fixed(k / n * 100, 0) + "%"; }

  // The households bar's share (of week 9's shoppers) and the items bar's (of week_9).
  function shares(op, moved) {
    const r = region(op, moved);
    return [percent(r.shoppersIn, SHOPPERS.length), percent(r.items, DATA.week9.length)];
  }

  function captions(op, moved) {
    const r = region(op, moved), s = shares(op, moved);
    return [r.shoppersIn + " of " + SHOPPERS.length + " shoppers · " + s[0] +
              (r.others ? " + " + r.others + " who didn't shop" : ""),
            r.items + " of " + DATA.week9.length + " items · " + s[1]];
  }

  // The code strip: the set expression, len() and the item total. With 1758
  // moved, a line above rebuilds on_file with it.
  function code(op, moved) {
    const lines = [];
    if (moved) lines.push("on_file = set([" + onFile(true).join(", ") + "])");
    lines.push("region = " + op);
    lines.push("print(sorted(region), len(region))");
    const terms = region(op, moved).households.map(function (h) { return "week_9.count(" + h + ")"; });
    if (!terms.length) lines.push("items = 0");
    else if (terms.length <= 4) lines.push("items = " + terms.join(" + "));
    else {
      const rows = [];
      for (let i = 0; i < terms.length; i += 3) rows.push(terms.slice(i, i + 3).join(" + "));
      lines.push("items = (" + rows[0]);
      rows.slice(1).forEach(function (r) { lines.push("         + " + r); });
      lines[lines.length - 1] += ")";
    }
    lines.push("print(items, 'of', len(week_9), 'items')");
    return lines;
  }

  function output(op, moved) {
    const r = region(op, moved);
    return "[" + r.households.join(", ") + "] " + r.households.length + "\n" +
      r.items + " of " + DATA.week9.length + " items";
  }

  function listed(names) {
    return names.length === 1 ? String(names[0]) : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  // The live text line, which restates the state after each change.
  function live(op, moved, view) {
    const r = region(op, moved), s = shares(op, moved), n = r.households.length;
    let t = op + " gives " + n + " household" + (n !== 1 ? "s" : "") + ": " + listed(r.households) + ". " +
      "Shoppers: " + r.shoppersIn + " of " + SHOPPERS.length + " (" + s[0] + "). " +
      "Items: " + r.items + " of " + DATA.week9.length + " (" + s[1] + ").";
    if (moved) t += " Household " + DATA.mover + " is on file.";
    t += view === "set" ? " Drawn as a set: one chip per household." : " Drawn as a list: one block per item.";
    return t;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, OPS: OPS, VIEWS: VIEWS, place: place, region: region, fixed: fixed,
                       shares: shares, captions: captions, code: code, output: output, live: live };
    return;
  }

  // ---------- page ----------
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function svg(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function set(e, attrs) { Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); }
  function button(text, onClick) {
    const b = el("button", "", text);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function press(b, on) { b.classList.toggle("vx-on", on); b.setAttribute("aria-pressed", on); }
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const lerp = function (a, b, t) { return a + (b - a) * t; };

  // Two circles of radius R, shoppers on the left and on_file on the right.
  // They cross at x = MID, TOP and BOT.
  const X0 = 100, W = 440, H = 300, CY = 160, R = 140, LX = 255, RX = 385, MID = (LX + RX) / 2;
  const HALF = Math.sqrt(R * R - (MID - LX) * (MID - LX)), TOP = CY - HALF, BOT = CY + HALF;
  const CENTRE = { left: 180, both: MID, right: 465 };
  const TW = 24, TH = 10, GAP = 2, SLOT = 36, BASE = 210; // a block's size; stacks sit on BASE
  const p = function (x, y) { return x.toFixed(2) + " " + y.toFixed(2); };
  const AREA = {
    left: "M" + p(MID, TOP) + " A" + R + " " + R + " 0 1 0 " + p(MID, BOT) + " A" + R + " " + R + " 0 0 1 " + p(MID, TOP) + "Z",
    both: "M" + p(MID, TOP) + " A" + R + " " + R + " 0 0 1 " + p(MID, BOT) + " A" + R + " " + R + " 0 0 1 " + p(MID, TOP) + "Z",
    right: "M" + p(MID, TOP) + " A" + R + " " + R + " 0 1 1 " + p(MID, BOT) + " A" + R + " " + R + " 0 0 0 " + p(MID, TOP) + "Z",
  };
  const PLACES = ["left", "both", "right"];
  const PLACE_NAMES = { left: "shoppers only", both: "in both", right: "on file only" };

  // Households left to right as the lesson's illustration has them: shoppers
  // only, both, on file only, each sorted. 1758 is last of the first group,
  // so moved into on_file it sits first in the overlap, and the lit cells in
  // each bar stay side by side.
  const ORDER = DATA.households.slice().sort(function (a, b) {
    return PLACES.indexOf(place(a, false)) - PLACES.indexOf(place(b, false)) || a - b;
  });

  // Each household's x for a state: households in a place, in ORDER, centred on it.
  function slots(moved) {
    const xs = {};
    PLACES.forEach(function (pl) {
      const hs = ORDER.filter(function (h) { return place(h, moved) === pl; });
      hs.forEach(function (h, i) { xs[h] = CENTRE[pl] + (i - (hs.length - 1) / 2) * SLOT; });
    });
    return xs;
  }

  let mounted = 0;
  function mount(root) {
    const id = ++mounted;
    const opening = {
      op: OPS.indexOf(root.dataset.op) >= 0 ? root.dataset.op : OPS[0],
      view: VIEWS.indexOf(root.dataset.view) >= 0 ? root.dataset.view : "list",
      moved: false,
    };
    const state = Object.assign({}, opening);
    // What's on screen, so a change mid-animation carries on from there.
    let screen = null, anim = 0, drag = null;

    // Controls
    function row(label) {
      const r = el("div", "vx-row");
      r.appendChild(el("span", "vx-label", label));
      root.appendChild(r);
      return r;
    }
    const opRow = row("region");
    const opButtons = OPS.map(function (op) {
      const b = button(op, function () { change({ op: op }); });
      b.classList.add("vx-code-button");
      b.dataset.value = op;
      opRow.appendChild(b);
      return b;
    });
    const viewRow = row("draw as");
    const viewButtons = [["list", "week_9: one block per item"], ["set", "set(week_9): one chip each"]].map(function (v) {
      const b = button(v[1], function () { change({ view: v[0] }); });
      b.dataset.value = v[0];
      viewRow.appendChild(b);
      return b;
    });
    const moveRow = row("move");
    const moveButton = button("1758 on file", function () { change({ moved: !state.moved }); });
    moveRow.appendChild(moveButton);
    moveRow.appendChild(button("Reset", function () { change(opening); }));

    // Canvas
    const chart = svg("svg", { viewBox: X0 + " 0 " + W + " " + H, class: "vx-chart", role: "group", "aria-describedby": "vx-live-" + id });
    const areas = {};
    PLACES.forEach(function (pl) {
      areas[pl] = svg("path", { d: AREA[pl], class: "vx-area vx-" + pl });
      chart.appendChild(areas[pl]);
    });
    chart.appendChild(svg("circle", { cx: LX, cy: CY, r: R, class: "vx-ring" }));
    chart.appendChild(svg("circle", { cx: RX, cy: CY, r: R, class: "vx-ring" }));
    chart.appendChild(svg("text", { x: LX - 95, y: 16, "text-anchor": "middle", class: "vx-setname vx-left-text" }, "shoppers"));
    chart.appendChild(svg("text", { x: RX + 95, y: 16, "text-anchor": "middle", class: "vx-setname vx-right-text" }, "on_file"));
    PLACES.forEach(function (pl) {
      chart.appendChild(svg("text", { x: CENTRE[pl], y: 262, "text-anchor": "middle", class: "vx-place" }, PLACE_NAMES[pl]));
    });
    const hintId = "vx-hint-" + id;
    const groups = {};
    DATA.households.forEach(function (h) {
      const mover = h === DATA.mover;
      const g = svg("g", { class: "vx-house" + (mover ? " vx-mover" : "") });
      if (mover) set(g, { tabindex: 0, role: "img", "aria-roledescription": "movable point", "aria-describedby": hintId });
      // A wider invisible target, so a finger can catch the stack.
      if (mover) g.appendChild(svg("rect", { x: -TW / 2 - 6, y: -5 * (TH + GAP) - 8, width: TW + 12, height: 5 * (TH + GAP) + 36, rx: 6, class: "vx-hit" }));
      const empty = svg("rect", { x: -TW / 2, y: -TH - GAP, width: TW, height: TH, rx: 3, class: "vx-empty" });
      g.appendChild(empty);
      const tokens = [];
      for (let k = 0; k < DATA.counts[h]; k++) {
        const t = svg("rect", { x: -TW / 2, width: TW, height: TH, rx: 3, class: "vx-token" });
        g.appendChild(t);
        tokens.push(t);
      }
      g.appendChild(svg("text", { y: 16, "text-anchor": "middle", class: "vx-id" }, String(h)));
      chart.appendChild(g);
      groups[h] = { g: g, tokens: tokens, empty: empty };
    });
    const wrap = el("div", "vx-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    // The two bars: one cell per household, in ORDER, with a line before
    // those who didn't shop, and one per item, grouped by household the same way.
    const bars = el("div", "vx-bars");
    function bar(title) {
      const b = el("div", "vx-bar");
      b.appendChild(el("p", "vx-bartitle", title));
      const cells = el("div", "vx-cells");
      cells.setAttribute("aria-hidden", "true");
      b.appendChild(cells);
      const cap = el("p", "vx-caption");
      b.appendChild(cap);
      bars.appendChild(b);
      return { cells: cells, cap: cap };
    }
    const hBar = bar("households"), iBar = bar("items");
    const hCells = ORDER.map(function (h, i) {
      const c = el("span", "vx-cell");
      if (i > 0 && DATA.counts[h] === 0 && DATA.counts[ORDER[i - 1]] > 0) hBar.cells.appendChild(el("span", "vx-split"));
      c.title = String(h);
      hBar.cells.appendChild(c);
      return { h: h, c: c };
    });
    const iCells = [];
    ORDER.forEach(function (h) {
      for (let k = 0; k < DATA.counts[h]; k++) {
        const c = el("span", "vx-cell");
        c.title = String(h);
        iBar.cells.appendChild(c);
        iCells.push({ h: h, c: c });
      }
    });
    root.appendChild(bars);

    const codeBox = el("pre", "vx-code");
    root.appendChild(codeBox);
    const hint = el("p", "vx-hint");
    hint.id = hintId;
    root.appendChild(hint);
    const status = el("p", "vx-live");
    status.id = "vx-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    // What moves: each household's x, 1758's y offset while dragged, and how
    // far the stacks are squashed (0 a list, 1 a set).
    function target(s) { return { x: slots(s.moved), dy: 0, squash: s.view === "set" ? 1 : 0 }; }
    function mix(a, b, t) {
      const x = {};
      DATA.households.forEach(function (h) { x[h] = lerp(a.x[h], b.x[h], t); });
      return { x: x, dy: lerp(a.dy, b.dy, t), squash: lerp(a.squash, b.squash, t) };
    }

    function paint(f) {
      DATA.households.forEach(function (h) {
        const gr = groups[h], dy = h === DATA.mover ? f.dy : 0;
        gr.g.setAttribute("transform", "translate(" + f.x[h].toFixed(2) + "," + (BASE + dy).toFixed(2) + ")");
        gr.tokens.forEach(function (t, k) {
          const y = -(lerp(k, 0, f.squash) + 1) * (TH + GAP);
          set(t, { y: y.toFixed(2), opacity: k === 0 ? 1 : (1 - f.squash).toFixed(3) });
        });
        // A household with no items has an empty slot in the list, and a chip in the set.
        gr.empty.classList.toggle("vx-chip", gr.tokens.length === 0 && f.squash > 0.5);
        gr.empty.setAttribute("opacity", gr.tokens.length ? 0 : 1);
      });
    }

    function readout() {
      const op = state.op, moved = state.moved, lit = LIT[op];
      opButtons.forEach(function (b) { press(b, b.dataset.value === op); });
      viewButtons.forEach(function (b) { press(b, b.dataset.value === state.view); });
      press(moveButton, moved);
      PLACES.forEach(function (pl) { areas[pl].classList.toggle("vx-lit", lit.indexOf(pl) >= 0); });
      DATA.households.forEach(function (h) {
        const pl = place(h, moved), g = groups[h].g;
        PLACES.forEach(function (q) { g.classList.toggle("vx-" + q, q === pl); });
        g.classList.toggle("vx-lit", lit.indexOf(pl) >= 0);
      });
      hCells.concat(iCells).forEach(function (o) {
        const pl = place(o.h, moved);
        o.c.className = "vx-cell vx-" + pl + (lit.indexOf(pl) >= 0 ? " vx-lit" : "");
      });
      const cap = captions(op, moved);
      hBar.cap.textContent = cap[0];
      iBar.cap.textContent = cap[1];
      codeBox.textContent = code(op, moved).join("\n") + "\n" + output(op, moved);
      const m = groups[DATA.mover].g;
      m.setAttribute("aria-label", "Household " + DATA.mover + ", " + DATA.counts[DATA.mover] + " items, " +
        (moved ? "in both shoppers and on_file" : "in shoppers only"));
      hint.textContent = "Drag household " + DATA.mover + " into the overlap and back, or Tab to it and press → or ←. " +
        "Each block is one item in week_9; set() keeps one chip per household.";
      status.textContent = live(op, moved, state.view);
      chart.setAttribute("aria-label", "A Venn diagram of shoppers and on_file, each household a stack of its items, with " + op + " lit");
    }

    function animateTo(to, from) {
      cancelAnimationFrame(anim);
      if (!from || reduced()) { screen = to; paint(to); return; }
      const t0 = performance.now(), dur = 700;
      function step(now) {
        const t = Math.min(1, (now - t0) / dur);
        screen = mix(from, to, ease(t));
        paint(screen);
        if (t < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }

    function change(patch) {
      Object.assign(state, patch);
      readout();
      animateTo(target(state), screen);
    }

    // Dragging 1758: it follows the pointer, and lands in the overlap if
    // dropped past the overlap's left edge.
    function toCanvas(evt) {
      const q = chart.createSVGPoint();
      q.x = evt.clientX; q.y = evt.clientY;
      return q.matrixTransform(chart.getScreenCTM().inverse());
    }
    const moverG = groups[DATA.mover].g;
    moverG.addEventListener("pointerdown", function (evt) {
      if (!evt.isPrimary || evt.button !== 0) return;
      evt.preventDefault();
      cancelAnimationFrame(anim);
      const at = toCanvas(evt);
      drag = { id: evt.pointerId, x0: at.x, y0: at.y, sx: screen.x[DATA.mover], sy: screen.dy, moving: false };
      moverG.setPointerCapture(evt.pointerId);
      moverG.focus({ preventScroll: true });
    });
    moverG.addEventListener("pointermove", function (evt) {
      if (!drag || evt.pointerId !== drag.id) return;
      const at = toCanvas(evt), dx = at.x - drag.x0, dy = at.y - drag.y0;
      if (!drag.moving && Math.hypot(dx, dy) < 8) return;
      drag.moving = true;
      moverG.classList.add("vx-dragging");
      const x = Object.assign({}, screen.x);
      x[DATA.mover] = Math.max(CENTRE.left - 60, Math.min(MID + 70, drag.sx + dx));
      screen = { x: x, dy: Math.max(-90, Math.min(40, drag.sy + dy)), squash: screen.squash };
      paint(screen);
    });
    function drop(evt) {
      if (!drag || evt.pointerId !== drag.id) return;
      const moving = drag.moving;
      drag = null;
      moverG.classList.remove("vx-dragging");
      if (!moving) return;
      change({ moved: evt.type === "pointercancel" ? state.moved : screen.x[DATA.mover] >= RX - R - 4 });
    }
    moverG.addEventListener("pointerup", drop);
    moverG.addEventListener("pointercancel", drop);
    moverG.addEventListener("keydown", function (evt) {
      const to = { ArrowRight: true, ArrowUp: true, ArrowLeft: false, ArrowDown: false }[evt.key];
      if (to === undefined) return;
      evt.preventDefault();
      if (to !== state.moved) change({ moved: to });
    });

    change({});
  }

  function start() { document.querySelectorAll(".venn-explainer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
