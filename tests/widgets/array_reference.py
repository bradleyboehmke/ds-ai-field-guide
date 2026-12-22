"""Run the array explorer's test cases in real NumPy and print what happened.

Usage: python tests/widgets/array_reference.py tests/widgets/array-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves array-explorer.expected.json.

Builds the NumPy Arrays lesson's six houses: `prices`, and `sqft` in one of three
states (in order, typed in a shuffled order, or missing its last value). Each case
sets `mask = prices > threshold`, runs one line and records what a notebook shows:
the line's repr, or for an error its type and message (the last line under
`%xmode Minimal`). It also records sqft's values and the positions where the mask
is True, which the widget's code strip and marks must match.
"""
import json
import sys

import numpy as np

SQFT = {
    "in order": [1656, 896, 1329, 2110, 1629, 1604],
    "shuffled": [1629, 1329, 896, 1656, 1604, 2110],
    "short": [1656, 896, 1329, 2110, 1629],
}

results = []
for case in json.load(open(sys.argv[1])):
    prices = np.array([215000, 105000, 172000, 244000, 189900, 195500])
    sqft = np.array(SQFT[case["sqft"]])
    mask = prices > case["threshold"]
    result = {"sqft": sqft.tolist(), "kept": [int(i) for i in np.flatnonzero(mask)]}
    try:
        result["output"] = repr(eval(case["line"], {"prices": prices, "sqft": sqft, "mask": mask}))
    except Exception as e:
        result["error"] = f"{type(e).__name__}: {e}"
    results.append(result)
print(json.dumps(results, indent=1))
