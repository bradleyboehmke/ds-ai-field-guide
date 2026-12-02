"""Run the goal checker's test cases in real Python and print what happened.

Usage: python tests/widgets/goal_reference.py tests/widgets/goal-checker.cases.json
`make widget-fixtures` runs it and saves goal-checker.expected.json.

Each case is the widget's control settings and the lines of code those settings
should build. The lines run in order, like one notebook cell. For each line that
assigns a variable, the variable's repr afterwards is recorded (the widget shows
it as a `# result` comment on some lines). Anything printed and the error that
stops the cell, as "Type: message", are recorded too.
"""
import contextlib
import io
import json
import sys

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    env, values, error = {}, [], None
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        for line in case["code"]:
            if error:
                values.append(None)
                continue
            try:
                exec(line, env)
            except Exception as e:
                error = type(e).__name__ + ": " + str(e)
            name = line.split(" = ")[0] if " = " in line and not line.startswith("assert") else None
            values.append(repr(env[name]) if name and name in env else None)
    results.append({"values": values, "prints": buf.getvalue().splitlines(), "error": error})
json.dump(results, sys.stdout, indent=1)
