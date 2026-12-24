"""Build a lesson's companion Colab notebook from the lesson file.

Usage:
    python3 scripts/build_notebook.py paths/wrangling/python-basics.qmd

The lesson is the single source. The notebook gets:

- a header cell: Colab badge, title, what the notebook covers, a link back to
  the lesson, and how to run cells;
- one heading per topic section, linking to that section of the lesson;
- for each code block, the sentence before it in the lesson, then the code;
- anything inside a ::: {.notebook-only} block, in place: paragraphs become
  text cells, ```python blocks become code cells, and ::: {.answer} blocks
  become click-to-open answers (HTML <details>, hidden by default);
- the Practice exercises, each with an empty code cell and its answer, taken
  in order from the ::: {.answer} blocks in the notebook-only block after the
  list (an exercise whose answer is ::: {.answer .no-code} gets no code cell);
- the AI challenge with its checklist and an empty code cell;
- a closing cell pointing to the lesson's Check yourself quiz.

A {python} chunk labelled `site-only` (or `site-only-<name>`) runs only when the
website renders and is left out of the notebook. Use it for render setup, such
as `%xmode Minimal`, or for lesson code the notebook can't run, such as a
recorded AI reply whose file paths can't be pointed at GitHub (pair that one
with `#| echo: false` when the page already shows the code as a listing).

A ```{.python .needs-api-key} block is code that calls a model API with the reader's
own key. The website shows it as code, without running it (the lesson prints Brad's
recorded results after it). In the notebook it becomes a code cell tagged
`skip-execution`, so the weekly notebook test, which has no key, skips it; Colab
ignores the tag and runs it. It works inside a notebook-only block too, for a live
experiment the website only mentions.

A lesson marked `slow: true` in its front matter gets a notebook marked slow
(metadata "field_guide": {"slow": true}), which the regular notebook job skips.

Widgets are pointed to with a link, since they only run on the site. The
website drops notebook-only blocks (filters/notebook-only.lua).

Standard library only, so it runs anywhere Python 3 does.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://bradleyboehmke.github.io/ds-ai-field-guide/"
# Images load from GitHub, which serves them as soon as they're pushed.
RAW = "https://raw.githubusercontent.com/bradleyboehmke/ds-ai-field-guide/main/"
SKIP_SECTIONS = {"Check yourself", "What to avoid", "Going deeper", "Sources"}
WIDGET_NAMES = {
    "string-slicer": "string slicer",
    "compare-playground": "comparison playground",
    "goal-checker": "revenue goal calculator",
    "python-playground": "Python playground",
    "expand-cards": "set of cards with examples",
    "run-order": "run-order explorer",
    "markdown-practice": "Markdown practice box",
    "dataframe-explorer": "DataFrame explorer",
    "subset-explorer": "subsetting explorer",
    "import-explorer": "import explorer",
    "groupby-explorer": "groupby explorer",
    "summary-explorer": "summary explorer",
    "chain-stepper": "chain stepper",
    "array-explorer": "array explorer",
    "missing-explorer": "missing-values explorer",
    "column-explorer": "column explorer",
    "join-explorer": "join explorer",
    "pivot-explorer": "pivot explorer",
    "plot-explorer": "plot explorer",
    "image-explorer": "image explorer",
    "figure-explorer": "figure explorer",
    "segment-explorer": "segment explorer",
    "loop-stepper": "loop stepper",
    "call-binder": "call binder",
    "branch-tracer": "branch tracer",
    "if-runner": "if runner",
    "shuffle-explorer": "shuffle explorer",
    "fold-explorer": "fold explorer",
    "pipeline-explorer": "pipeline explorer",
    "tuning-explorer": "tuning explorer",
    "kmeans-explorer": "k-means explorer",
    "pca-explorer": "PCA explorer",
    "tree-explorer": "tree explorer",
    "boost-explainer": "boost Explainer",
    "bin-explorer": "bin explorer",
    "ice-explainer": "ICE Explainer",
    "shap-explainer": "SHAP Explainer",
    "squares-explainer": "squares Explainer",
    "selection-explainer": "selection Explainer",
    "distance-explainer": "distance Explainer",
    "descent-explainer": "descent Explainer",
    "bpe-explainer": "BPE Explainer",
    "sampler-explainer": "sampler Explainer",
    "budget-checker": "budget checker",
    "tier-cost": "cost calculator",
    "thinking-cost": "thinking-cost calculator",
    "guess-cost": "wrong-answer cost calculator",
}


def repo_data(text):
    """Point 'data/<file>' at GitHub when that file is in the repo's data/ folder.

    Lessons read data from the repo root; a notebook in Colab has no repo, so it
    reads the same file from GitHub instead. In an f-string, such as
    f"data/monthly_data/Month-{month:02d}.csv", only the folder part before the
    first brace is checked and swapped, so a path built in a loop works too.
    """
    text = re.sub(r"""(['"])data/([\w./-]+)\1""",
                  lambda m: m.group(1) + RAW + "data/" + m.group(2) + m.group(1)
                  if (ROOT / "data" / m.group(2)).exists() else m.group(0), text)
    return re.sub(r"""(\bf['"])data/((?:[\w.-]+/)+)(?=[^'"\n]*\{)""",
                  lambda m: m.group(1) + RAW + "data/" + m.group(2)
                  if (ROOT / "data" / m.group(2)).is_dir() else m.group(0), text)


def site_only(opts):
    """True for a chunk labelled site-only (or site-only-<name>): render setup the notebook leaves out."""
    label = re.search(r"^#\|\s*label:\s*(\S+)\s*$", opts, re.M)
    return bool(label) and re.fullmatch(r"site-only(-[\w-]+)?", label.group(1)) is not None


# ---------- parsing ----------

def front_matter(text):
    fm, body = text.split("\n---", 1)[0], text.split("\n---", 1)[1]
    get = lambda k: (re.search(rf'^{k}:\s*"?(.*?)"?\s*$', fm, re.M) or [None, ""])[1]
    return {"title": get("title"), "description": get("description"), "notebook": get("notebook"),
            "slow": get("slow") == "true"}, body


def parse(lines):
    """Parse lesson markdown into a flat-ish list of blocks."""
    blocks, i = [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
            continue
        if line.startswith("## "):
            blocks.append(("h2", line[3:].strip())); i += 1; continue
        if line.startswith("### "):
            blocks.append(("h3", line[4:].strip())); i += 1; continue
        m = re.match(r"^```\{?(\w+)", line)
        if m or line.startswith("```"):
            lang = m.group(1) if m else ""
            body = []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                body.append(lines[i]); i += 1
            i += 1
            if line.startswith("```{=html}"):
                blocks.append(("raw", "\n".join(body)))
            elif re.match(r"^```\{\.python\b[^}]*\.needs-api-key\b", line):
                blocks.append(("keyfence", "\n".join(body)))
            elif line.startswith("```{python}"):
                opts = [b for b in body if b.startswith("#|")]
                code = [b for b in body if not b.startswith("#|")]
                blocks.append(("chunk", "\n".join(code).strip("\n"), "\n".join(opts)))
            else:
                blocks.append(("fence", lang, "\n".join(body)))
            continue
        m = re.match(r"^(:{3,})\s*\{([^}]*)\}", line)
        if m:
            fence, attrs = m.group(1), m.group(2)
            depth, body = 1, []
            i += 1
            while i < len(lines):
                if re.match(r"^:{3,}\s*\{", lines[i]):
                    depth += 1
                elif re.match(r"^:{3,}\s*$", lines[i]):
                    depth -= 1
                    if depth == 0:
                        break
                body.append(lines[i]); i += 1
            i += 1
            classes = re.findall(r"\.([\w-]+)", attrs)
            title = (re.search(r'title="([^"]*)"', attrs) or [None, ""])[1]
            blocks.append(("div", classes, title, parse(body), body))
            continue
        if re.match(r"^(\d+\.|-) ", line):
            items, cur = [], None
            while i < len(lines):
                l = lines[i]
                if re.match(r"^(\d+\.|-) ", l):
                    cur = [l]; items.append(cur)
                elif l.startswith("   ") or (not l.strip() and i + 1 < len(lines) and lines[i + 1].startswith("   ")):
                    cur.append(l)
                elif not l.strip():
                    break
                else:
                    break
                i += 1
            blocks.append(("list", items))
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#{2,3} |```|:::|\d+\. |- )", lines[i]):
            para.append(lines[i]); i += 1
        if para:
            # A multi-line blockquote keeps its line breaks, so its blank "> " lines stay paragraph breaks.
            sep = "\n" if all(p.startswith(">") for p in para) else " "
            blocks.append(("para", sep.join(p.strip() for p in para)))
        else:
            i += 1
    return blocks


# ---------- converting ----------

def slug(heading):
    s = re.sub(r"[^\w\s.-]", "", heading.lower())   # Quarto keeps periods in ids
    return re.sub(r"\s+", "-", s.strip())


class Builder:
    def __init__(self, lesson_path):
        self.path = lesson_path
        rel = lesson_path.relative_to(ROOT).with_suffix(".html")
        self.url = SITE + str(rel)
        self.cells = []

    def link(self, href):
        if href.startswith(("http://", "https://", "#", "mailto:")):
            return href
        target = (self.path.parent / href).resolve()
        try:
            rel = target.relative_to(ROOT)
        except ValueError:
            return href
        return SITE + str(rel).replace(".qmd", ".html")

    def image(self, text):
        m = re.match(r"!\[[^\]]*\]\(([^)\s]+)\)", text)
        rel = (self.path.parent / m.group(1)).resolve().relative_to(ROOT)
        alt = (re.search(r'fig-alt="((?:[^"\\]|\\.)*)"', text) or [None, ""])[1].replace('\\"', "'")
        self.md(f"![{alt}]({RAW}{rel})")

    def md_text(self, text):
        text = re.sub(r"\]\(([^)\s]+)\)", lambda m: "](" + self.link(m.group(1)) + ")", text)
        text = re.sub(r"\{(?:[.#]|[\w-]+=)[^}]*\}", "", text)   # drop Quarto attributes like {download=...}
        return text.strip()

    def md(self, text):
        self.cells.append({"cell_type": "markdown", "metadata": {}, "source": text.strip("\n")})

    def code(self, text, raises=False, needs_key=False):
        text = repo_data(text)
        # raises-exception tells nbclient (and the weekly notebook test) the error is on purpose;
        # skip-execution tells it to skip a cell that needs an API key the test doesn't have.
        tags = ["raises-exception"] * raises + ["skip-execution"] * needs_key
        meta = {"tags": tags} if tags else {}
        self.cells.append({"cell_type": "code", "execution_count": None, "metadata": meta,
                           "outputs": [], "source": text.strip("\n")})

    def answer(self, blocks, label="Show answer"):
        parts = []
        for b in blocks:
            if b[0] == "fence":
                parts.append("```python\n" + repo_data(b[2]) + "\n```")   # answers get pasted into cells
            elif b[0] == "para":
                parts.append(self.md_text(b[1]))
            elif b[0] == "list":
                parts.append(self.md_text("\n".join("\n".join(it) for it in b[1])))
        body = "\n\n".join(parts)
        self.md(f"<details>\n<summary><b>{label}</b></summary>\n\n{body}\n\n</details>")

    def notebook_only(self, blocks):
        for b in blocks:
            if b[0] == "para":
                self.md(self.md_text(b[1]))
            elif b[0] == "fence":
                # A starter that errors on purpose ("fix this line") marks itself with #| error: true.
                lines = b[2].split("\n")
                raises = lines[0].strip() == "#| error: true"
                self.code("\n".join(lines[1:]) if raises else b[2], raises=raises)
            elif b[0] == "keyfence":
                self.code(b[1], needs_key=True)
            elif b[0] == "list":
                self.md(self.md_text("\n".join("\n".join(it) for it in b[1])))
            elif b[0] == "div" and "answer" in b[1]:
                self.answer(b[3])

    def header(self, meta, sections):
        badge = (f'<a href="{meta["notebook"]}" target="_parent">'
                 '<img src="https://colab.research.google.com/assets/colab-badge.svg" alt="Open In Colab"/></a>')
        self.md(badge)
        toc = "\n".join(f"{n}. [{s}]({self.url}#{slug(s)})" for n, s in enumerate(sections, 1))
        self.md(f"# {meta['title']}\n\n"
                f"The companion notebook for the [{meta['title']}]({self.url}) lesson. "
                f"{meta['description']}\n\n"
                "**How to use it**\n\n"
                "- Read each section of the lesson, then run its cells here. Each heading links back to its section.\n"
                "- Run a cell with **Shift + Enter**. Run them in order: later cells use variables from earlier ones.\n"
                "- **Try it** notes suggest a change to make. Predict the result before you run it.\n"
                "- **Your turn** cells are for your own code. Answers are hidden under **Show answer**: try first.\n"
                "- Lost track of what you've run? Click the cell you're on, then **Runtime → Run before** to rerun everything above it. "
                "(**Run all** stops at the cells that raise an error on purpose.)\n\n"
                f"**Sections**\n\n{toc}")

    def build(self, text):
        meta, body = front_matter(text)
        blocks = parse(body.split("\n")[1:])
        sections = [b[1] for b in blocks if b[0] == "h2" and b[1] not in SKIP_SECTIONS]
        self.header(meta, sections)

        section, prev_para = None, None
        for n, b in enumerate(blocks):
            kind = b[0]
            if kind == "h2":
                section = b[1]
                prev_para = None
                if section in SKIP_SECTIONS:
                    continue
                self.md(f"## [{section}]({self.url}#{slug(section)})")
                continue
            if section is None or section in SKIP_SECTIONS:
                continue
            if section == "Practice":
                self.practice(b, blocks, n)
                continue
            if kind == "h3":
                self.md(f"### {b[1]}")
            elif kind == "para" and b[1].startswith("!["):
                if prev_para:
                    self.md(self.md_text(prev_para))
                    prev_para = None
                self.image(b[1])
            elif kind == "para" and section == "AI in practice":
                self.md(self.md_text(b[1]))
                prev_para = None
            elif kind == "fence" and section == "AI in practice":
                self.md(f"```{b[1] or 'python'}\n" + b[2] + "\n```")
            elif kind == "para":
                prev_para = b[1]
            elif kind == "keyfence":
                if prev_para:
                    self.md(self.md_text(prev_para))
                self.code(b[1], needs_key=True)
                prev_para = None
            elif kind == "chunk" and site_only(b[2]):
                continue
            elif kind == "chunk":
                if prev_para:
                    self.md(self.md_text(prev_para))
                code = b[1]
                if "error: true" in b[2]:
                    code = "# This cell raises an error on purpose. Read the last line of the error.\n" + code
                self.code(code, raises="error: true" in b[2])
                prev_para = None
            elif kind == "raw":
                m = re.search(r'class="([\w-]+)"', b[1])
                if m:
                    name = WIDGET_NAMES.get(m.group(1), "example")
                    self.md(f"The lesson has an interactive {name} for this idea. "
                            f"[Open it in the lesson]({self.url}#{slug(section)}) to try it.")
            elif kind == "div" and "notebook-only" in b[1]:
                self.notebook_only(b[3])

        self.md(f"## Check yourself\n\nYou've run the whole lesson. Now take the "
                f"[Check yourself quiz]({self.url}#check-yourself) in the lesson, from memory, "
                "without scrolling back through this notebook.")
        return meta

    def practice(self, b, blocks, n):
        kind = b[0]
        if kind == "para" and not b[1].startswith("Once your"):
            self.md(self.md_text(re.sub(r"^Work these in the companion notebook\.\s*", "", b[1])))
        elif kind == "list":
            answers = []
            for later in blocks[n + 1:]:
                if later[0] == "h2":
                    break
                if later[0] == "div" and "notebook-only" in later[1]:
                    answers = [a for a in later[3] if a[0] == "div" and "answer" in a[1]]
                    break
            for k, item in enumerate(b[1]):
                text = re.sub(r"^\d+\.\s*", "", item[0]) + "\n" + "\n".join(l[3:] if l.startswith("   ") else l for l in item[1:])
                self.md(f"### Exercise {k + 1}\n\n" + self.md_text(text.strip()))
                if k >= len(answers) or "no-code" not in answers[k][1]:
                    self.code("# Your code here\n")
                if k < len(answers):
                    self.answer(answers[k][3])
        elif kind == "div" and "callout-ai-challenge" in b[1]:
            parts = []
            for x in b[3]:
                if x[0] == "para":
                    parts.append(self.md_text(x[1]))
                elif x[0] == "list":
                    parts.append(self.md_text("\n".join("\n".join(it) for it in x[1])))
            self.md(f"### {b[2]}\n\n" + "\n\n".join(parts))
            self.code("# Paste your AI assistant's code here, run it, then work through the checklist above.\n")
            for x in b[3]:
                if x[0] == "div" and "notebook-only" in x[1]:
                    for a in x[3]:
                        if a[0] == "div" and "answer" in a[1]:
                            self.answer(a[3], "Show one possible answer")


def main(path):
    lesson = (ROOT / path).resolve()
    builder = Builder(lesson)
    meta = builder.build(lesson.read_text())
    slug_name = re.search(r"/notebooks/([\w-]+)\.ipynb", meta["notebook"]).group(1)
    out = lesson.parent / "notebooks" / f"{slug_name}.ipynb"
    for k, c in enumerate(builder.cells):
        c["id"] = f"cell-{k:03d}"
        lines = c["source"].split("\n")
        c["source"] = [l + "\n" for l in lines[:-1]] + [lines[-1]]
    nb = {
        "cells": builder.cells,
        "metadata": {
            "colab": {"provenance": []},
            "kernelspec": {"display_name": "Python 3", "name": "python3"},
            "language_info": {"name": "python"},
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }
    if meta["slow"]:
        # A lesson marked slow: true loads a large library or model. The regular notebook
        # job skips notebooks marked slow, and `make test-slow-notebooks` runs them.
        nb["metadata"]["field_guide"] = {"slow": True}
    out.write_text(json.dumps(nb, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {out.relative_to(ROOT)} ({len(builder.cells)} cells)")


if __name__ == "__main__":
    for p in sys.argv[1:] or sys.exit(__doc__):
        main(p)
