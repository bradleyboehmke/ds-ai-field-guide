"""Run the guess-cost calculator's cases through the Hallucination lesson's own code.

Usage: python tests/widgets/guess_reference.py tests/widgets/guess-cost.cases.json
`make widget-fixtures` runs it and saves guess-cost.expected.json, and
`python3 scripts/build_widget_data.py guess-cost` writes the widget's data line from it.

score() and break_even() come from the lesson's `score` chunk, so the widget is checked against
the code readers run. The runs' right and wrong counts come from data/hallucination_runs.csv, the
file the lesson loads. For each system (right, wrong) and every cost the slider offers, it records
the two lines the widget shows and what they print; for every cost, it records the runs' scores.
Standard library only.
"""
import collections
import csv
import json
import re
import sys

spec = json.load(open(sys.argv[1]))
text = open(spec["lesson"]).read()
chunk = re.search(r"```\{python\}\n#\| label: score\n(.*?)\n```", text, re.S).group(1)
env = {}
exec(chunk, dict(env, print=lambda *a: None), env)

counts = collections.Counter((r["model"], r["instruction"], r["label"])
                             for r in csv.DictReader(open(spec["data"], newline="")))
runs = [{"key": r["key"], "name": r["name"], "right": counts[r["model"], r["instruction"], "correct"],
         "wrong": counts[r["model"], r["instruction"], "wrong"]} for r in spec["runs"]]
totals = [sum(n for (m, i, _), n in counts.items() if (m, i) == (r["model"], r["instruction"]))
          for r in spec["runs"]]

penalties = [p / 2 for p in range(21)]
results = []
for right, wrong in spec["systems"]:
    for p in penalties:
        code = [f'print(f"{{score(right={right}, wrong={wrong}, penalty={p:g}):g}} points")',
                f'print(f"answer only above {{break_even({p:g}):.0%}} confidence")']
        out = []
        exec("\n".join(code), dict(env, print=out.append))
        results.append({"right": right, "wrong": wrong, "penalty": p, "code": code, "prints": out})

scores = {f"{p:g}": [env["score"](r["right"], r["wrong"], p) for r in runs] for p in penalties}
json.dump({"runs": runs, "totals": totals, "scores": scores, "results": results}, sys.stdout, indent=1)
print()
