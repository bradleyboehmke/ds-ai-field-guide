"""Run the squares Explainer's test cases in real pandas and scikit-learn and print the results.

Usage: python tests/widgets/squares_reference.py tests/widgets/squares-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves
squares-explainer.expected.json. Used by squares-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

Every case starts from the Correlation and Linear Regression lesson's `weeks` table and
runs the case's lines of Python, the code strip the Explainer shows, as written. Each
case has a "kind":

- "preset": a preset's lines, which set up its weeks from the lesson's, fit
  LinearRegression and print the sum of squared misses. Records the weeks, the fitted
  intercept and slope, each week's miss and what the lines print.
- "edit": the same for weeks a reader dragged. The Explainer refits these with its own
  closed form, which the tests check against the intercept and slope recorded here.
- "yours": a hand-set line's lines, as the line fitter showed them. Records what they print.

The r2 mode (Evaluating Regression Models) starts where that lesson's metrics cell leaves
off: `model` fit to the lesson's weeks and `predicted = model.predict(weeks[['ad_spend']])`.

- "r2": a preset's lines, which set up its weeks and print `r2_score` for the lesson's
  line. "r2-edit": the same for weeks a reader dragged, and for a line they refit with
  "Refit" (the case's "fit" is the weeks the line was refit to). Both record the weeks,
  the line's intercept and slope, `predicted`, the two piles of squares (the squared
  misses from the line, and from the weeks' average, summed as r2_score sums them),
  `r2_score`, the correlation r (None when every week has the same sales) and what the
  lines print.
"""
import contextlib
import io
import json
import sys

import numpy as np

import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score

LESSON = {
    'ad_spend':     [500, 800, 1000, 1200, 1500, 1800, 2000, 2300],
    'weekly_sales': [4400, 5600, 4900, 5300, 6300, 5800, 7100, 7800],
}

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    env = {'pd': pd, 'LinearRegression': LinearRegression, 'r2_score': r2_score,
           'weeks': pd.DataFrame(LESSON)}
    if case["kind"].startswith("r2"):
        # The lesson's metrics cell: the line fit to the eight weeks, and its predictions.
        exec("model = LinearRegression()\n"
             "model.fit(weeks[['ad_spend']], weeks['weekly_sales'])\n"
             "predicted = model.predict(weeks[['ad_spend']])", env)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(case["code"]), env)
    weeks = env['weeks']
    result = {"x": weeks['ad_spend'].tolist(), "y": weeks['weekly_sales'].tolist(),
              "printed": buf.getvalue().splitlines()}
    if case["kind"] in ("preset", "edit"):
        model = env['model']
        misses = weeks['weekly_sales'] - model.predict(weeks[['ad_spend']])
        assert result["printed"] == [str(round((misses ** 2).sum()))], case
        result.update({"intercept": float(model.intercept_), "slope": float(model.coef_[0]),
                       "misses": misses.tolist()})
    elif case["kind"] in ("r2", "r2-edit"):
        model, predicted = env['model'], env['predicted']
        actual = weeks['weekly_sales'].to_numpy(dtype=float)
        r2 = r2_score(weeks['weekly_sales'], predicted)
        assert result["printed"] == [str(round(r2, 2))], case
        constant = bool((actual == actual[0]).all())
        result.update({"intercept": float(model.intercept_), "slope": float(model.coef_[0]),
                       "predicted": predicted.tolist(),
                       "line_pile": float(np.sum((actual - predicted) ** 2)),
                       "average_pile": float(np.sum((actual - np.average(actual)) ** 2)),
                       "r2": float(r2),
                       "r": None if constant else float(weeks['ad_spend'].corr(weeks['weekly_sales']))})
    elif case["kind"] != "yours":
        raise ValueError(case["kind"])
    results.append(result)
json.dump(results, sys.stdout, indent=1)
