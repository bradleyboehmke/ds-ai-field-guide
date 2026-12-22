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
- "luck": the split-luck Explainer (Feature Importance) for one noise column and node
  size, over draws k < n_draws. Each draw is the lesson's recipe with seed k: the
  column from np.random.default_rng(k) on the lesson's ames, the lesson's
  train_test_split, and node = train.sample(n, random_state=0). For each draw it
  records every cut point's share of the node's squared error, scanned with pandas
  sums as the lesson's squared_error() does (on float32 values, as scikit-learn sees
  them), the bars the Explainer draws from them (one character per cut, 64 levels of
  the best cut's share), and DecisionTreeRegressor(max_depth=1)'s cut and its R² on
  the node and on the test homes; then NumPy's mean of each over the draws. The
  bars, cuts and scores become the Explainer's DATA line.
- "luck-code": the split-luck Explainer's code strip for one draw, run as shown on
  the lesson's ames, and what it prints.
"""
import contextlib
import io
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

# The split-luck bars: one character per cut point, its share of the error as 0 to 63
# 64ths of the best cut's share.
LEVELS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
NOISE = {'coin_flip': lambda rng, n: rng.integers(0, 2, n),
         'digit': lambda rng, n: rng.integers(0, 10, n),
         'random_number': lambda rng, n: rng.random(n)}
_ames = None


def lesson_ames():
    # The lesson's ames: the raw file, less the homes missing one of its five features.
    global _ames
    if _ames is None:
        raw = pd.read_csv(pathlib.Path(__file__).resolve().parents[2] / 'data' / 'ames_raw.csv')
        _ames = raw.dropna(subset=['Overall Qual', 'Gr Liv Area', 'Year Built', 'Total Bsmt SF', 'Garage Cars'])
    return _ames


def cut_shares(x, y):
    # Every cut point between neighbouring distinct values of x, and the share of the
    # node's squared error it removes: 1 - (left's + right's) / the node's. Each side's
    # squared error comes from running sums down the rows sorted by x.
    node = pd.DataFrame({'x': x.astype('float32').to_numpy(), 'y': y.astype(float).to_numpy()}).sort_values('x', kind='stable')
    yc = node['y'] - node['y'].mean()
    total = (yc ** 2).sum()
    s, q, c = yc.cumsum().to_numpy(), (yc ** 2).cumsum().to_numpy(), np.arange(1, len(node) + 1)
    xs = node['x'].to_numpy()
    out = []
    for i in range(len(node) - 1):
        if xs[i] == xs[i + 1]:
            continue
        left = q[i] - s[i] ** 2 / c[i]
        rs, rq, rc = s[-1] - s[i], q[-1] - q[i], len(node) - c[i]
        right = rq - rs ** 2 / rc
        out.append([float(xs[i]), float(xs[i + 1]), float(1 - (left + right) / total)])
    return out


def luck_draw(col, n, k):
    rng = np.random.default_rng(k)
    ames = lesson_ames()
    noisy = ames.assign(**{col: NOISE[col](rng, len(ames))})
    train, test = train_test_split(noisy, test_size=0.2, random_state=42)
    node = train.sample(n, random_state=0)
    stump = DecisionTreeRegressor(max_depth=1).fit(node[[col]], node['SalePrice'])
    shares = cut_shares(node[col], node['SalePrice'])
    best = max(range(len(shares)), key=lambda i: shares[i][2])
    top = shares[best][2]
    threshold = float(stump.tree_.threshold[0])
    train_score = float(stump.score(node[[col]], node['SalePrice']))
    # The scan and scikit-learn agree on the best cut and on how much it removes.
    assert shares[best][0] < threshold < shares[best][1], (col, n, k)
    assert abs(top - train_score) < 1e-9, (col, n, k, top, train_score)
    assert sum(abs(s[2] - top) < 1e-12 for s in shares) == 1, (col, n, k)
    return {'shares': [s[2] for s in shares], 'best': best, 'threshold': threshold,
            'bars': ''.join(LEVELS[round(63 * s[2] / top)] for s in shares),
            'train': train_score, 'test': float(stump.score(test[[col]], test['SalePrice'])),
            'n_train': len(train), 'n_test': len(test)}


def squared_error(group):
    return ((group['sale_price'] - group['sale_price'].mean()) ** 2).sum()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    homes = pd.DataFrame({'living_area': case.get('area', []), 'sale_price': case.get('price', [])})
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
    elif kind == 'luck':
        draws = [luck_draw(case['column'], case['n'], k) for k in range(case['n_draws'])]
        out = {'draws': draws if case['n'] <= 20 else [{k: v for k, v in d.items() if k != 'shares'} for d in draws],
               'mean_train': float(np.mean([d['train'] for d in draws])),
               'mean_test': float(np.mean([d['test'] for d in draws]))}
        results.append(out)
    elif kind == 'luck-code':
        env = {'ames': lesson_ames(), 'np': np, 'train_test_split': train_test_split,
               'DecisionTreeRegressor': DecisionTreeRegressor}
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec('\n'.join(case['code']), env)
        results.append({'printed': buf.getvalue().splitlines()})
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
