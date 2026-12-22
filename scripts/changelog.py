"""Change notes and weekly summaries: check them, and file a finished week.

The guide's record of changes has two layers (see GLOSSARY.md, Records):

- A **change note** per change: `changelog.d/<slug>.md`, starting with a
  `# Title` line. Every PR adds its own, so PRs never edit the same file.
- A **weekly summary** per week in CHANGELOG.md: a `## 2026-W49 (...)` section
  with a short overview and one link per change note filed in
  `changelog.d/2026-W49/`.

A week is a Monday-to-Sunday ISO week in US Eastern time, by the date the change
merged to main: the committer date of the commit on main that added the note.

Usage:

    python scripts/changelog.py check [--base REF] [--labels a,b]
    python scripts/changelog.py prepare [--now 2026-12-14T06:00:00-05:00]
    python scripts/changelog.py slips --week 2026-W50

`check` checks the tree's invariants. With --base (a PR's target, such as
origin/main) it also checks the PR: one that changes anything outside the
changelog must add a change note, unless it has the no-changelog label.

`prepare` files every pending change note whose week has ended: it moves the
note into its week folder and adds the week's section to CHANGELOG.md, with a
placeholder where the summary goes. Run it on main, then write the summaries.

`slips` counts, per review tier (ADR 0012), the PRs that merged in a week and
the slips that surfaced in it: PRs reverted that week, and PRs fixed forward by
a PR labelled post-merge-fix whose body says "Post-merge fix for #123". It
reads main's history with git and the PRs' labels with `gh`.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
NOTES_DIR = "changelog.d"
CHANGELOG = "CHANGELOG.md"
EASTERN = ZoneInfo("America/New_York")
NO_CHANGELOG_LABEL = "no-changelog"
PLACEHOLDER = "<!-- Write this week's summary here, then delete this line. -->"

WEEK_DIR_RE = re.compile(r"^(\d{4})-W(\d{2})$")
WEEK_HEADING_RE = re.compile(
    r"^## (\d{4}-W\d{2}) \((\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})\)$"
)
BULLET_RE = re.compile(r"^- \[(?P<text>[^\]]+)\]\((?P<target>[^)]+)\)$")


# Weeks -----------------------------------------------------------------------


def week_of(moment: dt.datetime) -> str:
    """The ISO week, in US Eastern time, that a moment falls in: '2026-W49'."""
    year, week, _ = moment.astimezone(EASTERN).isocalendar()
    return f"{year}-W{week:02d}"


def week_dates(week: str) -> tuple[dt.date, dt.date]:
    """A week's Monday and Sunday."""
    match = WEEK_DIR_RE.match(week)
    if not match:
        raise ValueError(f"not a week: {week!r}")
    monday = dt.date.fromisocalendar(int(match[1]), int(match[2]), 1)
    return monday, monday + dt.timedelta(days=6)


def week_heading(week: str) -> str:
    monday, sunday = week_dates(week)
    return f"## {week} ({monday.isoformat()} to {sunday.isoformat()})"


# CHANGELOG.md ----------------------------------------------------------------


@dataclass
class Section:
    week: str
    heading: str
    lines: list[str] = field(default_factory=list)  # the lines after the heading

    def bullets(self) -> list[tuple[str, str]]:
        """(link text, target) for each bullet that links a change note."""
        found = []
        for line in self.lines:
            match = BULLET_RE.match(line.strip())
            if match and match["target"].startswith(f"{NOTES_DIR}/"):
                found.append((match["text"], match["target"]))
        return found

    def has_prose(self) -> bool:
        return any(
            line.strip()
            and not line.lstrip().startswith("- ")
            and PLACEHOLDER not in line
            for line in self.lines
        )

    def render(self) -> str:
        body = "\n".join(self.lines).strip("\n")
        return f"{self.heading}\n\n{body}\n" if body else f"{self.heading}\n"


@dataclass
class Changelog:
    intro: str
    sections: list[Section]
    stray_headings: list[str]  # '## ' headings that aren't week headings

    @classmethod
    def parse(cls, text: str) -> "Changelog":
        intro_lines: list[str] = []
        sections: list[Section] = []
        stray: list[str] = []
        current: Section | None = None
        for line in text.splitlines():
            if line.startswith("## "):
                match = WEEK_HEADING_RE.match(line.rstrip())
                if match:
                    current = Section(match[1], line.rstrip())
                    sections.append(current)
                    continue
                stray.append(line.rstrip())
            if current is None:
                intro_lines.append(line)
            else:
                current.lines.append(line)
        return cls("\n".join(intro_lines).strip("\n"), sections, stray)

    def section(self, week: str) -> Section | None:
        return next((s for s in self.sections if s.week == week), None)

    def render(self) -> str:
        ordered = sorted(self.sections, key=lambda s: s.week, reverse=True)
        parts = [self.intro.strip("\n") + "\n"] + [s.render() for s in ordered]
        return "\n".join(parts)


# Change notes ----------------------------------------------------------------


def note_title(path: Path) -> str | None:
    """A change note's title: its first line, which must be '# Title'."""
    first = path.read_text(encoding="utf-8").split("\n", 1)[0]
    return first[2:].strip() if first.startswith("# ") and first[2:].strip() else None


def pending_notes(root: Path) -> list[Path]:
    """Change notes not yet filed in a week folder."""
    notes_dir = root / NOTES_DIR
    if not notes_dir.is_dir():
        return []
    return sorted(
        p for p in notes_dir.glob("*.md") if p.is_file() and p.name != "README.md"
    )


def week_dirs(root: Path) -> list[Path]:
    notes_dir = root / NOTES_DIR
    if not notes_dir.is_dir():
        return []
    return sorted(p for p in notes_dir.iterdir() if p.is_dir())


# Git -------------------------------------------------------------------------


def git(root: Path, *args: str) -> str:
    return subprocess.run(
        ["git", *args], cwd=root, check=True, capture_output=True, text=True
    ).stdout


def merged_at(root: Path, ref: str, rel_path: str) -> dt.datetime | None:
    """When the commit on `ref` that added `rel_path` was committed: for a squash
    or rebase merge, when it merged. None if `ref` doesn't have the file."""
    out = git(
        root, "log", ref, "--first-parent", "--no-renames", "--diff-filter=A",
        "--format=%cI", "-1", "--", rel_path,
    ).strip()
    return dt.datetime.fromisoformat(out) if out else None


def changed_files(root: Path, base: str) -> list[tuple[str, str]]:
    """(status, path) for each file the PR changes against `base`."""
    out = git(root, "diff", "--name-status", "--no-renames", f"{base}...HEAD")
    return [tuple(line.split("\t", 1)) for line in out.splitlines() if line]


# Checks ----------------------------------------------------------------------


def check_tree(root: Path) -> list[str]:
    """Invariants that hold on every commit, whatever the PR."""
    errors: list[str] = []
    changelog_path = root / CHANGELOG
    log = Changelog.parse(changelog_path.read_text(encoding="utf-8"))

    for heading in log.stray_headings:
        errors.append(
            f"{CHANGELOG} has a heading that isn't a week: {heading!r}. "
            f"PRs don't edit {CHANGELOG}: write a change note in {NOTES_DIR}/ "
            f"instead (see {NOTES_DIR}/README.md)."
        )

    weeks = [s.week for s in log.sections]
    for week in sorted({w for w in weeks if weeks.count(w) > 1}):
        errors.append(f"{CHANGELOG} has more than one section for {week}.")
    if weeks != sorted(weeks, reverse=True):
        errors.append(f"{CHANGELOG}'s weeks aren't newest first.")

    for section in log.sections:
        if section.heading != week_heading(section.week):
            errors.append(
                f"{section.week}'s heading should read {week_heading(section.week)!r}."
            )
        if any(PLACEHOLDER in line for line in section.lines):
            errors.append(f"{section.week}'s summary hasn't been written yet.")
        elif not section.has_prose():
            errors.append(f"{section.week} has links but no summary.")

    for path in (root / NOTES_DIR).iterdir() if (root / NOTES_DIR).is_dir() else []:
        if path.is_dir() and not WEEK_DIR_RE.match(path.name):
            errors.append(f"{NOTES_DIR}/{path.name}/ isn't a week folder (2026-W49).")
        elif path.is_file() and path.suffix != ".md":
            errors.append(f"{NOTES_DIR}/{path.name} isn't a change note (.md).")

    for note in pending_notes(root):
        if note_title(note) is None:
            errors.append(f"{NOTES_DIR}/{note.name} must start with a '# Title' line.")

    folders = {p.name: p for p in week_dirs(root) if WEEK_DIR_RE.match(p.name)}
    for week, folder in folders.items():
        section = log.section(week)
        if section is None:
            errors.append(f"{NOTES_DIR}/{week}/ has no section in {CHANGELOG}.")
            continue
        targets = [target for _, target in section.bullets()]
        for note in sorted(folder.iterdir()):
            rel = f"{NOTES_DIR}/{week}/{note.name}"
            if note.is_dir() or note.suffix != ".md":
                errors.append(f"{rel} isn't a change note (.md).")
                continue
            if note_title(note) is None:
                errors.append(f"{rel} must start with a '# Title' line.")
            count = targets.count(rel)
            if count == 0:
                errors.append(f"{week}'s summary doesn't link {rel}.")
            elif count > 1:
                errors.append(f"{week}'s summary links {rel} {count} times.")

    for section in log.sections:
        if section.week not in folders:
            errors.append(f"{CHANGELOG} has {section.week} but {NOTES_DIR}/{section.week}/ doesn't exist.")
        for _, target in section.bullets():
            if not target.startswith(f"{NOTES_DIR}/{section.week}/"):
                errors.append(f"{section.week} links {target}, outside its own week folder.")
            elif not (root / target).is_file():
                errors.append(f"{section.week} links {target}, which doesn't exist.")
    return errors


def check_left_behind(root: Path, ref: str) -> list[str]:
    """No pending change note may belong to a week that's already summarized."""
    log = Changelog.parse((root / CHANGELOG).read_text(encoding="utf-8"))
    if not log.sections:
        return []
    latest = max(s.week for s in log.sections)
    errors = []
    for note in pending_notes(root):
        rel = f"{NOTES_DIR}/{note.name}"
        when = merged_at(root, ref, rel)
        if when is not None and week_of(when) <= latest:
            errors.append(
                f"{rel} merged in {week_of(when)}, which is already summarized: "
                f"file it in {NOTES_DIR}/{week_of(when)}/ and link it from that week."
            )
    return errors


def check_pr(changes: list[tuple[str, str]], labels: set[str]) -> list[str]:
    """A PR that changes anything outside the changelog must add a change note."""
    def in_changelog(path: str) -> bool:
        return path == CHANGELOG or path.startswith(f"{NOTES_DIR}/")

    if NO_CHANGELOG_LABEL in labels or all(in_changelog(p) for _, p in changes):
        return []
    added_note = any(
        status == "A"
        and re.fullmatch(rf"{NOTES_DIR}/[^/]+\.md", path)
        and path != f"{NOTES_DIR}/README.md"
        for status, path in changes
    )
    if added_note:
        return []
    return [
        f"This PR adds no change note. Add one as {NOTES_DIR}/<slug>.md "
        f"(see {NOTES_DIR}/README.md), or label the PR {NO_CHANGELOG_LABEL!r} "
        f"if the change needs no record."
    ]


# Slips per review tier --------------------------------------------------------

PR_NUMBER_RE = re.compile(r"\(#(\d+)\)\s*$")
REVERT_RE = re.compile(r'^Revert "(.*)"')
FIX_RE = re.compile(r"\bpost-merge fix (?:for|of) #(\d+)", re.I)
POST_MERGE_FIX_LABEL = "post-merge-fix"
TIERS = ["low", "mid", "high"]  # as in scripts/tier.py
REPO = "bradleyboehmke/ds-ai-field-guide"


def merged_prs(root: Path, week: str, ref: str) -> list[tuple[int, str]]:
    """(PR number, commit subject) for each PR that merged to `ref` in `week`,
    from the "(#123)" a squash merge puts at the end of its subject."""
    out = git(root, "log", ref, "--first-parent", "--format=%cI%x09%s")
    found = []
    for line in out.splitlines():
        when, subject = line.split("\t", 1)
        match = PR_NUMBER_RE.search(subject)
        if match and week_of(dt.datetime.fromisoformat(when)) == week:
            found.append((int(match[1]), subject))
    return found


def reverted_pr(subject: str) -> int | None:
    """The PR a revert's subject names: 'Revert "Title (#11)" (#12)' gives 11."""
    match = REVERT_RE.match(subject)
    inner = PR_NUMBER_RE.search(match[1]) if match else None
    return int(inner[1]) if inner else None


def fixed_pr(body: str | None) -> int | None:
    """The PR a post-merge fix names: 'Post-merge fix for #223' gives 223."""
    match = FIX_RE.search(body or "")
    return int(match[1]) if match else None


def slips(
    root: Path, week: str, ref: str, tiers: dict[int, str], fixes: dict[int, int]
) -> dict[str, dict[str, int]]:
    """Per tier: how many PRs merged in `week`, and how many PRs of that tier
    were reverted or fixed forward that week. `tiers` maps PR numbers to their
    tier; `fixes` maps each post-merge fix's number to the PR it fixes."""
    counts: dict[str, dict[str, int]] = {}

    def add(number: int, kind: str) -> None:
        tier = tiers.get(number, "untiered")
        counts.setdefault(tier, {"merged": 0, "reverted": 0, "fixed": 0})[kind] += 1

    for number, subject in merged_prs(root, week, ref):
        add(number, "merged")
        reverted = reverted_pr(subject)
        if reverted is not None:
            add(reverted, "reverted")
        if number in fixes:
            add(fixes[number], "fixed")
    return counts


def _pr_labels_and_body(number: int) -> tuple[set[str], str]:
    """A PR's labels and body, from GitHub (the issues endpoint covers PRs)."""
    pr = json.loads(subprocess.run(
        ["gh", "api", f"repos/{REPO}/issues/{number}"],
        check=True, capture_output=True, text=True,
    ).stdout)
    return {label["name"] for label in pr["labels"]}, pr["body"] or ""


def gather_slips(root: Path, week: str, ref: str) -> dict[str, dict[str, int]]:
    """slips() for a week of main, with each PR's tier and fixes read from GitHub."""
    cache: dict[int, tuple[set[str], str]] = {}

    def pr(number: int) -> tuple[set[str], str]:
        if number not in cache:
            cache[number] = _pr_labels_and_body(number)
        return cache[number]

    def tier(number: int) -> str:
        found = [t for t in TIERS if f"tier:{t}" in pr(number)[0]]
        return found[-1] if found else "untiered"

    tiers: dict[int, str] = {}
    fixes: dict[int, int] = {}
    for number, subject in merged_prs(root, week, ref):
        involved = [number, reverted_pr(subject)]
        labels, body = pr(number)
        if POST_MERGE_FIX_LABEL in labels and fixed_pr(body) is not None:
            fixes[number] = fixed_pr(body)
            involved.append(fixes[number])
        for n in involved:
            if n is not None:
                tiers[n] = tier(n)
    return slips(root, week, ref, tiers, fixes)


def slips_line(counts: dict[str, dict[str, int]]) -> str:
    """The weekly summary's line: merges, reverts and post-merge fixes per tier."""
    tiers = sorted(counts, key=(TIERS + ["untiered"]).index)

    def part(kind: str, words: str) -> str:
        total = sum(c[kind] for c in counts.values())
        by = ", ".join(f"{t} {counts[t][kind]}" for t in tiers if counts[t][kind])
        return f"{total} {words}" + (f" ({by})" if by else "")

    return (
        f"Review tiers: {part('merged', 'PRs merged')}; {part('reverted', 'reverted')}; "
        f"{part('fixed', 'fixed after merging')}."
    )


# Filing a finished week ------------------------------------------------------


def prepare(root: Path, now: dt.datetime, ref: str = "HEAD") -> dict[str, list[str]]:
    """File every pending note whose week has ended. Returns {week: [note paths]}."""
    current = week_of(now)
    by_week: dict[str, list[tuple[dt.datetime, Path]]] = {}
    for note in pending_notes(root):
        when = merged_at(root, ref, f"{NOTES_DIR}/{note.name}")
        if when is None:  # not committed on main yet
            continue
        week = week_of(when)
        if week < current:
            by_week.setdefault(week, []).append((when, note))

    changelog_path = root / CHANGELOG
    log = Changelog.parse(changelog_path.read_text(encoding="utf-8"))
    filed: dict[str, list[str]] = {}
    for week in sorted(by_week):
        folder = root / NOTES_DIR / week
        folder.mkdir(exist_ok=True)
        section = log.section(week)
        if section is None:
            section = Section(week, week_heading(week), [PLACEHOLDER, ""])
            log.sections.append(section)
        else:  # a late note for a summarized week: add it to the list
            section.lines.append(PLACEHOLDER)
        for _, note in sorted(by_week[week]):
            target = folder / note.name
            if target.exists():
                raise SystemExit(f"{target.relative_to(root)} already exists.")
            title = note_title(note) or note.stem
            git(root, "mv", str(note.relative_to(root)), str(target.relative_to(root)))
            rel = f"{NOTES_DIR}/{week}/{note.name}"
            # Keep the bullets together, before any trailing blank lines.
            while section.lines and not section.lines[-1].strip():
                section.lines.pop()
            section.lines.append(f"- [{title}]({rel})")
            filed.setdefault(week, []).append(rel)
    changelog_path.write_text(log.render(), encoding="utf-8")
    return filed


# CLI -------------------------------------------------------------------------


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    check = sub.add_parser("check", help="check the changelog (and a PR, with --base)")
    check.add_argument("--base", help="the PR's target ref, such as origin/main")
    check.add_argument("--labels", default="", help="the PR's labels, comma-separated")
    prep = sub.add_parser("prepare", help="file the notes of every finished week")
    prep.add_argument("--now", help="ISO time to treat as now (default: the clock)")
    slip = sub.add_parser("slips", help="count a week's reverts and post-merge fixes per tier")
    slip.add_argument("--week", required=True, help="the week, such as 2026-W50")
    slip.add_argument("--ref", default="origin/main", help="main's history (default: origin/main)")
    args = parser.parse_args(argv)

    if args.command == "slips":
        print(slips_line(gather_slips(ROOT, args.week, args.ref)))
        return 0

    if args.command == "check":
        errors = check_tree(ROOT)
        errors += check_left_behind(ROOT, args.base or "HEAD")
        if args.base:
            labels = {l.strip() for l in args.labels.split(",") if l.strip()}
            errors += check_pr(changed_files(ROOT, args.base), labels)
        for error in errors:
            print(f"::error::{error}" if "GITHUB_ACTIONS" in os.environ else f"- {error}")
        print("Changelog OK." if not errors else f"{len(errors)} changelog problem(s).")
        return 1 if errors else 0

    now = dt.datetime.fromisoformat(args.now) if args.now else dt.datetime.now(EASTERN)
    filed = prepare(ROOT, now)
    if not filed:
        print("Nothing to file: no change notes from a finished week.")
    for week, notes in filed.items():
        print(f"{week}: filed {len(notes)} change note(s)")
        for note in notes:
            print(f"  {note}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
