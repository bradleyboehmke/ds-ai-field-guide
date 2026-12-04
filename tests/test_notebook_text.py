"""Check the lecture notebooks, labs and project checkpoints follow STYLE_GUIDE.md's text rules.

Run: make test-slides
"""

import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
NOTEBOOKS = sorted(p for top in ("paths", "courses")
                   for folder in ("lectures", "labs", "checkpoints")
                   for p in (ROOT / top).glob(f"*/{folder}/*.ipynb"))


def test_notebooks_found():
    assert ROOT / "paths/wrangling/lectures/visualization-and-eda.ipynb" in NOTEBOOKS
    assert ROOT / "courses/bana-7025/checkpoints/checkpoint-1-question.ipynb" in NOTEBOOKS
    assert ROOT / "courses/bana-4080/checkpoints/final-1-frame.ipynb" in NOTEBOOKS


@pytest.mark.parametrize("notebook", NOTEBOOKS, ids=[str(p.relative_to(ROOT)) for p in NOTEBOOKS])
def test_notebook_source_has_no_em_dash(notebook):
    # Sources only: outputs are whatever the code printed.
    cells = json.loads(notebook.read_text(encoding="utf-8"))["cells"]
    found = [(i, line.strip()) for i, cell in enumerate(cells)
             for line in "".join(cell["source"]).splitlines() if "—" in line]
    assert found == [], f"em dashes in cells: {found}"
