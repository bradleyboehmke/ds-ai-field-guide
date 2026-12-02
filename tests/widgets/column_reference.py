"""Run the column explorer's test cases in real pandas and print what happened.

Usage: python tests/widgets/column_reference.py tests/widgets/column-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves column-explorer.expected.json.

Each case is a mode, the widget's control settings, and the cells of code those
settings should build. The cells run in order on a fresh copy of the Ames data,
like a notebook: raw names for the "rename" mode, cleaned names for the others.
When a cell ends in an expression, its value is recorded as a notebook shows it:
a DataFrame as its first 3 rows of its last 3 columns, a Series as the repr of
its first 6 rows (or all of it, up to 10), and anything else as its repr. A cell
that ends in an assignment shows nothing and is recorded as null.
"""
import ast
import json
import math
import sys

import pandas as pd

RAW = pd.read_csv("data/ames_raw.csv")
CLEAN = RAW.copy()
CLEAN.columns = CLEAN.columns.str.lower().str.replace(" ", "_")


def plain(v):
    if isinstance(v, float) and math.isnan(v):
        return None
    return v.item() if hasattr(v, "item") else v


def record(r):
    if isinstance(r, pd.DataFrame):
        p = r.iloc[:3, -3:]
        return {"kind": "frame", "ncols": r.shape[1], "index": [int(i) for i in p.index], "columns": list(p.columns),
                "values": [[plain(v) for v in row] for row in p.astype(object).values.tolist()]}
    if isinstance(r, pd.Series):
        return {"kind": "text", "text": repr(r if len(r) <= 10 else r.head(6))}
    return {"kind": "text", "text": repr(r)}


def run(cells, ames):
    ns = {"ames": ames.copy(), "pd": pd}
    outs = []
    for code in cells:
        tree = ast.parse(code)
        last = tree.body[-1]
        if isinstance(last, ast.Expr):
            exec(compile(ast.Module(tree.body[:-1], []), "<cell>", "exec"), ns)
            outs.append(record(eval(compile(ast.Expression(last.value), "<cell>", "eval"), ns)))
        else:
            exec(compile(tree, "<cell>", "exec"), ns)
            outs.append(None)
    return outs


results = [run(c["code"], RAW if c["mode"] == "rename" else CLEAN) for c in json.load(open(sys.argv[1]))]
print(json.dumps(results, indent=1))
