"""Run the BPE Explainer's cases with the Tokens lesson's own BPE code and print the results.

Usage: python tests/widgets/bpe_reference.py tests/widgets/bpe-explainer.cases.json
`make widget-fixtures` runs it and saves bpe-explainer.expected.json, which
bpe-explainer.test.js checks the Explainer against.

The Explainer (Tokens, "How a tokenizer builds its vocabulary") steps byte pair
encoding through a toy corpus one merge at a time. merge(), learn_merges() and
encode() below are the lesson's cell, word for word; keep them in step with
paths/ai-engineering/tokens.qmd. For every number of merges k from 0 to max_merges,
this records:

- merges: learn_merges(words, k), and the count each pair had when it was picked;
- pieces: every word of the corpus after those k merges;
- pairs: the pair counts the next merge would choose from, in Counter.most_common()
  order (highest count first; ties in the order the pair first appears);
- printed: what the Explainer's two code strips print, print(merges) and
  print(encode(word, merges)) for each case word.
"""
import contextlib
import io
import json
import sys
from collections import Counter


# ---- the lesson's code ----
def merge(word, pair):
    """Join each place where the pair sits side by side in one word."""
    out, i = [], 0
    while i < len(word):
        if i + 1 < len(word) and (word[i], word[i + 1]) == pair:
            out.append(word[i] + word[i + 1])
            i += 2
        else:
            out.append(word[i])
            i += 1
    return out


def learn_merges(words, num_merges):
    pieces = [list(word) for word in words]   # start from single characters
    merges = []
    for _ in range(num_merges):
        pairs = Counter()
        for word in pieces:
            pairs.update(zip(word, word[1:]))
        best, count = pairs.most_common(1)[0]
        merges.append(best)
        pieces = [merge(word, best) for word in pieces]
    return merges


def encode(word, merges):
    pieces = list(word)
    for pair in merges:
        pieces = merge(pieces, pair)
    return pieces
# ---- end of the lesson's code ----


def printed(code, env):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(code, env)
    return out.getvalue().rstrip("\n").split("\n")


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    words = cases["corpus"].split()
    steps = []
    for k in range(cases["max_merges"] + 1):
        merges = learn_merges(words, k)
        pieces = [list(w) for w in words]
        counts = []
        for pair in merges:
            pairs = Counter()
            for w in pieces:
                pairs.update(zip(w, w[1:]))
            counts.append(pairs[pair])
            pieces = [merge(w, pair) for w in pieces]
        pairs = Counter()
        for w in pieces:
            pairs.update(zip(w, w[1:]))
        env = {"learn_merges": learn_merges, "encode": encode, "words": words}
        exec(f"merges = learn_merges(words, {k})", env)
        steps.append({
            "k": k,
            "merges": [list(p) for p in merges],
            "counts": counts,
            "pieces": pieces,
            "pairs": [[a, b, n] for (a, b), n in pairs.most_common()],
            "printed": {"merges": printed("print(merges)", env),
                        **{w: printed(f"print(encode({w!r}, merges))", env) for w in cases["encode"]}},
        })
    print(json.dumps({"words": words, "steps": steps}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
