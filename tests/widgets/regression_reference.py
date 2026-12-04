"""Run the stage 2 regression widgets' test cases in real Python and print the results.

Usage: python tests/widgets/regression_reference.py tests/widgets/regression.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves regression.expected.json.

Used by line-fitter.test.js and error-explorer.test.js. Each case has a "kind":

- "corr": pandas' .corr() of two columns, and what print(round(r, 2)) shows.
- "fit": the intercept and slope LinearRegression fits with one feature.
- "sse": the line fitter's code for a hand-set line, run as shown, and what it prints.
- "metrics": the error explorer's three print lines for actual and predicted values,
  where the predictions come from the line fitted to "x" and "fit_y".
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    kind = case["kind"]
    if kind == "corr":
        r = pd.Series(case["x"]).corr(pd.Series(case["y"]))
        results.append({"r": r, "printed": str(round(r, 2))})
    elif kind == "fit":
        model = LinearRegression().fit(pd.DataFrame({"x": case["x"]}), case["y"])
        results.append({"intercept": model.intercept_, "slope": model.coef_[0]})
    elif kind == "sse":
        weeks = pd.DataFrame({"ad_spend": case["x"], "weekly_sales": case["y"]})
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec("\n".join(case["code"]), {"weeks": weeks})
        results.append({"printed": buf.getvalue().splitlines()})
    elif kind == "metrics":
        model = LinearRegression().fit(pd.DataFrame({"x": case["x"]}), case["fit_y"])
        predicted = model.predict(pd.DataFrame({"x": case["x"]}))
        y = pd.Series(case["y"])
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            print("MAE: ", round(mean_absolute_error(y, predicted)))
            print("RMSE:", round(root_mean_squared_error(y, predicted)))
            print("R²:  ", round(r2_score(y, predicted), 2))
        results.append({"printed": buf.getvalue().splitlines(), "predicted": list(predicted)})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
