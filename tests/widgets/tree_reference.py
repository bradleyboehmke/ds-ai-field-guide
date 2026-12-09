"""Run the tree explorer's test cases in real Python and print the results.

Usage: python tests/widgets/tree_reference.py tests/widgets/tree-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves tree-explorer.expected.json.

Used by tree-explorer.test.js. Each case has a "kind":

- "split": the split Explainer's code strip for one cut point (null for no split) and
  set of prices, run as shown on the lesson's homes, and what it prints. Also records
  the prices the code leaves, each side's average, each home's squared miss from its
  side's average, every cut point's total by the lesson's squared_error() (and no
  split's), and the cut DecisionTreeRegressor(max_depth=1) makes (null when it doesn't
  split). Cases with a "preset" become the Explainer's DATA line
  (scripts/build_widget_data.py tree-explorer).
- "depth": the lesson's depth code for one max_depth, run as shown, and what it prints.
- "tree": a DecisionTreeRegressor grown on the rows listed (repeats allowed, as in a
  bootstrap sample), and its predictions at "at".
- "forest": the forest Explainer's bootstrap samples, homes.sample(frac=1,
  replace=True, random_state=k) for k < n_trees: the row labels each drew, how many
  different homes it holds, and the tree DecisionTreeRegressor(random_state=42) grows
  on it (its cut points and its prediction for each of the ten homes), and NumPy's
  mean of the trees' predictions for each home. Also
  scikit-learn's own run, RandomForestRegressor(max_features=1.0, n_estimators=100,
  random_state=0), and its prediction for each home. The samples and scikit-learn's
  run become the Explainer's DATA line.
- "forest-code": the forest Explainer's code strip for one state, run as shown on the
  lesson's homes, and what it prints.
"""
import contextlib
import io
import json
import sys

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import root_mean_squared_error
from sklearn.tree import DecisionTreeRegressor


def squared_error(group):
    return ((group['sale_price'] - group['sale_price'].mean()) ** 2).sum()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    homes = pd.DataFrame({'living_area': case['area'], 'sale_price': case['price']})
    env = {'homes': homes, 'squared_error': squared_error, 'DecisionTreeRegressor': DecisionTreeRegressor,
           'root_mean_squared_error': root_mean_squared_error, 'np': np}
    kind = case['kind']
    if kind == 'split':
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec('\n'.join(case['code']), env)
        homes = env['homes']
        t = case['threshold']
        left = homes if t is None else homes[homes['living_area'] <= t]
        right = homes.iloc[0:0] if t is None else homes[homes['living_area'] > t]
        avg = [left['sale_price'].mean() if t is None or a <= t else right['sale_price'].mean() for a in homes['living_area']]
        cuts = sorted(set(homes['living_area']))
        totals = []
        for lo, hi in zip(cuts, cuts[1:]):
            cut = (lo + hi) / 2
            totals.append([cut, float(squared_error(homes[homes['living_area'] <= cut]) + squared_error(homes[homes['living_area'] > cut]))])
        stump = DecisionTreeRegressor(max_depth=1).fit(homes[['living_area']], homes['sale_price'])
        results.append({
            'printed': buf.getvalue().splitlines(),
            'prices': [int(v) for v in homes['sale_price']],
            'left_mean': float(left['sale_price'].mean()),
            'right_mean': None if t is None else float(right['sale_price'].mean()),
            'squares': [float((p - m) ** 2) for p, m in zip(homes['sale_price'], avg)],
            'totals': totals,
            'no_split': float(squared_error(homes)),
            'stump': float(stump.tree_.threshold[0]) if stump.tree_.node_count > 1 else None,
        })
    elif kind == 'depth':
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
    elif kind == 'forest':
        draws, distinct, trees = [], [], []
        for k in range(case['n_trees']):
            sample = homes.sample(frac=1, replace=True, random_state=k)
            tree = DecisionTreeRegressor(random_state=42).fit(sample[['living_area']], sample['sale_price'])
            inner = tree.tree_.children_left != -1
            draws.append([int(i) for i in sample.index])
            distinct.append(int(sample.index.nunique()))
            trees.append({'thresholds': sorted(float(t) for t in tree.tree_.threshold[inner]),
                          'predicted': [float(v) for v in tree.predict(homes[['living_area']])]})
        forest = RandomForestRegressor(max_features=1.0, n_estimators=100, random_state=0)
        forest.fit(homes[['living_area']], homes['sale_price'])
        preds = np.array([t['predicted'] for t in trees])
        results.append({'draws': draws, 'distinct': distinct, 'trees': trees,
                        'means': [float(np.mean(preds[:, i])) for i in range(len(homes))],
                        'sklearn': [float(v) for v in forest.predict(homes[['living_area']])]})
    elif kind == 'forest-code':
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec('\n'.join(case['code']), env)
        results.append({'printed': buf.getvalue().splitlines()})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
