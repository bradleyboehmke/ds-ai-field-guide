"""Run the call binder's test calls in real Python and pandas and print what happened.

Usage: python tests/widgets/call_reference.py tests/widgets/call-binder.cases.json
`make widget-fixtures` runs it from the repo root and saves call-binder.expected.json.

Defines the Writing Your Own Functions lesson's function,

    def is_flagged(decline_pct, threshold=12):
        return decline_pct > threshold

with the lesson's variables jan_pct, feb_pct and mar_pct: each month's decline
rate, worked out with pandas from data/monthly_data/. Records:

- names: each variable's value (the widget's data).
- results: for each call, how Python matched the arguments to the parameters
  (each parameter's argument as written, and whether it came by position, by
  keyword or from the default), then what print() shows for the result, or the
  error as "Type: message".
"""
import ast
import inspect
import json
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))


def decline_rate(path):
    data = pd.read_csv(path)
    return 100 * (data['Transaction_Status'] == 'Declined').mean()


def is_flagged(decline_pct, threshold=12):
    return decline_pct > threshold


names = {name: decline_rate(f"data/monthly_data/Month-{month}.csv")
         for name, month in cases["names"].items()}


def error_text(e):
    if isinstance(e, SyntaxError):
        return "SyntaxError: " + e.msg
    return type(e).__name__ + ": " + str(e)


def binding(call_text):
    """Each parameter's argument as written and how it arrived, using Python's own binding."""
    node = ast.parse(call_text, mode="eval").body
    sig = inspect.signature(is_flagged)
    # Bind position markers and keyword markers, so Python decides where each argument goes.
    pos = [("pos", i) for i in range(len(node.args))]
    kw = {k.arg: ("kw", k.arg) for k in node.keywords}
    bound = sig.bind(*pos, **kw)
    rows = []
    for name in sig.parameters:
        if name in bound.arguments:
            how, key = bound.arguments[name]
            if how == "pos":
                text = ast.get_source_segment(call_text, node.args[key])
                rows.append({"param": name, "arg": text, "how": "position " + str(key + 1)})
            else:
                k = next(k for k in node.keywords if k.arg == key)
                rows.append({"param": name, "arg": ast.get_source_segment(call_text, k.value), "how": "keyword"})
        else:
            rows.append({"param": name, "arg": repr(sig.parameters[name].default), "how": "default"})
    return rows


out = {"names": {k: float(v) for k, v in names.items()}, "results": []}
env = {"is_flagged": is_flagged, **names}
for call in cases["calls"]:
    try:
        code = compile(call, "<call>", "eval")
    except SyntaxError as e:
        out["results"].append({"call": call, "bound": None, "output": None, "error": error_text(e)})
        continue
    try:
        value = eval(code, dict(env))
        out["results"].append({"call": call, "bound": binding(call), "output": str(value), "error": None})
    except Exception as e:
        # Python evaluates the arguments before it matches them, so a NameError
        # means no matching happened; a TypeError from matching means it failed.
        try:
            bound = None if isinstance(e, NameError) else binding(call)
        except TypeError:
            bound = None
        out["results"].append({"call": call, "bound": bound, "output": None, "error": error_text(e)})
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
