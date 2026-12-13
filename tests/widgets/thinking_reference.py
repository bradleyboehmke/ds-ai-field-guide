"""Run the thinking-cost calculator's cases through the Reasoning models lesson's own code.

Usage: python tests/widgets/thinking_reference.py tests/widgets/thinking-cost.cases.json
`make widget-fixtures` runs it and saves thinking-cost.expected.json, and
`python3 scripts/build_widget_data.py thinking-cost` writes the widget's data line from it.

PRICES and call_cost() come from the lesson's `prices` chunk, RUNS from its `runs` chunk, and
thinking_share() from its `thinking-share` chunk (the `def` up to the first unindented line after
it), so the widget is checked against the code readers run. Each case is the code the widget
shows for one state; the reference records what it prints, or the error that stops it. It also
records what the lesson's `runs-table` chunk prints, and every recorded call's cost.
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
exec(chunk("runs"), env)
exec(leading_def(chunk("thinking-share")), env)

results = []
for case in spec["cases"]:
    out, error = [], None
    local = dict(env, print=lambda *a: out.append(" ".join(map(str, a))))
    try:
        exec(case["code"], local)
    except Exception as e:
        error = type(e).__name__ + ": " + str(e)
    results.append({"code": case["code"], "prints": out, "error": error})

table = []
exec(chunk("runs-table"), dict(env, print=lambda *a: table.append(" ".join(map(str, a)))))

runs = {run: [list(r) for r in rows] for run, rows in env["RUNS"].items()}
costs = {run: [round(env["call_cost"]("claude-haiku-5-5", r[1], r[2]), 12) for r in rows]
         for run, rows in runs.items()}
json.dump({"prices": env["PRICES"], "runs": runs, "costs": costs, "table": table,
           "results": results}, sys.stdout, indent=1)
print()
