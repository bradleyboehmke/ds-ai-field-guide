"""Run the k-means explorer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/kmeans_reference.py tests/widgets/kmeans-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves kmeans-explorer.expected.json.

Used by kmeans-explorer.test.js. Every case uses the nine households in the cases file.
Each case has a "kind":

- "best": KMeans(n_clusters=k, n_init=10, random_state=42) on the raw or scaled columns:
  the groups of households, and what print(round(inertia_, 2)) and
  print(round(silhouette_score(X, labels_), 2)) show.
- "start": KMeans(n_clusters=3, init=<the start households>, n_init=1) on the scaled
  columns: labels_, cluster_centers_, and the printed labels and inertia.
"""
import contextlib
import io
import json
import sys

import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

spec = json.load(open(sys.argv[1]))
shoppers = pd.DataFrame(spec["households"])
cols = shoppers[["visits", "avg_basket"]]
scaled = StandardScaler().fit_transform(cols)


def groups(labels):
    by = {}
    for name, label in zip(shoppers["household"], labels):
        by.setdefault(int(label), []).append(name)
    return sorted("".join(g) for g in by.values())


results = []
for case in spec["cases"]:
    buf = io.StringIO()
    if case["kind"] == "best":
        X = scaled if case["scaled"] else cols
        kmeans = KMeans(n_clusters=case["k"], n_init=10, random_state=42).fit(X)
        with contextlib.redirect_stdout(buf):
            print(round(kmeans.inertia_, 2))
            print(round(silhouette_score(X, kmeans.labels_), 2))
        results.append({"groups": groups(kmeans.labels_), "inertia": kmeans.inertia_,
                        "printed": buf.getvalue().splitlines()})
    elif case["kind"] == "start":
        kmeans = KMeans(n_clusters=3, init=scaled[case["start"]], n_init=1).fit(scaled)
        with contextlib.redirect_stdout(buf):
            print(kmeans.labels_)
            print(round(kmeans.inertia_, 2))
        results.append({"labels": kmeans.labels_.tolist(), "centers": kmeans.cluster_centers_.tolist(),
                        "printed": buf.getvalue().splitlines()})
    else:
        raise ValueError(case["kind"])
json.dump(results, sys.stdout, indent=1)
