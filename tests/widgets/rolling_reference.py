"""Print what real pandas gives for every choice in the rolling explorer.

Usage: python tests/widgets/rolling_reference.py tests/widgets/rolling-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves rolling-explorer.expected.json.

Loads the Complete Journey transactions with completejourney_py and builds the
Exploring Change over Time lesson's daily sales the same way: total
sales_value per day with .resample('D').sum(), trimmed to 2017. Records:

- daily_start and daily_cents: the first day, and each day's total in cents
  (the widget's data).
- results: for each window and center choice, every value of
  daily_sales.rolling(window, center=center).mean() (None for NaN), how many
  are NaN, the average day-to-day move .diff().abs().mean(), and the repr of
  .round(0).loc[shown[0]:shown[1]], which the widget prints.
- window: the window-composition mode. For each of its windows k and each stop
  (a day from stops[0] to stops[1]), the dates the window covers, how many of
  them are weekend days (dayofweek 5 or 6), the value of
  daily_sales.rolling(k).mean() on that day, and what
  print(round(daily_sales.rolling(k).mean().loc[day])) prints. It's written
  last, so the fixture's other keys keep their bytes.
"""
import json
import sys

import pandas as pd
from completejourney_py import get_data

cases = json.load(open(sys.argv[1]))
window = cases.pop("window")
transactions = get_data()["transactions"]
sales = transactions.set_index("transaction_timestamp")["sales_value"]
daily_sales = sales.resample("D").sum().loc[:"2017-12-31"]

out = {**cases}
out["daily_start"] = str(daily_sales.index[0].date())
out["daily_cents"] = [int(round(v * 100)) for v in daily_sales]
out["results"] = []
first, last = cases["shown"]
for center in cases["center"]:
    for w in cases["windows"]:
        r = daily_sales.rolling(w, center=center).mean()
        out["results"].append({
            "window": w, "center": center,
            "values": [None if pd.isna(v) else round(float(v), 6) for v in r],
            "nan": int(r.isna().sum()),
            "move": round(float(r.diff().abs().mean()), 6),
            "shown": repr(r.round(0).loc[first:last]),
        })
out["window"] = {**window, "results": []}
for k in window["windows"]:
    r = daily_sales.rolling(k).mean()
    stops = []
    for day in daily_sales.loc[window["stops"][0]:window["stops"][1]].index:
        days = daily_sales.loc[:day].index[-k:]
        stops.append({
            "day": str(day.date()), "start": str(days[0].date()),
            "weekends": int((days.dayofweek >= 5).sum()),
            "value": round(float(r.loc[day]), 6),
            "printed": str(round(r.loc[day])),
        })
    out["window"]["results"].append({"window": k, "stops": stops})
json.dump(out, sys.stdout, indent=1)
print()
