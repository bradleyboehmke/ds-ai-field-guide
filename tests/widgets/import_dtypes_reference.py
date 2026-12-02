"""Run the import explorer's dtype cases in real pandas.

Usage: python tests/widgets/import_dtypes_reference.py tests/widgets/import-dtypes.cases.json
`make widget-fixtures` runs it from the repo root and saves import-dtypes.expected.json.

Each case is a small CSV and the columns to read as text. Reads it with
pd.read_csv(..., dtype={column: str}) and records repr(df.dtypes), the shape,
and each column's values as a notebook displays them (pandas' own formatter,
the one its HTML tables use), with the padding stripped.
"""
import io
import json
import sys

import pandas as pd
from pandas.io.formats.format import format_array

results = []
for case in json.load(open(sys.argv[1])):
    df = pd.read_csv(io.StringIO(case["csv"]), dtype={c: str for c in case["str"]})
    results.append({
        "dtypes": repr(df.dtypes),
        "shape": list(df.shape),
        "columns": {c: [v.strip() for v in format_array(df[c]._values, None)] for c in df.columns},
    })
print(json.dumps(results, indent=1))
