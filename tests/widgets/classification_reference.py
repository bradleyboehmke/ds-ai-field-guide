"""Run the stage 3 classification widgets' test cases in real Python and print the results.

Usage: python tests/widgets/classification_reference.py tests/widgets/classification.cases.json
`make widget-fixtures` runs it (in the ml environment, from the project root, since it reads
data/Default.csv) and saves classification.expected.json.

Used by default-curve.test.js and threshold-explorer.test.js. Each case has a "kind":

- "fit": the intercept and coefficients of the Logistic Regression lesson's balance_model
  ("balance") or both_model ("both"), fit to the training rows of data/Default.csv.
- "curve": the default curve's odds-mode code for one customer, run as shown against
  that model, and what it prints.
- "groups": the default curve's student mode, "As groups" view: its groupby line run as
  shown against all of default_data and what it prints, and for each group ("No", "Yes")
  its size and, per bin of balance (pd.cut with right=False, bin_width wide, from 0 to
  max_balance), how many customers fall in it and how many of them defaulted.
- "same": the student mode's "At the same balance" view at one balance: its code run as
  shown against both_model, what it prints, and the two chances at full precision
  (non-student first).
- "threshold": the threshold explorer's code for one threshold, run as shown against the
  Evaluating Classification Models lesson's twenty `scores` customers, and what it prints.
- "roc": the threshold explorer's roc mode, one preset: its code run as shown against a
  fresh copy of `scores`, what it prints, the chances it builds (`chance`, or the lesson's
  column), and for those chances roc_auc_score, roc_curve's false alarm rates and recalls
  (drop_intermediate=False, one point per distinct chance), and recall_score and the
  customers flagged at the 0.5 cutoff.
- "roc-edit": the same for a state a reader makes by dragging chances, as the widget
  writes its code.
"""
import contextlib
import io
import json
import sys
import warnings

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, precision_score, recall_score,
                             roc_auc_score, roc_curve)
from sklearn.model_selection import train_test_split

default_data = pd.read_csv("data/Default.csv")
default_data["defaulted"] = (default_data["default"] == "Yes").astype(int)
default_data["student_yes"] = (default_data["student"] == "Yes").astype(int)
train, test = train_test_split(default_data, test_size=0.2, random_state=42)
models = {
    "balance": LogisticRegression().fit(train[["balance"]], train["defaulted"]),
    "both": LogisticRegression().fit(train[["balance", "student_yes"]], train["defaulted"]),
}

scores = pd.DataFrame({
    "defaulted": [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "chance": [0.91, 0.74, 0.62, 0.55, 0.41, 0.33, 0.27, 0.21, 0.18, 0.15,
               0.12, 0.10, 0.08, 0.07, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01],
})


def run(code, names):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf), warnings.catch_warnings():
        warnings.simplefilter("ignore")
        exec("\n".join(code), names)
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
results = []
for case in cases:
    kind = case["kind"]
    if kind == "fit":
        model = models[case["model"]]
        results.append({"intercept": model.intercept_[0], "coef": list(model.coef_[0])})
    elif kind == "curve":
        names = {"pd": pd, "balance_model": models["balance"], "both_model": models["both"]}
        results.append({"printed": run(case["code"], names)})
    elif kind == "groups":
        out = run(case["code"], {"default_data": default_data})
        edges = list(range(0, case["max_balance"] + 1, case["bin_width"]))
        bins = pd.cut(default_data["balance"], bins=edges, right=False)
        groups = {}
        for name, rows in default_data.groupby("student"):
            per_bin = rows.groupby(bins[rows.index], observed=False)["defaulted"].agg(["size", "sum"])
            groups[name] = {"size": int(len(rows)), "defaulted": int(rows["defaulted"].sum()),
                            "mean_balance": float(rows["balance"].mean()),
                            "counts": [int(v) for v in per_bin["size"]],
                            "defaults": [int(v) for v in per_bin["sum"]]}
        results.append({"printed": out, "edges": edges, "groups": groups})
    elif kind == "same":
        names = {"pd": pd, "both_model": models["both"]}
        out = run(case["code"], names)
        chances = models["both"].predict_proba(names["same_balance"])[:, 1]
        results.append({"printed": out, "chances": [float(v) for v in chances]})
    elif kind == "threshold":
        names = {"pd": pd, "scores": scores, "confusion_matrix": confusion_matrix,
                 "precision_score": precision_score, "recall_score": recall_score,
                 "accuracy_score": accuracy_score}
        results.append({"printed": run(case["code"], names)})
    elif kind in ("roc", "roc-edit"):
        names = {"pd": pd, "scores": scores.copy(), "roc_auc_score": roc_auc_score}
        out = run(case["code"], names)
        chance = names.get("chance", names["scores"]["chance"])
        fpr, tpr, _ = roc_curve(scores["defaulted"], chance, drop_intermediate=False)
        flagged = (chance >= 0.5).astype(int)
        results.append({
            "printed": out, "chance": [float(v) for v in chance],
            "auc": float(roc_auc_score(scores["defaulted"], chance)),
            "fpr": [float(v) for v in fpr], "tpr": [float(v) for v in tpr],
            "recall": float(recall_score(scores["defaulted"], flagged)),
            "flagged": int(flagged.sum()),
        })
    else:
        raise ValueError(kind)
json.dump(results, sys.stdout, indent=1)
print()
