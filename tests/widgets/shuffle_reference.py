"""Run the shuffle explorer's test cases in real Python and print the results.

Usage: python tests/widgets/shuffle_reference.py tests/widgets/shuffle-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves shuffle-explorer.expected.json.

Used by shuffle-explorer.test.js. Every case runs the code the widget shows for one
shuffle, with the lesson's depth 2 tree, ten new homes, `cols` and `before` already
defined, and records what it prints. The first result also holds the tree's
predictions for the new homes, which the widget's rules must match.
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.metrics import root_mean_squared_error
from sklearn.tree import DecisionTreeRegressor

homes = pd.DataFrame({
    'overall_qual': [3, 6, 5, 5, 4, 4, 5, 6, 8, 6],
    'living_area':  [797, 981, 990, 1134, 1178, 1204, 1466, 1609, 1970, 1991],
    'sale_price':   [44000, 143250, 143000, 135000, 102776, 100000, 149900, 182000, 281000, 220000],
})
new_homes = pd.DataFrame({
    'overall_qual': [4, 7, 5, 6, 7, 5, 6, 6, 5, 8],
    'living_area':  [1040, 1080, 1172, 1229, 1277, 1375, 1504, 1671, 2016, 2031],
    'sale_price':   [90000, 139000, 128000, 124000, 167000, 187000, 166000, 170000, 131000, 237000],
})
cols = ['overall_qual', 'living_area']
tree = DecisionTreeRegressor(max_depth=2, random_state=42).fit(homes[cols], homes['sale_price'])
before = root_mean_squared_error(new_homes['sale_price'], tree.predict(new_homes[cols]))

cases = json.load(open(sys.argv[1]))
results = []
for k, case in enumerate(cases):
    env = {'new_homes': new_homes, 'tree': tree, 'cols': cols, 'before': before,
           'root_mean_squared_error': root_mean_squared_error}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec('\n'.join(case['code']), env)
    result = {'printed': buf.getvalue().splitlines()}
    if k == 0:
        result['predicted'] = list(tree.predict(new_homes[cols]))
    results.append(result)
json.dump(results, sys.stdout, indent=1)
