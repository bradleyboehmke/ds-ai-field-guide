"""Run the pipeline explorer's test cases in real Python and print the results.

Usage: python tests/widgets/pipeline_reference.py tests/widgets/pipeline-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves pipeline-explorer.expected.json.

Used by pipeline-explorer.test.js. Each case is one "fit" setting: the code is fitted
on the training homes ("train", as `homes`) or on all eight homes ("all", as
`all_homes`). Its steps' code runs in order, as the widget shows it. For each step,
the result holds what the code printed, and all eight homes after that step, made
with the fitted scikit-learn objects.
"""
import contextlib
import io
import json
import sys

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC = ['living_area', 'lot_frontage']


def frame(columns):
    df = pd.DataFrame(columns)
    df['lot_frontage'] = df['lot_frontage'].astype(float)  # null becomes NaN, as in the lesson
    df['garage_type'] = df['garage_type'].where(df['garage_type'].notna(), np.nan)
    return df


def plain(values):
    return [v if isinstance(v, str) else float(v) for v in values]


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    homes = frame(case['homes'])
    new_homes = frame(case['new_homes'])
    all_homes = pd.concat([homes, new_homes], ignore_index=True)
    env = {'homes': homes, 'all_homes': all_homes, 'SimpleImputer': SimpleImputer,
           'OneHotEncoder': OneHotEncoder, 'StandardScaler': StandardScaler}
    steps = []
    for step in case['steps']:
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec('\n'.join(step['code']), env)
        numbers = env['num_imputer'].transform(all_homes[NUMERIC])
        garage = env['cat_imputer'].transform(all_homes[['garage_type']])
        table = {}
        if step['step'] == 'scale':
            numbers = env['scaler'].transform(numbers)
        for k, col in enumerate(NUMERIC):
            table[col] = plain(numbers[:, k])
        if step['step'] == 'impute':
            table['garage_type'] = plain(garage[:, 0])
        else:
            encoded = env['encoder'].transform(garage)
            for k, name in enumerate(env['encoder'].get_feature_names_out(['garage_type'])):
                table[str(name)] = plain(encoded[:, k])
        steps.append({'printed': buf.getvalue().splitlines(), 'table': table})
    results.append({'steps': steps})
json.dump(results, sys.stdout, indent=1)
