// Rolling explorer, for the Exploring Change over Time lesson.
//
// Markup (load the script once):
//   <div class="rolling-explorer"></div>
//   <div class="rolling-explorer" data-mode="window"></div>
//
// Without data-mode it's the explorer below. data-mode="window" is the
// window-composition Explainer: why a 7-day window removes the weekly zigzag
// and a 5-day one doesn't (see the end of this comment).
//
// The reader picks a window size (1, 3, 5, 7, 14 or 28 days) and trailing or
// centered, and sees the line of pandas code, Complete Journey's 2017 daily
// sales in gray with the rolling mean over it in orange, the average
// day-to-day move of the smoothed line, and the Series pandas prints for
// December 20 to 31, around Christmas, rounded to whole dollars.
//
// It isn't pandas. Its data is the lesson's daily_sales, in cents. The DATA
// line is written by scripts/build_widget_data.py from
// tests/widgets/rolling-explorer.expected.json, which real pandas records
// (`make widget-fixtures`). rolling(), move() and shown() are exported and
// tested in tests/widgets/rolling-explorer.test.js.
//
// Window mode: four weeks of daily_sales as bars, weekend days in the primary
// colour, and a k-day bracket (3, 5 or 7) that steps along them. Each stop
// counts the weekend days inside the bracket and leaves a dot of
// daily_sales.rolling(k).mean(). At k = 5 the count wobbles (2, 2, 2, 1, 0...)
// and so do the dots; at k = 7 it's locked at 2 and the dots go nearly flat.
// windowStops(), windowCode() and windowLive() are exported and tested against
// the fixture's window section, which pandas records.
(function () {
  const DATA = {"dailyStart":"2017-01-01","dailyCents":[875990,1216821,1221204,1259785,1254931,1228463,1501964,1610165,1212907,942445,1048551,1079969,1212536,1496160,1327711,1340153,1022894,936589,900916,1072132,1376517,1685268,1220569,1037480,954801,924734,937758,1318940,1632314,1152130,1085896,1044481,1253524,1241479,1983376,1905104,1116751,1146403,1033945,983086,1377668,1493068,1647450,1204685,1226861,1025096,1032205,953278,1362491,1343658,1133162,1029504,1094152,1024681,1029619,1605459,1622120,1054071,1039692,1157724,1315886,1259186,1525592,1588162,1223681,1032524,1083802,1011370,1089739,1426175,1835144,1081899,1044763,1048408,1053885,1277127,1393714,1566042,1477750,985847,898991,905075,1203220,1378691,1539406,1302659,1160444,1014002,1103074,1046092,1505412,1579605,1376050,1315677,973671,997614,1086450,1396540,1570629,1241020,916223,985986,1209631,1542049,1744190,1293763,1026372,1187492,1052261,990151,1089459,1447548,1465018,1022516,1133922,1127161,973066,1188779,1385382,1540984,1305749,1216667,1137747,1409726,1320162,1528102,1726162,1250059,1200683,1198323,1074623,1250166,1464606,1695863,1243914,1137228,1149245,1192086,1290796,1345218,1681814,1182232,1084163,995556,1012418,1325856,1633469,1574545,1415304,974662,1059960,1192548,1375953,1583566,1683830,1394118,1095401,1283188,1140258,1253043,1375072,1608283,1128262,1142598,1102498,1326508,1102130,1323650,1602520,1063146,1048974,939265,981375,999422,1449343,1257972,1165878,1036703,998934,1206912,1489909,1723042,1441517,1445032,1789573,1029203,1328081,1209356,1484081,1478692,1353724,1118252,1073575,1129397,1205547,1360655,1460756,1090555,1042721,929586,1090557,1300416,1446053,1522314,1227080,1019386,992031,1094026,1184385,1492707,1405986,1268439,1341243,1064676,1409750,1328917,1525289,1790307,1414510,1252222,1190639,1201784,1085892,1228940,1453722,1308869,1080826,1059538,1028464,1179723,1454878,1430117,1065281,1138440,956464,1146050,1074850,1557876,1374019,1057628,1102024,943737,1228001,1357552,1667513,1502001,1518898,1303576,993762,1214391,1187386,1523214,1455961,1151963,1083962,909425,1026362,1137587,1454151,1424454,1176518,1178244,913624,961194,1072533,1470904,1430510,1106880,953195,1061554,1043307,1080901,1439124,1669564,1211427,1120137,1092800,1226254,1267673,1477440,1547360,1327315,1252031,1184432,941513,995733,1448332,1629995,1125460,1097571,989180,958395,1003650,1427449,1672351,1306356,1102868,1166007,956698,1122920,1379409,1628408,1187790,1223793,1110376,1215060,1349988,1742604,1776069,1258740,1136263,1102317,1054382,1071484,1400476,1654574,1071500,1325660,969174,1144336,1333622,1641153,1678140,1448384,1681462,1908998,1206166,707457,1011369,1271812,1071691,1183320,1119417,909231,1120919,1591159,2002641,1225327,1286485,1280509,1158151,1154352,1648791,1566001,1197088,1062792,1051128,1056884,1261341,1702611,1415174,1225233,1271831,1311287,1414939,1776279,2499447,2014269,0,974198,1110363,1074827,1209977,1692971,1831255]};

  const WINDOWS = [1, 3, 5, 7, 14, 28];
  const SHOWN = ["2017-12-20", "2017-12-31"];
  const DAY = 86400000;

  function dayDate(i) {
    const [y, m, d] = DATA.dailyStart.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d) + i * DAY);
  }
  const iso = function (t) { return t.toISOString().slice(0, 10); };

  // daily_sales.rolling(w, center=center).mean(). A trailing window ends on
  // its own day, so the first w - 1 days are NaN. center=True labels each
  // average with the middle of its window instead: pandas moves it back by
  // floor((w - 1) / 2) days, which leaves floor(w / 2) NaN at the start and
  // the rest at the end (7 and 6 for a 14-day window). Sums are kept in whole
  // cents, so they're exact.
  function rolling(w, center) {
    const n = DATA.dailyCents.length, trailing = new Array(n).fill(null);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += DATA.dailyCents[i];
      if (i >= w) sum -= DATA.dailyCents[i - w];
      if (i >= w - 1) trailing[i] = sum;
    }
    const shift = center ? Math.floor((w - 1) / 2) : 0, cents = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
      const j = i + shift;
      if (j < n && trailing[j] !== null) cents[i] = trailing[j];
    }
    return cents.map(function (c) { return c === null ? null : c / 100 / w; });
  }

  // .diff().abs().mean(): the average size of the step from one day's value
  // to the next, skipping steps that touch a NaN.
  function move(values) {
    let total = 0, count = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i] === null || values[i - 1] === null) continue;
      total += Math.abs(values[i] - values[i - 1]);
      count += 1;
    }
    return total / count;
  }

  // Round half to even, as .round(0) does.
  function roundEven(x) {
    const f = Math.floor(x), d = x - f;
    if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(x);
  }

  // The repr of .round(0).loc['2017-12-20':'2017-12-31']. pandas gives each
  // number a leading space (room for a minus sign) and NaN none, right-aligns
  // them all to the longest, and puts three spaces after the date.
  function shown(values) {
    const lines = ["transaction_timestamp"], rows = [];
    values.forEach(function (v, i) {
      const day = iso(dayDate(i));
      if (day >= SHOWN[0] && day <= SHOWN[1]) rows.push([day, v === null ? "NaN" : " " + roundEven(v) + ".0"]);
    });
    const width = Math.max.apply(null, rows.map(function (r) { return r[1].length; }));
    rows.forEach(function (r) { lines.push(r[0] + "   " + r[1].padStart(width)); });
    lines.push("Freq: D, Name: sales_value, dtype: float64");
    return lines.join("\n");
  }

  function code(w, center) {
    return "daily_sales.rolling(" + w + (center ? ", center=True" : "") + ").mean()";
  }

  // ---------- window mode ----------
  // The bars start on `first`; the bracket stops on each day from stops[0]
  // to stops[1]. The lead-in before stops[0] is 6 days, so a 7-day bracket
  // fits on screen at its first stop.
  const WINDOW = { windows: [3, 5, 7], first: "2017-02-28", stops: ["2017-03-06", "2017-03-26"] };

  function dayIndex(day) {
    const [y, m, d] = day.split("-").map(Number);
    const [y0, m0, d0] = DATA.dailyStart.split("-").map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / DAY);
  }
  // pandas' dayofweek >= 5: Saturday or Sunday.
  function isWeekend(i) { const d = dayDate(i).getUTCDay(); return d === 0 || d === 6; }

  // One stop per day from stops[0] to stops[1]: the trailing k-day window
  // ending there, its weekend days, the rolling mean, and what Python's
  // round() prints for it (half to even).
  function windowStops(k) {
    const values = rolling(k, false), out = [];
    for (let i = dayIndex(WINDOW.stops[0]); i <= dayIndex(WINDOW.stops[1]); i++) {
      let weekends = 0;
      for (let j = i - k + 1; j <= i; j++) if (isWeekend(j)) weekends += 1;
      out.push({ index: i, day: iso(dayDate(i)), start: iso(dayDate(i - k + 1)), weekends: weekends,
                 value: values[i], printed: String(roundEven(values[i])) });
    }
    return out;
  }

  function windowCode(k, stop) {
    return "print(round(daily_sales.rolling(" + k + ").mean().loc['" + stop.day + "']))";
  }

  const dollars = function (s) { return "$" + s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); };

  function windowLive(k, stop) {
    return "Window " + stop.start + " to " + stop.day + ", " + k + " days: " + stop.weekends + " weekend day" +
      (stop.weekends === 1 ? "" : "s") + ". Smoothed value on " + stop.day + ": " + dollars(stop.printed) + ".";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, WINDOWS: WINDOWS, SHOWN: SHOWN, rolling: rolling, move: move, shown: shown, code: code,
                       WINDOW: WINDOW, windowStops: windowStops, windowCode: windowCode, windowLive: windowLive };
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
  const money = function (x) { return "$" + Math.round(x).toLocaleString("en-US"); };

  const W = 640, H = 280, M = { l: 52, r: 12, t: 12, b: 34 };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function draw(values) {
    const raw = DATA.dailyCents.map(function (c) { return c / 100; }), n = raw.length;
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "rx-chart", role: "img",
                           "aria-label": "Daily sales in 2017 in gray, with the rolling mean in orange" });
    const pw = W - M.l - M.r, ph = H - M.t - M.b, base = H - M.b, top = 25000;
    const x = function (i) { return M.l + (i / (n - 1)) * pw; };
    const y = function (v) { return base - (v / top) * ph; };
    [0, 5000, 10000, 15000, 20000, 25000].forEach(function (v) {
      s.appendChild(svg("line", { x1: M.l, x2: W - M.r, y1: y(v), y2: y(v), class: "rx-grid" }));
      s.appendChild(svg("text", { x: M.l - 6, y: y(v) + 4, "text-anchor": "end", class: "rx-tick" }, "$" + v / 1000 + "k"));
    });
    for (let i = 0; i < n; i++) {
      const t = dayDate(i);
      if (t.getUTCDate() === 1) {
        s.appendChild(svg("line", { x1: x(i), x2: x(i), y1: base, y2: base + 4, class: "rx-axis" }));
        s.appendChild(svg("text", { x: x(i) + 2, y: base + 16, class: "rx-tick" }, MONTHS[t.getUTCMonth()]));
      }
    }
    s.appendChild(svg("polyline", { points: raw.map(function (v, i) { return x(i) + "," + y(v); }).join(" "), class: "rx-raw" }));
    // One polyline per unbroken run of values, so the NaN ends stay empty.
    let run = [];
    function flush() {
      if (run.length) s.appendChild(svg("polyline", { points: run.join(" "), class: "rx-smooth" }));
      run = [];
    }
    values.forEach(function (v, i) { if (v === null) flush(); else run.push(x(i) + "," + y(v)); });
    flush();
    s.appendChild(svg("line", { x1: M.l, x2: W - M.r, y1: base, y2: base, class: "rx-axis" }));
    return s;
  }

  function note(w, center, values) {
    const nan = values.filter(function (v) { return v === null; }).length;
    const m = move(values);
    let text = "The orange line moves " + money(m) + " a day on average, against " + money(move(rolling(1, false))) + " for the daily sales. ";
    if (w === 1) return "A window of 1 is the daily sales itself: it moves " + money(m) + " a day on average, and every weekend spike is still there.";
    if (w % 7 === 0) text += "Every window holds exactly " + (w / 7 === 1 ? "one" : w / 7) + " of each weekday, so the weekly zigzag cancels out. ";
    else text += "A " + w + "-day window holds some weekdays " + (w < 7 ? "and not others" : "twice and others once") + ", so part of the weekly zigzag is left in. ";
    let peak = -1;
    values.forEach(function (v, i) {
      if (v !== null && iso(dayDate(i)) >= "2017-12-01" && (peak < 0 || v > values[peak])) peak = i;
    });
    const when = peak < 0 ? "" : " Its highest point in December is on " + iso(dayDate(peak)) + ".";
    const start = Math.floor(w / 2);
    if (center) text += "Centered, each average sits in the middle of its window: " + start + " NaN at the start and " + (nan - start) + " at the end." + when;
    else text += "Trailing, each average ends on its own day: the first " + nan + " days are NaN, and the line reacts late." + when;
    return text;
  }

  function mount(root) {
    const state = { w: 7, center: false };
    function render() {
      root.replaceChildren();
      const row = el("div", "rx-row");
      row.appendChild(el("span", "rx-label", "window"));
      WINDOWS.forEach(function (w) {
        const b = el("button", w === state.w ? "rx-on" : "", String(w));
        b.type = "button";
        b.setAttribute("aria-pressed", w === state.w);
        b.addEventListener("click", function () { state.w = w; render(); });
        row.appendChild(b);
      });
      const c = el("button", state.center ? "rx-on" : "", "center=True");
      c.type = "button";
      c.setAttribute("aria-pressed", state.center);
      c.addEventListener("click", function () { state.center = !state.center; render(); });
      row.appendChild(c);
      root.appendChild(row);
      const values = rolling(state.w, state.center);
      root.appendChild(el("pre", "rx-code", code(state.w, state.center)));
      const wrap = el("div", "rx-figure");
      wrap.appendChild(draw(values));
      root.appendChild(wrap);
      root.appendChild(el("p", "rx-note", note(state.w, state.center, values)));
      root.appendChild(el("p", "rx-label", code(state.w, state.center) + ".round(0).loc['" + SHOWN[0] + "':'" + SHOWN[1] + "']"));
      root.appendChild(el("pre", "rx-code", shown(values)));
    }
    render();
  }

  // ---------- window mode: page ----------
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
  let windowCount = 0;

  function mountWindow(root) {
    const id = ++windowCount;
    const start = WINDOW.windows.indexOf(Number(root.dataset.window)) >= 0 ? Number(root.dataset.window) : 5;
    const state = { k: start, at: 0, pos: 0 };
    let stops = windowStops(state.k), anim = 0;

    const first = dayIndex(WINDOW.first), n = stops[stops.length - 1].index - first + 1;
    const VW = 640, VH = 250, P = { l: 46, r: 8, t: 30, b: 40 };
    const bw = (VW - P.l - P.r) / n, base = VH - P.b, top = 20000;
    const bx = function (i) { return P.l + (i - first) * bw; };
    const y = function (v) { return base - (v / top) * (base - P.t); };

    // Controls
    const row = el("div", "rx-row");
    row.appendChild(el("span", "rx-label", "window"));
    const kButtons = WINDOW.windows.map(function (k) {
      const b = el("button", "", String(k));
      b.type = "button";
      b.addEventListener("click", function () { choose(k); });
      row.appendChild(b);
      return [k, b];
    });
    const stepB = el("button", "", "Step"), playB = el("button", "", "Play"), resetB = el("button", "", "Reset");
    [stepB, playB, resetB].forEach(function (b) { b.type = "button"; row.appendChild(b); });
    stepB.addEventListener("click", function () { go(state.at + 1, 450); });
    playB.addEventListener("click", function () { go(stops.length - 1, Math.min(2800, 160 * (stops.length - 1 - state.at))); });
    resetB.addEventListener("click", function () { cancelAnimationFrame(anim); state.at = 0; state.pos = 0; paint(); });
    root.appendChild(row);

    const counter = el("p", "rx-counter");
    root.appendChild(counter);

    // Chart
    const chart = svg("svg", { viewBox: "0 0 " + VW + " " + VH, class: "rx-chart", role: "img", "aria-describedby": "rx-wlive-" + id });
    [0, 5000, 10000, 15000, 20000].forEach(function (v) {
      chart.appendChild(svg("line", { x1: P.l, x2: VW - P.r, y1: y(v), y2: y(v), class: "rx-grid" }));
      chart.appendChild(svg("text", { x: P.l - 6, y: y(v) + 4, "text-anchor": "end", class: "rx-tick" }, "$" + v / 1000 + "k"));
    });
    const bars = [];
    for (let i = first; i < first + n; i++) {
      const v = DATA.dailyCents[i] / 100, d = dayDate(i);
      const bar = svg("rect", { x: bx(i) + 1, width: bw - 2, y: y(v), height: base - y(v), class: isWeekend(i) ? "rx-bar rx-weekend" : "rx-bar" });
      chart.appendChild(bar);
      bars.push(bar);
      chart.appendChild(svg("text", { x: bx(i) + bw / 2, y: base + 13, "text-anchor": "middle", class: "rx-tick rx-day" }, LETTERS[d.getUTCDay()]));
      if (d.getUTCDay() === 1) chart.appendChild(svg("text", { x: bx(i) + 1, y: base + 28, class: "rx-tick" }, MONTHS[d.getUTCMonth()] + " " + d.getUTCDate()));
    }
    chart.appendChild(svg("line", { x1: P.l, x2: VW - P.r, y1: base, y2: base, class: "rx-axis" }));
    const bracket = svg("rect", { y: P.t - 22, height: base - P.t + 22, rx: 4, class: "rx-bracket" });
    const bracketText = svg("text", { y: P.t - 9, "text-anchor": "middle", class: "rx-bracket-label" });
    const line = svg("polyline", { class: "rx-smooth" });
    const dots = svg("g", {});
    [bracket, line, dots, bracketText].forEach(function (e) { chart.appendChild(e); });
    const wrap = el("div", "rx-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const codeBox = el("pre", "rx-code");
    root.appendChild(codeBox);
    const status = el("p", "rx-live");
    status.id = "rx-wlive-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    // Draw the bracket at a (possibly fractional) stop, with a dot for every
    // stop it has reached.
    function frame(pos) {
      const i = Math.floor(pos + 1e-6), s = stops[i], x0 = bx(stops[0].index - state.k + 1) + pos * bw;
      bracket.setAttribute("x", x0);
      bracket.setAttribute("width", state.k * bw);
      bracketText.setAttribute("x", x0 + state.k * bw / 2);
      bracketText.textContent = s.weekends + " weekend day" + (s.weekends === 1 ? "" : "s");
      bars.forEach(function (b, j) {
        const day = first + j, lo = stops[0].index - state.k + 1 + pos;
        b.classList.toggle("rx-out", day < lo - 1e-6 || day > lo + state.k - 1 + 1e-6);
      });
      const pts = [];
      dots.replaceChildren();
      for (let j = 0; j <= i; j++) {
        const cx = bx(stops[j].index) + bw / 2, cy = y(stops[j].value);
        pts.push(cx + "," + cy);
        dots.appendChild(svg("circle", { cx: cx, cy: cy, r: j === i ? 4.5 : 3.2, class: "rx-dot" }));
      }
      line.setAttribute("points", pts.join(" "));
      counter.replaceChildren(el("span", "rx-label", "weekend days in window"));
      for (let j = 0; j <= i; j++) counter.appendChild(el("span", j === i ? "rx-count rx-now" : "rx-count", String(stops[j].weekends)));
      if (i < stops.length - 1) counter.appendChild(el("span", "rx-count rx-more", "…"));
    }

    function paint() {
      kButtons.forEach(function (p) { p[1].className = p[0] === state.k ? "rx-on" : ""; p[1].setAttribute("aria-pressed", p[0] === state.k); });
      stepB.disabled = playB.disabled = state.at >= stops.length - 1;
      frame(state.pos);
      const s = stops[state.at];
      codeBox.textContent = windowCode(state.k, s) + "\n" + s.printed;
      status.textContent = windowLive(state.k, s);
    }

    // Slide from what's on screen to stop `to`, one eased segment per stop.
    function go(to, dur) {
      cancelAnimationFrame(anim);
      to = Math.min(to, stops.length - 1);
      const from = state.pos;
      state.at = to;
      if (reduced() || to <= from) { state.pos = to; paint(); return; }
      const segs = to - from, t0 = performance.now();
      stepB.disabled = playB.disabled = to >= stops.length - 1;
      function step(now) {
        const u = Math.min(1, (now - t0) / dur) * segs, whole = Math.floor(u);
        state.pos = from + (whole >= segs ? segs : whole + ease(u - whole));
        frame(state.pos);
        if (u < segs) anim = requestAnimationFrame(step);
        else { state.pos = to; paint(); }
      }
      anim = requestAnimationFrame(step);
    }

    function choose(k) {
      cancelAnimationFrame(anim);
      state.k = k;
      state.at = 0;
      state.pos = 0;
      stops = windowStops(k);
      paint();
    }

    paint();
  }

  const MOUNT = { window: mountWindow };
  function start() {
    document.querySelectorAll(".rolling-explorer").forEach(function (root) { (MOUNT[root.dataset.mode] || mount)(root); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
