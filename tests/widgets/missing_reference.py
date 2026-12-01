"""Run the missing-values explorer's test cases in real pandas and print what happened.

Usage: python tests/widgets/missing_reference.py tests/widgets/missing-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves missing-explorer.expected.json.

Builds homes6 the way the Manipulating Data lesson does (six Ames houses, five
columns, cleaned names), then evaluates each case. A DataFrame is recorded as
its index, columns, dtypes and cell values (row by row, NaN as null), and a
Series as its repr (what a notebook shows).
"""
import json
import math
import sys

import pandas as pd

ames = pd.read_csv("data/ames_raw.csv")
ames.columns = ames.columns.str.lower().str.replace(" ", "_")
cols = ["neighborhood", "lot_frontage", "garage_type", "pool_qc", "saleprice"]
homes6 = ames.loc[[0, 1, 11, 27, 213, 1940], cols]


def plain(v):
    if isinstance(v, float) and math.isnan(v):
        return None
    return v.item() if hasattr(v, "item") else v


results = []
for expr in json.load(open(sys.argv[1])):
    r = eval(expr, {"homes6": homes6})
    if isinstance(r, pd.DataFrame):
        results.append({"kind": "frame", "index": [int(i) for i in r.index], "columns": list(r.columns),
                        "dtypes": [str(t) for t in r.dtypes],
                        "values": [[plain(v) for v in row] for row in r.astype(object).values.tolist()]})
    else:
        results.append({"kind": "series", "text": repr(r)})
print(json.dumps(results, indent=1))
