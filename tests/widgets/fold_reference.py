"""Run the fold explorer's test cases in real Python and print the results.

Usage: python tests/widgets/fold_reference.py tests/widgets/fold-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves fold-explorer.expected.json.

Used by fold-explorer.test.js. Each case has a "kind":

- "folds": the lesson's code for one k, shuffle setting and feature set, run as shown,
  and what it prints.
- "compare": the lesson's code for both feature sets on the same folds, run as shown,
  and what it prints.

Every case also records the validation rows of each round, from KFold.split().
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    homes = pd.DataFrame({'living_area': case['area'], 'overall_qual': case['qual'], 'sale_price': case['price']})
    env = {'homes': homes, 'KFold': KFold, 'cross_val_score': cross_val_score, 'LinearRegression': LinearRegression}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec('\n'.join(case['code']), env)
    if case['kind'] == 'folds':
        scores = [float(s) for s in env['scores']]
    elif case['kind'] == 'compare':
        scores = {'area': [float(s) for s in env['area']], 'both': [float(s) for s in env['both']]}
    else:
        raise ValueError(case['kind'])
    folds = [[int(i) for i in val] for _, val in env['kf'].split(homes)]
    results.append({'printed': buf.getvalue().splitlines(), 'scores': scores, 'folds': folds})
json.dump(results, sys.stdout, indent=1)
