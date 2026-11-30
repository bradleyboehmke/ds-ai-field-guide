"""Print what real pandas shows for every click in the DataFrame explorer.

Usage: python tests/widgets/dataframe_reference.py data/airlines.csv carrier

Loads the CSV, then for the default index and again after set_index(<column>),
records the repr and shape of each column and each row (by position, via .loc
on its label). Writes JSON to stdout; `make widget-fixtures` saves it as
tests/widgets/dataframe-explorer.expected.json.
"""
import json
import sys

import pandas as pd

path, index_col = sys.argv[1], sys.argv[2]
df = pd.read_csv(path, dtype=str)
out = {"csv": open(path).read(), "index_col": index_col, "states": []}
for frame in (df, df.set_index(index_col), df.set_index(index_col).reset_index()):
    out["states"].append({
        "columns": {c: {"repr": repr(frame[c]), "shape": str(frame[c].shape)} for c in frame.columns},
        "rows": [{"label": str(l), "repr": repr(frame.loc[l]), "shape": str(frame.loc[l].shape)}
                 for l in frame.index],
    })
json.dump(out, sys.stdout, indent=1)
sys.stdout.write("\n")
