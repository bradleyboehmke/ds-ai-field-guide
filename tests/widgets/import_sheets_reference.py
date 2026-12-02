"""Run the import explorer's sheet_name cases on data/products.xlsx in real pandas.

Usage: python tests/widgets/import_sheets_reference.py tests/widgets/import-sheets.cases.json
`make widget-fixtures` runs it from the repo root and saves import-sheets.expected.json.

Records the workbook's sheet names, then for each sheet_name (null means leaving
it out) the shape pd.read_excel() gives, or the error as "Type: message".
"""
import json
import sys

import pandas as pd

path = "data/products.xlsx"
out = {"sheet_names": pd.ExcelFile(path).sheet_names, "results": []}
for name in json.load(open(sys.argv[1])):
    try:
        df = pd.read_excel(path) if name is None else pd.read_excel(path, sheet_name=name)
        out["results"].append({"sheet_name": name, "shape": list(df.shape)})
    except Exception as e:  # noqa: BLE001 - recording every error is the point
        out["results"].append({"sheet_name": name, "error": f"{type(e).__name__}: {e}"})
print(json.dumps(out, indent=1))
