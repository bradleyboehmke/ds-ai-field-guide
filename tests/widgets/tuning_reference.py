"""Run the tuning explorer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/tuning_reference.py tests/widgets/tuning-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves tuning-explorer.expected.json.

Used by tuning-explorer.test.js. Every case runs on the lesson's Ames setup: four
columns of data/ames_raw.csv, split with test_size=0.2 and random_state=42. Each case
has a "kind" and the "code" the widget shows, which is run as shown:

- "k": a KNN pipeline (scaled or not) with one n_neighbors, scored with cross_validate.
  Records what it prints and the two RMSEs.
- "grid": the lesson's forest grid search. Records what it prints, and each cell's
  mean CV and training RMSE, in the order of cv_results_.
- "random": the same grid searched with RandomizedSearchCV. Records what it prints and
  the settings it drew, in order.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV, cross_validate, train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent.parent.parent
ames = pd.read_csv(ROOT / 'data' / 'ames_raw.csv')
features = ['Gr Liv Area', 'Lot Area', 'Year Built', 'Overall Qual']
X_train, X_test, y_train, y_test = train_test_split(
    ames[features], ames['SalePrice'], test_size=0.2, random_state=42
)


def run(code):
    env = {'X_train': X_train, 'y_train': y_train, 'Pipeline': Pipeline, 'StandardScaler': StandardScaler,
           'KNeighborsRegressor': KNeighborsRegressor, 'RandomForestRegressor': RandomForestRegressor,
           'GridSearchCV': GridSearchCV, 'RandomizedSearchCV': RandomizedSearchCV,
           'cross_validate': cross_validate}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec('\n'.join(code), env)
    return env, buf.getvalue().splitlines()


def plain(v):
    """A grid value as JSON: None stays null, numpy ints become ints."""
    return None if v is None else (v.item() if hasattr(v, 'item') else v)


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    env, printed = run(case['code'])
    kind = case['kind']
    if kind == 'k':
        s = env['scores']
        results.append({'printed': printed, 'train': round(-s['train_score'].mean()),
                        'cv': round(-s['test_score'].mean())})
    elif kind == 'grid':
        r = env['search'].cv_results_
        results.append({'printed': printed,
                        'params': [{k: plain(v) for k, v in p.items()} for p in r['params']],
                        'cv': [round(-v) for v in r['mean_test_score']],
                        'train': [round(-v) for v in r['mean_train_score']]})
    elif kind == 'random':
        r = env['search'].cv_results_
        results.append({'printed': printed,
                        'params': [{k: plain(v) for k, v in p.items()} for p in r['params']],
                        'cv': [round(-v) for v in r['mean_test_score']]})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
