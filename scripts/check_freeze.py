"""Fail if a lesson with code has no frozen results, or results older than its text.

The Publish site workflow runs no code: it renders lessons from the results
committed in _freeze/. Quarto stores an MD5 of the lesson file with those results.
When a lesson changes without being re-rendered, the hashes differ, Quarto tries
to run the code, and the publish build fails. This check catches that on the PR.

Quarto's hash covers only the file it renders, not files pulled in with
{{< include >}}. A deck that includes shared slides (the week 1 course decks include
paths/wrangling/slides/_getting-started-*.qmd) would publish old slides after the shared
file changed, with no error. So for each included file, this also checks that its
current text is in the frozen markdown, which Quarto stores with includes expanded:
every block of text, and the code of every cell that shows its code, in the same order.
A cell that hides its code (include: false, echo: false) leaves nothing to compare, so
re-render after editing one.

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


class MissingInclude(Exception):
    pass


def included_files(qmd):
    """Files a page pulls in with {{< include >}}, and the files they include in turn."""
    found = []
    for ref in INCLUDE.findall(qmd.read_text(encoding="utf-8")):
        path = (qmd.parent / ref.strip("\"'")).resolve()
        if not path.is_file():
            raise MissingInclude(f"{qmd}: includes {ref}, which doesn't exist")
        path = Path(path.relative_to(Path.cwd().resolve()))
        found += [path] + included_files(path)
    return found


def has_code(qmd):
    try:
        files = [qmd, *included_files(qmd)]
    except MissingInclude:
        return True  # main() reports it
    return any("```{python" in f.read_text(encoding="utf-8") for f in files)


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


CELL = re.compile(r"^```\{python\}[^\n]*\n(.*?)^```[ \t]*$", re.S | re.M)


def expected_blocks(text):
    """What an included file puts in the frozen markdown, in order.

    Text between code cells is kept word for word. A cell keeps its code without its
    #| option lines, unless it hides its code (include: false or echo: false). An
    include line is replaced by the other file, which is checked on its own.
    """
    blocks, pos = [], 0
    for cell in CELL.finditer(text):
        blocks.append(text[pos:cell.start()])
        lines = cell.group(1).splitlines()
        options = [l for l in lines if l.startswith("#|")]
        hidden = any(re.match(r"#\|\s*(include|echo):\s*false\s*$", l) for l in options)
        if not hidden:
            blocks.append("\n".join(l for l in lines if not l.startswith("#|")))
        pos = cell.end()
    blocks.append(text[pos:])
    return [part.strip() for block in blocks for part in INCLUDE.split(block)[::2] if part.strip()]


def stale_block(included, frozen_markdown):
    """The first block of an included file not found, in order, in the frozen markdown."""
    pos = 0
    for block in expected_blocks(included.read_text(encoding="utf-8")):
        found = frozen_markdown.find(block, pos)
        if found == -1:
            return block
        pos = found + len(block)
    return None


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
        try:
            included = included_files(qmd)
        except MissingInclude as err:
            problems.append(str(err))
            continue
        for path in included:
            block = stale_block(path, result["result"]["markdown"])
            if block is not None:
                first = block.splitlines()[0][:70]
                problems.append(f"{qmd}: {path}, which it includes, changed since it was last rendered"
                                f" (first difference near: {first!r})")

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
