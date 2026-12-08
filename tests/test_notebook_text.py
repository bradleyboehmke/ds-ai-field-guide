"""Check the lecture notebooks, labs and project checkpoints follow STYLE_GUIDE.md's text rules.

Run: make test-slides
"""

import json
from pathlib import Path

import pytest

from wrangling_stages import HOMEWORK_MARKER, STAGES, STANDARD_LABS, STANDARD_PROJECT_LABS

ROOT = Path(__file__).resolve().parent.parent
NOTEBOOKS = sorted(p for top in ("paths", "courses")
                   for folder in ("lectures", "labs", "checkpoints")
                   for pattern in (f"*/{folder}/*.ipynb", f"*/*/{folder}/*.ipynb")
                   for p in (ROOT / top).glob(pattern))


def test_notebooks_found():
    assert ROOT / "paths/wrangling/lectures/visualization-and-eda.ipynb" in NOTEBOOKS
    assert ROOT / "courses/regork-project/checkpoints/checkpoint-1-ideas.ipynb" in NOTEBOOKS
    assert ROOT / "courses/regork-project/labs/proposal.ipynb" in NOTEBOOKS
    assert ROOT / "courses/regork-project/lectures/regork-project.ipynb" in NOTEBOOKS
    assert ROOT / "courses/bana-4080/churn-project/checkpoints/checkpoint-1-first-look.ipynb" in NOTEBOOKS


@pytest.mark.parametrize("notebook", NOTEBOOKS, ids=[str(p.relative_to(ROOT)) for p in NOTEBOOKS])
def test_notebook_source_has_no_em_dash(notebook):
    # Sources only: outputs are whatever the code printed.
    cells = json.loads(notebook.read_text(encoding="utf-8"))["cells"]
    found = [(i, line.strip()) for i, cell in enumerate(cells)
             for line in "".join(cell["source"]).splitlines() if "—" in line]
    assert found == [], f"em dashes in cells: {found}"


# The lab standard (STYLE_GUIDE.md § Labs): a lab's level-2 headings, in order. Each entry
# is the start of the heading's text. The Extension is optional.
LAB_SECTIONS = ["What this lab practices", "Setup", "Part A", "Q&A", "Part B", "Extension", "Wrap-up"]
OPTIONAL_LAB_SECTIONS = {"Extension"}
# STANDARD_LABS lists wrangling stages, so these are wrangling labs.
# Project labs (ADR 0005) live with the Regork project, and join where the standard fits.
STANDARD_LAB_PATHS = ([ROOT / f"paths/wrangling/labs/{STAGES[n]}.ipynb" for n in sorted(STANDARD_LABS)]
                      + [ROOT / f"courses/regork-project/labs/{slug}.ipynb"
                         for slug in sorted(STANDARD_PROJECT_LABS)])


def lab_lines(notebook):
    """Each line of the lab's text cells, in order, skipping fenced code blocks."""
    lines = []
    for cell in json.loads(notebook.read_text(encoding="utf-8"))["cells"]:
        if cell["cell_type"] != "markdown":
            continue
        in_fence = False
        for line in "".join(cell["source"]).splitlines():
            if line.lstrip().startswith("```"):
                in_fence = not in_fence
            elif not in_fence:
                lines.append(line)
    return lines


def lab_section(line):
    """The standard section a line opens, if it's a level-2 heading that opens one."""
    if line.startswith("## "):
        return next((s for s in LAB_SECTIONS if line[3:].strip().startswith(s)), None)
    return None


@pytest.mark.parametrize("notebook", STANDARD_LAB_PATHS, ids=[p.stem for p in STANDARD_LAB_PATHS])
def test_lab_has_the_standard_sections_in_order(notebook):
    found = [s for s in map(lab_section, lab_lines(notebook)) if s]
    expected = [s for s in LAB_SECTIONS if s in found or s not in OPTIONAL_LAB_SECTIONS]
    headings = [line for line in lab_lines(notebook) if line.startswith("## ")]
    assert found == expected, f"level-2 headings: {headings}"


@pytest.mark.parametrize("notebook", STANDARD_LAB_PATHS, ids=[p.stem for p in STANDARD_LAB_PATHS])
def test_lab_homework_questions_sit_in_part_b(notebook):
    section, outside = None, []
    for line in lab_lines(notebook):
        section = lab_section(line) or section
        if HOMEWORK_MARKER in line and section != "Part B":
            outside.append((section, line.strip()))
    assert outside == [], f"homework-question markers outside Part B: {outside}"
