"""Run the bin explorer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/bin_reference.py tests/widgets/bin-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root) and saves
bin-explorer.expected.json. Used by bin-explorer.test.js, and
scripts/build_widget_data.py writes the widget's data line from it.

Every case runs on the Gradient Boosting lesson's training rows: data/california_housing.csv
split with test_size=0.2 and random_state=42. Each case has a "kind":

- "column": one column's values in X_train, summarized for drawing. Its number of
  different values, its range, and a histogram: one bar per value when there are at most
  60 of them, otherwise 100 bars of equal width.
- "bins": the cut points HistGradientBoostingRegressor uses for one column at one
  max_bins, found with the lines the widget shows, run as shown. The reference checks
  they're the cut points scikit-learn's own binner finds for the column, then records
  them, how many training rows land in each bin, and what the lines print.
"""
import contextlib
import io
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble._hist_gradient_boosting.binning import _BinMapper
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parent.parent.parent
cal = pd.read_csv(ROOT / 'data' / 'california_housing.csv')
cal['MedHouseVal'] = cal['MedHouseVal'] * 100_000
features = ['MedInc', 'HouseAge', 'AveRooms', 'AveBedrms', 'Population', 'AveOccup', 'Latitude', 'Longitude']
X_train, X_test, y_train, y_test = train_test_split(
    cal[features], cal['MedHouseVal'], test_size=0.2, random_state=42
)

cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    col = X_train[case["column"]].to_numpy(dtype=float)
    if case["kind"] == "column":
        values = np.unique(col)
        if len(values) <= 60:
            counts = [int((col == v).sum()) for v in values]
            results.append({"distinct": len(values), "min": float(col.min()), "max": float(col.max()),
                            "bars": values.tolist(), "counts": counts})
        else:
            counts, edges = np.histogram(col, bins=100)
            results.append({"distinct": len(values), "min": float(col.min()), "max": float(col.max()),
                            "edges": edges.tolist(), "counts": counts.tolist()})
    elif case["kind"] == "bins":
        env = {'np': np, 'X_train': X_train}
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec("\n".join(case["code"]), env)
        edges = env['edges']
        # The same cut points scikit-learn's binner finds (max_bins bins for values,
        # plus one it keeps for missing values).
        mapper = _BinMapper(n_bins=case["max_bins"] + 1).fit(col.reshape(-1, 1))
        assert np.array_equal(edges, mapper.bin_thresholds_[0]), case
        # A value goes in bin i when edges[i - 1] < value <= edges[i].
        rows = np.bincount(np.searchsorted(edges, col, side='left'), minlength=len(edges) + 1)
        assert np.array_equal(rows, np.bincount(mapper.transform(col.reshape(-1, 1))[:, 0], minlength=len(edges) + 1))
        results.append({"edges": edges.tolist(), "rows": rows.tolist(), "printed": buf.getvalue().splitlines()})
    else:
        raise ValueError(case["kind"])
json.dump(results, sys.stdout, indent=1)
