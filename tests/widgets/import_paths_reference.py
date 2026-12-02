"""Run the import explorer's path cases in real Python and pandas.

Usage: python tests/widgets/import_paths_reference.py tests/widgets/import-paths.cases.json
`make widget-fixtures` runs it from the repo root and saves import-paths.expected.json.

Builds the explorer's folders in a temporary directory: /Users/you/project with
notebooks/analysis.ipynb and data/planes.csv, and Colab's /content with an
uploaded planes.csv (both copies of data/planes.csv). For each working directory
and path it records os.path.isabs(), the path joined onto the working directory
with os.path.normpath(os.path.join()), and what pd.read_csv() gives: the shape,
or the error as "Type: message" with the temporary directory taken back out.
"""
import json
import os
import shutil
import sys
import tempfile

import pandas as pd

cases = json.load(open(sys.argv[1]))
source = os.path.abspath("data/planes.csv")
root = tempfile.mkdtemp()
for folder in ["Users/you/project/notebooks", "Users/you/project/data", "content"]:
    os.makedirs(os.path.join(root, folder))
open(os.path.join(root, "Users/you/project/notebooks/analysis.ipynb"), "w").write("{}")
shutil.copy(source, os.path.join(root, "Users/you/project/data/planes.csv"))
shutil.copy(source, os.path.join(root, "content/planes.csv"))

results = []
for cwd in cases["cwds"]:
    os.chdir(root + cwd)
    for path in cases["paths"]:
        given = root + path if path.startswith("/") else path
        try:
            read = {"shape": list(pd.read_csv(given).shape)}
        except Exception as e:  # noqa: BLE001 - recording every error is the point
            read = {"error": f"{type(e).__name__}: {e}".replace(root, "")}
        results.append({"cwd": cwd, "path": path, "isabs": os.path.isabs(path),
                        "joined": os.path.normpath(os.path.join(cwd, path)), **read})
shutil.rmtree(root)
print(json.dumps(results, indent=1))
