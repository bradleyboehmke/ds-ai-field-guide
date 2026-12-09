"""Run the selection Explainer's test cases in real pandas and scikit-learn and print the results.

Usage: python tests/widgets/selection_reference.py tests/widgets/selection-explainer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves
selection-explainer.expected.json. Used by selection-explainer.test.js, and
scripts/build_widget_data.py writes the Explainer's data line from it.

The resplit mode (Cross-validation) reruns the lesson's "test set can only answer once"
contest on other splits. For a number k, `results_for(k)` runs the lesson's heart-split
cell with both `random_state=42` values changed to k (the notebook's Try it does this
with 7), then its peek cell: the 40 trees, every combination of ten depths and four leaf
sizes, each with its own `random_state=42`, scored on the test and new patients. k = 42
is the lesson's own split. `winner_gap(k, query)` keeps the trees `query` names (all 40
when it's None), takes the one with the best test score as the lesson does, and returns
its test score minus its new-patient score.

Each case has a "kind":

- "record": the data the Explainer draws. For each k in "full" (the splits "Re-split
  once" animates, and the lesson's), every tree's correct answers out of 76 on test and
  on new patients; each is checked against `tree.score()` here. For k in
  range("resplits"), only the winner at each candidate count: its row label and its
  correct answers on test and on new patients; and the pile's mean and share above 0 as NumPy gives them,
  after the first 1 to 20 splits and after all of them.
- "split": the code strip for one split: a comment naming its random_state, then the
  lines that pick the winner and print its test score, new score and gap, run on
  `results_for(k)` as written. Records what they print and the winner's row label.
- "pile": the code strip for the whole pile, run as written. Records what it prints.
"""
import contextlib
import functools
import io
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

heart = pd.read_csv(pathlib.Path(__file__).resolve().parents[2] / 'data' / 'heart.csv')
features = ['Age', 'rest BP', 'Chol', 'max-hr', 'old_peak']
QUERIES = {40: None, 5: 'min_samples_leaf == 10 and max_depth <= 5', 1: 'min_samples_leaf == 10 and max_depth == 4'}


@functools.lru_cache(maxsize=None)
def split_for(k):
    X_rest, X_new, y_rest, y_new = train_test_split(
        heart[features], heart['disease'], test_size=0.25, random_state=k
    )
    X_train, X_test, y_train, y_test = train_test_split(
        X_rest, y_rest, test_size=1/3, random_state=k
    )
    return X_train, X_test, X_new, y_train, y_test, y_new


@functools.lru_cache(maxsize=None)
def scored(k):
    """The peek cell's 40 trees on split k: their table and their correct counts."""
    X_train, X_test, X_new, y_train, y_test, y_new = split_for(k)
    results, counts = [], []
    for depth in range(1, 11):
        for leaf in [1, 5, 10, 20]:
            tree = DecisionTreeClassifier(max_depth=depth, min_samples_leaf=leaf, random_state=42)
            tree.fit(X_train, y_train)
            results.append({'max_depth': depth, 'min_samples_leaf': leaf,
                            'test': tree.score(X_test, y_test), 'new': tree.score(X_new, y_new)})
            c = (int((tree.predict(X_test) == y_test).sum()), int((tree.predict(X_new) == y_new).sum()))
            # The stored counts give back scikit-learn's accuracy exactly.
            assert c[0] / len(y_test) == results[-1]['test'] and c[1] / len(y_new) == results[-1]['new'], (k, depth, leaf)
            counts.append(c)
    return pd.DataFrame(results), counts


def results_for(k):
    return scored(k)[0].copy()


def winner(k, query=None):
    results = results_for(k)
    candidates = results if query is None else results.query(query)
    return candidates.loc[candidates['test'].idxmax()]


def winner_gap(k, query=None):
    best = winner(k, query)
    return best['test'] - best['new']


def record(case):
    X_train, X_test, X_new = split_for(42)[:3]
    out = {"n_train": len(X_train), "n_test": len(X_test), "n_new": len(X_new),
           "full": {str(k): [list(c) for c in scored(k)[1]] for k in case["full"]},
           "winners": {}, "means": {}, "above": {}}
    for n, query in QUERIES.items():
        winners = []
        for k in range(case["resplits"]):
            counts = scored(k)[1]
            i = winner(k, query).name
            winners.append([int(i)] + list(counts[i]))
            # The two counts give back best['test'] - best['new'] exactly.
            assert counts[i][0] / len(X_test) - counts[i][1] / len(X_new) == winner_gap(k, query)
        out["winners"][str(n)] = winners
        floats = np.array([winner_gap(k, query) for k in range(case["resplits"])])
        sizes = list(range(1, 21)) + [case["resplits"]]
        out["means"][str(n)] = {str(m): float(np.mean(floats[:m])) for m in sizes}
        out["above"][str(n)] = {str(m): float(np.mean(floats[:m] > 0)) for m in sizes}
    return out


def run(code, env):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec("\n".join(code), env)
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
out = []
for case in cases:
    if case["kind"] == "record":
        out.append(record(case))
    elif case["kind"] == "split":
        env = {'pd': pd, 'results': results_for(case["k"])}
        printed = run(case["code"], env)
        best = env['best']
        assert best.name == winner(case["k"], QUERIES[case["n"]]).name, case
        out.append({"printed": printed, "best": int(best.name)})
    elif case["kind"] == "pile":
        env = {'pd': pd, 'winner_gap': winner_gap}
        out.append({"printed": run(case["code"], env)})
    else:
        raise ValueError(case["kind"])
json.dump(out, sys.stdout, indent=1)
