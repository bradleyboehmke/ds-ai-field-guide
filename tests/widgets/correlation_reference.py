"""Print what real pandas gives for every preset and edit in the correlation Explainer.

Usage: python tests/widgets/correlation_reference.py tests/widgets/correlation-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves correlation-explainer.expected.json.

The Explainer's presets are the four panels of the lesson's correlation
illustration and the Ames homes. Records:

- shapes: the 60 dots of each panel of images/many-variables-correlation.svg,
  read from the SVG, as x (right from the panel's left edge) and y (up from its
  bottom edge), in pixels to one decimal.
- ames: Gr Liv Area and SalePrice for all 2,930 homes, the positions of the
  three Edwards partial sales (odd, built as the lesson builds it) and of the
  60 homes rest.sample(60, random_state=seed) picks.
- presets: for each preset, its points in the Explainer's order, the line of
  pandas the code strip shows and what it prints (run here, on the lesson's
  ames, odd and rest), r from Series.corr, each column's mean and sample
  standard deviation, every point's standard units, the positive and negative
  areas, and the live text line.
- edits: points moved, added or removed from a preset, and r, the areas and
  the live text pandas gives for the result.
"""
import contextlib
import io
import json
import re
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))
out = {**cases}

# The illustration's four panels are 160 by 140 pixel boxes, with their left
# edges at x = 20, 205, 390 and 575 and their bottom edges at y = 160.
svg = open(cases["svg"]).read()
dots = [(float(x), float(y)) for x, y in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)"', svg)]
lefts = [20, 205, 390, 575]
out["shapes"] = {}
for name, left in zip(cases["shapes"], lefts):
    panel = [(cx, cy) for cx, cy in dots if left <= cx <= left + 160]
    out["shapes"][name] = {"x": [round(cx - left, 1) for cx, _ in panel],
                           "y": [round(160 - cy, 1) for _, cy in panel]}
    assert len(panel) == 60, (name, len(panel))

ames = pd.read_csv("data/ames_raw.csv")
odd = (ames["Gr Liv Area"] > 4500) & (ames["SalePrice"] < 300000)
rest = ames[~odd]
sample = rest.sample(60, random_state=cases["seed"])
out["ames"] = {
    "area": [int(v) for v in ames["Gr Liv Area"]],
    "price": [int(v) for v in ames["SalePrice"]],
    "odd": [int(i) for i in ames.index[odd]],
    "sample": [int(i) for i in sample.index],
}
assert ames.index.equals(pd.RangeIndex(len(ames)))


def rows(key):
    """The preset's rows of ames, in the Explainer's order: the 60 sampled homes
    first, then the partial sales, then every other home."""
    first = list(sample.index)
    if key == "ames-60":
        return first
    if key == "ames-60-odd":
        return first + list(ames.index[odd])
    others = [i for i in rest.index if i not in set(first)]
    if key == "ames-all":
        return first + others
    return first + list(ames.index[odd]) + others


def points(key):
    if key in cases["shapes"]:
        s = out["shapes"][key]
        return pd.DataFrame({"x": s["x"], "y": s["y"]}), "points"
    r = rows(key)
    return pd.DataFrame({"x": ames.loc[r, "Gr Liv Area"].astype(float).to_numpy(),
                         "y": ames.loc[r, "SalePrice"].astype(float).to_numpy()}), "homes"


def summary(pts, unit):
    zx = (pts["x"] - pts["x"].mean()) / pts["x"].std()
    zy = (pts["y"] - pts["y"].mean()) / pts["y"].std()
    area = zx * zy
    r = pts["x"].corr(pts["y"])
    pos, neg = float(area[area > 0].sum()), float(-area[area < 0].sum())
    n = len(pts)
    return {
        "n": n, "r": float(r),
        "mean": [float(pts["x"].mean()), float(pts["y"].mean())],
        "std": [float(pts["x"].std()), float(pts["y"].std())],
        "pos": pos, "neg": neg,
        "live": f"r = {r:.2f}: positive area {pos:.1f}, negative area {neg:.1f}, {n:,} {unit}",
    }


def run(code, space):
    """Run the code strip's lines and return what they print."""
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        for line in code:
            exec(line, space)
    return buf.getvalue().rstrip("\n")


out["presets"] = {}
for key, code in cases["presets"].items():
    pts, unit = points(key)
    space = {"pd": pd, "ames": ames, "odd": odd, "rest": rest, "pts": pts}
    printed = run(code, space)
    s = summary(pts, unit)
    zx = (pts["x"] - pts["x"].mean()) / pts["x"].std()
    zy = (pts["y"] - pts["y"].mean()) / pts["y"].std()
    out["presets"][key] = {"code": code, "printed": printed, **s}
    if len(pts) <= 100:
        # The points themselves only for the small presets: the 2,930 are
        # already in ames, in the order rows() gives.
        out["presets"][key].update({
            "x": pts["x"].tolist(), "y": pts["y"].tolist(),
            "zx": [round(v, 9) for v in zx], "zy": [round(v, 9) for v in zy],
        })

out["edits"] = []
for case in cases["edits"]:
    pts, unit = points(case["preset"])
    x, y = pts["x"].tolist(), pts["y"].tolist()
    for op in case["ops"]:
        if op[0] == "move":
            x[op[1]], y[op[1]] = op[2], op[3]
        elif op[0] == "add":
            x.append(op[1])
            y.append(op[2])
        else:
            del x[op[1]], y[op[1]]
    edited = pd.DataFrame({"x": x, "y": y})
    out["edits"].append({**case, **summary(edited, unit),
                         "printed": str(round(edited["x"].corr(edited["y"]), 3))})

json.dump(out, sys.stdout, indent=1)
print()
