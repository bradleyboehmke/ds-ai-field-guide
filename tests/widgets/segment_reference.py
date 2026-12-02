"""Print what real pandas gives for every choice in the segment explorer.

Usage: python tests/widgets/segment_reference.py tests/widgets/segment-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves segment-explorer.expected.json.

Loads the Complete Journey data with completejourney_py and builds the
Exploratory Data Analysis lesson's tables the same way: one row per trip, one
row per household (trips and spend), then `profiles`, the 801 households with
demographics. Records:

- profiles: each household's spend and trips, and the label (or None) it has
  in each demographic column (the widget's data).
- results: for each column, metric and summary, what
  profiles.groupby(column)[metric].agg(['size', summary]) gives: the group
  labels in pandas' order, the size and the summary of each, and which groups
  have fewer than min_households households.
"""
import json
import sys

import pandas as pd
from completejourney_py import get_data

cases = json.load(open(sys.argv[1]))
cj = get_data()
transactions, demographics = cj["transactions"], cj["demographics"]

trips = (transactions
         .groupby(["household_id", "basket_id"], as_index=False)
         .agg(spend=("sales_value", "sum")))
households = (trips
              .groupby("household_id", as_index=False)
              .agg(trips=("basket_id", "count"), spend=("spend", "sum")))
profiles = households.merge(demographics, on="household_id")

out = {**cases}
out["profiles"] = {
    "household_id": [int(v) for v in profiles["household_id"]],
    "spend": [float(v) for v in profiles["spend"]],
    "trips": [int(v) for v in profiles["trips"]],
    "labels": {c: [None if pd.isna(v) else str(v) for v in profiles[c]] for c in cases["columns"]},
}
out["results"] = []
for col in cases["columns"]:
    for metric in cases["metrics"]:
        for agg in cases["aggs"]:
            res = profiles.groupby(col)[metric].agg(["size", agg])
            out["results"].append({
                "column": col, "metric": metric, "agg": agg,
                "groups": [str(g) for g in res.index],
                "sizes": [int(v) for v in res["size"]],
                "values": [float(v) for v in res[agg]],
                "few": [str(g) for g in res.index[res["size"] < cases["min_households"]]],
            })
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
