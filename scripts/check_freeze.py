"""Fail if a lesson with code has no frozen results, or results older than its text.

The Publish site workflow runs no code: it renders lessons from the results
committed in _freeze/. Quarto stores an MD5 of the lesson file with those results.
When a lesson changes without being re-rendered, the hashes differ, Quarto tries
to run the code, and the publish build fails. This check catches that on the PR.

Quarto's hash covers only the file it renders, not files pulled in with
{{< include >}}. A deck that includes shared slides (the week 1 course decks include
paths/wrangling/slides/_getting-started.qmd) would publish old slides after the shared
file changed, with no error. So for each included file, this also checks that its
current text is in the frozen markdown, which Quarto stores with includes expanded.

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


INCLUDE = re.compile(r"\{\{<\s*include\s+(\S+)\s*>\}\}")


def included_files(qmd):
    """Files a page pulls in with {{< include >}}, and the files they include in turn."""
    found = []
    for ref in INCLUDE.findall(qmd.read_text(encoding="utf-8")):
        path = (qmd.parent / ref).resolve().relative_to(Path.cwd())
        found += [path] + included_files(path)
    return found


def has_code(qmd):
    return any("```{python" in f.read_text(encoding="utf-8") for f in [qmd, *included_files(qmd)])


def is_draft(text):
    """draft: true in the front matter: left out of project.render, so it doesn't publish."""
    front = re.match(r"---\n(.*?)\n---\n", text, re.S)
    return bool(front and re.search(r"^draft:\s*true\s*$", front[1], re.M))


def lessons_with_code():
    seen = set()
    for pattern in RENDERED:
        for qmd in sorted(Path(".").glob(pattern)):
            # Quarto renders no file whose name starts with "_"; those are only included.
            if qmd not in seen and not qmd.name.startswith("_") and has_code(qmd) and not is_draft(qmd.read_text(encoding="utf-8")):
                seen.add(qmd)
                yield qmd


def missing_lines(included, frozen_markdown):
    """Lines of an included file that aren't in the frozen markdown (code fences aside,
    since Quarto rewrites ```{python} as ```python)."""
    return [line for line in included.read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("```")
            and line.strip() not in frozen_markdown]


def main():
    problems = []
    for qmd in lessons_with_code():
        frozen = Path("_freeze") / qmd.with_suffix("") / "execute-results" / "html.json"
        if not frozen.exists():
            problems.append(f"{qmd}: no frozen results ({frozen} is missing)")
            continue
        result = json.loads(frozen.read_text(encoding="utf-8"))
        actual = hashlib.md5(qmd.read_bytes()).hexdigest()
        if result["hash"] != actual:
            problems.append(f"{qmd}: changed since it was last rendered")
            continue
        for included in included_files(qmd):
            if missing_lines(included, result["result"]["markdown"]):
                problems.append(f"{qmd}: {included}, which it includes, changed since it was last rendered")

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
