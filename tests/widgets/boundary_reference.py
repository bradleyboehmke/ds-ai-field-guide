"""Print what real pandas and pytest give for the boundary Explainer.

Usage: python tests/widgets/boundary_reference.py tests/widgets/boundary-explainer.cases.json
`make widget-fixtures` runs it from the repo root and saves boundary-explainer.expected.json.

Runs the Testing Your Functions lesson's own check_month() on the 11 monthly
files and records, for each month: its name, how many transactions it has, its
decline rate unrounded, and round(rate, 1), the value the report shows. The
earlier lessons with a preset (Repeating Work with Loops, More Control Flow)
compute the rate and the flag the same way, without the threshold check.

Then, for each preset's thresholds and each way of writing the flag (compare the
raw rate, or round first, as the lesson's "Breaking it on purpose" does; with >
or >=), it saves that version of check_month() to monthly_checks.py, as the
lesson does with %%writefile, and records:

- flags: what check_month() returns as 'flagged' for each month.
- code and printed: the code strip's lines, filled in from the preset's own
  template (the lesson's loop over a few months, in its own names), and what
  they print when run with the names the lesson has set up (`given`).
- tests: whether each of four tests passes under pytest, for presets that show
  the test panel (Testing Your Functions; the lessons before it haven't met
  pytest). Three are the lesson's own (January's known answer, February just
  over the line, October shows 12 but isn't flagged); the fourth checks only
  the shape of the result, as an assistant that can't see the files might write.
- summary: the last line pytest -q prints, without the time.
- live: the Explainer's live text line.
"""
import contextlib
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent.parent
cases = json.load(open(sys.argv[1]))
out = {**cases}

# The lesson's check_month(), from "Breaking it on purpose": compare the raw
# rate, or round it first; flag with > or >=.
SOURCE = """import pandas as pd

def check_month(path, threshold={threshold}):
    if threshold < 1 or threshold > 100:
        raise ValueError('threshold is a percent from 1 to 100, such as 12. '
                         'Got ' + repr(threshold) + '.')
    data = pd.read_csv(path)
    decline_pct = {rate}
    return {{
        'month': data['Month'].iloc[0],
        'transactions': len(data),
        'decline_pct': {shown},
        'flagged': decline_pct {op} threshold,
    }}
"""
RAW = "100 * (data['Transaction_Status'] == 'Declined').mean()"
ROUNDED = "round(100 * (data['Transaction_Status'] == 'Declined').mean(), 1)"


def source(threshold, mode, op):
    rate = RAW if mode == "raw" else ROUNDED
    shown = "round(decline_pct, 1)" if mode == "raw" else "decline_pct"
    return SOURCE.format(threshold=threshold, rate=rate, shown=shown, op=op)


# The lesson's three tests, and one that checks only the shape of the result.
TESTS = """import pytest
from monthly_checks import check_month

JAN = 'data/monthly_data/Month-01.csv'
FEB = 'data/monthly_data/Month-02.csv'
OCT = 'data/monthly_data/Month-10.csv'

def test_january_known_answer():
    result = check_month(JAN)
    assert result['transactions'] == 54535
    assert result['decline_pct'] == 11.8
    assert not result['flagged']

def test_february_just_over_the_line():
    assert check_month(FEB)['flagged']

def test_october_shows_12_but_is_not_flagged():
    result = check_month(OCT)
    assert result['decline_pct'] == 12.0
    assert not result['flagged']

def test_returns_the_four_keys():
    result = check_month(JAN)
    assert set(result) == {'month', 'transactions', 'decline_pct', 'flagged'}
"""
TEST_NAMES = re.findall(r"^def (test_\w+)", TESTS, re.M)


def code(preset, threshold, mode, op):
    """The preset's code strip: the lesson's own loop over a few files, with this version's rate and comparison."""
    p = cases["presets"][preset]
    fill = {"{files}": repr(p["files"]), "{rate}": RAW if mode == "raw" else ROUNDED,
            "{op}": op, "{threshold}": repr(threshold)}
    lines = []
    for line in p["code"]:
        for token, value in fill.items():
            line = line.replace(token, value)
        lines.append(line)
    return lines


def run(preset, lines):
    """Run the code strip with the names the lesson has already set up (such as folder)."""
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(lines), {"pd": pd, **cases["presets"][preset]["given"]})
    return buf.getvalue().rstrip("\n")


def pytest(threshold, mode, op):
    """Save this version of check_month() and the tests, as the lesson does, and run pytest -q."""
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "monthly_checks.py").write_text(source(threshold, mode, op))
        (Path(tmp) / "test_monthly_checks.py").write_text(TESTS)
        res = subprocess.run(
            [sys.executable, "-m", "pytest", "-q", "--tb=no", "-rN", "-p", "no:cacheprovider",
             str(Path(tmp) / "test_monthly_checks.py")],
            cwd=ROOT, capture_output=True, text=True, env={"PYTHONPATH": tmp, "PATH": ""},
        )
    lines = [l for l in res.stdout.splitlines() if l.strip()]
    dots = lines[0].split()[0]
    summary = re.sub(r" in [0-9.]+s$", "", lines[-1])
    assert len(dots) == len(TEST_NAMES), res.stdout
    return [{"name": n, "passed": d == "."} for n, d in zip(TEST_NAMES, dots)], summary


def listed(names):
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


months, transactions, pct, rounded = [], [], [], []
for path in cases["paths"]:
    data = pd.read_csv(ROOT / path)
    rate = 100 * (data["Transaction_Status"] == "Declined").mean()
    months.append(str(data["Month"].iloc[0]))
    transactions.append(len(data))
    pct.append(float(rate))
    rounded.append(float(round(rate, 1)))
out["data"] = {"months": months, "transactions": transactions, "pct": pct, "rounded": rounded}

out["states"] = []
for preset, p in cases["presets"].items():
    for threshold in p["thresholds"]:
        space = {}
        exec(source(threshold, "raw", ">"), space)
        right = [bool(space["check_month"](ROOT / path)["flagged"]) for path in cases["paths"]]
        for mode in cases["modes"]:
            for op in cases["ops"]:
                space = {}
                exec(source(threshold, mode, op), space)
                flags = [bool(space["check_month"](ROOT / path)["flagged"]) for path in cases["paths"]]
                lines = code(preset, threshold, mode, op)
                wrongly_flagged = [m for m, f, r in zip(months, flags, right) if f and not r]
                wrongly_unflagged = [m for m, f, r in zip(months, flags, right) if r and not f]
                how = "Compare raw" if mode == "raw" else "Round, then compare"
                live = f"{how} with {op} {threshold!r}: {sum(flags)} of {len(flags)} months flagged"
                wrong = []
                if wrongly_flagged:
                    wrong.append(listed(wrongly_flagged) + " wrongly flagged")
                if wrongly_unflagged:
                    wrong.append(listed(wrongly_unflagged) + " wrongly unflagged")
                live += ("; " + " and ".join(wrong) + "." if wrong else ", every flag right.")
                printed = run(preset, lines)
                # The lesson's own code strip must agree with check_month()'s
                # flag for every month it prints.
                for shown_line in printed.splitlines():
                    label, flag = shown_line.rsplit(" ", 1)
                    i = months.index(label) if label in months else int(label[6:8]) - 1
                    assert flag == str(flags[i]), (preset, mode, op, shown_line)
                state = {"preset": preset, "threshold": threshold, "mode": mode, "op": op,
                         "flags": flags, "code": lines, "printed": printed}
                # Lessons before Testing Your Functions haven't met pytest, so
                # their presets show no test panel and run no tests.
                if p["tests"]:
                    tests, summary = pytest(threshold, mode, op)
                    failed = [t["name"] for t in tests if not t["passed"]]
                    live += " Tests: " + summary + "."
                    if failed:
                        live += " Failing: " + listed(failed) + "."
                    state.update(tests=tests, summary=summary)
                state["live"] = live
                out["states"].append(state)

json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
