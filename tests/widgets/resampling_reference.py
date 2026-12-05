"""Print what real pandas, NumPy and seaborn give for the resampling Explainer.

Usage: python tests/widgets/resampling_reference.py tests/widgets/resampling-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves resampling-explainer.expected.json.

Loads the Complete Journey data with completejourney_py and builds `households`
as the Advanced Data Visualization lesson does. For the bootstrap mode, records
for each income group:

- households: each household's id and total spend, in the lesson's row order.
- picks: for random_state k < n_picks, the rows
  group.sample(n, replace=True, random_state=k) draws, as positions in the
  group, in draw order. The Explainer stacks these.
- means: for k < n_boot, that resample's mean spend. The pile is made of these.
- rounded: str(round(mean, 2)) for every mean, which is what the code strip's
  print(round(..., 2)) shows (round() on NumPy's float64 is NumPy's rounding).
- percentiles: numpy.percentile of the means at 2.5 and 97.5, the whisker built
  from the pile.
- bar and seaborn: the bar height and whisker ends sns.barplot draws for the
  group with the default errorbar ('ci', 95) and seed=seed.

and for each table, group and pile size in counts: the code strip's lines,
what they print when run against that table, and the live text line.

The tables are the lessons' names for the same households. Advanced Data
Visualization calls them `households`. Exploratory Data Analysis builds them a
different way, through one row per trip, and calls the table with demographics
`profiles`. Its spend sums in a different order, so it can differ from
`households` in the last bits of a float. The script checks that every number
the Explainer shows, from the household ids to the rounded means and the
whisker ends, comes out the same from `profiles`, and records the `profiles`
code strip by running it against `profiles`.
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
cj_data = get_data()
transactions = cj_data["transactions"]
demographics = cj_data["demographics"]

# As the lesson builds it.
households = (
    transactions
    .groupby("household_id", as_index=False)
    .agg(spend=("sales_value", "sum"), trips=("basket_id", "nunique"))
    .merge(demographics, on="household_id")
)

# As Exploratory Data Analysis builds it.
trips = (
    transactions
    .groupby(["household_id", "basket_id"], as_index=False)
    .agg(spend=("sales_value", "sum"))
)
profiles = (
    trips
    .groupby("household_id", as_index=False)
    .agg(trips=("basket_id", "count"), spend=("spend", "sum"))
    .merge(demographics, on="household_id")
)
frames = {"households": households, "profiles": profiles}

boot = cases["bootstrap"]
groups, seed, n_boot, n_picks = boot["groups"], boot["seed"], boot["n_boot"], boot["n_picks"]
out = {**cases}

# seaborn's own run, as a reader would draw both bars. seaborn starts each
# group's bootstrap afresh from the seed, so a group's whisker is the same
# whichever other groups share the chart: 200-249K's matches the figure
# explorer's fixture, which draws it beside two other groups.
def barplot(frame):
    fig, ax = plt.subplots()
    sns.barplot(data=frame[frame["income"].isin(groups)], x="income", y="spend",
                order=groups, seed=seed, ax=ax)
    bars = [float(p.get_height()) for p in ax.patches]
    whiskers = [[float(min(line.get_ydata())), float(max(line.get_ydata()))] for line in ax.lines]
    plt.close(fig)
    assert len(bars) == len(whiskers) == len(groups)
    return bars, whiskers


bars, whiskers = barplot(households)


def dollars(v, d):
    return "$" + f"{v:,.{d}f}"


def label(g):
    return g.replace("-", "–")


def code(table, g, n, count):
    lines = [f"group = {table}[{table}['income'] == '{g}']"]
    if count == 0:
        return lines + ["print(round(group['spend'].mean(), 2))"]
    if count < n_boot:
        k = count - 1
        return lines + [f"print(round(group.sample({n}, replace=True, random_state={k})['spend'].mean(), 2))"]
    return lines + [
        f"means = pd.Series([group.sample({n}, replace=True, random_state=k)['spend'].mean() for k in range({n_boot})])",
        "print(round(means.quantile(0.025), 2), round(means.quantile(0.975), 2))",
    ]


def run(table, lines):
    buf = io.StringIO()
    space = {"pd": pd, table: frames[table]}
    with contextlib.redirect_stdout(buf):
        for line in lines:
            exec(line, space)
    return buf.getvalue().rstrip("\n")


def summary(frame, g):
    """What the Explainer draws and prints for one group of one table."""
    group = frame[frame["income"] == g]
    n = len(group)
    picks, means = [], []
    for k in range(n_boot):
        s = group.sample(n, replace=True, random_state=k)
        means.append(float(s["spend"].mean()))
        if k < n_picks:
            picks.append([int(i) for i in group.index.get_indexer(s.index)])
    lo, hi = np.percentile(means, [2.5, 97.5])
    return group, {
        "household_id": [int(v) for v in group["household_id"]],
        "spend": [float(v) for v in group["spend"]],
        "picks": picks,
        "means": means,
        "rounded": [str(round(np.float64(m), 2)) for m in means],
        "percentiles": [float(lo), float(hi)],
    }


def shown(d, whisker):
    """Every number the Explainer shows for a group, as it shows it."""
    return {
        "household_id": d["household_id"],
        "picks": d["picks"],
        "average": dollars(np.mean(d["spend"]), 2),
        "printed": [str(round(np.float64(np.mean(d["spend"])), 2))] + d["rounded"],
        "means": [dollars(m, 2) for m in d["means"][:n_picks]],
        "whisker": [dollars(v, 0) for v in d["percentiles"]]
                   + [str(round(np.float64(v), 2)) for v in d["percentiles"]],
        "seaborn": [dollars(v, 0) for v in whisker],
    }


profile_bars, profile_whiskers = barplot(profiles)
out["bootstrap"]["data"] = {}
out["bootstrap"]["states"] = []
for gi, g in enumerate(groups):
    group, d = summary(households, g)
    n = len(group)
    picks, means, (lo, hi) = d["picks"], d["means"], d["percentiles"]
    out["bootstrap"]["data"][g] = {**d, "bar": bars[gi], "seaborn": whiskers[gi]}
    # seaborn's bar is the group's mean.
    assert abs(bars[gi] - group["spend"].mean()) < 1e-9
    # Exploratory Data Analysis's profiles show the same numbers.
    _, p = summary(profiles, g)
    assert shown(p, profile_whiskers[gi]) == shown(d, whiskers[gi]), g

    for table in boot["tables"]:
        for count in boot["counts"]:
            lines = code(table, g, n, count)
            if count == 0:
                live = (f"{label(g)}: {n:,} households, average spend {dollars(group['spend'].mean(), 2)}. "
                        "The pile is empty.")
            elif count < n_boot:
                k = count - 1
                picked = len(set(picks[k]))
                pile = "Pile of 1 mean." if count == 1 else f"Pile of {count:,} means."
                live = (f"Resample {count:,}, random_state={k}: {picked:,} of {n:,} households picked, "
                        f"mean {dollars(means[k], 2)}. {pile}")
            else:
                slo, shi = whiskers[gi]
                live = (f"Pile of {n_boot:,} means; middle 95%: {dollars(lo, 0)} to {dollars(hi, 0)}. "
                        f"seaborn's run: {dollars(slo, 0)} to {dollars(shi, 0)}.")
            out["bootstrap"]["states"].append({"table": table, "group": g, "count": count, "code": lines,
                                               "printed": run(table, lines), "live": live})

json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
