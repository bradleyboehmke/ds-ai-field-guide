"""Run the tree explorer's test cases in real Python and print the results.

Usage: python tests/widgets/tree_reference.py tests/widgets/tree-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves tree-explorer.expected.json.

Used by tree-explorer.test.js. Each case has a "kind":

- "split": the lesson's split code for one cut point, run as shown, and what it prints.
- "depth": the lesson's depth code for one max_depth, run as shown, and what it prints.
- "tree": a DecisionTreeRegressor grown on the rows listed (repeats allowed, as in a
  bootstrap sample), and its predictions at "at".
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.metrics import root_mean_squared_error
from sklearn.tree import DecisionTreeRegressor


def squared_error(group):
    return ((group['sale_price'] - group['sale_price'].mean()) ** 2).sum()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    homes = pd.DataFrame({'living_area': case['area'], 'sale_price': case['price']})
    env = {'homes': homes, 'squared_error': squared_error, 'DecisionTreeRegressor': DecisionTreeRegressor,
           'root_mean_squared_error': root_mean_squared_error}
    kind = case['kind']
    if kind in ('split', 'depth'):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec('\n'.join(case['code']), env)
        results.append({'printed': buf.getvalue().splitlines()})
    elif kind == 'tree':
        rows = homes.iloc[case['rows']]
        tree = DecisionTreeRegressor(max_depth=case['max_depth'], random_state=0)
        tree.fit(rows[['living_area']], rows['sale_price'])
        at = pd.DataFrame({'living_area': case['at']})
        results.append({'predicted': list(tree.predict(at)), 'leaves': int(tree.get_n_leaves())})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
