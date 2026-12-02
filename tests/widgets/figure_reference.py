"""Print what real seaborn and Matplotlib give for every choice in the figure explorer.

Usage: python tests/widgets/figure_reference.py tests/widgets/figure-explorer.cases.json
`make widget-fixtures` runs it from the repo root and saves figure-explorer.expected.json.

Loads the Complete Journey data with completejourney_py, as the Advanced Data
Visualization lesson does, and records:

- estimator: the households in the three highest income groups with their
  total spend (the widget's data), then for each estimator and errorbar choice,
  the bar heights and whisker ends sns.barplot draws (seed=0 for the
  bootstrapped confidence interval).
- anatomy: 2017's sales per month (the widget's data), the y-axis ticks
  Matplotlib picks for the bar chart, and after each step the title, y label,
  tick labels, reference line, visible spines and annotation, as Matplotlib
  reports them.
"""
import json
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402
import seaborn as sns  # noqa: E402
from completejourney_py import get_data  # noqa: E402

cases = json.load(open(sys.argv[1]))
cj = get_data()
transactions, demographics = cj["transactions"], cj["demographics"]
out = {**cases}

# estimator
groups = cases["estimator"]["groups"]
spend = (transactions.groupby("household_id", as_index=False)["sales_value"].sum()
         .rename(columns={"sales_value": "spend"})
         .merge(demographics[["household_id", "income"]], on="household_id"))
top = spend[spend["income"].isin(groups)].sort_values(["income", "household_id"])
out["households"] = [{"household_id": int(r.household_id), "income": r.income, "spend": float(r.spend)}
                     for r in top.itertuples()]
out["estimator"]["results"] = []
for est in cases["estimator"]["estimators"]:
    for eb in cases["estimator"]["errorbars"]:
        fig, ax = plt.subplots()
        kw = {"errorbar": tuple(eb) if isinstance(eb, list) else eb}
        if isinstance(eb, list):
            kw["seed"] = 0
        sns.barplot(data=top, x="income", y="spend", order=groups, estimator=est, ax=ax, **kw)
        heights = [float(p.get_height()) for p in ax.patches]
        whiskers = [[float(min(l.get_ydata())), float(max(l.get_ydata()))] for l in ax.lines]
        out["estimator"]["results"].append({"estimator": est, "errorbar": eb,
                                            "heights": heights, "whiskers": whiskers})
        plt.close(fig)

# anatomy
ts = transactions["transaction_timestamp"]
monthly = transactions.set_index("transaction_timestamp")["sales_value"].resample("MS").sum().loc[:"2017-12"]
out["months"] = list(monthly.index.strftime("%b"))
out["monthly"] = [round(float(v), 2) for v in monthly]
fig, ax = plt.subplots(figsize=(8, 4))
ax.bar(monthly.index.strftime("%b"), monthly)
fig.canvas.draw()
out["anatomy"]["ticks"] = [float(t) for t in ax.get_yticks()]
out["anatomy"]["results"] = []
for step in cases["anatomy"]["steps"]:
    exec(step, {"ax": ax, "monthly": monthly})
    fig.canvas.draw()
    labels = [t.get_text() for t in ax.get_yticklabels()]
    out["anatomy"]["results"].append({
        "step": step,
        "title": ax.get_title(),
        "ylabel": ax.get_ylabel(),
        "ticklabels": labels,
        "hlines": [float(l.get_ydata()[0]) for l in ax.lines],
        "spines": {k: bool(s.get_visible()) for k, s in ax.spines.items()},
        "annotations": [t.get_text() for t in ax.texts],
    })
plt.close(fig)
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
