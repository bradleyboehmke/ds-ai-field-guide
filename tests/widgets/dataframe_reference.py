"""Print what real pandas shows for every click in the DataFrame explorer.

Usage: python tests/widgets/dataframe_reference.py tests/widgets/dataframe-explorer.cases.json

Builds the cases file's DataFrame with its dtypes. For the default index, after
set_index(<index_col>), and after reset_index(), records the repr and shape of
each column and each row (by position, via .loc on its label). Then, on the
default index, records what print() shows for each method on each int64 column.
Writes JSON to stdout; `make widget-fixtures` saves it as
tests/widgets/dataframe-explorer.expected.json.
"""
import io
import json
import sys

import pandas as pd

cases = json.load(open(sys.argv[1]))
csv, index_col = cases["csv"], cases["index_col"]
header = csv.split("\n", 1)[0].split(",")
types = {c: (str if t == "object" else t) for c, t in zip(header, cases["dtypes"])}
df = pd.read_csv(io.StringIO(csv), dtype=types)
out = {**cases, "states": [], "method_results": {}}
for frame in (df, df.set_index(index_col), df.set_index(index_col).reset_index()):
    out["states"].append({
        "columns": {c: {"repr": repr(frame[c]), "shape": str(frame[c].shape)} for c in frame.columns},
        "rows": [{"label": str(l), "repr": repr(frame.loc[l]), "shape": str(frame.loc[l].shape)}
                 for l in frame.index],
    })
for c in df.columns:
    if str(df[c].dtype) == "int64":
        out["method_results"][c] = {m: str(getattr(df[c], m)()) for m in cases["methods"]}
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
