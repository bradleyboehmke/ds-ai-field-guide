"""Run the pivot explorer's test cases in real pandas and print what happened.

Usage: python tests/widgets/pivot_reference.py tests/widgets/pivot-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves pivot-explorer.expected.json.

Builds the widget's small tables: items (one row per item bought, several rows
to a department and month), totals (one row per department and month), and wide
(the Reshaping Data lesson's `small` table pivoted to a grid). Then runs each
case's line.

A DataFrame is recorded as its index, columns, dtypes, cell values (NaN as
null) and `shown`, each cell as the notebook prints it (read from the repr).
For a pivot, `cells` lists the input rows that land in each cell, and `check`
holds the grid total and the data total as the check below the grid prints
them. For a melt, `sources` says where each output row came from: the grid
cell "department|month", or "index|department" for a department name that
reset_index() turned into a column and melt() then melted. An error is
recorded as its type and message.
"""
import json
import math
import sys

import pandas as pd

items = pd.DataFrame({
    'department': ['PRODUCE', 'MEAT', 'PRODUCE', 'PRODUCE', 'MEAT', 'PRODUCE', 'MEAT', 'PRODUCE'],
    'month': [1, 1, 1, 2, 1, 1, 2, 2],
    'sales_value': [1.27, 5.99, 0.97, 2.50, 8.49, 0.19, 6.79, 0.90],
})
totals = items.groupby(['department', 'month'], as_index=False)['sales_value'].sum()
small = pd.DataFrame({
    'department': ['PRODUCE', 'PRODUCE', 'PRODUCE', 'MEAT', 'MEAT', 'MEAT'],
    'month': [1, 2, 3, 1, 2, 3],
    'sales': [26639, 23452, 26344, 25136, 23746, 24947],
})
wide = small.pivot(index='department', columns='month', values='sales')
tables = {'items': items, 'totals': totals, 'wide': wide}


def plain(v):
    if isinstance(v, float) and math.isnan(v):
        return None
    return v.item() if hasattr(v, "item") else v


def table(df):
    return {"columns": [plain(c) for c in df.columns], "dtypes": [str(d) for d in df.dtypes],
            "values": [[plain(v) for v in row] for row in df.astype(object).values.tolist()]}


def shown(df):
    # The last len(df) lines of the repr are the rows: the index label, then each cell.
    lines = repr(df).splitlines()[-len(df):]
    return [line.split()[1:] for line in lines]


def frame(r):
    out = {"kind": "frame", "index": [plain(i) for i in r.index], "indexName": r.index.name,
           "columnsName": r.columns.name}
    out.update(table(r))
    out["shown"] = shown(r)
    return out


def pivot_extras(r, name, line):
    data = tables[name]
    rows = data.groupby(['department', 'month']).indices
    cells = [[[int(i) for i in rows.get((d, m), [])] for m in r.columns] for d in r.index]
    if "aggfunc='size'" in line:
        check = {"grid": str(r.to_numpy().sum()), "data": str(len(data))}
    else:
        check = {"grid": str(round(r.to_numpy().sum(), 2)), "data": str(round(data['sales_value'].sum(), 2))}
    return {"cells": cells, "check": check}


def melt_sources(line):
    tagged = wide.copy()
    for d in tagged.index:
        for m in tagged.columns:
            tagged = tagged.astype(object)
            tagged.loc[d, m] = f"{d}|{m}"
    r = eval(line, {"wide": tagged})
    return [v if "|" in v else f"index|{v}" for v in r['sales']]


results = {"tables": {name: dict(table(t), index=[plain(i) for i in t.index])
                      for name, t in tables.items()}, "cases": []}
for case in json.load(open(sys.argv[1])):
    line = case["line"]
    try:
        r = eval(line, dict(tables))
    except Exception as e:
        results["cases"].append({"kind": "error", "type": type(e).__name__, "message": str(e)})
        continue
    out = frame(r)
    if case["mode"] == "pivot":
        out.update(pivot_extras(r, case["opts"]["table"], line))
    else:
        out["sources"] = melt_sources(line)
    results["cases"].append(out)
print(json.dumps(results, indent=1))
