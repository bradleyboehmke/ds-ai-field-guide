"""Run the subsetting explorer's test cases in real pandas and print what happened.

Usage: python tests/widgets/subset_reference.py tests/widgets/subset-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves subset-explorer.expected.json.

Builds planes8 the way the Subsetting Data lesson does, then evaluates each case.
A DataFrame is recorded as its index, columns and cell values (row by row,
as plain Python values), a Series or a single value as
its repr (what a notebook shows), and an exception as "Type: message", the last
line of the traceback.
"""
import json
import sys

import pandas as pd

planes = pd.read_csv("data/planes.csv")
planes8 = planes.loc[2931:2938, ["tailnum", "year", "manufacturer", "engines", "seats"]]

results = []
for expr in json.load(open(sys.argv[1])):
    try:
        r = eval(expr, {"planes8": planes8})
    except Exception as e:  # noqa: BLE001 - recording every error is the point
        results.append({"kind": "error", "text": f"{type(e).__name__}: {e}"})
        continue
    if isinstance(r, pd.DataFrame):
        results.append({"kind": "frame", "index": [int(i) for i in r.index], "columns": list(r.columns),
                        "values": r.astype(object).values.tolist()})
    elif isinstance(r, pd.Series):
        results.append({"kind": "series", "text": repr(r)})
    else:
        results.append({"kind": "scalar", "text": repr(r)})
print(json.dumps(results, indent=1))
