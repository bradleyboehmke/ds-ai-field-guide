"""Run the loop stepper's test cases in real Python and record each pass.

Usage: python tests/widgets/loop_reference.py tests/widgets/loop-stepper.cases.json
`make widget-fixtures` runs it and saves loop-stepper.expected.json.

Each case is the widget's control settings and the code those settings should
build. The code runs as one notebook cell, with sys.settrace watching which
lines run. A line is matched by its text, so the reference doesn't depend on
how the widget numbers them. For each pass of the loop it records:
- item: the value of `row_count` on that pass;
- cond: whether the `if` test was True or False (None when there's no `if`);
- status: "ran" (the body's work line ran), "skipped" (`continue` ran) or
  "stopped" (`break` ran);
- acc: the repr of the accumulator (`total`, `kept` or `thousands`) when the pass ends, or
  None when it doesn't exist yet or the body has no accumulator.
It also records what print() wrote and the error that stopped the cell.
"""
import contextlib
import io
import json
import sys

cases = json.load(open(sys.argv[1]))
results = []


def acc_repr(frame_locals):
    for name in ("total", "kept", "thousands"):
        if name in frame_locals:
            return repr(frame_locals[name])
    return None


for case in cases:
    lines = case["code"]
    src = "\n".join(lines) + "\n"
    code_obj = compile(src, "<cell>", "exec")
    text_of = {i + 1: line.strip() for i, line in enumerate(lines)}
    for_line = next(i for i, t in text_of.items() if t.startswith("for "))
    passes = []
    current = None

    def tracer(frame, event, arg):
        global current
        if frame.f_code is not code_obj:
            return None
        if event != "line":
            return tracer
        t = text_of[frame.f_lineno]
        loc = frame.f_locals
        if frame.f_lineno == for_line:
            # The for line runs before each pass and once more when the loop ends.
            if current is not None:
                current["acc"] = acc_repr(loc)
                current = None
        elif current is None and frame.f_lineno > for_line and lines[frame.f_lineno - 1].startswith("    "):
            current = {"item": loc["row_count"], "cond": None, "status": None, "acc": None}
            passes.append(current)
        if current is not None and lines[frame.f_lineno - 1].startswith("    "):
            if t.startswith("if "):
                current["cond"] = False   # set to True below if its branch runs
            elif t in ("continue", "break"):
                current["cond"] = True
                current["status"] = "skipped" if t == "continue" else "stopped"
                if t == "break":
                    current["acc"] = acc_repr(loc)
                    current = None
            elif not t.startswith("if ") and not t.startswith("total = 0"):
                current["status"] = "ran"
        elif current is not None:
            # A line after the loop body: the last pass has ended.
            current["acc"] = acc_repr(loc)
            current = None
        return tracer

    env = {}
    buf = io.StringIO()
    error = None
    with contextlib.redirect_stdout(buf):
        sys.settrace(tracer)
        try:
            exec(code_obj, env)
        except Exception as e:
            error = type(e).__name__ + ": " + str(e)
        finally:
            sys.settrace(None)
    if current is not None:
        current["acc"] = acc_repr(env)
    results.append({"passes": passes, "prints": buf.getvalue().splitlines(), "error": error})
json.dump(results, sys.stdout, indent=1)
sys.stdout.write("\n")
