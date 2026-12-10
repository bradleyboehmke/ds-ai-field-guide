"""Split the Tokens lesson's figure texts with real tiktoken and print the tokens and IDs.

Usage: python tests/widgets/token_reference.py tests/widgets/token-figures.cases.json
`make widget-fixtures` runs it (in the ai-engineering environment, which pins
tiktoken) and saves token-figures.expected.json. token-figures.test.js checks that
every orange token chip and green ID chip in the lesson's illustrations
(paths/ai-engineering/images/tokens-*.svg) shows what o200k_base gives, in order.

For each text: the token IDs enc.encode() returns, and each ID decoded on its own
(the piece the figures draw, with spaces shown as ␣).
"""
import json
import sys

import tiktoken


def main(path):
    cases = json.loads(open(path, encoding="utf-8").read())
    enc = tiktoken.get_encoding(cases["encoding"])
    out = {"encoding": cases["encoding"], "tiktoken": tiktoken.__version__, "figures": {}}
    for figure, texts in cases["figures"].items():
        out["figures"][figure] = []
        for text in texts:
            ids = enc.encode(text)
            out["figures"][figure].append({"text": text, "ids": ids, "pieces": [enc.decode([i]) for i in ids]})
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
