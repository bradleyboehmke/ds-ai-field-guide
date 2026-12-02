"""Run the run-order widget's test cases in real Python and print what happened.

Usage: python tests/widgets/run_order_reference.py tests/widgets/run-order.cases.json

Three kinds of case, one per widget mode:
- "display": one notebook cell, run by IPython the way Jupyter runs it. Records
  what print() wrote and the value Jupyter shows under the cell (the last line's
  repr, or None when the last line shows nothing).
- "imports": cells run one after another in one fresh namespace, as in a kernel.
  Records each cell's value repr or "Type: message" error, and the names the
  namespace holds afterwards.
- "plain": one line run by a Python with no third-party packages (-S skips
  site-packages, as on a fresh install). Records the error, if any.
`make widget-fixtures` saves the output as run-order.expected.json.
"""
import contextlib
import io
import json
import subprocess
import sys

from IPython.core.interactiveshell import InteractiveShell

cases = json.load(open(sys.argv[1]))
shell = InteractiveShell.instance()
out = []


def error_text(e):
    return type(e).__name__ + ": " + str(e)


for case in cases:
    if case["kind"] == "display":
        shell.reset()
        buf = io.StringIO()
        shell.displayhook.write_output_prompt = lambda: None
        shown = []
        shell.displayhook.write_format_data = lambda data, md=None: shown.append(data["text/plain"])
        with contextlib.redirect_stdout(buf):
            shell.run_cell(case["source"], store_history=True)
        out.append({"prints": buf.getvalue().splitlines(), "value": shown[0] if shown else None})
    elif case["kind"] == "imports":
        env, results = {}, []
        for src in case["cells"]:
            try:
                try:
                    code = compile(src, "<cell>", "eval")
                    v = eval(code, env)
                    results.append({"value": None if v is None else repr(v), "error": None})
                except SyntaxError:
                    exec(compile(src, "<cell>", "exec"), env)
                    results.append({"value": None, "error": None})
            except Exception as e:
                results.append({"value": None, "error": error_text(e)})
        out.append({"results": results, "names": [k for k in env if k != "__builtins__"]})
    elif case["kind"] == "plain":
        p = subprocess.run([sys.executable, "-I", "-S", "-c", case["source"]],
                           capture_output=True, text=True)
        lines = p.stderr.strip().splitlines()
        out.append({"error": lines[-1] if p.returncode else None})
json.dump(out, sys.stdout, indent=1)
