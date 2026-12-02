"""Run every chain in the chain stepper through real pandas, one step at a time.

Usage: python tests/widgets/chain_reference.py tests/widgets/chain-stepper.cases.json
`make widget-fixtures` runs it from the repo root and saves chain-stepper.expected.json.

Builds the cases file's DataFrame (eight Ames homes) with its dtypes. For each
chain, each step's code line is built from the step, run with eval() as a method
call on the table so far, and recorded with the table it hands on: its index,
columns, and cells as the widget shows them (NaN as "NaN", floats and booleans
as Python prints them), the shape `.pipe(peek)` would print, and what the step
changed, worked out by comparing the two tables: rows and columns removed,
columns added, and columns renamed. A step that compares with a column's
median also records that median, as Python prints it.
"""
import io
import json
import math
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))
csv, name = cases["csv"], cases["name"]
header = csv.split("\n", 1)[0].split(",")
types = {c: (str if t == "object" else t) for c, t in zip(header, cases["dtypes"])}
start = pd.read_csv(io.StringIO(csv), dtype=types)


def lit(v):
    return repr(v)


def code(step):
    op = step["op"]
    if op == "drop":
        return f".drop(columns={step['columns']!r})"
    if op == "dropna":
        return f".dropna(subset={step['subset']!r})"
    if op == "rename":
        return f".rename(columns={step['columns']!r})"
    if op == "loc":
        return f".loc[lambda d: d[{step['column']!r}] {step['cmp']} {lit(step['value'])}]"
    if op == "assign_above":
        c, s = step["column"], step["stat"]
        return f".assign({step['name']}=lambda d: d[{c!r}] > d[{c!r}].{s}())"
    raise ValueError(op)


def cell(v):
    if isinstance(v, float) and math.isnan(v):
        return "NaN"
    return str(v.item() if hasattr(v, "item") else v)


def table(df):
    return {"index": [int(i) for i in df.index], "columns": list(df.columns),
            "cells": [[cell(v) for v in row] for row in df.itertuples(index=False)],
            "shape": str(df.shape)}


out = {**cases, "results": {}}
for key, variants in cases["chains"].items():
    out["results"][key] = []
    for chain in variants:
        df = start
        steps = [{"code": name, **table(df)}]
        for step in chain["steps"]:
            line = code(step)
            new = eval("df" + line)
            renamed = {}
            if len(df.columns) == len(new.columns):
                renamed = {o: n for o, n in zip(df.columns, new.columns) if o != n}
            new_names = set(renamed.values())
            rec = {"code": line, **table(new),
                   "rows_removed": [int(i) for i in df.index if i not in new.index],
                   "cols_removed": [c for c in df.columns if c not in new.columns and c not in renamed],
                   "cols_added": [c for c in new.columns if c not in df.columns and c not in new_names],
                   "renamed": renamed}
            if step["op"] == "assign_above":
                rec["stat"] = str(getattr(df[step["column"]], step["stat"])())
            steps.append(rec)
            df = new
        out["results"][key].append({"label": chain["label"], "steps": steps})
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
