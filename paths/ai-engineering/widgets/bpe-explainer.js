// BPE Explainer, for Tokens ("How a tokenizer builds its vocabulary").
//
// Markup (load the stylesheet and script once, at the first embed):
//   <div class="bpe-explainer"></div>
//   <div class="bpe-explainer" data-merges="4" data-word="math"></div>
//
// It runs byte pair encoding on the lesson's toy corpus, "the cat sat on the mat the
// cat ate the hat", one merge at a time. The canvas shows every word of the corpus as
// its current pieces (the pieces the last merge made are highlighted), the pair
// counts the next merge will choose from, with the winner marked, and the merges
// learned so far, which are the vocabulary's new entries. Buttons merge once, merge
// to the end (9 merges, when no pair is left), and reset. Three words the corpus
// never contains, "that", "chat" and "math", can be encoded with the merges so far.
// data-merges opens on that many merges, data-word with a word encoded.
//
// Below the canvas is the lesson's Python for the state on screen and what it prints,
// and a polite live line restating the state.
//
// It isn't Python. learnMerges(), pairCounts() and encode() follow the lesson's
// learn_merges(), Counter.most_common() and encode() exactly, ties included (the pair
// that appears first wins), and pyRepr() prints a list as Python does. They, code(),
// printed() and live() are exported and tested in tests/widgets/bpe-explainer.test.js
// against tests/widgets/bpe-explainer.expected.json, which bpe_reference.py records by
// running the lesson's own code (`make widget-fixtures`). No randomness is involved.
(function () {
  const CORPUS = "the cat sat on the mat the cat ate the hat";
  const WORDS = CORPUS.split(" ");
  const ENCODE_WORDS = ["that", "chat", "math"];
  // Merges until no pair is left in the corpus.
  const MAX = 9;

  // merge(): join each place where the pair sits side by side in one word.
  function merge(word, pair) {
    const out = [];
    let i = 0;
    while (i < word.length) {
      if (i + 1 < word.length && word[i] === pair[0] && word[i + 1] === pair[1]) {
        out.push(word[i] + word[i + 1]);
        i += 2;
      } else {
        out.push(word[i]);
        i += 1;
      }
    }
    return out;
  }

  // Counter.most_common() over every adjacent pair: highest count first, and ties in
  // the order each pair first appears (Counter keeps insertion order; the sort is stable).
  function pairCounts(pieces) {
    const counts = new Map();
    pieces.forEach(function (w) {
      for (let i = 0; i + 1 < w.length; i++) {
        const key = JSON.stringify([w[i], w[i + 1]]);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    const list = [];
    counts.forEach(function (n, key) { const p = JSON.parse(key); list.push([p[0], p[1], n]); });
    return list.map(function (p, i) { return [p, i]; })
      .sort(function (a, b) { return b[0][2] - a[0][2] || a[1] - b[1]; })
      .map(function (x) { return x[0]; });
  }

  // learn_merges(words, k), keeping what the canvas draws: the merges with the count
  // each had when picked, the pieces after them, and the next merge's choices.
  function learnMerges(k) {
    let pieces = WORDS.map(function (w) { return w.split(""); });
    const merges = [], counts = [];
    for (let s = 0; s < k; s++) {
      const pairs = pairCounts(pieces);
      if (!pairs.length) break;
      const best = [pairs[0][0], pairs[0][1]];
      merges.push(best);
      counts.push(pairs[0][2]);
      pieces = pieces.map(function (w) { return merge(w, best); });
    }
    return { merges: merges, counts: counts, pieces: pieces, pairs: pairCounts(pieces) };
  }

  function encode(word, merges) {
    let pieces = word.split("");
    merges.forEach(function (pair) { pieces = merge(pieces, pair); });
    return pieces;
  }

  // Python's repr() of the strings and lists this Explainer prints.
  function pyRepr(v) {
    if (Array.isArray(v)) return "[" + v.map(pyRepr).join(", ") + "]";
    if (v && v.tuple) return "(" + v.tuple.map(pyRepr).join(", ") + ")";
    return "'" + String(v).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
  }

  // A state is { k, word }: how many merges, and the word encoded (or null).
  function code(s) {
    return ["merges = learn_merges(words, " + s.k + ")",
            s.word ? "print(encode(" + pyRepr(s.word) + ", merges))" : "print(merges)"];
  }

  function printed(s) {
    const r = learnMerges(s.k);
    if (s.word) return [pyRepr(encode(s.word, r.merges))];
    return [pyRepr(r.merges.map(function (p) { return { tuple: p }; }))];
  }

  function times(n) { return n === 1 ? "once" : n === 2 ? "twice" : n + " times"; }

  function live(s) {
    const r = learnMerges(s.k);
    let out = s.k === 0 ? "Start: every word is single characters."
      : "After " + s.k + " merge" + (s.k === 1 ? "" : "s") + ", the vocabulary adds " +
        r.merges.map(function (p) { return p[0] + p[1]; }).join(", ") + ".";
    out += r.pairs.length ? " Next: " + r.pairs[0][0] + " + " + r.pairs[0][1] + ", seen " + times(r.pairs[0][2]) + "."
      : " No pairs are left.";
    if (s.word) out += " " + s.word + " encodes as " + encode(s.word, r.merges).join(" | ") + ".";
    return out;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { CORPUS: CORPUS, WORDS: WORDS, ENCODE_WORDS: ENCODE_WORDS, MAX: MAX, merge: merge,
                       pairCounts: pairCounts, learnMerges: learnMerges, encode: encode, pyRepr: pyRepr,
                       code: code, printed: printed, live: live };
    return;
  }

  // ---------- page ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(text, onClick) {
    const b = el("button", "", text);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  function chips(pieces, fresh) {
    const row = el("span", "be-chips");
    pieces.forEach(function (p) {
      const c = el("span", "be-chip" + (fresh && fresh === p ? " be-new" : ""), p);
      row.appendChild(c);
    });
    return row;
  }

  let uid = 0;
  function mount(root) {
    const start = Math.max(0, Math.min(MAX, parseInt(root.dataset.merges || "0", 10) || 0));
    const state = { k: start, word: ENCODE_WORDS.indexOf(root.dataset.word) >= 0 ? root.dataset.word : null };
    root.textContent = "";

    const controls = el("div", "be-row");
    const once = button("Merge once", function () { if (state.k < MAX) { state.k += 1; render(true); } });
    const all = button("Merge to the end", function () { state.k = MAX; render(true); });
    const reset = button("Reset", function () { state.k = 0; render(true); });
    controls.append(once, all, reset);
    root.appendChild(controls);

    const figure = el("div", "be-figure");
    figure.setAttribute("role", "img");
    figure.setAttribute("aria-label", "The toy corpus split into its current pieces, the pair counts, and the merges so far. The text below restates it.");
    const corpusHead = el("div", "be-head", "Corpus");
    const corpus = el("div", "be-corpus");
    const side = el("div", "be-side");
    const pairsHead = el("div", "be-head", "Next merge: the most common pair");
    const pairs = el("ol", "be-pairs");
    const mergesHead = el("div", "be-head", "Merges so far: new vocabulary entries");
    const merges = el("ol", "be-merges");
    side.append(pairsHead, pairs, mergesHead, merges);
    figure.append(corpusHead, corpus, side);
    root.appendChild(figure);

    const encodeRow = el("div", "be-row");
    encodeRow.appendChild(el("span", "be-label", "encode a new word"));
    const wordButtons = ENCODE_WORDS.map(function (w) {
      const b = button(w, function () { state.word = state.word === w ? null : w; render(true); });
      encodeRow.appendChild(b);
      return b;
    });
    const encoded = el("span", "be-encoded");
    encodeRow.appendChild(encoded);
    root.appendChild(encodeRow);

    const codeBox = el("pre", "be-code");
    root.appendChild(codeBox);
    const hint = el("p", "be-hint");
    root.appendChild(hint);
    const status = el("p", "be-live");
    status.setAttribute("aria-live", "polite");
    root.appendChild(status);
    status.id = "be-live-" + (++uid);
    figure.setAttribute("aria-describedby", status.id);

    function render(announce) {
      const r = learnMerges(state.k);
      const last = r.merges.length ? r.merges[r.merges.length - 1].join("") : null;

      corpus.textContent = "";
      r.pieces.forEach(function (p) { corpus.appendChild(chips(p, last)); });

      pairs.textContent = "";
      const top = r.pairs.slice(0, 5), most = top.length ? top[0][2] : 1;
      top.forEach(function (p, i) {
        const li = el("li", "be-pair" + (i === 0 ? " be-best" : ""));
        li.appendChild(el("span", "be-pname", p[0] + " + " + p[1]));
        const bar = el("span", "be-bar");
        bar.style.width = (100 * p[2] / most) + "%";
        const track = el("span", "be-track");
        track.appendChild(bar);
        li.append(track, el("span", "be-count", "× " + p[2]));
        pairs.appendChild(li);
      });
      if (!top.length) pairs.appendChild(el("li", "be-empty", "No pairs left: every word is one piece."));
      else if (r.pairs.length > top.length) pairs.appendChild(el("li", "be-more", (r.pairs.length - top.length) + " more pairs, each seen once"));

      merges.textContent = "";
      r.merges.forEach(function (p, i) {
        const li = el("li", "be-merge" + (i === r.merges.length - 1 ? " be-last" : ""));
        li.textContent = p[0] + " + " + p[1] + " → " + p[0] + p[1] + " (" + times(r.counts[i]) + ")";
        merges.appendChild(li);
      });
      if (!r.merges.length) merges.appendChild(el("li", "be-empty", "None yet: the vocabulary is the letters."));

      wordButtons.forEach(function (b, i) {
        const on = state.word === ENCODE_WORDS[i];
        b.classList.toggle("be-on", on);
        b.setAttribute("aria-pressed", on);
      });
      encoded.textContent = "";
      if (state.word) encoded.appendChild(chips(encode(state.word, r.merges), null));

      codeBox.textContent = code(state).join("\n") + "\n" + printed(state).join("\n");
      once.disabled = state.k >= MAX;
      all.disabled = state.k >= MAX;
      reset.disabled = state.k === 0;
      if (r.pairs.length && r.pairs[0][2] === 1)
        hint.textContent = "Every pair left appears once. Merging one only memorizes a single word, so a real tokenizer stops long before this, at a vocabulary size its designers choose.";
      else if (!r.pairs.length)
        hint.textContent = "Every word is now one token, hat included. Try chat: a merge learned from one word changes how a new word splits.";
      else
        hint.textContent = "Each merge joins the pair that appears most often across the whole corpus. Ties go to the pair seen first.";
      if (announce) status.textContent = live(state);
    }
    render(false);
    status.textContent = live(state);
  }

  function startAll() {
    document.querySelectorAll(".bpe-explainer").forEach(function (root) {
      if (!root.dataset.mounted) { root.dataset.mounted = "1"; mount(root); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startAll);
  else startAll();
})();
