"""Run the k-means explorer's test cases in real scikit-learn and print the results.

Usage: python tests/widgets/kmeans_reference.py tests/widgets/kmeans-explorer.cases.json
`make widget-fixtures` runs it (in the ml environment) and saves kmeans-explorer.expected.json.

Used by kmeans-explorer.test.js. Every case uses the nine households in the cases file.
Each case has a "kind":

- "best": KMeans(n_clusters=k, n_init=10, random_state=42) on the raw or scaled columns:
  the groups of households, and what print(round(inertia_, 2)) and
  print(round(silhouette_score(X, labels_), 2)) show.
- "start": KMeans(n_clusters=3, init=<the start households>, n_init=1) on the scaled
  columns: labels_, cluster_centers_, inertia_, and what print(kmeans.labels_) and
  print('Inertia:', round(kmeans.inertia_, 2)) show. Also every step
  the steps mode draws: each assign step's labels (pairwise_distances_argmin against the
  centroids so far), each update step's centroids (cluster_centers_ after max_iter=r
  rounds), and the inertia on screen at each step: the sum of each household's squared
  distance to its own centroid. The steps stop when an assign changes no label, and the
  last step's inertia is inertia_.
"""
import contextlib
import io
import json
import sys
import warnings

import pandas as pd
from sklearn.cluster import KMeans
from sklearn.exceptions import ConvergenceWarning
from sklearn.metrics import pairwise_distances_argmin, silhouette_score
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

# KMeans sums inertia_ in parallel chunks, so its last digit can change from run to run.
# One thread makes the fixture the same every time it's recorded.
threadpool_limits(1)

spec = json.load(open(sys.argv[1]))
shoppers = pd.DataFrame(spec["households"])
cols = shoppers[["visits", "avg_basket"]]
scaled = StandardScaler().fit_transform(cols)


def groups(labels):
    by = {}
    for name, label in zip(shoppers["household"], labels):
        by.setdefault(int(label), []).append(name)
    return sorted("".join(g) for g in by.values())


def steps(start):
    """Assign and update one step at a time, as KMeans(init=X[start], n_init=1) runs them."""
    centers = scaled[start]
    out = [{"phase": "start", "centers": centers.tolist(), "labels": None, "inertia": None}]
    labels = None
    for r in range(1, 100):
        nxt = pairwise_distances_argmin(scaled, centers)
        if labels is not None and (nxt == labels).all():
            break
        labels = nxt
        out.append({"phase": "assign", "centers": centers.tolist(), "labels": labels.tolist(),
                    "inertia": float(((scaled - centers[labels]) ** 2).sum())})
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", ConvergenceWarning)
            centers = KMeans(n_clusters=3, init=scaled[start], n_init=1, max_iter=r).fit(scaled).cluster_centers_
        out.append({"phase": "update", "centers": centers.tolist(), "labels": labels.tolist(),
                    "inertia": float(((scaled - centers[labels]) ** 2).sum())})
    return out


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
            print('Inertia:', round(kmeans.inertia_, 2))
        recorded = steps(case["start"])
        assert recorded[-1]["labels"] == kmeans.labels_.tolist()
        assert abs(recorded[-1]["inertia"] - kmeans.inertia_) < 1e-9
        results.append({"labels": kmeans.labels_.tolist(), "centers": kmeans.cluster_centers_.tolist(),
                        "inertia": kmeans.inertia_, "printed": buf.getvalue().splitlines(),
                        "steps": recorded})
    else:
        raise ValueError(case["kind"])
json.dump(results, sys.stdout, indent=1)
