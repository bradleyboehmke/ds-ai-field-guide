// Date Explainer, for the Working with Dates and Times lesson.
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="date-explainer" data-filter="between"></div>
//   <div class="date-explainer" data-filter="lt" data-zoom="true"></div>
//
// A date is a point, not a day. The canvas is a time line from January 5 to
// January 9, with one bar per hour of real January transactions. Four buttons
// pick how a range ends ("between", "le", "lt" and "day" in data-filter, which
// sets the opening one): .between('2009-01-01', '2009-01-07'), <= '2009-01-07',
// < '2009-01-08' and .dt.day <= 7. The kept part of the line is shaded, and the
// line that marks where the range ends slides to its place. "Zoom in on the
// end" narrows the line to the two hours around that end, where every
// transaction is a dot and the date string turns out to be one tick at
// 00:00:00 (data-zoom="true" opens zoomed in).
//
// The rule the Explainer draws, that a date string with no time means
// midnight at the start of that day, lives in end(). Every count is added up
// from the recorded hourly counts, so it can't disagree with the bars.
//
// No random numbers are made here. The hourly counts, January 1 to 4's count
// and the transaction times near each end were recorded from the lesson's own
// data by tests/widgets/date_reference.py. The DATA line is written by
// scripts/build_widget_data.py from tests/widgets/date-explainer.expected.json
// (`make widget-fixtures`). end(), kept(), windowCounts(), code(), output() and
// live() are exported and tested in tests/widgets/date-explainer.test.js.
(function () {
  const DATA = {"start":"2009-01-05","days":5,"zoomMinutes":60,"filters":[{"key":"between","button":".between()","mask":"when.between('2009-01-01', '2009-01-07')"},{"key":"le","button":"<= '2009-01-07'","mask":"when <= '2009-01-07'"},{"key":"lt","button":"< '2009-01-08'","mask":"when < '2009-01-08'"},{"key":"day","button":".dt.day <= 7","mask":"when.dt.day <= 7"}],"before":6675,"hourly":[202,24,26,7,7,19,7,11,33,115,133,175,145,132,139,156,128,165,142,108,76,174,89,72,193,39,14,15,3,5,53,31,86,112,127,146,142,160,224,153,151,148,117,84,121,111,78,84,208,19,12,4,5,6,17,13,45,130,157,169,133,127,116,137,125,164,105,96,121,86,69,75,214,18,7,5,2,2,33,18,55,93,149,203,145,146,145,125,141,123,100,73,83,76,72,69,183,34,7,7,3,7,2,9,43,88,172,149,115,137,116,117,99,99,119,138,63,54,73,53],"zoom":{"2009-01-07":[-3550,-3486,-3456,-3351,-3314,-3304,-3297,-3286,-3263,-3189,-3170,-3095,-2937,-2864,-2864,-2823,-2777,-2671,-2584,-2512,-2503,-2402,-2394,-2379,-2367,-2319,-2286,-2286,-2284,-2278,-2272,-2265,-2260,-2253,-2249,-2240,-2238,-2234,-2232,-2226,-2221,-2207,-2206,-2201,-2198,-2190,-2184,-2179,-2172,-2170,-2168,-2166,-2164,-2157,-2153,-2135,-2066,-2037,-2004,-1974,-1969,-1948,-1945,-1827,-1753,-1744,-1675,-1675,-1669,-1529,-1239,-1185,-973,-944,-877,-742,-720,-575,-472,-470,-457,-192,-104,-20,140,154,155,414,523,553,558,565,567,572,576,578,580,584,586,590,595,597,598,603,606,610,612,615,619,623,626,628,630,632,634,636,638,650,652,654,657,659,661,664,669,673,675,677,681,685,688,690,692,695,699,701,703,705,709,718,721,723,725,727,729,731,733,735,737,740,742,745,748,750,752,754,767,772,775,778,781,788,791,792,795,801,803,806,810,813,820,824,826,828,832,835,840,842,846,848,851,853,855,862,866,868,871,876,879,883,885,887,888,894,897,899,901,903,905,907,913,917,919,922,924,932,934,942,944,946,951,954,956,958,959,967,971,973,975,978,980,982,984,986,988,990,992,995,997,1001,1009,1010,1012,1014,1017,1019,1024,1025,1026,1028,1029,1031,1037,1039,1041,1043,1045,1047,1053,1059,1061,1068,1070,1072,1074,1077,1131,1198,1277,1376,1427,1614,1652,1760,1795,1826,1852,1867,1886,1890,1900,1902,1921,1923,1924,1926,1928,1930,1933,1935,2015,2126,2126,2127,2162,2342,2524,2539,2550,2889,3090,3390],"2009-01-08":[-3543,-3431,-3181,-3140,-3114,-2959,-2956,-2930,-2823,-2693,-2652,-2538,-2470,-2338,-2309,-2300,-2286,-2283,-2276,-2248,-2247,-2244,-2240,-2237,-2229,-2225,-2216,-2210,-2203,-2201,-2200,-2196,-2195,-2191,-2184,-2181,-2168,-2164,-2159,-2156,-2156,-2148,-2148,-2146,-2136,-2064,-2006,-1912,-1906,-1782,-1760,-1732,-1669,-1666,-1581,-1477,-1278,-1266,-1055,-1035,-1007,-960,-955,-949,-754,-697,-676,-609,-542,-489,-321,-268,-219,-125,-52,107,157,161,397,426,552,554,559,561,567,571,574,576,578,580,585,591,593,595,598,600,602,604,606,608,610,612,617,618,621,623,625,628,631,633,635,637,643,645,649,650,652,654,655,656,659,661,663,666,668,670,671,673,675,677,679,681,682,684,686,690,692,698,702,704,706,708,710,712,717,719,721,723,724,727,728,732,733,735,737,741,745,747,749,751,753,755,757,758,760,764,766,770,772,774,776,783,785,788,788,792,794,796,798,800,801,807,810,812,813,814,818,822,824,825,827,829,831,832,834,836,846,848,850,854,856,857,859,863,865,869,873,880,882,884,885,891,891,892,896,898,902,910,912,916,917,919,924,926,931,933,937,939,941,943,945,946,948,950,952,956,960,963,967,980,982,984,990,993,996,1001,1003,1005,1007,1008,1010,1013,1019,1021,1024,1026,1028,1031,1032,1196,1215,1417,1483,1486,1505,1577,1579,1589,1679,1712,1713,1715,1720,1722,1728,1730,1732,1735,1737,1744,1914,2183,2389,2456,2631,2673,2757,3042,3428]}};

  const FILTERS = DATA.filters.map(function (f) { return f.key; });
  const HOURS = 24 * DATA.days;
  const MS_HOUR = 3600 * 1000;
  const START = Date.parse(DATA.start + "T00:00:00Z");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
                  "September", "October", "November", "December"];

  function filter(key) { return DATA.filters[FILTERS.indexOf(key)]; }
  function sum(v, a, b) { let s = 0; for (let i = a; i < b; i++) s += v[i]; return s; }

  // ---------- the logic ----------

  // Hours from DATA.start to midnight at the start of a 'YYYY-MM-DD' string.
  // This is the whole idea: a date with no time is that instant, 00:00:00.
  function midnight(date) { return (Date.parse(date + "T00:00:00Z") - START) / MS_HOUR; }

  // Where a filter's range ends, as hours from DATA.start, and whether the
  // range keeps that instant itself. between() and <= include their end; < and
  // .dt.day <= 7 stop just before midnight at the start of the next day.
  function end(key) {
    const mask = filter(key).mask;
    let m = mask.match(/^when\.between\('[^']*', '([^']*)'\)$/);
    if (m) return { hours: midnight(m[1]), inclusive: true, date: m[1] };
    m = mask.match(/^when (<=?) '([^']*)'$/);
    if (m) return { hours: midnight(m[2]), inclusive: m[1] === "<=", date: m[2] };
    m = mask.match(/^when\.dt\.day <= (\d+)$/);
    if (m) {
      // Day n of the start's month ends where day n + 1 begins.
      const d = new Date(START), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), Number(m[1]) + 1);
      return { hours: (next - START) / MS_HOUR, inclusive: false, date: null };
    }
    throw new Error("unknown filter: " + mask);
  }

  // The 'YYYY-MM-DD' of the midnight `hours` after DATA.start.
  function isoDate(hours) { return new Date(START + hours * MS_HOUR).toISOString().slice(0, 10); }

  // The recorded transactions near a filter's end, as seconds from it.
  function near(key) { return DATA.zoom[isoDate(end(key).hours)]; }

  // How many rows the filter keeps: January 1 to 4, every hour before the end,
  // and any transaction at the end itself if the range includes it.
  function kept(key) {
    const e = end(key);
    const at = e.inclusive ? near(key).filter(function (s) { return s === 0; }).length : 0;
    return DATA.before + sum(DATA.hourly, 0, e.hours) + at;
  }

  // Kept and total transactions in the zoomed window around the end.
  function windowCounts(key) {
    const e = end(key), times = near(key);
    const k = times.filter(function (s) { return s < 0 || (e.inclusive && s === 0); }).length;
    return { kept: k, total: times.length };
  }

  // How many transactions fall on day d of DATA.start's week (0 = the start).
  function dayCount(d) { return sum(DATA.hourly, 24 * d, 24 * d + 24); }

  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function at(hours) { return new Date(START + hours * MS_HOUR); }
  function plainDate(hours) { const d = at(hours); return MONTHS[d.getUTCMonth()] + " " + d.getUTCDate(); }
  function hhmm(hours) { const d = at(hours); return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
  function clock(hours) { return hhmm(hours) + ":" + pad(at(hours).getUTCSeconds()) + " on " + plainDate(hours); }

  // The code strip's line, as the lesson writes it, and what it prints.
  function code(key) { return ["len(january[" + filter(key).mask + "])"]; }
  function output(key) { return String(kept(key)); }

  // The live text line, zoomed out or in.
  function live(key, zoomed) {
    const e = end(key);
    if (zoomed) {
      const w = windowCounts(key), span = DATA.zoomMinutes / 60;
      return "Zoomed in on " + hhmm(e.hours - span) + " " + plainDate(e.hours - span) + " to " + hhmm(e.hours + span) + " " +
        plainDate(e.hours + span) + ": " + commas(w.kept) + " of " + commas(w.total) + " transactions kept. The range ends at one instant, " +
        clock(e.hours) + ".";
    }
    // January 7 is the day the lesson's range is meant to include.
    const day7 = 7 - at(0).getUTCDate(), count = commas(dayCount(day7));
    const story = e.hours <= 24 * day7
      ? plainDate(24 * day7) + "'s " + count + " transactions are left out."
      : "All " + count + " of " + plainDate(24 * day7) + "'s transactions are in.";
    return filter(key).mask + " keeps " + commas(kept(key)) + " rows, everything " +
      (e.inclusive ? "up to and including " : "before ") + clock(e.hours) + ". " + story;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { DATA: DATA, FILTERS: FILTERS, end: end, kept: kept, windowCounts: windowCounts,
                       dayCount: dayCount, code: code, output: output, live: live };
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
  const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const clamp = function (t) { return Math.max(0, Math.min(1, t)); };
  const lerp = function (a, b, t) { return a + (b - a) * t; };

  const W = 640, H = 250, LEFT = 14, RIGHT = W - 14, TOP = 46, BASE = 196;
  const TALLEST = Math.max.apply(null, DATA.hourly);
  const ZOOM = DATA.zoomMinutes / 60;          // hours either side of the end
  const WIDE = { lo: 0, hi: HOURS };
  const GOLDEN = 0.6180339887498949;

  // What a reader sees, as a window of hours on the time line.
  function windowFor(key, zoomed) {
    if (!zoomed) return WIDE;
    const h = end(key).hours;
    return { lo: h - ZOOM, hi: h + ZOOM };
  }

  // The line between two windows: the span changes on a log scale, so a 60×
  // zoom moves at an even pace, and a pan while zoomed in dips out and back.
  function blend(a, b, t) {
    const sa = a.hi - a.lo, sb = b.hi - b.lo, ca = (a.lo + a.hi) / 2, cb = (b.lo + b.hi) / 2;
    let span = Math.exp(lerp(Math.log(sa), Math.log(sb), t)), c;
    if (Math.abs(sa - sb) < 1e-9 && Math.abs(ca - cb) > 1e-9) {
      span = sa * Math.exp(Math.sin(Math.PI * t) * Math.log(HOURS / sa));
      c = lerp(ca, cb, t);
    } else {
      const f = Math.abs(sa - sb) < 1e-9 ? t : (sa - span) / (sa - sb);
      c = lerp(ca, cb, f);
    }
    return { lo: c - span / 2, hi: c + span / 2 };
  }

  let mounted = 0;
  function mount(root) {
    const id = ++mounted;
    const state = {
      key: FILTERS.indexOf(root.dataset.filter) >= 0 ? root.dataset.filter : FILTERS[0],
      zoomed: root.dataset.zoom === "true",
    };
    const opening = { key: state.key, zoomed: state.zoomed };
    // What's on screen: the window and where the end line sits.
    let view = windowFor(state.key, state.zoomed), cutAt = end(state.key).hours;
    let anim = 0;

    // Controls
    const filterRow = el("div", "dx-row"), viewRow = el("div", "dx-row");
    filterRow.appendChild(el("span", "dx-label", "end"));
    const filterButtons = DATA.filters.map(function (f) {
      const b = button(f.button, function () { choose(f.key); });
      b.dataset.key = f.key;
      filterRow.appendChild(b);
      return b;
    });
    viewRow.appendChild(el("span", "dx-label", "view"));
    const zoomButton = button("Zoom in on the end", function () { zoom(!state.zoomed); });
    const resetButton = button("Reset", function () { reset(); });
    viewRow.appendChild(zoomButton);
    viewRow.appendChild(resetButton);
    root.appendChild(filterRow);
    root.appendChild(viewRow);

    // Canvas
    const chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "dx-chart", role: "img", "aria-describedby": "dx-live-" + id });
    const clipId = "dx-clip-" + id;
    const defs = svg("defs");
    const clip = svg("clipPath", { id: clipId });
    clip.appendChild(svg("rect", { x: LEFT, y: 0, width: RIGHT - LEFT, height: H }));
    defs.appendChild(clip);
    chart.appendChild(defs);
    const plot = svg("g", { "clip-path": "url(#" + clipId + ")" });
    const keptBand = svg("rect", { y: TOP - 8, height: BASE - TOP + 8, class: "dx-kept" });
    const tickLayer = svg("g"), barLayer = svg("g"), dotLayer = svg("g");
    const cutLine = svg("line", { y1: TOP - 10, y2: BASE + 6, class: "dx-cut" });
    const cutLabel = svg("text", { y: TOP - 30, class: "dx-cutlabel" });
    const cutNote = svg("text", { y: TOP - 16, class: "dx-cutnote" });
    [keptBand, tickLayer, barLayer, dotLayer, cutLine, cutLabel, cutNote].forEach(function (e) { plot.appendChild(e); });
    chart.appendChild(plot);
    chart.appendChild(svg("line", { x1: LEFT, x2: RIGHT, y1: BASE, y2: BASE, class: "dx-base" }));
    // January 1 to 4 are kept by every filter, off to the left.
    const earlier = svg("text", { x: LEFT, y: H - 8, class: "dx-earlier" },
      "◀ January 1–4: " + commas(DATA.before) + " more rows, kept by every filter");
    chart.appendChild(earlier);
    const wrap = el("div", "dx-figure");
    wrap.appendChild(chart);
    root.appendChild(wrap);

    const codeBox = el("pre", "dx-code");
    root.appendChild(codeBox);
    const hint = el("p", "dx-hint");
    root.appendChild(hint);
    const status = el("p", "dx-live");
    status.id = "dx-live-" + id;
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);

    // One bar per hour, and one dot per transaction near each midnight a range
    // can end on, spread up the canvas by the golden ratio so none overlap much.
    const bars = DATA.hourly.map(function () { const r = svg("rect", { class: "dx-bar" }); barLayer.appendChild(r); return r; });
    const dots = [];
    Object.keys(DATA.zoom).forEach(function (date) {
      const h = midnight(date);
      DATA.zoom[date].forEach(function (s, i) {
        const c = svg("circle", { r: 3.2, class: "dx-dot" });
        dotLayer.appendChild(c);
        dots.push({ el: c, hours: h + s / 3600, s: s, date: date,
                    y: TOP + 8 + ((i * GOLDEN) % 1) * (BASE - TOP - 16) });
      });
    });

    function x(hours, v) { return LEFT + ((hours - v.lo) / (v.hi - v.lo)) * (RIGHT - LEFT); }

    // Ticks for the window on screen: midnights and day names zoomed out,
    // every 15 minutes zoomed in.
    function paintTicks(v) {
      while (tickLayer.firstChild) tickLayer.removeChild(tickLayer.firstChild);
      const span = v.hi - v.lo;
      const step = span > 12 ? 24 : span > 4 ? 1 : 0.25;
      for (let h = Math.ceil(v.lo / step) * step; h <= v.hi + 1e-9; h += step) {
        const xx = x(h, v), whole = Math.abs(h - Math.round(h / 24) * 24) < 1e-9;
        tickLayer.appendChild(svg("line", { x1: xx, x2: xx, y1: BASE, y2: BASE + (whole ? 7 : 4), class: "dx-tick" }));
        // A label that would be cut off at either edge is left out.
        if (xx < LEFT + 18 || xx > RIGHT - 18) continue;
        tickLayer.appendChild(svg("text", { x: xx, y: BASE + 19, "text-anchor": "middle", class: whole ? "dx-ticktext dx-midnight" : "dx-ticktext" },
          step === 24 ? "00:00" : hhmm(h)));
      }
      if (step === 24) {
        for (let d = Math.max(0, Math.floor(v.lo / 24)); d < Math.min(DATA.days, Math.ceil(v.hi / 24)); d++) {
          tickLayer.appendChild(svg("text", { x: x(24 * d + 12, v), y: BASE + 34, "text-anchor": "middle", class: "dx-day" },
            plainDate(24 * d).replace("January", "Jan")));
        }
      } else {
        // Zoomed in: say which day each side of midnight belongs to.
        const mid = Math.round(((v.lo + v.hi) / 2) / 24) * 24;
        tickLayer.appendChild(svg("text", { x: x(mid, v) - 8, y: BASE + 34, "text-anchor": "end", class: "dx-day" }, "◀ " + plainDate(mid - 24)));
        tickLayer.appendChild(svg("text", { x: x(mid, v) + 8, y: BASE + 34, class: "dx-day" }, plainDate(mid) + " ▶"));
      }
    }

    // The whole picture for window v with the end line at hour `cut`. `detail`
    // runs from 0 (bars) to 1 (dots).
    function paint(v, cut, inclusive) {
      const span = v.hi - v.lo, detail = clamp((10 - span) / 7);
      paintTicks(v);
      const xc = x(cut, v), x0 = x(0, v);
      set(keptBand, { x: Math.min(LEFT, x0), width: Math.max(0, xc - Math.min(LEFT, x0)) });
      const barMax = BASE - TOP - 4;
      bars.forEach(function (r, h) {
        const a = x(h, v), b = x(h + 1, v), height = (DATA.hourly[h] / TALLEST) * barMax;
        set(r, { x: a + 0.4, width: Math.max(0, b - a - 0.8), y: BASE - height, height: height, opacity: 1 - detail });
        r.classList.toggle("dx-out", h >= cut);
      });
      dots.forEach(function (d) {
        const inside = d.hours < cut || (inclusive && d.hours === cut);
        set(d.el, { cx: x(d.hours, v), cy: d.y, opacity: detail });
        d.el.classList.toggle("dx-out", !inside);
      });
      set(cutLine, { x1: xc, x2: xc });
      const anchor = xc > RIGHT - 150 ? "end" : xc < LEFT + 150 ? "start" : "middle";
      set(cutLabel, { x: xc, "text-anchor": anchor });
      set(cutNote, { x: xc + (anchor === "end" ? -6 : anchor === "start" ? 6 : 0), "text-anchor": anchor });
    }

    function labels() {
      const e = end(state.key);
      cutLabel.textContent = e.date ? "'" + e.date + "'" : "day " + (at(e.hours).getUTCDate()) + " begins";
      cutNote.textContent = state.zoomed ? "= 00:00:00 on " + plainDate(e.hours) : "";
    }

    const HINTS = {
      between: "'2009-01-07' is one instant, 00:00:00 on January 7, so .between() stops at the start of the day you meant to include.",
      le: "<= adds one moment, midnight itself, not a day. It stops in the same place as .between().",
      lt: "Ending with < and the day after keeps all of January 7, whatever the time.",
      day: "The same rows here. But .dt.day ignores the month: with more than one month, it would keep the 1st to the 7th of each.",
    };

    function readout() {
      codeBox.textContent = code(state.key).join("\n") + "\n" + output(state.key);
      status.textContent = live(state.key, state.zoomed);
      hint.textContent = HINTS[state.key] || "";
      filterButtons.forEach(function (b) {
        const on = b.dataset.key === state.key;
        b.classList.toggle("dx-on", on);
        b.setAttribute("aria-pressed", on);
      });
      zoomButton.classList.toggle("dx-on", state.zoomed);
      zoomButton.setAttribute("aria-pressed", state.zoomed);
      resetButton.disabled = state.key === opening.key && state.zoomed === opening.zoomed;
      earlier.setAttribute("opacity", state.zoomed ? 0 : 1);
      chart.setAttribute("aria-label", state.zoomed
        ? "Every transaction within an hour of where the range ends, one dot each, with the end at a single tick"
        : "Transactions per hour from January 5 to January 9, with the kept part of the time line shaded");
      labels();
    }

    function still() {
      view = windowFor(state.key, state.zoomed);
      cutAt = end(state.key).hours;
      paint(view, cutAt, end(state.key).inclusive);
    }

    // Run frames until `dur` ms have passed; `frame` gets t from 0 to 1, eased.
    function play(dur, frame) {
      cancel();
      if (reduced()) { still(); return; }
      const t0 = performance.now();
      function step(now) {
        const t = clamp((now - t0) / dur);
        frame(ease(t));
        if (t < 1) anim = requestAnimationFrame(step);
        else still();
      }
      anim = requestAnimationFrame(step);
    }
    // Stop where things are: the next move starts from what's on screen.
    function cancel() { cancelAnimationFrame(anim); }

    // Move from what's on screen to the current state, so a change
    // mid-animation carries on from where things are.
    function go(dur) {
      const fromView = view, fromCut = cutAt;
      const toView = windowFor(state.key, state.zoomed), e = end(state.key);
      readout();
      play(dur, function (t) {
        view = blend(fromView, toView, t);
        cutAt = lerp(fromCut, e.hours, t);
        paint(view, cutAt, e.inclusive);
      });
    }

    function choose(key) {
      if (key === state.key) return;
      state.key = key;
      go(state.zoomed ? 1200 : 700);
    }
    function zoom(on) {
      state.zoomed = on;
      go(1100);
    }
    function reset() {
      state.key = opening.key;
      state.zoomed = opening.zoomed;
      go(900);
    }

    readout();
    still();
  }

  function start() { document.querySelectorAll(".date-explainer").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
