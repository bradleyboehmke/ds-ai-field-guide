"""Review tiers: how much review a PR gets before it merges (ADR 0012).

- **low**: merges by itself once the required checks pass.
- **mid**: an AI review against its issue and the style guides, automatic fixes,
  then auto-merge (docs/agents/pr-review.md).
- **high**: an AI review, then the owner reads it and merges by hand.

A PR's tier comes from fixed rules, never from the agent that wrote it: the
files it changes (the path rules in .github/review-tiers.toml) and the tier
label of the issue it closes, or failing that the issue it's part of. The
highest tier any rule gives wins, and the tier never drops below the PR's
current tier label: only the owner lowers it, by changing the label by hand.

Usage:

    python3 scripts/tier.py pr 248            print PR #248's tier and why
    python3 scripts/tier.py pr 248 --apply    and set its tier label

`pr` reads the PR and its issues with `gh` and its changes with git, fetching
the PR's commits without checking them out: nothing from the PR runs.
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import tomllib
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RULES_FILE = ROOT / ".github" / "review-tiers.toml"
REPO = "bradleyboehmke/ds-ai-field-guide"
TIERS = ("low", "mid", "high")
LABELS = {t: f"tier:{t}" for t in TIERS}


# Path rules ------------------------------------------------------------------


def _pattern(glob: str) -> re.Pattern:
    out, i = "", 0
    while i < len(glob):
        if glob.startswith("**/", i):
            out, i = out + "(?:.*/)?", i + 3
        elif glob.startswith("**", i):
            out, i = out + ".*", i + 2
        elif glob[i] == "*":
            out, i = out + "[^/]*", i + 1
        elif glob[i] == "?":
            out, i = out + "[^/]", i + 1
        else:
            out, i = out + re.escape(glob[i]), i + 1
    return re.compile(out + r"\Z")


def matches(glob: str, path: str) -> bool:
    """Whether a path matches a pattern: * within one folder, ** across folders."""
    return bool(_pattern(glob).match(path))


def _any(globs: list[str], path: str) -> bool:
    return any(matches(g, path) for g in globs)


@dataclass(frozen=True)
class Rules:
    max_changed_lines: int
    any_change: list[str]
    edits: list[str]
    never_low: list[str]
    always_high: list[str]
    lessons: list[str]
    content: list[str]


def load_rules(path: Path = RULES_FILE) -> Rules:
    data = tomllib.loads(path.read_text(encoding="utf-8"))
    low, high = data["low"], data["high"]
    return Rules(
        max_changed_lines=low["max_changed_lines"],
        any_change=low["any_change"],
        edits=low["edits"],
        never_low=low["never"],
        always_high=high["always_high"],
        lessons=high["lessons"],
        content=high["content"],
    )


# What a PR changes -------------------------------------------------------------


@dataclass(frozen=True)
class Change:
    """A file a PR changes. status is A (added), M (modified) or D (deleted);
    lines counts changed lines, a replaced line once; touches_code is whether the
    edit touches a code cell or the front matter."""

    path: str
    status: str
    lines: int = 0
    touches_code: bool = False


FENCE_RE = re.compile(r"^\s*(```|~~~)")


def _code_lines(lines: list[str]) -> list[bool]:
    """For each line, whether it's in the front matter or a code block."""
    mask = [False] * len(lines)
    i = 0
    if lines and lines[0].rstrip() == "---":
        mask[0] = True
        i = 1
        while i < len(lines):
            mask[i] = True
            i += 1
            if lines[i - 1].rstrip() == "---":
                break
    inside = False
    for n in range(i, len(lines)):
        if FENCE_RE.match(lines[n]):
            mask[n] = True
            inside = not inside
        elif inside:
            mask[n] = True
    return mask


def describe_edit(old: str | None, new: str | None) -> tuple[int, bool]:
    """(changed lines, touches code or front matter) for a text file's edit.
    None stands for a file that doesn't exist on that side."""
    a = (old or "").splitlines()
    b = (new or "").splitlines()
    mask_a, mask_b = _code_lines(a), _code_lines(b)
    lines, touches = 0, False
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        lines += max(i2 - i1, j2 - j1)
        touches = touches or any(mask_a[i1:i2]) or any(mask_b[j1:j2])
    return lines, touches


# Linked issues -----------------------------------------------------------------

_REF = rf"(?:{re.escape(REPO)})?#(\d+)"
_LIST = rf"{_REF}(?:\s*(?:,|and|&)\s*(?:(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+)?{_REF})*"
CLOSES_RE = re.compile(rf"\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+(?:issue\s+)?({_LIST})", re.I)
PART_OF_RE = re.compile(rf"\bpart\s+of\s+(?:issue\s+)?({_LIST})", re.I)
NUMBER_RE = re.compile(r"#(\d+)")


def linked_issues(body: str | None) -> tuple[list[int], list[int]]:
    """The issues a PR body closes ("Closes #12") and is part of ("Part of #3")."""
    def found(regex):
        numbers: list[int] = []
        for match in regex.finditer(body or ""):
            for n in NUMBER_RE.findall(match.group(1)):
                if int(n) not in numbers:
                    numbers.append(int(n))
        return numbers

    closes = found(CLOSES_RE)
    return closes, [n for n in found(PART_OF_RE) if n not in closes]


def issue_tier(closes: dict[int, set[str]], part_of: dict[int, set[str]]) -> tuple[str | None, str]:
    """The tier an issue label asks for ('mid', 'high' or None) and where from:
    the closed issues first, then the issues the PR is part of."""
    for kind, issues in (("closes", closes), ("is part of", part_of)):
        best = None
        for number, labels in sorted(issues.items()):
            for t in ("high", "mid"):
                if LABELS[t] in labels and (best is None or TIERS.index(t) > TIERS.index(best[0])):
                    best = (t, number)
        if best:
            return best[0], f"the issue it {kind}, #{best[1]}, is labelled {LABELS[best[0]]}"
    return None, "no linked issue has a tier label"


# The tier ----------------------------------------------------------------------


def _low(changes: list[Change], rules: Rules) -> tuple[bool, str]:
    total = 0
    for c in changes:
        if _any(rules.never_low, c.path):
            return False, f"{c.path} is never low tier"
        if _any(rules.any_change, c.path):
            continue
        if not _any(rules.edits, c.path):
            return False, f"{c.path} isn't on the low-tier list"
        if c.status != "M":
            return False, f"{c.path} is {'new' if c.status == 'A' else 'removed'}, not an edit"
        if c.touches_code:
            return False, f"{c.path}'s edit touches a code cell or the front matter"
        total += c.lines
    if total > rules.max_changed_lines:
        return False, f"{total} changed lines, over the low-tier cap of {rules.max_changed_lines}"
    return True, f"small edits only ({total} changed lines, no code or front matter)"


def decide(
    changes: list[Change],
    closes: dict[int, set[str]],
    part_of: dict[int, set[str]],
    current: str | None,
    rules: Rules,
) -> tuple[str, list[str]]:
    """A PR's tier and the reasons for it, from its changed files, the labels of
    the issues it closes and is part of ({number: labels}), and its current tier
    label (such as 'tier:mid', or None)."""
    label, label_reason = issue_tier(closes, part_of)
    low_ok, low_reason = _low(changes, rules)

    high: list[str] = []
    for c in changes:
        if _any(rules.always_high, c.path):
            high.append(f"{c.path} is always high tier")
        elif c.status == "A" and _any(rules.lessons, c.path) and label != "mid":
            high.append(f"{c.path} is a new lesson, and no issue is labelled tier:mid")
    if label == "high":
        high.append(label_reason)
    if not high and label is None and not low_ok:
        content = [c.path for c in changes if _any(rules.content, c.path)]
        if content:
            high.append(f"{content[0]} is lesson content, and {label_reason}")

    if high:
        result, reasons = "high", high
    elif low_ok and label is None:
        result, reasons = "low", [low_reason]
    else:
        result, reasons = "mid", [label_reason if label else f"not low tier: {low_reason}"]

    floor = next((t for t in TIERS if LABELS[t] == current), None)
    if floor and TIERS.index(floor) > TIERS.index(result):
        result, reasons = floor, [f"its label is already {current}, and only the owner lowers a tier"] + reasons
    return result, reasons


# GitHub and git ----------------------------------------------------------------


def _run(*args: str) -> str:
    return subprocess.run(args, cwd=ROOT, check=True, capture_output=True, text=True).stdout


def _gh(path: str):
    return json.loads(_run("gh", "api", path))


def _show(ref: str, path: str) -> str | None:
    out = subprocess.run(["git", "show", f"{ref}:{path}"], cwd=ROOT, capture_output=True)
    return out.stdout.decode("utf-8", errors="replace") if out.returncode == 0 else None


def pr_changes(base: str, head: str) -> list[Change]:
    """The files a PR changes, read from git without checking anything out."""
    merge_base = _run("git", "merge-base", base, head).strip()
    out = _run("git", "diff", "--name-status", "--no-renames", merge_base, head)
    changes = []
    for line in out.splitlines():
        status, path = line.split("\t", 1)
        status = status[0]
        if path.endswith((".qmd", ".md")):
            old = _show(merge_base, path) if status != "A" else None
            new = _show(head, path) if status != "D" else None
            lines, touches = describe_edit(old, new)
            changes.append(Change(path, status, lines, touches))
        else:
            changes.append(Change(path, status))
    return changes


def issue_labels(number: int) -> set[str]:
    try:
        return {label["name"] for label in _gh(f"repos/{REPO}/issues/{number}")["labels"]}
    except subprocess.CalledProcessError:
        return set()


def set_label(number: int, tier: str, labels: set[str]) -> None:
    for t in TIERS:
        if t != tier and LABELS[t] in labels:
            _run("gh", "api", "-X", "DELETE", f"repos/{REPO}/issues/{number}/labels/tier%3A{t}")
    if LABELS[tier] not in labels:
        _run("gh", "api", f"repos/{REPO}/issues/{number}/labels", "-f", f"labels[]={LABELS[tier]}")


def tier_of_pr(number: int, apply: bool) -> int:
    pr = _gh(f"repos/{REPO}/pulls/{number}")
    labels = {label["name"] for label in pr["labels"]}
    current = next((LABELS[t] for t in reversed(TIERS) if LABELS[t] in labels), None)
    if _run("git", "rev-parse", "--is-shallow-repository").strip() == "true":
        _run("git", "fetch", "-q", "--unshallow", "origin")  # the merge base needs history
    _run("git", "fetch", "-q", "origin", pr["base"]["ref"], f"+refs/pull/{number}/head:refs/tier/pr-{number}")
    changes = pr_changes(f"origin/{pr['base']['ref']}", f"refs/tier/pr-{number}")
    closes, part_of = linked_issues(pr["body"])
    result, reasons = decide(
        changes,
        {n: issue_labels(n) for n in closes},
        {n: issue_labels(n) for n in part_of},
        current,
        load_rules(),
    )
    report = f"PR #{number} is {LABELS[result]}:\n" + "".join(f"- {r}\n" for r in reasons)
    print(report, end="")
    if "GITHUB_STEP_SUMMARY" in os.environ:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(report)
    if apply:
        set_label(number, result, labels)
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    pr = sub.add_parser("pr", help="work out a PR's tier")
    pr.add_argument("number", type=int)
    pr.add_argument("--apply", action="store_true", help="set the PR's tier label")
    args = parser.parse_args(argv)
    return tier_of_pr(args.number, args.apply)


if __name__ == "__main__":
    sys.exit(main())
