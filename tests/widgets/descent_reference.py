"""Run the descent Explainer's test cases in real NumPy and scikit-learn and print the results.

Usage: python tests/widgets/descent_reference.py tests/widgets/descent-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves
descent-explainer.expected.json. Used by descent-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

Every case starts from The Math Behind Linear Regression lesson's setup (SETUP below, the
lesson's own lines): the eight weeks as NumPy arrays, X with its column of 1s, X_std with
standardized ad spend, and the lesson's squared_miss_total() and gradient(). Each case has
a "kind":

- "data": records the weeks, ad spend's mean and standard deviation, LinearRegression's
  intercept and slope on raw and on standardized ad spend, and the squared-miss totals
  at b = (0, 0) and at least squares. The Explainer marks least squares from these.
- "run": runs the case's lines, the code strip the Explainer shows for a learning rate,
  a scale and a number of steps, and records what they print, b and its squared-miss
  total. A case marked "last" is the run's last step (200, or the step whose total first
  passes a trillion) and also records every step's b and total from 0 to there, which
  the Explainer draws as its path.
"""
import contextlib
import io
import json
import sys

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression

SETUP = """
weeks = pd.DataFrame({
    'ad_spend':     [500, 800, 1000, 1200, 1500, 1800, 2000, 2300],
    'weekly_sales': [4400, 5600, 4900, 5300, 6300, 5800, 7100, 7800],
})
x = weeks['ad_spend'].to_numpy()
y = weeks['weekly_sales'].to_numpy()
X = np.column_stack([np.ones(len(x)), x])
X_std = np.column_stack([np.ones(len(x)), (x - x.mean()) / x.std()])

def squared_miss_total(b, X):
    return ((y - X @ b) ** 2).sum()

def gradient(b, X):
    return 2 * X.T @ (X @ b - y) / len(y)
"""

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    env = {'np': np, 'pd': pd}
    exec(SETUP, env)
    if case["kind"] == "data":
        x, y = env['x'], env['y']
        raw = LinearRegression().fit(env['X'][:, 1:], y)
        std = LinearRegression().fit(env['X_std'][:, 1:], y)
        best = np.array([raw.intercept_, raw.coef_[0]])
        results.append({
            "x": x.tolist(), "y": y.tolist(), "mean": float(x.mean()), "std": float(x.std()),
            "raw": {"intercept": float(raw.intercept_), "slope": float(raw.coef_[0])},
            "standardized": {"intercept": float(std.intercept_), "slope": float(std.coef_[0])},
            "start_total": float(env['squared_miss_total'](np.zeros(2), env['X'])),
            "least_squares_total": float(env['squared_miss_total'](best, env['X'])),
        })
        continue
    if case["kind"] != "run":
        raise ValueError(case["kind"])
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(case["code"]), env)
    M = env['X'] if case["scale"] == "raw" else env['X_std']
    b = env['b']
    result = {"printed": buf.getvalue().splitlines(), "b": b.tolist(),
              "total": float(env['squared_miss_total'](b, M))}
    if case["last"]:
        # The path, with the lesson's own gradient(); it must end where the code strip does.
        learning_rate, p = float(case["learning_rate"]), np.zeros(2)
        path = [[0.0, 0.0, float(env['squared_miss_total'](p, M))]]
        for _ in range(case["steps"]):
            p = p - learning_rate * env['gradient'](p, M)
            path.append([float(p[0]), float(p[1]), float(env['squared_miss_total'](p, M))])
        assert p.tolist() == b.tolist(), case
        result["path"] = path
    results.append(result)
json.dump(results, sys.stdout, indent=1)
