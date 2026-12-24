"""Write a widget's data line from its recorded fixtures.

Usage (from the repo root, after `make widget-fixtures`):
    python3 scripts/build_widget_data.py plot-explorer
    python3 scripts/build_widget_data.py figure-explorer
    python3 scripts/build_widget_data.py segment-explorer
    python3 scripts/build_widget_data.py call-binder
    python3 scripts/build_widget_data.py rolling-explorer
    python3 scripts/build_widget_data.py correlation-explainer
    python3 scripts/build_widget_data.py resampling-explainer
    python3 scripts/build_widget_data.py date-explainer
    python3 scripts/build_widget_data.py boundary-explainer
    python3 scripts/build_widget_data.py venn-explainer
    python3 scripts/build_widget_data.py boost-explainer
    python3 scripts/build_widget_data.py bin-explorer
    python3 scripts/build_widget_data.py ice-explainer
    python3 scripts/build_widget_data.py shap-explainer
    python3 scripts/build_widget_data.py squares-explainer
    python3 scripts/build_widget_data.py threshold-explorer
    python3 scripts/build_widget_data.py default-curve
    python3 scripts/build_widget_data.py tree-explorer
    python3 scripts/build_widget_data.py selection-explainer
    python3 scripts/build_widget_data.py distance-explainer
    python3 scripts/build_widget_data.py descent-explainer
    python3 scripts/build_widget_data.py sampler-explainer
    python3 scripts/build_widget_data.py tier-cost
    python3 scripts/build_widget_data.py thinking-cost
    python3 scripts/build_widget_data.py guess-cost

Some widgets and Explainers draw the lesson's real data, summarized. Each holds that data on
one line that starts `const DATA =`. This replaces the line with values real
pandas, seaborn, Matplotlib or scikit-learn recorded in tests/widgets/<widget>.expected.json,
so the widget and its tests can't drift apart. A widget whose fixture has another name
reads it from FIXTURES (the threshold explorer and the default curve share
classification.expected.json). Standard library only.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def plot_explorer(x):
    return {
        "histValues": x["hist_values"], "histCounts": x["hist_counts"],
        "departments": x["departments"], "departmentCounts": x["department_counts"],
        "departmentBlank": x["department_blank"],
        "dailyStart": x["daily_start"], "dailyCents": x["daily_cents"],
    }


def figure_explorer(x):
    ci = {r["estimator"]: r["whiskers"] for r in x["estimator"]["results"] if isinstance(r["errorbar"], list)}
    return {
        "groups": x["estimator"]["groups"], "households": x["households"], "ci": ci,
        "months": x["months"], "monthly": x["monthly"], "ticks": x["anatomy"]["ticks"],
    }


def segment_explorer(x):
    p = x["profiles"]
    return {"spend": p["spend"], "trips": p["trips"], "labels": p["labels"]}


def call_binder(x):
    return {"names": x["names"]}


def rolling_explorer(x):
    return {"dailyStart": x["daily_start"], "dailyCents": x["daily_cents"]}


def correlation_explainer(x):
    return {"shapes": x["shapes"], "ames": x["ames"]}


def mask(positions, n):
    """Positions out of n as a hex bitmask, four households a digit, the first
    household in the lowest bit of the first digit."""
    bits = [0] * n
    for i in positions:
        bits[i] = 1
    return "".join("%x" % sum(bits[j + b] << b for b in range(4) if j + b < n) for j in range(0, n, 4))


def resampling_explainer(x):
    b, s = x["bootstrap"], x["subset"]
    keep = ["household_id", "spend", "picks", "means", "bar", "seaborn"]
    h, n = s["households"], len(s["households"]["spend"])
    bal, fun = x["balance"], x["funnel"]
    return {
        "bootstrap": {
            "groups": b["groups"], "tables": b["tables"], "seed": b["seed"], "nBoot": b["n_boot"], "nPicks": b["n_picks"],
            "data": {g: {k: b["data"][g][k] for k in keep} for g in b["groups"]},
        },
        "balance": {
            "neighborhood": bal["data"]["neighborhood"], "price": bal["data"]["price"],
            "presets": {k: v["prices"] for k, v in bal["preset_states"].items()},
        },
        "funnel": {
            "sizes": fun["sizes"], "nGroups": fun["n_groups"], "total": fun["data"]["total"],
            "market": fun["data"]["market"], "medians": fun["data"]["medians"],
            "neighborhoods": fun["data"]["neighborhoods"],
            "highlight": fun["neighborhoods"],
        },
        "subset": {
            "n": s["n"], "types": s["types"], "spend": h["spend"],
            "type": "".join(str(t) for t in h["type"]),
            "has": mask([i for i, v in enumerate(h["has"]) if v], n),
            "draws": [mask(d["positions"], n) for d in s["draws"]],
        },
    }


def date_explainer(x):
    return {
        "start": x["start"], "days": x["days"], "zoomMinutes": x["zoom_minutes"],
        "filters": x["filters"], "before": x["before"], "hourly": x["hourly"], "zoom": x["zoom"],
    }


def boundary_explainer(x):
    d = x["data"]
    return {"months": d["months"], "transactions": d["transactions"], "pct": d["pct"],
            "rounded": d["rounded"], "presets": x["presets"]}


def venn_explainer(x):
    return {"week9": x["week_9"], "onFile": x["on_file"], "mover": x["mover"],
            "households": x["data"]["households"], "counts": x["data"]["counts"]}


# Widgets whose fixture isn't named after the widget.
FIXTURES = {"threshold-explorer": "classification", "default-curve": "classification"}


def by_kind(name, x):
    """Group a fixture recorded as a list, one result per case, by each case's kind:
    {kind: [(case, result), ...]}. "code" cases are only tested, not drawn."""
    cases = json.loads((ROOT / f"tests/widgets/{name}.cases.json").read_text())
    out = {}
    for case, result in zip(cases, x):
        out.setdefault(case["kind"], []).append((case, result))
    return out


def boost_explainer(x):
    k = by_kind("boost-explainer", x)
    return {
        "sample": k["sample"][0][1],
        "loops": {str(c["rate"]): {"trees": r["trees"], "rmse": r["rmse"]} for c, r in k["loop"]},
        "curves": k["curves"][0][1],
    }


def bin_explorer(x):
    k = by_kind("bin-explorer", x)
    return {
        "columns": {c["column"]: r for c, r in k["column"]},
        "bins": {c["column"] + ":" + str(c["max_bins"]): r for c, r in k["bins"]},
    }


def ice_explainer(x):
    k = by_kind("ice-explainer", x)
    lines = {}
    for c, r in k["lines"]:
        lines.setdefault(c["feature"], {})[c["homes"]] = {
            "actual": r["actual"], "preds": [[round(v, 2) for v in p] for p in r["preds"]]}
    grids = {c["feature"]: c["grid"] for c, _ in k["lines"]}
    return {"grids": grids, "lines": lines}


def shap_explainer(x):
    k = by_kind("shap-explainer", x["cases"])
    return {"features": x["features"], "cols": x["cols"],
            "orders": {str(c["row"]): r for c, r in k["orders"]},
            "waterfall": {str(c["label"]): r for c, r in k["waterfall"]}}


def squares_explainer(x):
    k = by_kind("squares-explainer", x)
    presets = {c["key"]: {"x": r["x"], "y": r["y"], "intercept": r["intercept"], "slope": r["slope"]}
               for c, r in k["preset"]}
    r2 = {c["key"]: {"y": r["y"], "line_pile": r["line_pile"], "average_pile": r["average_pile"], "r2": r["r2"]}
          for c, r in k["r2"]}
    lesson = k["r2"][0][1]
    return {"fit": {"base": {"x": presets["lesson"]["x"], "y": presets["lesson"]["y"]}, "presets": presets},
            "r2": {"x": lesson["x"], "line": {"intercept": lesson["intercept"], "slope": lesson["slope"]},
                   "presets": r2}}


def descent_explainer(x):
    (_, d), = by_kind("descent-explainer", x)["data"]
    return {"x": d["x"], "y": d["y"], "raw": d["raw"], "standardized": d["standardized"]}


def threshold_explorer(x):
    k = by_kind("classification", x)
    return {"roc": {c["preset"]: {"chance": r["chance"], "auc": r["auc"], "fpr": r["fpr"], "tpr": r["tpr"],
                                  "recall": r["recall"]}
                    for c, r in k["roc"]}}


def default_curve(x):
    (_, g), = by_kind("classification", x)["groups"]
    return {"groups": {"printed": g["printed"], "edges": g["edges"],
                       **{name: {k: v for k, v in grp.items() if k != "mean_balance"} | {"mean": round(grp["mean_balance"], 3)}
                          for name, grp in g["groups"].items()}}}


def tree_explorer(x):
    k = by_kind("tree-explorer", x)
    (fc, f), = k["forest"]
    return {"split": {c["preset"]: {"threshold": c["threshold"], "price": r["prices"], "printed": r["printed"],
                                    "best": r["stump"]}
                      for c, r in k["split"] if "preset" in c},
            # Each sample's ten row labels as a string of digits, in draw order.
            "forest": {"nPicks": fc["n_picks"], "draws": ["".join(str(i) for i in d) for d in f["draws"]],
                       "sklearn": f["sklearn"]},
            # The split-luck draws for each noise column and node size: the bars as one
            # character per cut point, the best cut's position and threshold, and the
            # stump's R² on the node and on the test homes.
            "luck": {"draws": k["luck"][0][0]["n_draws"], "nTest": k["luck"][0][1]["draws"][0]["n_test"],
                     "sets": {f'{c["column"]} {c["n"]}': {"bars": [d["bars"] for d in r["draws"]],
                                                          "best": [d["best"] for d in r["draws"]],
                                                          "cut": [d["threshold"] for d in r["draws"]],
                                                          "train": [d["train"] for d in r["draws"]],
                                                          "test": [d["test"] for d in r["draws"]]}
                              for c, r in k["luck"]}}}


def selection_explainer(x):
    k = by_kind("selection-explainer", x)
    (_, r), = k["record"]
    # Each recorded split's 40 trees as test, new pairs of correct counts, flattened;
    # for every split, each candidate count's winner the same way.
    return {"resplit": {"nTest": r["n_test"], "nNew": r["n_new"],
                        "full": {key: [c for pair in trees for c in pair] for key, trees in r["full"].items()},
                        "winners": {n: [c for w in ws for c in w[1:]] for n, ws in r["winners"].items()}}}


def distance_explainer(x):
    k = by_kind("distance-explainer", x)
    sets = {"homes": {"labels": [1, 3, 4], "columns": ["living_area", "lot_frontage"]},
            "ames": {"labels": [381, 438, 1413], "columns": ["Gr Liv Area", "Lot Area"]}}
    for c, r in k["preset"]:
        s = sets[c["set"]]
        # Both units of a set start from the same homes and the same fitted scaler.
        assert s.setdefault("values", r["values"]) == r["values"]
        assert s.setdefault("mean", r["mean"]) == r["mean"] and s.setdefault("scale", r["scale"]) == r["scale"]
        if "n_train" in r:
            s["nTrain"] = r["n_train"]
        s.setdefault("presets", {})[c["units"]] = {"key": c["key"], "distances": r["distances"], "printed": r["printed"]}
    return {"scaling": sets}


def sampler_explainer(x):
    # Per prompt: the top tokens' logits, the mass of the rest at each temperature above 0,
    # and, for each temperature and top-p, [tokens kept, their probability before the
    # rescale, the token each seed draws as an index into pieces].
    ts, ps = x["temperatures"], x["top_ps"]
    prompts = {}
    for name, r in x["prompts"].items():
        prompts[name] = {
            "prompt": r["prompt"], "pieces": r["pieces"], "gloss": r["gloss"], "logits": r["logits"],
            "rest": [round(r["rest"][str(t)], 9) for t in ts if t > 0],
            "nucleus": [[[c["kept"], round(c["mass"], 9), c["draws"]]
                         for c in (r["nucleus"][f"{t}|{p}"] for p in ps)] for t in ts],
        }
    return {"vocab": x["vocab_size"], "torch": x["torch"], "transformers": x["transformers"],
            "temperatures": ts, "topPs": ps, "prompts": prompts}


def tier_cost(x):
    # The Model tiers lesson's PRICES and its recorded RUN, as the reference read them.
    return {"prices": x["prices"], "run": x["run"]}


def thinking_cost(x):
    # The Reasoning models lesson's PRICES and its two recorded RUNS, as the reference read them.
    return {"prices": x["prices"], "runs": x["runs"]}


def guess_cost(x):
    # The Hallucination lesson's four main runs: right and wrong out of 30, as the reference counted them.
    return {"runs": x["runs"]}


WIDGETS = {"plot-explorer": plot_explorer, "figure-explorer": figure_explorer,
           "segment-explorer": segment_explorer, "call-binder": call_binder,
           "rolling-explorer": rolling_explorer, "correlation-explainer": correlation_explainer,
           "resampling-explainer": resampling_explainer, "date-explainer": date_explainer,
           "boundary-explainer": boundary_explainer, "venn-explainer": venn_explainer,
           "boost-explainer": boost_explainer, "bin-explorer": bin_explorer,
           "ice-explainer": ice_explainer, "shap-explainer": shap_explainer,
           "squares-explainer": squares_explainer, "threshold-explorer": threshold_explorer,
           "default-curve": default_curve, "tree-explorer": tree_explorer,
           "selection-explainer": selection_explainer, "distance-explainer": distance_explainer,
           "descent-explainer": descent_explainer, "sampler-explainer": sampler_explainer,
           "tier-cost": tier_cost, "thinking-cost": thinking_cost,
           "guess-cost": guess_cost}


def main(name):
    fixture = FIXTURES.get(name, name)
    x = json.loads((ROOT / f"tests/widgets/{fixture}.expected.json").read_text())
    widget = next(ROOT.glob(f"paths/*/widgets/{name}.js"))
    line = "  const DATA = " + json.dumps(WIDGETS[name](x), separators=(",", ":")) + ";"
    lines = widget.read_text().split("\n")
    i = next(n for n, l in enumerate(lines) if l.startswith("  const DATA ="))
    lines[i] = line
    widget.write_text("\n".join(lines))
    print(f"wrote {len(line):,} characters of data to {widget.relative_to(ROOT)}")


if __name__ == "__main__":
    main(sys.argv[1])
