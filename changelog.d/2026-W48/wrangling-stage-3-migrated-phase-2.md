# Wrangling stage 3 migrated (Phase 2)

- **Lessons:** 4080 chapters 07–09 replace the Phase 1 placeholders `importing-data`, `dataframes` and `subsetting-data` in stage 3 (DataFrames and importing data). Prose and code are unchanged. Only these changed:
  - front matter
  - Colab and GitHub links
  - data download links now point at this repo's `data/` folder
  - "the techniques from Chapters 7–9" became "the techniques from the lessons in this stage"
- **Data paths:** the source book rendered from its `book/` folder, so lesson code reads `'../data/...'`, and the importing-data lesson teaches relative paths around exactly that. A hidden first chunk runs the lesson from `paths/`, so those paths reach the repo's `data/` folder and the text stays as written.
- **Companion notebooks:** `importing-data.ipynb`, `dataframes.ipynb` and `subsetting-data.ipynb`. Only the links in them changed.
- **Cheat sheet:** the module 3 cheat sheet is now `resources/cheatsheets/importing-and-subsetting.qmd`, linked from the Resources page.
