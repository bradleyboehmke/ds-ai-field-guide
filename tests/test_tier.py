"""Tests for scripts/tier.py: the review tier a PR gets (ADR 0012)."""

import importlib.util
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("tier", REPO / "scripts" / "tier.py")
tier = importlib.util.module_from_spec(spec)
sys.modules["tier"] = tier  # dataclasses look the module up
spec.loader.exec_module(tier)

RULES = tier.load_rules()
C = tier.Change


def test_the_repo_tier_list_loads():
    assert RULES.max_changed_lines == 20
    assert RULES.always_high and RULES.lessons and RULES.content


# The tier ----------------------------------------------------------------------

NOTE = C("changelog.d/fix-typo.md", "A")
LESSON = "paths/ml/shap.qmd"

MID = {7: {"tier:mid"}}
HIGH = {7: {"tier:high"}}


@pytest.mark.parametrize(
    "changes, closes, part_of, current, expected",
    [
        # Low: change notes, frozen results, and small prose edits.
        ([NOTE], {}, {}, None, "low"),
        ([C("_freeze/paths/ml/shap/execute-results/html.json", "M"), NOTE], {}, {}, None, "low"),
        ([C(LESSON, "M", lines=20), NOTE], {}, {}, None, "low"),
        ([C(LESSON, "M", lines=12), C("paths/ml/pdp-ice.qmd", "M", lines=8), NOTE], {}, {}, None, "low"),
        ([C("paths/ml/README.md", "M", lines=3), NOTE], {}, {}, None, "low"),
        ([C("README.md", "M", lines=3), NOTE], {}, {}, None, "low"),
        ([C("resources/datasets.qmd", "M", lines=2), NOTE], {}, {}, None, "low"),
        # Not low: too many lines, a code cell, a new file, something off the list.
        ([C(LESSON, "M", lines=21), NOTE], MID, {}, None, "mid"),
        ([C(LESSON, "M", lines=12), C("paths/ml/pdp-ice.qmd", "M", lines=9), NOTE], MID, {}, None, "mid"),
        ([C(LESSON, "M", lines=2, touches_code=True), NOTE], MID, {}, None, "mid"),
        ([C("data/README.md", "A", lines=3), NOTE], {}, {}, None, "mid"),
        ([C("paths/ml/images/shap.png", "A"), NOTE], MID, {}, None, "mid"),
        ([C("scripts/build_notebook.py", "M", lines=1), NOTE], {}, {}, None, "mid"),
        ([C("courses/bana-4080/slides/week-1.qmd", "M", lines=1), NOTE], MID, {}, None, "mid"),
        # Lesson content with no tier label is high; a small edit still isn't.
        ([C(LESSON, "M", lines=40), NOTE], {}, {}, None, "high"),
        ([C("paths/ml/notebooks/shap.ipynb", "M", lines=4), NOTE], {}, {}, None, "high"),
        ([C("courses/bana-4080/slides/week-1.qmd", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C(LESSON, "M", lines=2, touches_code=True), NOTE], {}, {}, None, "high"),
        # A new lesson is high unless the issue says tier:mid (a port).
        ([C("paths/ml/new-lesson.qmd", "A", lines=300), NOTE], {}, {}, None, "high"),
        ([C("paths/ml/new-lesson.qmd", "A", lines=300), NOTE], MID, {}, None, "mid"),
        # The rules' own files, ADRs, the glossary and course pages are always high.
        ([C(LESSON, "M", lines=40), C(".github/workflows/x.yml", "M", lines=1), NOTE], MID, {}, None, "high"),
        ([C(".github/review-tiers.toml", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C("CLAUDE.md", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C("docs/agents/pr-review.md", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C("docs/adr/0013-x.md", "A", lines=30), NOTE], {}, {}, None, "high"),
        ([C("GLOSSARY.md", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C("courses/bana-4080/index.qmd", "M", lines=1), NOTE], {}, {}, None, "high"),
        ([C("scripts/tier.py", "M", lines=1), NOTE], {}, {}, None, "high"),
        # A tier:high label raises anything, even a low-tier change.
        ([NOTE], HIGH, {}, None, "high"),
        ([C(LESSON, "M", lines=3), NOTE], HIGH, {}, None, "high"),
        # A tier:mid label raises a low-tier change to mid: the owner asked for review.
        ([C(LESSON, "M", lines=3), NOTE], MID, {}, None, "mid"),
        # A parent issue's label applies to a PR that's only part of it...
        ([C("paths/ml/new-lesson.qmd", "A", lines=300), NOTE], {}, {1: {"tier:mid"}}, None, "mid"),
        # ...but the closed issue's own label comes first.
        ([C("paths/ml/new-lesson.qmd", "A", lines=300), NOTE], HIGH, {1: {"tier:mid"}}, None, "high"),
        ([C(LESSON, "M", lines=40), NOTE], {7: {"bug"}}, {1: {"tier:mid"}}, None, "mid"),
        # Never lower than the PR's current label: only the owner lowers it.
        ([NOTE], {}, {}, "tier:high", "high"),
        ([NOTE], {}, {}, "tier:mid", "mid"),
        ([C(LESSON, "M", lines=40), NOTE], {}, {}, "tier:low", "high"),
    ],
)
def test_a_pr_gets_the_highest_tier_its_rules_give(changes, closes, part_of, current, expected):
    got, reasons = tier.decide(changes, closes, part_of, current, RULES)
    assert got == expected, reasons
    assert reasons


def test_reasons_name_the_file_that_raised_the_tier():
    _, reasons = tier.decide([C("GLOSSARY.md", "M", lines=1)], {}, {}, None, RULES)
    assert any("GLOSSARY.md" in r for r in reasons)


def test_reasons_name_the_issue_whose_label_was_used():
    _, reasons = tier.decide([C(LESSON, "M", lines=40)], {}, {223: {"tier:mid"}}, None, RULES)
    assert any("#223" in r for r in reasons)


# Linked issues -------------------------------------------------------------------


@pytest.mark.parametrize(
    "body, closes, part_of",
    [
        ("Closes #12", [12], []),
        ("Part of #223", [], [223]),
        ("Closes #240\n\nPart of #223.", [240], [223]),
        ("Adds the lesson.", [], []),
        ("", [], []),
        (None, [], []),
        ("Fixes #3, closes #4 and resolves #5. Part of #1 and #2.", [3, 4, 5], [1, 2]),
        ("closes bradleyboehmke/ds-ai-field-guide#9", [9], []),
        ("Part of issue #223", [], [223]),
        ("Refs #8", [], []),
    ],
)
def test_linked_issues_come_from_the_pr_body(body, closes, part_of):
    assert tier.linked_issues(body) == (closes, part_of)


# What an edit touches ------------------------------------------------------------

LESSON_TEXT = """---
title: "SHAP"
---

The first paragraph.

```{python}
x = 1
```

The last paragraph.
"""


def test_a_prose_edit_counts_its_lines_and_touches_no_code():
    new = LESSON_TEXT.replace("The first paragraph.", "The opening paragraph.")
    assert tier.describe_edit(LESSON_TEXT, new) == (1, False)


def test_an_edit_inside_a_code_cell_touches_code():
    new = LESSON_TEXT.replace("x = 1", "x = 2")
    assert tier.describe_edit(LESSON_TEXT, new) == (1, True)


def test_adding_a_code_cell_touches_code():
    new = LESSON_TEXT.replace("The last paragraph.", "```{python}\ny = 2\n```\n\nThe last paragraph.")
    lines, touches = tier.describe_edit(LESSON_TEXT, new)
    assert touches and lines == 4


def test_a_front_matter_edit_touches_code():
    new = LESSON_TEXT.replace('title: "SHAP"', 'title: "SHAP values"')
    assert tier.describe_edit(LESSON_TEXT, new) == (1, True)


def test_a_new_file_counts_every_line():
    assert tier.describe_edit(None, "one\ntwo\n") == (2, False)


# Paths -----------------------------------------------------------------------------


@pytest.mark.parametrize(
    "pattern, path, ok",
    [
        ("changelog.d/*.md", "changelog.d/x.md", True),
        ("changelog.d/*.md", "changelog.d/2026-W50/x.md", False),
        ("**/README.md", "README.md", True),
        ("**/README.md", "paths/ml/README.md", True),
        ("paths/**/*.qmd", "paths/ml/slides/x.qmd", True),
        ("paths/*/*.qmd", "paths/ml/slides/x.qmd", False),
        (".github/**", ".github/workflows/x.yml", True),
    ],
)
def test_path_patterns(pattern, path, ok):
    assert tier.matches(pattern, path) is ok
