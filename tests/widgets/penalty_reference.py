"""Run the penalty explorer's test cases in real Python and print the results.

Usage: python tests/widgets/penalty_reference.py tests/widgets/penalty-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root) and saves
penalty-explorer.expected.json. Used by penalty-explorer.test.js.

The widget (paths/ml/widgets/penalty-explorer.js) fits ridge and lasso to the 12 Ames
homes from the Regularized Regression lesson and scores them on the other 2,917. It
carries the 12 homes, and the means and covariance of the other homes, which are all it
needs to compute their RMSE. Each case has a "kind":

- "data": the 12 homes (as the lesson samples them), and the held-out homes' summary.
- "fit": the lesson's pipeline for one mode and alpha, run as shown: its coefficients in
  each column's units (coef_ / scale_), its intercept, and what the two print lines show.
  Lasso runs with a tight tolerance, so the widget can match it to the cent.
"""
import contextlib
import io
import json
import sys

import numpy as np
import pandas as pd
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

features = ['Gr Liv Area', 'TotRms AbvGrd', 'Garage Cars', 'Garage Area', 'Overall Qual']
ames = pd.read_csv('data/ames_raw.csv')
homes = ames.dropna(subset=features)
sample = homes.sample(12, random_state=138)
rest = homes.drop(sample.index)

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    kind = case["kind"]
    if kind == "data":
        both = rest[features + ['SalePrice']].to_numpy(dtype=float)
        results.append({
            "X": sample[features].to_numpy().tolist(),
            "y": sample['SalePrice'].tolist(),
            "rest_n": len(rest),
            "rest_mean": both.mean(axis=0).tolist(),
            "rest_cov": np.cov(both, rowvar=False, bias=True).tolist(),
        })
    elif kind == "fit":
        alpha = case["alpha"]
        if alpha == 0:
            last = LinearRegression()
        elif case["mode"] == "ridge":
            last = Ridge(alpha=alpha)
        else:
            last = Lasso(alpha=alpha, tol=1e-12, max_iter=1_000_000)
        model = make_pipeline(StandardScaler(), last)
        model.fit(sample[features], sample['SalePrice'])
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            print('Training RMSE:', round(root_mean_squared_error(sample['SalePrice'], model.predict(sample[features]))))
            print('Test RMSE:    ', round(root_mean_squared_error(rest['SalePrice'], model.predict(rest[features]))))
        results.append({
            "coef": (model[-1].coef_ / model[0].scale_).tolist(),
            "intercept": float(model[-1].intercept_ - (model[-1].coef_ * model[0].mean_ / model[0].scale_).sum()),
            "printed": buf.getvalue().splitlines(),
        })
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
