"""Print what real pandas gives for every choice in the groupby explorer.

Usage: python tests/widgets/groupby_reference.py tests/widgets/groupby-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves groupby-explorer.expected.json.

Builds the cases file's DataFrame with its dtypes. For every grouping (none, one
column, or a list of columns), number column and function, records the code the
widget should show and what pandas gives back: with no grouping, what print()
shows for the one value; with a grouping, the repr of the Series (what a
notebook shows). For each choice it also records every group's own result, in
pandas' order, as the number and as the label the widget's apply step shows
(the value rounded to the six decimals pandas displays, printed by Python). Also
records each grouping's groups, in pandas' order, as the
group's key and the row labels in it, so the test can check the widget's marks.
"""
import io
import json
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))
csv, name = cases["csv"], cases["name"]
header = csv.split("\n", 1)[0].split(",")
types = {c: (str if t == "object" else t) for c, t in zip(header, cases["dtypes"])}
df = pd.read_csv(io.StringIO(csv), dtype=types)


def by_code(by):
    return repr(by).replace('"', "'")


out = {**cases, "results": [], "groups": []}
for by in cases["groupings"]:
    if by is None:
        out["groups"].append([{"key": [], "labels": [int(i) for i in df.index]}])
    else:
        out["groups"].append([
            {"key": [str(k) for k in (key if isinstance(key, tuple) else (key,))],
             "labels": [int(i) for i in rows]}
            for key, rows in df.groupby(by).groups.items()
        ])
    for col in cases["columns"]:
        for f in cases["functions"]:
            if by is None:
                per_group = [getattr(df[col], f)()]
            else:
                per_group = list(getattr(df.groupby(by)[col], f)())
            floats = f in ("mean", "median")
            values = [float(v) if floats else int(v) for v in per_group]
            labels = [str(round(v, 6)) if floats else str(v) for v in values]
            if by is None:
                code = f"{name}['{col}'].{f}()"
                text = str(getattr(df[col], f)())
            else:
                code = f"{name}.groupby({by_code(by)})['{col}'].{f}()"
                text = repr(getattr(df.groupby(by)[col], f)())
            out["results"].append({"by": by, "column": col, "function": f, "code": code, "output": text,
                                   "group_values": values, "group_labels": labels})
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
