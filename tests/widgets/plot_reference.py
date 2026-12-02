"""Print what real pandas gives for every choice in the plot explorer.

Usage: python tests/widgets/plot_reference.py tests/widgets/plot-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves plot-explorer.expected.json.

Loads the Complete Journey transactions and products with completejourney_py,
as the Intro to Data Visualization with Pandas lesson does, and records:

- hist: every distinct sales_value, exactly, with how many rows have it (the
  widget's data), then for each bins and drop-zeros choice, the bar heights and
  edges np.histogram gives, which is what .plot.hist() draws.
- bars: department counts, then for each top-N and Other choice, the repr of
  .value_counts(ascending=True) (or .value_counts().head(n).sort_values()
  without Other), the Series .plot.barh() draws.
- resample: total sales_value per day in cents (the widget's data), then for
  each rule, the number of buckets, every total rounded to cents, and the repr
  of .head().
"""
import json
import sys

import numpy as np
import pandas as pd
from completejourney_py import get_data

cases = json.load(open(sys.argv[1]))
cj = get_data()
transactions = cj["transactions"]
purchases = transactions.merge(cj["products"], on="product_id", how="left")
out = {**cases}

# hist
vc = transactions["sales_value"].value_counts().sort_index()
out["hist_values"] = [float(v) for v in vc.index]
out["hist_counts"] = [int(c) for c in vc]
out["hist"]["results"] = []
for drop in cases["hist"]["drop_zeros"]:
    s = transactions["sales_value"]
    if drop:
        s = s[s > 0]
    for b in cases["hist"]["bins"]:
        h, e = np.histogram(s, bins=b)
        out["hist"]["results"].append({"bins": b, "drop_zeros": drop,
                                       "heights": [int(x) for x in h],
                                       "edges": [round(float(x), 6) for x in e]})

# bars
dept = purchases["department"]
counts = dept.value_counts()
out["departments"] = [str(d) for d in counts.index]
out["department_counts"] = [int(c) for c in counts]
out["department_blank"] = int(dept.isna().sum())
out["bars"]["results"] = []
for other in cases["bars"]["other"]:
    for n in cases["bars"]["top"]:
        if other:
            top = dept.value_counts().index[:n]
            r = dept.where(dept.isin(top), "Other").value_counts(ascending=True)
        else:
            r = dept.value_counts().head(n).sort_values()
        out["bars"]["results"].append({"top": n, "other": other, "output": repr(r),
                                       "labels": [str(i) for i in r.index],
                                       "values": [int(v) for v in r]})

# resample
sales = transactions.set_index("transaction_timestamp")["sales_value"]
daily = sales.resample("D").sum()
out["daily_start"] = str(daily.index[0].date())
out["daily_cents"] = [int(round(v * 100)) for v in daily]
out["resample"]["results"] = []
for rule in cases["resample"]["rules"]:
    r = sales.resample(rule).sum()
    out["resample"]["results"].append({"rule": rule, "length": len(r),
                                       "labels": [str(i.date()) for i in r.index],
                                       "totals": [round(float(v), 2) for v in r],
                                       "head": repr(r.head(cases["resample"]["head"]))})
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
