"""Run the join explorer's test cases in real pandas and print what happened.

Usage: python tests/widgets/join_reference.py tests/widgets/join-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves join-explorer.expected.json.

Builds the small tables the Relational Data lesson types in (purchases,
households, households_b with the key renamed, households_dup with household
2 entered twice), then runs each case's line. A DataFrame is recorded as its
index, columns, dtypes and cell values (row by row, NaN as null), plus how many
result rows each input row ended up in (leftCounts for purchases, rightCounts
for the right table), found by tagging the rows and running the same line. An
error is recorded as its type and message.
"""
import json
import math
import sys

import pandas as pd

purchases = pd.DataFrame({
    'household_id': [1, 1, 2, 4],
    'sales_value': [5.99, 1.00, 3.49, 2.50],
})
households = pd.DataFrame({
    'household_id': [1, 2, 3],
    'age': ['65+', '45-54', '25-34'],
})
households_b = households.rename(columns={'household_id': 'hshd_id'})
households_dup = pd.DataFrame({
    'household_id': [1, 2, 2, 3],
    'age': ['65+', '45-54', '45-54', '25-34'],
})
tables = {'purchases': purchases, 'households': households,
          'households_b': households_b, 'households_dup': households_dup}


def plain(v):
    if isinstance(v, float) and math.isnan(v):
        return None
    return v.item() if hasattr(v, "item") else v


def counts(result, col, n):
    c = result[col].value_counts()
    return [int(c.get(float(i), c.get(i, 0))) for i in range(n)]


results = []
for case in json.load(open(sys.argv[1])):
    line = case["line"]
    try:
        r = eval(line, dict(tables))
    except Exception as e:
        results.append({"kind": "error", "type": type(e).__name__, "message": str(e)})
        continue
    tagged = {name: t.assign(**{"_lrow" if name == "purchases" else "_rrow": range(len(t))})
              for name, t in tables.items()}
    t = eval(line, tagged)
    right = tables[case["opts"]["right"]]
    results.append({"kind": "frame", "index": [int(i) for i in r.index], "columns": list(r.columns),
                    "dtypes": [str(d) for d in r.dtypes],
                    "values": [[plain(v) for v in row] for row in r.astype(object).values.tolist()],
                    "leftCounts": counts(t, "_lrow", len(purchases)),
                    "rightCounts": counts(t, "_rrow", len(right))})
print(json.dumps(results, indent=1))
