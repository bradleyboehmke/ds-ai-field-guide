"""Run the Python playground's test cases in real Python and print what happened.

Usage: python tests/widgets/python_reference.py tests/widgets/python-playground.cases.json

For each case, runs the setup lines, then each line the way a notebook cell would:
an expression shows its repr (nothing for None), print() output is captured, and an
exception becomes "Type: message". Writes JSON to stdout: per case, each line's
result, and the reprs and type names of the variables afterwards. `make widget-fixtures` saves it
as python-playground.expected.json.
"""
import contextlib
import io
import json
import sys

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    env = {}
    for line in case["setup"]:
        exec(line, env)
    lines = []
    for line in case["lines"]:
        buf, value, error = io.StringIO(), None, None
        try:
            with contextlib.redirect_stdout(buf):
                try:
                    code, mode = compile(line, "<cell>", "eval"), "eval"
                except SyntaxError:
                    code, mode = compile(line, "<cell>", "exec"), "exec"
                if mode == "eval":
                    v = eval(code, env)
                    value = None if v is None else repr(v)
                else:
                    exec(code, env)
        except Exception as e:
            if isinstance(e, KeyError):
                msg = repr(e.args[0])
            elif isinstance(e, SyntaxError):
                msg = e.msg
            else:
                msg = str(e)
            error = type(e).__name__ + ": " + msg
        lines.append({"prints": buf.getvalue().splitlines(), "value": value, "error": error})
    variables = {k: repr(v) for k, v in env.items() if k != "__builtins__"}
    types = {k: type(v).__name__ for k, v in env.items() if k != "__builtins__"}
    results.append({"results": lines, "vars": variables, "types": types})
json.dump(results, sys.stdout, indent=1)
