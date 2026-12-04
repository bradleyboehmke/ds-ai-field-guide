"""Print what real pandas, NumPy and seaborn give for the resampling Explainer.

Usage: python tests/widgets/resampling_reference.py tests/widgets/resampling-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves resampling-explainer.expected.json.

Loads the Complete Journey data with completejourney_py and builds `households`
as the Advanced Data Visualization lesson does. For each income group in the
bootstrap mode, records:

- households: each household's id and total spend, in the order the lesson's
  table holds them, which is the order group.sample() draws from, and the
  group's mean spend (the bar).
- picks: for k below cases["picks"], the positions (0 to n - 1, in draw order)
  that group.sample(n, replace=True, random_state=k) picks. The stacking
  animation uses these.
- means: for k below cases["resamples"], that resample's mean spend.
- pile: the 2.5th and 97.5th percentiles of those means, from np.percentile.
- seaborn: the whisker sns.barplot draws for the group with seed=cases["seed"]
  (its own 1,000 resamples, so it differs a little from the pile's).
- states: for each pile size in cases["states"], the lines the code strip shows,
  what they print (run here, on the lesson's households), and the live text.
"""
import contextlib
import io
import json
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import seaborn as sns  # noqa: E402
from completejourney_py import get_data  # noqa: E402

cases = json.load(open(sys.argv[1]))
out = {**cases}

cj_data = get_data()
transactions = cj_data["transactions"]
demographics = cj_data["demographics"]
households = (
    transactions
    .groupby("household_id", as_index=False)
    .agg(spend=("sales_value", "sum"), trips=("basket_id", "nunique"))
    .merge(demographics, on="household_id")
)

fig, ax = plt.subplots()
sns.barplot(data=households, x="income", y="spend", order=cases["groups"], seed=cases["seed"], ax=ax)
whiskers = [[float(min(line.get_ydata())), float(max(line.get_ydata()))] for line in ax.lines]
plt.close(fig)
assert len(whiskers) == len(cases["groups"])


def dollars(v):
    return f"${v:,.0f}"


def live(name, g, c):
    """The live text line for a pile of c means."""
    n = len(g["spend"])
    if c == 0:
        return f"No resamples yet. The {n:,} households' mean is {dollars(g['mean'])}."
    if c < cases["resamples"]:
        means = "mean" if c == 1 else "means"
        return (f"Resample with random_state={c - 1}: mean {dollars(g['means'][c - 1])}. "
                f"Pile of {c:,} {means}.")
    lo, hi = g["pile"]
    slo, shi = g["seaborn"]
    return (f"Pile of {c:,} means; middle 95%: {dollars(lo)} to {dollars(hi)}. "
            f"seaborn's run: {dollars(slo)} to {dollars(shi)}.")


def lines(name, n, c):
    """The code strip's lines for a pile of c means."""
    first = f"group = households[households['income'] == '{name}']"
    if c == 0:
        return [first, "print(round(group['spend'].mean(), 2))"]
    return [first, f"print(round(group.sample({n}, replace=True, random_state={c - 1})['spend'].mean(), 2))"]


out["data"] = {}
for name, whisker in zip(cases["groups"], whiskers):
    group = households[households["income"] == name]
    n = len(group)
    picks = []
    for k in range(cases["picks"]):
        drawn = group.sample(n, replace=True, random_state=k)
        picks.append([int(i) for i in group.index.get_indexer(drawn.index)])
    means = [float(group.sample(n, replace=True, random_state=k)["spend"].mean())
             for k in range(cases["resamples"])]
    for k, p in enumerate(picks):
        assert np.isclose(group["spend"].iloc[p].mean(), means[k])
    g = {
        "households": [int(v) for v in group["household_id"]],
        "spend": [float(v) for v in group["spend"]],
        "mean": float(group["spend"].mean()),
        "picks": picks,
        "means": means,
        "pile": [float(v) for v in np.percentile(means, [2.5, 97.5])],
        "seaborn": whisker,
    }
    g["states"] = []
    for c in cases["states"][name]:
        code = lines(name, n, c)
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec("\n".join(code), {"households": households})
        g["states"].append({"count": c, "code": code, "printed": buf.getvalue().strip(),
                            "live": live(name, g, c)})
    out["data"][name] = g

json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
