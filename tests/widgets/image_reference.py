"""Run the image explorer's test cases in real Python and print the results.

Usage: python tests/widgets/image_reference.py tests/widgets/image-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves image-explorer.expected.json.

Used by image-explorer.test.js. Each case is one widget view: its mode, the code it
shows, and the setup it assumes. The setup is the Deep Learning for Images lesson's
`seven` and its two filters, copied from the lesson. For filter cases, the whole
feature map is also computed once per filter with scipy's `correlate2d`, which slides the filter the
way a Keras Conv2D layer does.
"""
import contextlib
import io
import json
import sys

import numpy as np
from scipy.signal import correlate2d

seven = np.array([
    [0,   0,   0,   0,   0,   0,   0, 0],
    [0, 255, 255, 255, 255, 255, 128, 0],
    [0,   0,   0,   0,   0, 255, 128, 0],
    [0,   0,   0,   0, 128, 255,   0, 0],
    [0,   0,   0,   0, 255, 128,   0, 0],
    [0,   0,   0, 128, 255,   0,   0, 0],
    [0,   0,   0, 255, 128,   0,   0, 0],
    [0,   0,   0, 255,   0,   0,   0, 0],
])
vertical = np.array([[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]])
horizontal = np.array([[-1, -1, -1], [0, 0, 0], [1, 1, 1]])


def run(code):
    buf = io.StringIO()
    names = {"np": np, "seven": seven, "vertical": vertical, "horizontal": horizontal}
    with contextlib.redirect_stdout(buf):
        exec("\n".join(code), names)
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
out = []
for case in cases:
    result = {"printed": run(case["code"])}
    if case["mode"] == "filter" and case["r"] == 0 and case["c"] == 0:
        kernel = {"vertical": vertical, "horizontal": horizontal}[case["filter"]]
        result["map"] = correlate2d(seven, kernel, mode="valid").tolist()
    out.append(result)
print(json.dumps(out, indent=1))
