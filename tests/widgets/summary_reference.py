"""Print what real pandas gives for every choice in the summary explorer.

Usage: python tests/widgets/summary_reference.py tests/widgets/summary-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves summary-explorer.expected.json.

Reads data/colleges.csv and keeps one state's rows, as the widget does. Records
the column itself (labels, college names, values with None for a blank). For
each summary on its own, records the code, what print() shows, and which row
labels pandas used: the values that aren't blank (every row for size), and for
min and max the rows that hold the answer. For every non-empty set of
summaries, in the widget's order, records the .agg([...]) code and its repr.
"""
import itertools
import json
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))
name, col, fns = cases["name"], cases["column"], cases["functions"]
colleges = pd.read_csv("data/colleges.csv")
df = colleges[colleges["state"] == cases["state"]]
s = df[col]

out = {**cases,
       "labels": [int(i) for i in s.index],
       "colleges": list(df["college"]),
       "values": [None if pd.isna(v) else float(v) for v in s],
       "single": [], "agg": []}
for f in fns:
    if f == "size":
        code, value, used = f"{name}['{col}'].size", s.size, list(s.index)
    else:
        code, value, used = f"{name}['{col}'].{f}()", getattr(s, f)(), list(s.dropna().index)
    picked = list(s[s == value].index) if f in ("min", "max") else []
    out["single"].append({"function": f, "code": code, "output": str(value),
                          "used": [int(i) for i in used], "picked": [int(i) for i in picked]})
for n in range(1, len(fns) + 1):
    for combo in itertools.combinations(fns, n):
        out["agg"].append({"functions": list(combo),
                           "code": f"{name}['{col}'].agg({list(combo)!r})",
                           "output": repr(s.agg(list(combo)))})
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
