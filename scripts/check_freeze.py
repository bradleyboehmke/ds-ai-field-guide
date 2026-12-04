"""Fail if a lesson with code has no frozen results, or results older than its text.

The Publish site workflow runs no code: it renders lessons from the results
committed in _freeze/. Quarto stores an MD5 of the lesson file with those results.
When a lesson changes without being re-rendered, the hashes differ, Quarto tries
to run the code, and the publish build fails. This check catches that on the PR.

Fix a failure by re-rendering the lesson in its path's environment:
    uv run --project paths/<path> quarto render <lesson>.qmd

Usage: python3 scripts/check_freeze.py   (from the repo root)
"""

import hashlib
import json
import re
import sys
from pathlib import Path

# The folders _quarto.yml renders (project.render), plus index.qmd.
RENDERED = ["index.qmd", "paths/**/*.qmd", "courses/**/*.qmd", "resources/**/*.qmd", "about/*.qmd"]


def is_draft(text):
    """draft: true in the front matter: left out of project.render, so it doesn't publish."""
    front = re.match(r"---\n(.*?)\n---\n", text, re.S)
    return bool(front and re.search(r"^draft:\s*true\s*$", front[1], re.M))


def lessons_with_code():
    seen = set()
    for pattern in RENDERED:
        for qmd in sorted(Path(".").glob(pattern)):
            text = qmd.read_text(encoding="utf-8")
            if qmd not in seen and "```{python" in text and not is_draft(text):
                seen.add(qmd)
                yield qmd


def main():
    problems = []
    for qmd in lessons_with_code():
        frozen = Path("_freeze") / qmd.with_suffix("") / "execute-results" / "html.json"
        if not frozen.exists():
            problems.append(f"{qmd}: no frozen results ({frozen} is missing)")
            continue
        stored = json.loads(frozen.read_text(encoding="utf-8"))["hash"]
        actual = hashlib.md5(qmd.read_bytes()).hexdigest()
        if stored != actual:
            problems.append(f"{qmd}: changed since it was last rendered")

    if problems:
        print("These lessons need re-rendering before they can publish:\n")
        for p in problems:
            print("  " + p)
        print("\nRe-render each one with: uv run --project paths/<path> quarto render <lesson>.qmd")
        return 1
    print("All lessons' frozen results are up to date.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
