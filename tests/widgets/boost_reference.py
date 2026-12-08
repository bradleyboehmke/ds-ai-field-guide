"""Run the boost Explainer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/boost_reference.py tests/widgets/boost-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root) and saves
boost-explainer.expected.json. Used by boost-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

Every case runs on the Gradient Boosting lesson's setup: data/california_housing.csv,
the target in dollars, split with test_size=0.2 and random_state=42. Each case has a
"kind":

- "sample": the 300 training districts the residual and gradient modes draw
  (X_train.sample(300, random_state=0)), their MedInc and value, and the starting
  prediction, their mean.
- "loop": the hand-built boosting loop on those 300 districts, one feature (MedInc),
  depth 2 trees, at one learning rate. Records each tree as a step function (its cut
  points and the value of each step, left to right), the RMSE after each tree, and the
  predictions after a few trees, so the test can check the Explainer adds trees up the
  way NumPy does.
- "curves": test and training RMSE after every tree, for HistGradientBoostingRegressor
  at three learning rates on the full training set, and test RMSE for a random forest
  of the first 1 to 1,000 trees. Rounded to whole dollars, as the code strip prints them.
- "code": the lines the Explainer shows for one state, run as shown. Records what they
  print.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

ROOT = Path(__file__).resolve().parent.parent.parent
cal = pd.read_csv(ROOT / 'data' / 'california_housing.csv')
cal['MedHouseVal'] = cal['MedHouseVal'] * 100_000
features = ['MedInc', 'HouseAge', 'AveRooms', 'AveBedrms', 'Population', 'AveOccup', 'Latitude', 'Longitude']
X_train, X_test, y_train, y_test = train_test_split(
    cal[features], cal['MedHouseVal'], test_size=0.2, random_state=42
)
small = X_train.sample(300, random_state=0)
y_small = y_train[small.index]


def steps(tree):
    """A depth-2 tree on one feature as a step function: sorted cut points, and the
    value of each step between them. A row goes left when its value is <= the cut."""
    t = tree.tree_
    cuts, values = [], []

    def walk(node):
        if t.children_left[node] == -1:
            values.append(float(t.value[node][0][0]))
            return
        walk(t.children_left[node])
        cuts.append(float(t.threshold[node]))
        walk(t.children_right[node])

    walk(0)
    return {"cuts": cuts, "values": values}


def run(code):
    env = {'np': np, 'pd': pd, 'X_train': X_train, 'X_test': X_test, 'y_train': y_train, 'y_test': y_test,
           'DecisionTreeRegressor': DecisionTreeRegressor, 'HistGradientBoostingRegressor': HistGradientBoostingRegressor,
           'RandomForestRegressor': RandomForestRegressor, 'root_mean_squared_error': root_mean_squared_error}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(code), env)
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    kind = case["kind"]
    if kind == "sample":
        results.append({
            "medinc": small['MedInc'].tolist(),
            "value": y_small.tolist(),
            "start": float(y_small.mean()),
        })
    elif kind == "loop":
        rate = case["rate"]
        pred = np.full(300, y_small.mean())
        trees, rmse, preds = [], [float(root_mean_squared_error(y_small, pred))], {0: pred.tolist()}
        for m in range(1, case["trees"] + 1):
            tree = DecisionTreeRegressor(max_depth=2, random_state=0).fit(small[['MedInc']], y_small - pred)
            s = steps(tree)
            # The step function gives the tree's own predictions.
            x = small['MedInc'].to_numpy()
            assert np.array_equal(np.array(s["values"])[np.searchsorted(s["cuts"], x, side='left')],
                                  tree.predict(small[['MedInc']]))
            pred = pred + rate * tree.predict(small[['MedInc']])
            trees.append(s)
            rmse.append(float(root_mean_squared_error(y_small, pred)))
            if m in (1, 2, 3, 10, 30):
                preds[m] = pred.tolist()
        results.append({"trees": trees, "rmse": rmse, "preds": preds})
    elif kind == "curves":
        n = case["trees"]
        curves = {}
        for rate in (1.0, 0.3, 0.1):
            boost = HistGradientBoostingRegressor(learning_rate=rate, max_iter=n, early_stopping=False,
                                                  random_state=42).fit(X_train, y_train)
            test_rmse = [root_mean_squared_error(y_test, p) for p in boost.staged_predict(X_test)]
            curves[str(rate)] = {
                "test": [round(v) for v in test_rmse],
                "train": [round(root_mean_squared_error(y_train, p)) for p in boost.staged_predict(X_train)],
                "best": int(np.argmin(test_rmse)) + 1,
            }
        # A forest's first k trees are the forest of k trees: each tree's seed is drawn
        # in order from random_state, so one forest of n trees gives the whole curve.
        forest = RandomForestRegressor(n_estimators=n, max_features='sqrt', random_state=42, n_jobs=-1)
        forest.fit(X_train, y_train)
        total = np.zeros(len(X_test))
        forest_test = []
        for k, tree in enumerate(forest.estimators_, start=1):
            total += tree.predict(X_test.to_numpy(dtype=np.float32))
            forest_test.append(round(root_mean_squared_error(y_test, total / k)))
        results.append({"boost": curves, "forest": forest_test})
    elif kind == "code":
        results.append({"printed": run(case["code"])})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
