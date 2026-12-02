"""Run the subsetting explorer's assignment cases in real pandas and print what happened.

Usage: python tests/widgets/subset_assign_reference.py tests/widgets/subset-assign.cases.json
`make widget-fixtures` runs it from the repo root and saves subset-assign.expected.json.

Builds planes8 the way the Subsetting Data lesson does, fresh for each case, runs
the assignment, and records the warnings pandas showed ("Category: first line of
the message") and planes8's cell values afterwards, row by row.
"""
import json
import sys
import warnings

import pandas as pd

planes = pd.read_csv("data/planes.csv")
cols = ["tailnum", "year", "manufacturer", "engines", "seats"]

results = []
for line in json.load(open(sys.argv[1])):
    planes8 = planes.loc[2931:2938, cols]
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        exec(line, {"planes8": planes8})
    results.append({
        "warnings": [f"{w.category.__name__}: {str(w.message).strip().splitlines()[0]}" for w in caught],
        "dtypes": [str(planes8[c].dtype) for c in cols],
        "values": planes8.astype(object).values.tolist(),
    })
print(json.dumps(results, indent=1))
