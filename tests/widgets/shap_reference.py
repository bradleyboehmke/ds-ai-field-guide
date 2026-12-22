"""Run the SHAP Explainer's test cases in real shap and scikit-learn and print the results.

Usage: python tests/widgets/shap_reference.py tests/widgets/shap-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root) and saves
shap-explainer.expected.json. Used by shap-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

Every case rebuilds the Explaining Predictions with SHAP lesson's own objects, then runs
the lines the Explainer shows for each state, as shown, and records what they print.
Each case has a "kind":

- "orders": one of the ten homes in the lesson's depth 2 tree. Records the home's values,
  the tree's average prediction when it knows nothing, quality only, living area only, and
  both (from the lesson's average_prediction()), and the SHAP values shap's TreeExplainer
  gives with the ten homes as the background. The reference checks that each SHAP value is
  its feature's average jump over the two orders.
- "waterfall": one Ames test home, by its row label in X_test, explained by the lesson's
  five-feature HistGradientBoostingRegressor with a background of 100 training homes.
  Records the home's values, the base value, the five SHAP values, and the model's
  prediction, then the running total after each feature is added, largest first, rounded
  the way Python rounds.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

ROOT = Path(__file__).resolve().parent.parent.parent

# The lesson's ten homes and depth 2 tree.
homes = pd.DataFrame({
    'overall_qual': [3, 6, 5, 5, 4, 4, 5, 6, 8, 6],
    'living_area':  [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991],
    'sale_price':   [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000],
})
cols = ['overall_qual', 'living_area']
tree = DecisionTreeRegressor(max_depth=2, random_state=42).fit(homes[cols], homes['sale_price'])


def average_prediction(home, known):
    filled = homes[cols].copy()
    for col in known:
        filled[col] = home[col]
    return tree.predict(filled).mean()


small_explainer = shap.TreeExplainer(tree, data=homes[cols])
small_values = small_explainer(homes[cols])

# The lesson's Ames model.
ames = pd.read_csv(ROOT / 'data' / 'ames_raw.csv')
features = ['Overall Qual', 'Gr Liv Area', 'Year Built', 'Total Bsmt SF', 'Garage Cars']
ames = ames.dropna(subset=features)
X_train, X_test, y_train, y_test = train_test_split(
    ames[features], ames['SalePrice'], test_size=0.2, random_state=42
)
model = HistGradientBoostingRegressor(random_state=42).fit(X_train, y_train)
background = X_train.sample(100, random_state=42)
explainer = shap.TreeExplainer(model, data=background)
shap_values = explainer(X_test)

env = {'np': np, 'pd': pd, 'homes': homes, 'cols': cols, 'tree': tree,
       'average_prediction': average_prediction, 'small_values': small_values,
       'X_test': X_test, 'model': model, 'shap_values': shap_values}


def run(lines):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(lines), dict(env))
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    if case["kind"] == "orders":
        home = homes.loc[case["row"], cols]
        base = average_prediction(home, [])
        qual = average_prediction(home, ['overall_qual'])
        area = average_prediction(home, ['living_area'])
        both = average_prediction(home, cols)
        values = small_values.values[case["row"]]
        assert np.isclose(small_values.base_values[case["row"]], base)
        assert np.isclose(values[0], ((qual - base) + (both - area)) / 2)
        assert np.isclose(values[1], ((area - base) + (both - qual)) / 2)
        results.append({
            "home": [int(home['overall_qual']), int(home['living_area'])],
            "base": float(base), "qual": float(qual), "area": float(area), "both": float(both),
            "shap": [float(v) for v in values],
            "printed": {view: run(lines) for view, lines in case["code"].items()},
        })
    elif case["kind"] == "waterfall":
        i = X_test.index.get_loc(case["label"])
        values = shap_values.values[i]
        base = float(shap_values.base_values[i])
        pred = float(model.predict(X_test.loc[[case["label"]]])[0])
        order = np.argsort(-np.abs(values), kind='stable')
        totals = [round(base + values[order[:k]].sum()) for k in range(len(features) + 1)]
        results.append({
            "position": int(i),
            "home": [float(v) for v in X_test.loc[case["label"]]],
            "base": base, "shap": [float(v) for v in values], "prediction": pred,
            "order": [int(k) for k in order], "totals": totals,
            "printed": [run(lines) for lines in case["code"]],
        })
    else:
        raise ValueError(case["kind"])
json.dump({"features": features, "cols": cols, "cases": results}, sys.stdout, indent=1)
