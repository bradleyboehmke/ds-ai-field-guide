"""Print what real pandas, NumPy and seaborn give for the resampling Explainer.

Usage: python tests/widgets/resampling_reference.py tests/widgets/resampling-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves resampling-explainer.expected.json.

For the bootstrap mode, loads the Complete Journey data with completejourney_py
and builds `households` as the Advanced Data Visualization lesson does. Records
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

For the balance mode (Summarizing Data), builds `homes` as that lesson does and
records its eight prices, then for each preset and edit (rows given new prices):
the prices, mean and median from pandas, the distance of the prices below the
mean (asserted equal to the distance above: that's the balance), the rows of
the two middle prices, the code strip, what it prints run against `homes`, and
the live text. The code strip uses .replace() with a dict, which pandas applies
all at once, so a swap of two prices is recorded correctly.

For the funnel mode, reads data/ames_raw.csv as that lesson does and records,
for each group size n, the median SalePrice of ames.sample(n, random_state=k)
for k < n_groups; the market median and the row count; and the sales and
median of each highlighted neighborhood (asserted to have exactly n sales),
with its prices when it has 10 or fewer, which the canvas draws. Then, for
each size and count of groups drawn, the code strip, what it prints run against
`ames`, and the live text.

For the subset mode, records Exploratory Data Analysis's own `households`
(built through trips, with its shopper types) and:

- households: each household's id, total spend, shopper type (an index into
  types, as the lesson's pd.cut gives it) and whether it has demographics, in
  the lesson's row order.
- draws: for random_state k < n_draws, the households
  households.sample(n, random_state=k) draws, as positions, sorted; that
  sample's median spend, what print(round(median, 2)) shows, and how many light
  shoppers (the first type) it holds.
- the median spend of all the households, of `profiles` (the actual 801, from
  the lesson's merge with demographics) and of the households left out.

and for each draw and for the actual 801: the code strip's lines, what they
print when run against the lesson's tables, and the live text line.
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

# ---------- balance: the eight homes of Summarizing Data ----------

# As Summarizing Data builds it.
homes = pd.DataFrame({
    'neighborhood': ['NAmes', 'NAmes', 'NAmes', 'NAmes', 'Gilbert', 'Gilbert', 'StoneBr', 'StoneBr'],
    'bedrooms': [3, 2, 3, 3, 3, 3, 2, 2],
    'sqft': [1656, 896, 1329, 2110, 1629, 1604, 1338, 1280],
    'price': [215000, 105000, 172000, 244000, 189900, 195500, 213500, 191500],
})
original = [int(v) for v in homes["price"]]
# The code strip's .replace({old: new}) picks a row by its price, so it needs
# every price to be different.
assert len(set(original)) == len(original)


def balance_code(moves):
    """The code strip for prices with moves ({row: new price}) applied."""
    if not moves:
        return ["print(round(homes['price'].mean(), 2), round(homes['price'].median(), 2))"]
    pairs = ", ".join(f"{original[i]}: {v}" for i, v in sorted(moves.items()))
    return [f"prices = homes['price'].replace({{{pairs}}})",
            "print(round(prices.mean(), 2), round(prices.median(), 2))"]


def change(v, v0):
    d = v - v0
    if d == 0:
        return "unchanged"
    return ("up " if d > 0 else "down ") + dollars(abs(d), 0)


base_mean, base_median = homes["price"].mean(), homes["price"].median()


def balance_state(raw):
    # A row set to its own price isn't a move.
    moves = {int(i): int(v) for i, v in raw.items() if int(v) != original[int(i)]}
    prices = homes["price"].replace({original[i]: v for i, v in moves.items()})
    assert [int(v) for v in prices] == [moves.get(i, p) for i, p in enumerate(original)]
    mean, median = float(prices.mean()), float(prices.median())
    # The balance: the distances below the mean add up to the distances above.
    below = float((mean - prices[prices < mean]).sum())
    above = float((prices[prices > mean] - mean).sum())
    assert abs(below - above) < 1e-6
    # The two prices the median sits halfway between, ties in row order.
    middle = [int(i) for i in prices.sort_values(kind="stable").index[3:5]]
    assert median == (prices[middle[0]] + prices[middle[1]]) / 2
    if not moves:
        live = (f"Eight prices. Mean {dollars(mean, 0)}, the balance point. "
                f"Median {dollars(median, 0)}, halfway between the 4th and 5th prices.")
    else:
        if len(moves) == 1:
            (i, v), = moves.items()
            lead = f"Row {i}: {dollars(original[i], 0)} to {dollars(v, 0)}."
        else:
            lead = f"{len(moves)} prices changed."
        live = (f"{lead} Mean {dollars(mean, 0)}, {change(mean, base_mean)}. "
                f"Median {dollars(median, 0)}, {change(median, base_median)}.")
    lines = balance_code(moves)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        space = {"homes": homes}
        for line in lines:
            exec(line, space)
    return {"prices": [int(v) for v in prices], "mean": mean, "median": median, "pull": below,
            "middle": middle, "code": lines, "printed": buf.getvalue().rstrip("\n"), "live": live}


bal = cases["balance"]
out["balance"]["data"] = {"neighborhood": list(homes["neighborhood"]), "price": original}
out["balance"]["preset_states"] = {k: balance_state(v) for k, v in bal["presets"].items()}
out["balance"]["edit_states"] = [balance_state(e) for e in bal["edits"]]

# ---------- funnel: medians of random groups of Ames sales ----------

# As Summarizing Data reads it, in Putting it together.
ames = pd.read_csv("data/ames_raw.csv")
fun = cases["funnel"]
sizes, n_groups = fun["sizes"], fun["n_groups"]
market = float(ames["SalePrice"].median())
medians = {str(n): [float(ames.sample(n, random_state=k)["SalePrice"].median()) for k in range(n_groups)]
           for n in sizes}
by_neighborhood = ames.groupby("Neighborhood")["SalePrice"]
neighborhoods = {}
for n, name in fun["neighborhoods"].items():
    prices = by_neighborhood.get_group(name)
    # Each highlighted neighborhood has exactly one of the group sizes' sales.
    assert len(prices) == int(n), name
    neighborhoods[name] = {"sales": len(prices), "median": float(prices.median())}
    # The canvas draws a small neighborhood's sales one by one.
    if len(prices) <= 10:
        neighborhoods[name]["prices"] = [int(v) for v in prices]


def funnel_code(n, count):
    if count == 0:
        return ["print(round(ames['SalePrice'].median(), 2))"]
    if count < n_groups:
        return [f"print(round(ames.sample({n}, random_state={count - 1})['SalePrice'].median(), 2))"]
    return [f"medians = pd.Series([ames.sample({n}, random_state=k)['SalePrice'].median() for k in range({n_groups})])",
            "print(round(medians.min(), 2), round(medians.max(), 2))"]


def funnel_live(n, count):
    m = medians[str(n)][:count]
    if count == 0:
        return (f"n = {n}: no groups drawn yet. Market median {dollars(market, 0)}, "
                f"from {len(ames):,} sales.")
    lo, hi = min(m), max(m)
    if count < n_groups:
        drawn = (f"1 of {n_groups} groups drawn." if count == 1 else
                 f"{count} of {n_groups} groups drawn, medians from {dollars(lo, 0)} to {dollars(hi, 0)}.")
        return f"n = {n}, group {count}, random_state={count - 1}: median {dollars(m[-1], 0)}. {drawn}"
    text = (f"{n_groups} groups of {n} sales: medians from {dollars(lo, 0)} to {dollars(hi, 0)}. "
            f"Market median {dollars(market, 0)}.")
    name = fun["neighborhoods"].get(str(n))
    if name:
        h = neighborhoods[name]
        where = "inside" if lo <= h["median"] <= hi else "below" if h["median"] < lo else "above"
        text += f" {name} ({h['sales']} sales, median {dollars(h['median'], 0)}) is {where} that range."
    return text


out["funnel"]["data"] = {"total": len(ames), "market": market, "medians": medians, "neighborhoods": neighborhoods}
out["funnel"]["states"] = []
for n in sizes:
    for count in fun["counts"]:
        lines = funnel_code(n, count)
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            space = {"pd": pd, "ames": ames}
            for line in lines:
                exec(line, space)
        out["funnel"]["states"].append({"n": n, "count": count, "code": lines,
                                        "printed": buf.getvalue().rstrip("\n"), "live": funnel_live(n, count)})

# ---------- subset: who's missing ----------
sub = cases["subset"]
n_sub, n_draws, types = sub["n"], sub["n_draws"], sub["types"]
# As Exploratory Data Analysis builds them, up to its "Ask who's missing" section.
eda = trips.groupby("household_id", as_index=False).agg(trips=("basket_id", "count"), spend=("spend", "sum"))
eda["shopper_type"] = pd.cut(eda["trips"], bins=sub["bins"] + [eda["trips"].max()], labels=types)
eda["spend_per_trip"] = eda["spend"] / eda["trips"]
eda_profiles = eda.merge(demographics, on="household_id")
eda["has_demographics"] = eda["household_id"].isin(demographics["household_id"])
light = types[0]
assert len(eda_profiles) == n_sub == int(eda["has_demographics"].sum())
assert eda["shopper_type"].notna().all()


def dollars0(v):
    return dollars(v, 0)


def sub_code(k):
    if k is None:
        return ["print(round(profiles['spend'].median(), 2))"]
    return [f"sample = households.sample({n_sub}, random_state={k})", "print(round(sample['spend'].median(), 2))"]


def sub_run(lines):
    buf = io.StringIO()
    space = {"pd": pd, "households": eda, "profiles": eda_profiles}
    with contextlib.redirect_stdout(buf):
        for line in lines:
            exec(line, space)
    return buf.getvalue().rstrip("\n")


overall = float(eda["spend"].median())
actual = float(eda_profiles["spend"].median())
missing = float(eda.loc[~eda["has_demographics"], "spend"].median())
n_all, n_light = len(eda), int((eda["shopper_type"] == light).sum())
actual_light = int((eda_profiles["shopper_type"] == light).sum())
draws = []
for k in range(n_draws):
    s = eda.sample(n_sub, random_state=k)
    med = s["spend"].median()
    draws.append({
        "positions": sorted(int(i) for i in eda.index.get_indexer(s.index)),
        "median": float(med),
        "printed": str(round(med, 2)),
        "light": int((s["shopper_type"] == light).sum()),
    })

states = []
for k in list(range(n_draws)) + [None]:
    lines = sub_code(k)
    if k is None:
        live = (f"The actual {n_sub}, the households with demographics: median {dollars0(actual)}, "
                f"against {dollars0(overall)} for all {n_all:,}. {actual_light} of the {n_light} light shoppers are in. "
                f"The {n_all - n_sub:,} without: median {dollars0(missing)}.")
    else:
        d = draws[k]
        live = (f"{n_sub} at random, random_state={k}: median {dollars0(d['median'])}, "
                f"against {dollars0(overall)} for all {n_all:,}. {d['light']} of the {n_light} light shoppers are in.")
    states.append({"view": "actual" if k is None else "random", "k": k, "code": lines,
                   "printed": sub_run(lines), "live": live})

out["subset"]["households"] = {
    "household_id": [int(v) for v in eda["household_id"]],
    "spend": [float(v) for v in eda["spend"]],
    "type": [int(c) for c in eda["shopper_type"].cat.codes],
    "has": [bool(v) for v in eda["has_demographics"]],
}
out["subset"]["draws"] = draws
out["subset"]["medians"] = {"all": overall, "actual": actual, "missing": missing}
out["subset"]["states"] = states

json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
