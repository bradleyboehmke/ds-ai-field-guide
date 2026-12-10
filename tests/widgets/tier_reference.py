"""Run the tier-cost calculator's cases through the Model tiers lesson's own code.

Usage: python tests/widgets/tier_reference.py tests/widgets/tier-cost.cases.json
`make widget-fixtures` runs it and saves tier-cost.expected.json, and
`python3 scripts/build_widget_data.py tier-cost` writes the widget's data line from it.

PRICES and call_cost() come from the lesson's `prices` chunk, RUN from its `run` chunk,
and per_correct() from its `per-correct` chunk (the `def` up to the first unindented line
after it), so the widget is checked against the code readers run. Each case is the code the
widget shows for one config; the reference records what it prints, or the error that stops it.
It also records what the lesson's `cheapest` chunk prints, the row the widget highlights.
"""
import json
import re
import sys

spec = json.load(open(sys.argv[1]))
text = open(spec["lesson"]).read()


def chunk(label):
    return re.search(r"```\{python\}\n#\| label: " + label + r"\n(.*?)\n```", text, re.S).group(1)


def leading_def(source):
    lines = source.splitlines()
    end = next((i for i, l in enumerate(lines[1:], 1) if l and not l[0].isspace()), len(lines))
    return "\n".join(lines[:end]).rstrip()


env = {}
exec(chunk("prices"), env)
exec(chunk("run"), env)
exec(leading_def(chunk("per-correct")), env)

results = []
for case in spec["cases"]:
    out, error = [], None
    local = dict(env, print=lambda *a: out.append(" ".join(map(str, a))))
    try:
        exec(case["code"], local)
    except Exception as e:
        error = type(e).__name__ + ": " + str(e)
    results.append({"code": case["code"], "prints": out, "error": error})

cheapest = []
exec(chunk("cheapest"), dict(env, print=lambda *a: cheapest.append(" ".join(map(str, a)))))

run = {task: {"inputTokens": n, "cells": [list(c) for c in cells]} for task, (n, cells) in env["RUN"].items()}
costs = {task: [round(env["call_cost"](m, r["inputTokens"], o), 12) for m, _, _, o in r["cells"]]
         for task, r in run.items()}
json.dump({"prices": env["PRICES"], "run": run, "costs": costs, "cheapest": cheapest,
           "results": results}, sys.stdout, indent=1)
print()
