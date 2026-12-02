"""Run the branch tracer's test cases in real Python and print what happened.

Usage: python tests/widgets/branch_reference.py tests/widgets/branch-tracer.cases.json
`make widget-fixtures` runs it and saves branch-tracer.expected.json.

Each case is the widget's settings and the code it should show for the selected
value. For every value in the case:

- "if" mode runs the if/elif/else code with `sales_value` set to that value, and
  records what it printed. It also evaluates each test (the text after `if` or
  `elif`) in order, the way Python does, stopping at the first True: later tests
  are recorded as None, because Python never checks them.
- "select" mode builds a one-column `transactions` DataFrame from the values,
  runs the np.select code, and records each row's label in `size` and the
  True/False value of every condition for that row (np.select works out all of
  them, then takes the first True).
"""
import contextlib
import io
import json
import sys

import numpy as np
import pandas as pd

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    code = case["code"]
    rows = []
    if case["mode"] == "if":
        tests_text = [line.split(" ", 1)[1].rstrip(":") for line in code if line.startswith(("if ", "elif "))]
        for value in case["values"]:
            lines = ["sales_value = " + value] + code[1:]
            env, buf = {}, io.StringIO()
            with contextlib.redirect_stdout(buf):
                exec("\n".join(lines), env)
            tests = []
            for t in tests_text:
                if True in tests:
                    tests.append(None)
                else:
                    tests.append(bool(eval(t, env)))
            rows.append({"tests": tests, "prints": buf.getvalue().splitlines()})
    else:
        transactions = pd.DataFrame({"sales_value": [eval(v) for v in case["values"]]})
        env = {"np": np, "pd": pd, "transactions": transactions}
        exec("\n".join(code), env)
        for i in range(len(transactions)):
            rows.append({
                "tests": [bool(c.iloc[i]) for c in env["conditions"]],
                "label": str(transactions["size"].iloc[i]),
            })
    results.append({"rows": rows})
json.dump(results, sys.stdout, indent=1)
