"""Tests for scripts/word_count.py's PR gate: lessons may run to 4,500 words."""

import importlib.util
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("word_count", REPO / "scripts" / "word_count.py")
word_count = importlib.util.module_from_spec(spec)
spec.loader.exec_module(word_count)


@pytest.mark.parametrize(
    "before, after, fails, reported",
    [
        (4400, 4600, True, True),    # grows past 4,500
        (None, 4600, True, True),    # a new lesson over 4,500
        (6200, 6100, False, True),   # already over, shrinking
        (6200, 6200, False, True),   # already over, unchanged length
        (3200, 3400, False, True),   # over the target, under the limit
        (2500, 2900, False, False),  # within the target
        (4500, 4500, False, True),   # exactly at the limit
    ],
)
def test_a_changed_lesson_fails_only_when_it_ends_over_4500_and_grew(before, after, fails, reported):
    errors, notes = word_count.gate([("paths/ml/x.qmd", before, after)])
    assert bool(errors) is fails
    assert bool(errors or notes) is reported


def test_an_unchanged_long_lesson_is_ignored():
    # The gate sees only the lessons a PR changes, so a PR elsewhere passes.
    assert word_count.gate([]) == ([], [])


def test_messages_name_the_lesson_and_its_counts():
    errors, _ = word_count.gate([("paths/ml/x.qmd", 4400, 4600)])
    assert "paths/ml/x.qmd" in errors[0] and "4,600" in errors[0] and "4,400" in errors[0]


def test_only_lesson_files_are_lessons():
    assert word_count.is_lesson("paths/ml/shap.qmd")
    assert not word_count.is_lesson("paths/ml/index.qmd")
    assert not word_count.is_lesson("paths/ml/slides/shap.qmd")
    assert not word_count.is_lesson("courses/bana-4080/index.qmd")
