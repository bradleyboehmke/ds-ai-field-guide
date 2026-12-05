"""Print what real Python gives for the Venn Explainer.

Usage: python tests/widgets/venn_reference.py tests/widgets/venn-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves venn-explainer.expected.json.

Builds the Sets lesson's own week_9 list and its two sets, shoppers = set(week_9)
and on_file, and records each household's item count, week_9.count(h).

Then, for each of the four set expressions the Explainer's buttons light, with
household 1758 where the lesson has it (shoppers only) or moved into on_file,
and for each view (stacks of items, or one chip per household), it records:

- households: the region's households, sorted, as the set expression gives them.
- shoppers_in and others: how many of them shopped in week 9, and how many didn't.
- items: how many of week_9's items those households bought.
- pct_households and pct_items: shoppers_in of len(shoppers) and items of
  len(week_9), formatted with Python's f"{share:.0%}".
- code and printed: the code strip's lines (the set expression, len() and the
  item total) and what running them prints.
- captions: the households bar's and the items bar's labels.
- live: the Explainer's live text line.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

cases = json.load(open(sys.argv[1]))
week_9 = cases["week_9"]
mover = cases["mover"]
out = {**cases}

# The cases copy the lesson's two lists: check they still match it.
LESSON = (Path(__file__).resolve().parent.parent.parent / "paths/wrangling/sets.qmd").read_text()
assert "week_9 = " + repr(week_9) + "\n" in LESSON, "week_9 differs from the Sets lesson"
assert "on_file = set(" + repr(cases["on_file"]) + ")\n" in LESSON, "on_file differs from the Sets lesson"

shoppers = set(week_9)
households = sorted(shoppers | set(cases["on_file"]))
out["data"] = {"households": households, "counts": {str(h): week_9.count(h) for h in households}}


def on_file_list(moved):
    return cases["on_file"] + [mover] if moved else cases["on_file"]


def code(op, moved, region):
    lines = []
    if moved:
        lines.append("on_file = set(" + repr(on_file_list(moved)) + ")")
    lines.append("region = " + op)
    lines.append("print(sorted(region), len(region))")
    terms = ["week_9.count(" + str(h) + ")" for h in sorted(region)]
    if not terms:
        lines.append("items = 0")
    elif len(terms) <= 4:
        lines.append("items = " + " + ".join(terms))
    else:
        rows = [" + ".join(terms[i:i + 3]) for i in range(0, len(terms), 3)]
        lines.append("items = (" + rows[0])
        lines.extend("         + " + r for r in rows[1:])
        lines[-1] += ")"
    lines.append("print(items, 'of', len(week_9), 'items')")
    return lines


def run(lines):
    """Run the code strip after the lesson's own lines."""
    env = {"week_9": list(week_9)}
    exec("shoppers = set(week_9)\non_file = set(" + repr(cases["on_file"]) + ")", env)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(lines), env)
    return buf.getvalue().rstrip("\n"), env


def listed(values):
    names = [str(v) for v in values]
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


states = []
for moved in [False, True]:
    for op in cases["ops"]:
        # Python's own answer for the region, from the lesson's lines.
        env = {"week_9": list(week_9), "shoppers": set(week_9), "on_file": set(on_file_list(moved))}
        region = eval(op, env)
        lines = code(op, moved, region)
        printed, ran = run(lines)
        assert ran["region"] == region
        items = ran["items"]
        assert items == sum(week_9.count(h) for h in region)
        shop = len(region & shoppers)
        others = len(region - shoppers)
        p_h = f"{shop / len(shoppers):.0%}"
        p_i = f"{items / len(week_9):.0%}"
        n = len(region)
        hh = f"{shop} of {len(shoppers)} shoppers · {p_h}" + (f" + {others} who didn't shop" if others else "")
        it = f"{items} of {len(week_9)} items · {p_i}"
        for view in cases["views"]:
            live = (f"{op} gives {n} household{'s' if n != 1 else ''}: {listed(sorted(region))}. "
                    f"Shoppers: {shop} of {len(shoppers)} ({p_h}). Items: {items} of {len(week_9)} ({p_i}).")
            if moved:
                live += f" Household {mover} is on file."
            live += (" Drawn as a list: one block per item." if view == "list"
                     else " Drawn as a set: one chip per household.")
            states.append({
                "op": op, "moved": moved, "view": view,
                "households": sorted(region), "shoppers_in": shop, "others": others, "items": items,
                "pct_households": p_h, "pct_items": p_i,
                "code": lines, "printed": printed, "captions": [hh, it], "live": live,
            })

out["states"] = states
print(json.dumps(out, indent=1, ensure_ascii=False))
