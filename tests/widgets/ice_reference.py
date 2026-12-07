"""Run the ICE Explainer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/ice_reference.py tests/widgets/ice-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root) and saves
ice-explainer.expected.json. Used by ice-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

Every case uses the PDP and ICE lesson's forest: data/ames_raw.csv with five features,
rows missing any of them dropped, the five converted to floats, split with test_size=0.2 and random_state=42, and
RandomForestRegressor(n_estimators=500, max_features='sqrt', random_state=42). Each case
has a "kind":

- "lines": one feature and one set of test homes ("five" is X_test.head(5), "sample" is
  X_test.sample(100, random_state=0)). For each home, its prediction with the feature set
  to each value in the case's grid: one ICE line per home. The reference checks them
  against partial_dependence(kind='both', custom_values=...), whose average is the PDP.
- "state": the lines of Python the Explainer shows for one feature, set of homes, grid
  value and centering, run as shown. Records what they print.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import partial_dependence
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parent.parent.parent
ames = pd.read_csv(ROOT / 'data' / 'ames_raw.csv')
features = ['Overall Qual', 'Gr Liv Area', 'Year Built', 'Total Bsmt SF', 'Garage Cars']
ames = ames.dropna(subset=features)
ames[features] = ames[features].astype(float)
X_train, X_test, y_train, y_test = train_test_split(
    ames[features], ames['SalePrice'], test_size=0.2, random_state=42
)
forest = RandomForestRegressor(n_estimators=500, max_features='sqrt', random_state=42, n_jobs=-1)
forest.fit(X_train, y_train)

HOMES = {'five': X_test.head(5), 'sample': X_test.sample(100, random_state=0)}

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    if case["kind"] == "lines":
        homes, feature, grid = HOMES[case["homes"]], case["feature"], case["grid"]
        preds = []
        for value in grid:
            at = homes.copy()
            at[feature] = value
            preds.append(forest.predict(at))
        preds = np.array(preds).T  # one row per home
        pdp = partial_dependence(forest, homes, [feature], kind='both',
                                 custom_values={feature: np.array(grid)})
        assert np.allclose(pdp['individual'][0], preds, rtol=0, atol=1e-6), case
        assert np.allclose(pdp['average'][0], preds.mean(axis=0), rtol=0, atol=1e-6), case
        results.append({"ids": [int(i) for i in homes.index], "actual": homes[feature].tolist(),
                        "preds": preds.tolist()})
    elif case["kind"] == "state":
        env = {'X_test': X_test, 'forest': forest}
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec("\n".join(case["code"]), env)
        results.append({"printed": buf.getvalue().splitlines()})
    else:
        raise ValueError(case["kind"])
json.dump(results, sys.stdout, indent=1)
