"""Run the if runner's test cases in real Python and record what happened.

Usage: python tests/widgets/if_reference.py tests/widgets/if-runner.cases.json
`make widget-fixtures` runs it and saves if-runner.expected.json.

Each case holds the code the widget should show. This script runs that code with
a line tracer on, and records, for every line, whether Python ran it, plus the
True/False value of the test and what the code printed.
"""
import contextlib
import io
import json
import sys

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    source = "\n".join(case["code"])
    ran = set()

    def tracer(frame, event, arg):
        if frame.f_code.co_filename == "<if-runner>" and event == "line":
            ran.add(frame.f_lineno)
        return tracer

    env, buf = {}, io.StringIO()
    sys.settrace(tracer)
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(source, "<if-runner>", "exec"), env)
    finally:
        sys.settrace(None)
    test_line = next(line for line in case["code"] if line.startswith("if "))
    results.append({
        "ran": [i + 1 in ran for i in range(len(case["code"]))],
        "test": bool(eval(test_line[3:].rstrip(":"), env)),
        "prints": buf.getvalue().splitlines(),
    })
json.dump(results, sys.stdout, indent=1)
