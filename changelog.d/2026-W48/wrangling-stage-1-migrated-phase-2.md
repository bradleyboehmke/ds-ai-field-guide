# Wrangling stage 1 migrated (Phase 2)

- **Lessons:** 4080 chapters 01–03 are now `intro-data-mining`, `preparing-for-code` and `python-basics` in wrangling stage 1. The prose and code are unchanged. Only these changed:
  - front matter added; the chapter's `# Title` line moved into it
  - Colab and GitHub links point at this repo
  - `@sec-anaconda-install` / `@sec-vscode-install` became links to the setup guides
  - "the ideas from Chapter 1" became "the ideas from this lesson"
  - the second of two figures both labeled `fig-anaconda` is now `fig-vscode` (a duplicate id in the source)
- **Companion notebooks:** `paths/wrangling/notebooks/preparing-for-code.ipynb` and `python-basics.ipynb`. Only the Colab badge in each first cell changed.
- **Resources:**
  - the setup appendices are now `resources/setup/anaconda.qmd` and `vscode.qmd`
  - the module 1 cheat sheet is now `resources/cheatsheets/python-basics.qmd`, its section links pointing at the lessons
  - the Resources page lists all six wrangling cheat sheets by name; unmigrated ones say "Coming soon" with no link
- **Rendering:** `make wrangling` runs a path's code in its own uv environment and stores the results in `_freeze/` (committed). `make site` then renders the whole site from those stored results.
- **Not in this step:** the week 1 deck, the week 1 lab and the module 1 overview. They belong to the course pages (Phase 3).
