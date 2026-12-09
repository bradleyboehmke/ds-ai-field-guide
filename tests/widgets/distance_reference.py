"""Run the distance Explainer's test cases in real pandas and scikit-learn and print the results.

Usage: python tests/widgets/distance_reference.py tests/widgets/distance-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves
distance-explainer.expected.json. Used by distance-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

The scaling mode (Preprocessing with Pipelines, "Put numbers on one scale") draws the
distance from one home to two others as a hypotenuse with a square on each leg. Every
case starts where the lesson leaves its names at the Explainer's embed and runs the
case's lines of Python, the code strip the Explainer shows, as written:

- set "homes": the lesson's `homes` cell and its `scaler` cell, so `numbers` is the
  six training homes after the median fill and `scaler` is fitted on them. Home 1 is
  the target, homes 3 and 4 the candidates.
- set "ames": the lesson's knn-scaling cell up to its second scaler, so `X_train` is
  the lesson's split and `scaler` is fitted on its four columns. Home 381 (the first
  training home) is the target. The candidates follow a rule this script checks:
  438 is the first training home whose lot is within 100 sq ft of 381's and whose
  living area is 350 to 450 sq ft away; 1413 the first whose living area is within
  10 sq ft and whose lot is 1,800 to 2,500 sq ft away.

Each case has a "kind": "preset" (a preset's lines) or "edit" (the same after the
reader dragged a candidate, which the lines set with .loc). Both record the three
homes' values in the two columns, the scaler's mean_ and scale_ for those columns,
each candidate's gap and squared gap per column in the units drawn (raw, or what
scaler.transform gives), the distance pandas computes before rounding, and what the
lines print. The scaler is never refit: a dragged home is transformed with what it
learned, as the code strip does.
"""
import contextlib
import io
import json
import sys
import warnings

import numpy as np
import pandas as pd
from sklearn import set_config
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

warnings.simplefilter("error")
set_config(transform_output='pandas')

HOMES = {
    'living_area':  [1656, 896, 1187, 894, 864, 1155],
    'lot_frontage': [141, 80, np.nan, 65, 70, 88],
}
SETS = {
    "homes": {"table": "numbers", "columns": ['living_area', 'lot_frontage'], "target": 1, "candidates": [3, 4]},
    "ames": {"table": "X_train", "columns": ['Gr Liv Area', 'Lot Area'], "target": 381, "candidates": [438, 1413]},
}


def homes_env():
    homes = pd.DataFrame(HOMES)
    numbers = SimpleImputer(strategy='median').fit_transform(homes[['living_area', 'lot_frontage']])
    scaler = StandardScaler().fit(numbers)
    return {'pd': pd, 'np': np, 'numbers': numbers, 'scaler': scaler}


AMES = pd.read_csv('data/ames_raw.csv')


def ames_env():
    columns = ['Gr Liv Area', 'Lot Area', 'Year Built', 'Overall Qual']
    X_train, X_test, y_train, y_test = train_test_split(
        AMES[columns], AMES['SalePrice'], test_size=0.2, random_state=42
    )
    scaler = StandardScaler().fit(X_train)
    return {'pd': pd, 'np': np, 'X_train': X_train, 'scaler': scaler}


def check_ames_rule():
    X_train = ames_env()['X_train']
    two = SETS["ames"]["columns"]
    h = X_train.index[0]
    gap = X_train[two] - X_train.loc[h, two]
    a = gap[(gap['Lot Area'].abs() <= 100) & gap['Gr Liv Area'].abs().between(350, 450)].index[0]
    b = gap[(gap['Gr Liv Area'].abs() <= 10) & gap['Lot Area'].abs().between(1800, 2500)].index[0]
    assert [int(h), int(a), int(b)] == [SETS["ames"]["target"]] + SETS["ames"]["candidates"], (h, a, b)
    return len(X_train)


n_train = check_ames_rule()
with open(sys.argv[1]) as f:
    cases = json.load(f)
results = []
for case in cases:
    s = SETS[case["set"]]
    env = homes_env() if case["set"] == "homes" else ames_env()
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(case["code"]), env)
    table, scaler, cols = env[s["table"]], env['scaler'], s["columns"]
    which = [s["target"]] + s["candidates"]
    pos = [list(scaler.feature_names_in_).index(c) for c in cols]
    drawn = scaler.transform(table) if case["units"] == "scaled" else table
    gaps = drawn.loc[s["candidates"], cols] - drawn.loc[s["target"], cols]
    squares = gaps.pow(2)
    distances = squares.sum(axis=1).pow(0.5)
    result = {
        "values": table.loc[which, cols].to_numpy().tolist(),
        "mean": scaler.mean_[pos].tolist(), "scale": scaler.scale_[pos].tolist(),
        "gaps": gaps.to_numpy().tolist(), "squares": squares.to_numpy().tolist(),
        "distances": distances.tolist(),
        "printed": buf.getvalue().splitlines(),
    }
    # The equation the canvas draws: the two leg squares sum to the squared distance.
    assert np.allclose(squares.sum(axis=1), distances ** 2), case
    assert result["printed"] == str(distances.round(2)).splitlines(), case
    if case["set"] == "ames":
        result["n_train"] = n_train
    results.append(result)
json.dump(results, sys.stdout, indent=1)
print()
