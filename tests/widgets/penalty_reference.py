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
- "slice": the geometry mode's plane of the two scaled garage coefficients, for one mode
  and alpha. The pipeline's scaled coef_ (tight tolerance again), the slice through it with
  the other three coefficients held: its least-squares centre and the garage columns'
  cross-product matrix, from NumPy, and the training RMSE at the fitted point. Then the
  code strip's two lines, run as shown (default tolerance), and what they print.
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
GARAGE, OTHERS = [2, 3], [0, 1, 4]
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
    elif kind == "slice":
        alpha, mode = case["alpha"], case["mode"]
        if alpha == 0:
            last = LinearRegression()
        elif mode == "ridge":
            last = Ridge(alpha=alpha)
        else:
            last = Lasso(alpha=alpha, tol=1e-12, max_iter=1_000_000)
        model = make_pipeline(StandardScaler(), last).fit(sample[features], sample['SalePrice'])
        w = model[-1].coef_
        Z = model[0].transform(sample[features])
        y = sample['SalePrice'].to_numpy(dtype=float)
        rest_of_fit = y - y.mean() - Z[:, OTHERS] @ w[OTHERS]
        cross = Z[:, GARAGE].T @ Z[:, GARAGE]
        centre = np.linalg.solve(cross, Z[:, GARAGE].T @ rest_of_fit)
        # The code strip, as the lesson would write it.
        if alpha == 0:
            name, line = "model", "make_pipeline(StandardScaler(), LinearRegression())"
            shown = make_pipeline(StandardScaler(), LinearRegression())
        elif mode == "ridge":
            name, line = "ridge", f"make_pipeline(StandardScaler(), Ridge(alpha={alpha}))"
            shown = make_pipeline(StandardScaler(), Ridge(alpha=alpha))
        else:
            name, line = "lasso", f"make_pipeline(StandardScaler(), Lasso(alpha={alpha}))"
            shown = make_pipeline(StandardScaler(), Lasso(alpha=alpha))
        shown.fit(sample[features], sample['SalePrice'])
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            print(shown[-1].coef_[2:4].round().astype(int))
        results.append({
            "scaled": w.tolist(),
            "centre": centre.tolist(),
            "cross": cross.tolist(),
            "train_rmse": float(root_mean_squared_error(y, model.predict(sample[features]))),
            "code": [f"{name} = {line}.fit(sample[features], sample['SalePrice'])",
                     f"print({name}[-1].coef_[2:4].round().astype(int))"],
            "printed": buf.getvalue().splitlines(),
        })
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
