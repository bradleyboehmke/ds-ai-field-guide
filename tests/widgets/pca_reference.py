"""Run the PCA explorer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/pca_reference.py tests/widgets/pca-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves pca-explorer.expected.json.

Used by pca-explorer.test.js. Each case has a "kind":

- "direction": PCA() on the scaled living_area and rooms of a set of homes: the
  explained variance ratios, the first component, and what the lesson's two print
  lines show.
- "keep": PCA() on the lesson's ten scaled Ames size columns: the explained variance
  ratios, and what print(pca.explained_variance_ratio_[:n].sum().round(3)) shows
  for each n.
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

results = []
for case in json.load(open(sys.argv[1])):
    buf = io.StringIO()
    if case["kind"] == "direction":
        homes = pd.DataFrame({"living_area": case["area"], "rooms": case["rooms"]})
        X = StandardScaler().fit_transform(homes[["living_area", "rooms"]])
        pca = PCA().fit(X)
        with contextlib.redirect_stdout(buf):
            print(pca.explained_variance_ratio_.round(3))
            print(pca.components_[0].round(3))
        results.append({"ratios": pca.explained_variance_ratio_.tolist(), "pc1": pca.components_[0].tolist(),
                        "printed": buf.getvalue().splitlines()})
    elif case["kind"] == "keep":
        ames = pd.read_csv(case["file"])
        pca = PCA().fit(StandardScaler().fit_transform(ames[case["columns"]]))
        with contextlib.redirect_stdout(buf):
            for n in range(1, len(case["columns"]) + 1):
                print(pca.explained_variance_ratio_[:n].sum().round(3))
        results.append({"ratios": pca.explained_variance_ratio_.tolist(), "printed": buf.getvalue().splitlines()})
    else:
        raise ValueError(case["kind"])
json.dump(results, sys.stdout, indent=1)
