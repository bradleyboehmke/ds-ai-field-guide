"""Print what real pandas gives for the date Explainer.

Usage: python tests/widgets/date_reference.py tests/widgets/date-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves date-explainer.expected.json.

Reads January's card transactions as the Working with Dates and Times lesson
does (`parse_dates=['Transaction_Timestamp']`, `when` is that column) and
records:

- before: how many transactions come before `start` (January 1 to 4), which
  the canvas leaves off to the left.
- hourly: how many transactions fall in each hour from `start` for `days`
  days. The canvas draws these as bars.
- day_counts: how many transactions fall on each of those days.
- zoom: for each midnight a filter can end on, every transaction within
  zoom_minutes of it, as whole seconds from that midnight (negative before
  it), in time order. The zoomed canvas draws one dot per transaction.
- for each filter: the code strip's line, what it prints, the first moment the
  filter leaves out (as hours from `start`, checked against the rows it keeps),
  whether it keeps that moment itself, and the live text, zoomed out and
  zoomed in.
"""
import contextlib
import io
import json
import sys
import pandas as pd

cases = json.load(open(sys.argv[1]))
january = pd.read_csv("data/monthly_data/Month-01.csv", parse_dates=["Transaction_Timestamp"])
when = january["Transaction_Timestamp"]

start = pd.Timestamp(cases["start"], tz="UTC")
days, zoom_minutes = cases["days"], cases["zoom_minutes"]
end = start + pd.Timedelta(days=days)
hours = ((when[(when >= start) & (when < end)] - start) // pd.Timedelta(hours=1)).astype(int)

out = {**cases}
out["before"] = int((when < start).sum())
out["hourly"] = [int(v) for v in hours.value_counts().reindex(range(24 * days), fill_value=0)]
out["day_counts"] = [sum(out["hourly"][24 * d:24 * d + 24]) for d in range(days)]


def plain_date(t):
    return f"{t:%B} {t.day}"


def clock(t):
    return f"{t:%H:%M:%S} on {plain_date(t)}"


def run(lines):
    buf = io.StringIO()
    space = {"january": january, "when": when}
    with contextlib.redirect_stdout(buf):
        for line in lines[:-1]:
            exec(line, space)
        value = eval(lines[-1], space)
        if value is not None:
            print(repr(value))
    return buf.getvalue().rstrip("\n")


out["zoom"] = {}
out["results"] = []
for f in cases["filters"]:
    kept = when[eval(f["mask"], {"when": when})]
    dropped = when[~when.index.isin(kept.index)]
    # The cut: every kept row is before it and every dropped row is at or after it.
    cut = dropped.min().floor("D")
    assert kept.max() < cut <= dropped.min()
    cut_hours = int((cut - start) / pd.Timedelta(hours=1))
    key = f"{cut:%Y-%m-%d}"
    if key not in out["zoom"]:
        near = when[(when >= cut - pd.Timedelta(minutes=zoom_minutes)) & (when < cut + pd.Timedelta(minutes=zoom_minutes))]
        out["zoom"][key] = sorted(int((t - cut) / pd.Timedelta(seconds=1)) for t in near)
    lines = [f"len(january[{f['mask']}])"]
    printed = run(lines)
    assert printed == str(len(kept))

    # Does the filter keep the cut instant itself? between() and <= do.
    inclusive = bool(eval(f["mask"], {"when": pd.Series([cut])}).iloc[0])
    day7 = int((when.dt.day == 7).sum())
    if cut.day == 7:
        story = f"January 7's {day7:,} transactions are left out."
    else:
        story = f"All {day7:,} of January 7's transactions are in."
    reach = f"up to and including {clock(cut)}" if inclusive else f"before {clock(cut)}"
    live = f"{f['mask']} keeps {len(kept):,} rows, everything {reach}. {story}"
    window = when[(when >= cut - pd.Timedelta(minutes=zoom_minutes)) & (when < cut + pd.Timedelta(minutes=zoom_minutes))]
    w_kept = int(window.index.isin(kept.index).sum())
    lo, hi = cut - pd.Timedelta(minutes=zoom_minutes), cut + pd.Timedelta(minutes=zoom_minutes)
    live_zoom = (f"Zoomed in on {lo:%H:%M} {plain_date(lo)} to {hi:%H:%M} {plain_date(hi)}: "
                 f"{w_kept:,} of {len(window):,} transactions kept. The range ends at one instant, {clock(cut)}.")
    out["results"].append({"key": f["key"], "code": lines, "printed": printed, "kept": len(kept),
                           "cut_hours": cut_hours, "inclusive": inclusive, "live": live, "live_zoom": live_zoom})

json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
