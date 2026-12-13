"""Tests for scripts/changelog.py: change notes, weekly summaries and the PR check."""

import datetime as dt
import importlib.util
import os
import subprocess
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("changelog", REPO / "scripts" / "changelog.py")
changelog = importlib.util.module_from_spec(spec)
sys.modules["changelog"] = changelog  # dataclasses look the module up
spec.loader.exec_module(changelog)

INTRO = "# Changelog\n\nWeekly summaries.\n"


def test_the_repo_passes_its_own_check():
    assert changelog.check_tree(REPO) == []


# Weeks -----------------------------------------------------------------------


def test_a_week_is_monday_to_sunday_in_eastern_time():
    # Sunday 23:30 Eastern is Monday 04:30 UTC, and still the earlier week.
    late_sunday = dt.datetime(2026, 12, 14, 4, 30, tzinfo=dt.timezone.utc)
    early_monday = dt.datetime(2026, 12, 14, 5, 30, tzinfo=dt.timezone.utc)
    assert changelog.week_of(late_sunday) == "2026-W50"
    assert changelog.week_of(early_monday) == "2026-W51"


def test_week_heading_names_monday_and_sunday():
    assert changelog.week_heading("2026-W49") == "## 2026-W49 (2026-11-30 to 2026-12-06)"
    assert changelog.week_heading("2026-W53") == "## 2026-W53 (2026-12-28 to 2027-01-03)"


# The PR rule -----------------------------------------------------------------


@pytest.mark.parametrize(
    "changes, labels, ok",
    [
        ([("M", "paths/ml/x.qmd")], set(), False),
        ([("M", "paths/ml/x.qmd"), ("A", "changelog.d/x.md")], set(), True),
        ([("M", "paths/ml/x.qmd")], {"no-changelog"}, True),
        ([("M", "paths/ml/x.qmd"), ("M", "changelog.d/old.md")], set(), False),
        ([("M", "paths/ml/x.qmd"), ("A", "changelog.d/README.md")], set(), False),
        ([("M", "paths/ml/x.qmd"), ("A", "changelog.d/2026-W49/x.md")], set(), False),
        # A weekly summary PR touches only the changelog.
        ([("M", "CHANGELOG.md"), ("D", "changelog.d/x.md"), ("A", "changelog.d/2026-W50/x.md")], set(), True),
    ],
)
def test_a_pr_that_changes_the_guide_adds_a_change_note(changes, labels, ok):
    assert (changelog.check_pr(changes, labels) == []) is ok


# A repo to file weeks in ---------------------------------------------------------


class Repo:
    def __init__(self, root: Path):
        self.root = root
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.email", "t@example.com")
        self.git("config", "user.name", "Test")
        (root / "changelog.d").mkdir()
        self.write("CHANGELOG.md", INTRO)
        self.commit("start", "2026-11-30T09:00:00-05:00")

    def git(self, *args, date=None):
        env = {**os.environ}
        if date:
            env.update(GIT_AUTHOR_DATE=date, GIT_COMMITTER_DATE=date)
        return subprocess.run(["git", *args], cwd=self.root, check=True, env=env,
                              capture_output=True, text=True).stdout

    def write(self, rel, text):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def commit(self, message, date):
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message, date=date)

    def merge_note(self, slug, title, date):
        self.write(f"changelog.d/{slug}.md", f"# {title}\n\nWhat changed.\n")
        self.commit(slug, date)

    def changelog(self):
        return (self.root / "CHANGELOG.md").read_text()

    def summarize(self, prose="The week's changes."):
        text = self.changelog().replace(changelog.PLACEHOLDER, prose)
        self.write("CHANGELOG.md", text)


@pytest.fixture
def repo(tmp_path):
    return Repo(tmp_path)


def test_prepare_files_finished_weeks_and_leaves_this_week(repo):
    repo.merge_note("a", "Change A (#1)", "2026-12-01T10:00:00-05:00")
    repo.merge_note("b", "Change B (#2)", "2026-12-06T23:30:00-05:00")  # Sunday night
    repo.merge_note("c", "Change C (#3)", "2026-12-07T08:00:00-05:00")  # this week

    filed = changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-08T06:00:00-05:00"))

    assert filed == {"2026-W49": ["changelog.d/2026-W49/a.md", "changelog.d/2026-W49/b.md"]}
    assert (repo.root / "changelog.d/c.md").exists()
    assert (repo.root / "changelog.d/2026-W49/a.md").exists()
    text = repo.changelog()
    assert "## 2026-W49 (2026-11-30 to 2026-12-06)" in text
    assert "- [Change A (#1)](changelog.d/2026-W49/a.md)\n- [Change B (#2)](changelog.d/2026-W49/b.md)" in text


def test_an_unwritten_summary_fails_until_written(repo):
    repo.merge_note("a", "Change A", "2026-12-01T10:00:00-05:00")
    changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-08T06:00:00-05:00"))
    assert any("hasn't been written" in e for e in changelog.check_tree(repo.root))

    repo.summarize()
    assert changelog.check_tree(repo.root) == []


def test_prepare_catches_up_on_missed_weeks_newest_first(repo):
    repo.merge_note("a", "Change A", "2026-12-01T10:00:00-05:00")
    repo.merge_note("b", "Change B", "2026-12-09T10:00:00-05:00")
    filed = changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-15T06:00:00-05:00"))
    assert sorted(filed) == ["2026-W49", "2026-W50"]
    text = repo.changelog()
    assert text.index("## 2026-W50") < text.index("## 2026-W49")


def test_a_note_left_behind_in_a_summarized_week_fails(repo):
    repo.merge_note("a", "Change A", "2026-12-01T10:00:00-05:00")
    changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-08T06:00:00-05:00"))
    repo.summarize()
    repo.commit("summary", "2026-12-08T06:30:00-05:00")
    # A note that merged in W49 but wasn't filed with it.
    repo.merge_note("late", "Late change", "2026-12-04T10:00:00-05:00")

    assert any("already summarized" in e for e in changelog.check_left_behind(repo.root, "HEAD"))

    filed = changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-15T06:00:00-05:00"))
    assert filed == {"2026-W49": ["changelog.d/2026-W49/late.md"]}
    repo.summarize("The week's changes, and a late one.")
    assert changelog.check_tree(repo.root) == []
    assert "- [Late change](changelog.d/2026-W49/late.md)" in repo.changelog()


def test_an_uncommitted_note_waits(repo):
    repo.write("changelog.d/draft.md", "# Draft\n")
    assert changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-15T06:00:00-05:00")) == {}


# The tree's invariants -------------------------------------------------------------


def summarized(repo):
    repo.merge_note("a", "Change A", "2026-12-01T10:00:00-05:00")
    changelog.prepare(repo.root, dt.datetime.fromisoformat("2026-12-08T06:00:00-05:00"))
    repo.summarize()
    return repo


def test_an_old_style_entry_fails(repo):
    summarized(repo)
    repo.write("CHANGELOG.md", repo.changelog().replace(
        "## 2026-W49", "## 2026-12-08: Something new (#200)\n\nDetail.\n\n## 2026-W49"))
    errors = changelog.check_tree(repo.root)
    assert any("write a change note" in e for e in errors)


def test_an_unlinked_note_fails(repo):
    summarized(repo)
    repo.write("changelog.d/2026-W49/extra.md", "# Extra\n")
    assert any("doesn't link changelog.d/2026-W49/extra.md" in e for e in changelog.check_tree(repo.root))


def test_a_note_linked_twice_fails(repo):
    summarized(repo)
    repo.write("CHANGELOG.md", repo.changelog() + "- [Change A again](changelog.d/2026-W49/a.md)\n")
    assert any("2 times" in e for e in changelog.check_tree(repo.root))


def test_a_link_to_a_missing_note_fails(repo):
    summarized(repo)
    repo.write("CHANGELOG.md", repo.changelog() + "- [Gone](changelog.d/2026-W49/gone.md)\n")
    assert any("doesn't exist" in e for e in changelog.check_tree(repo.root))


def test_a_note_without_a_title_fails(repo):
    repo.write("changelog.d/untitled.md", "Just text.\n")
    assert any("'# Title'" in e for e in changelog.check_tree(repo.root))


def test_a_summary_with_only_links_fails(repo):
    summarized(repo)
    repo.write("CHANGELOG.md", repo.changelog().replace("The week's changes.", ""))
    assert any("no summary" in e for e in changelog.check_tree(repo.root))


# Slips: reverts and post-merge fixes per review tier ------------------------------


def merge_pr(repo, title, number, date):
    repo.write(f"work/{number}.txt", title)
    repo.commit(f"{title} (#{number})", date)


def test_a_revert_counts_against_the_reverted_prs_tier(repo):
    merge_pr(repo, "Fix a typo", 10, "2026-12-07T10:00:00-05:00")
    merge_pr(repo, "Revise the SHAP lesson", 11, "2026-12-08T10:00:00-05:00")
    merge_pr(repo, 'Revert "Revise the SHAP lesson (#11)"', 12, "2026-12-09T10:00:00-05:00")

    counts = changelog.slips(repo.root, "2026-W50", "HEAD", {10: "low", 11: "mid", 12: "high"}, {})

    assert counts["low"] == {"merged": 1, "reverted": 0, "fixed": 0}
    assert counts["mid"] == {"merged": 1, "reverted": 1, "fixed": 0}
    assert counts["high"] == {"merged": 1, "reverted": 0, "fixed": 0}


def test_a_post_merge_fix_counts_against_the_fixed_prs_tier(repo):
    merge_pr(repo, "Port the SHAP lesson", 20, "2026-12-01T10:00:00-05:00")  # the week before
    merge_pr(repo, "Fix the SHAP lesson's plot", 21, "2026-12-08T10:00:00-05:00")

    counts = changelog.slips(repo.root, "2026-W50", "HEAD", {20: "mid", 21: "low"}, {21: 20})

    assert counts["mid"] == {"merged": 0, "reverted": 0, "fixed": 1}
    assert counts["low"] == {"merged": 1, "reverted": 0, "fixed": 0}


def test_a_week_with_neither_counts_only_merges(repo):
    merge_pr(repo, "Fix a typo", 30, "2026-12-08T10:00:00-05:00")
    merge_pr(repo, "Next week's change", 31, "2026-12-15T10:00:00-05:00")

    counts = changelog.slips(repo.root, "2026-W50", "HEAD", {30: "low"}, {})

    assert counts == {"low": {"merged": 1, "reverted": 0, "fixed": 0}}


def test_an_untiered_pr_is_counted_as_untiered(repo):
    merge_pr(repo, "Older change", 40, "2026-12-08T10:00:00-05:00")
    assert changelog.slips(repo.root, "2026-W50", "HEAD", {}, {}) == {
        "untiered": {"merged": 1, "reverted": 0, "fixed": 0}
    }


@pytest.mark.parametrize(
    "body, fixed",
    [
        ("Post-merge fix for #223: the plot's axis.", 223),
        ("post-merge fix of #12", 12),
        ("Closes #40", None),
        (None, None),
    ],
)
def test_a_post_merge_fix_names_the_pr_it_fixes(body, fixed):
    assert changelog.fixed_pr(body) == fixed


def test_the_slips_line_counts_per_tier():
    counts = {"mid": {"merged": 4, "reverted": 1, "fixed": 0}, "low": {"merged": 6, "reverted": 0, "fixed": 1}}
    assert changelog.slips_line(counts) == (
        "Review tiers: 10 PRs merged (low 6, mid 4); 1 reverted (mid 1); 1 fixed after merging (low 1)."
    )
