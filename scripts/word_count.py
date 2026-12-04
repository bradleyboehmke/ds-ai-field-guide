"""Count each lesson's prose words, and flag em dashes and banned words.

The style guide targets 2,000-3,000 words of prose per lesson, and a voice pass
may make a lesson at most 10% longer, and only for reasoning. Code, front
matter, HTML, image markup and the Check yourself quiz don't count as prose.

Usage (from the repo root):
    python3 scripts/word_count.py                       every lesson in paths/
    python3 scripts/word_count.py paths/wrangling/joining-data.qmd
    python3 scripts/word_count.py --base main <lesson>  compare with a git ref

Banned words are flagged for a person to read, not failed: "just" is fine in
"just small enough to type", and not fine in "just run this".
"""

import argparse
import re
import subprocess
import sys
from pathlib import Path

BANNED = re.compile(r"\b(simple|simply|easy|easily|obvious|obviously|just)\b", re.I)
TARGET = (2000, 3000)
SPLIT_AT = 4500


def prose(text):
    """The lesson's text with everything that isn't prose removed."""
    text = re.sub(r"\A---\n.*?\n---\n", "", text, flags=re.S)
    text = re.sub(r"^```.*?^```", "", text, flags=re.S | re.M)
    text = re.sub(r"^::: \{\.check-yourself\}.*?^:::$", "", text, flags=re.S | re.M)
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)(\{[^}]*\})?", "", text)
    text = re.sub(r"\]\([^)]*\)", "]", text)
    text = re.sub(r"\{\{<.*?>\}\}", "", text)
    text = re.sub(r"^:::.*$", "", text, flags=re.M)
    text = re.sub(r"\{[.#][^}]*\}", "", text)
    return text


def words(text):
    return len(re.findall(r"[A-Za-z0-9][\w'’.,$%-]*", prose(text)))


def at_ref(ref, path):
    out = subprocess.run(["git", "show", f"{ref}:{path}"], capture_output=True, text=True)
    return out.stdout if out.returncode == 0 else None


def flags(text):
    body = prose(text)
    found = []
    dashes = body.count("—")
    if dashes:
        found.append(f"{dashes} em dash{'es' if dashes > 1 else ''}")
    for n, line in enumerate(body.splitlines(), 1):
        for m in BANNED.finditer(line):
            start = max(m.start() - 30, 0)
            found.append(f'"{m.group(0)}": …{line[start:m.end() + 30].strip()}…')
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("lessons", nargs="*", type=Path)
    parser.add_argument("--base", help="git ref to compare with, such as main")
    parser.add_argument("--flags", action="store_true", help="list each banned word in context")
    args = parser.parse_args()

    lessons = args.lessons or sorted(p for p in Path("paths").glob("*/*.qmd") if p.name != "index.qmd")
    for lesson in lessons:
        text = lesson.read_text(encoding="utf-8")
        n = words(text)
        note = ""
        if n > SPLIT_AT:
            note = "  over 4,500: consider splitting"
        elif n > TARGET[1]:
            note = "  over target"
        line = f"{n:>6,}  {lesson}"
        if args.base:
            old = at_ref(args.base, lesson)
            if old is not None:
                before = words(old)
                change = (n - before) / before * 100 if before else 0
                line += f"  (was {before:,}, {change:+.1f}%)"
                if change > 10:
                    note += "  more than 10% longer"
        found = flags(text)
        if found:
            note += f"  [{len(found)} flag{'s' if len(found) > 1 else ''}]"
        print(line + note)
        if args.flags:
            for f in found:
                print("          " + f)
    return 0


if __name__ == "__main__":
    sys.exit(main())
