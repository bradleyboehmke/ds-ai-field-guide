"""Run the budget checker's cases through the Context window lesson's own budget().

Usage: python tests/widgets/budget_reference.py tests/widgets/budget-checker.cases.json
`make widget-fixtures` runs it and saves budget-checker.expected.json.

budget() is read from the lesson's `budget` chunk, the code up to its first blank
line, so the widget is checked against the function readers run. Each case is one
line of code the widget shows; the reference records what it prints, or the error
that stops it, as "Type: message".
"""
import contextlib
import io
import json
import re
import sys

spec = json.load(open(sys.argv[1]))
text = open(spec["lesson"]).read()
chunk = re.search(r"```\{python\}\n#\| label: " + spec["chunk"] + r"\n(.*?)\n```", text, re.S).group(1)
source = chunk.split("\n\n")[0]
env = {}
exec(source, env)

results = []
for case in spec["cases"]:
    buf, error = io.StringIO(), None
    with contextlib.redirect_stdout(buf):
        try:
            exec(case["code"], env)
        except Exception as e:
            error = type(e).__name__ + ": " + str(e)
    results.append({"code": case["code"], "prints": buf.getvalue().splitlines(), "error": error})
json.dump({"source": source, "results": results}, sys.stdout, indent=1)
print()
