# Migration plan

Phase 0b audit of BANA 4080, BANA 7025, BANA 7075, and ai-engineering-notes, with a destination for everything. Your answers to the open questions (2026-11-28) are recorded in [Decisions](#decisions) and applied throughout. Terms follow [GLOSSARY.md](GLOSSARY.md). The writing and slide style guides are separate files: [STYLE_GUIDE.md](STYLE_GUIDE.md) and [SLIDE_STYLE_GUIDE.md](SLIDE_STYLE_GUIDE.md).

**Audited (2026-11-28)**, from fresh read-only clones. They match your local copies.

| Repo | Commit | Notes |
|---|---|---|
| uc-bana-4080 | `c1169bb` | Week 14 slides rework |
| uc-bana-7025 | `199c4ea` | Week 5 lecture rework |
| uc-bana-7075 | `4d71584` | Redesign planning docs |
| ai-engineering-notes | `8b40383` | Stage 1 path |

## Summary

1. **The shared wrangling content is one copy in two places.** After normalizing course names, repo URLs, notebook numbers, and "midterm" vs "semester" project, the 7025 and 4080 chapters, cheat sheets, overviews, and Tuesday notebooks for weeks 1–6 are identical, except for three small edits. 4080's labs are slightly newer. 4080 as the source of truth holds. Details in [7025 vs 4080](#7025-vs-4080).
2. **The plan fits the content.** Each old module becomes one stage, so a stage's lessons, deck, lecture notebook, and lab move together, and both courses' week numbers stay as they are. See [Proposed stages](#proposed-stages).
3. **7075 joins the site this spring, as placeholders.** The ml-systems path gets its seven stages and the 7075 course page gets its weeks, all as placeholders. You migrate the redesigned chapters one at a time after that. See [BANA 7075](#bana-7075).
4. **The early-January deadline looks realistic for a faithful migration (Phase 2).** It's 34 chapters, 13 cheat sheets, 14 decks, and about 60 notebooks, and most of the work is mechanical: links, paths, and front matter. The rewrite (Phase 2b) is what takes time, and it can continue during the semester as planned.
5. **Still to settle:** three new questions that came out of your answers, in [Remaining questions](#remaining-questions), plus the redirect plan, which waits for your approval.

## Inventory

All counts come from BANA 4080 unless noted. "Week" is the 4080 week. 7025's weeks 1–7 are the same as 4080's weeks 1–7.

### Proposed stages

Each 4080 module becomes one stage. The module number is still the week number in both course pages, so nothing in either course's schedule moves.

**Data Wrangling with Python** (`paths/wrangling/`)

| Stage | Title (from the module) | Weeks |
|---|---|---|
| 1 | Getting started | 1 |
| 2 | The Python data science ecosystem | 2 |
| 3 | DataFrames and importing data | 3 |
| 4 | Manipulating data | 4 |
| 5 | Visualization and EDA | 5 |
| 6 | Automating repeated work | 6 |

**Machine Learning with Python** (`paths/ml/`)

| Stage | Title (from the module) | 4080 week |
|---|---|---|
| 1 | Introduction to machine learning | 8 |
| 2 | Regression | 9 |
| 3 | Classification | 10 |
| 4 | Tree-based models | 11 |
| 5 | Model optimization and validation | 12 |
| 6 | Unsupervised learning | 13 |
| 7 | Modern ML and where to go next | 14 |

> **Superseded for ml:** the ML path's stages are now topics, not 4080 weeks: nine stages, with 1–5 as a spine and 6–9 as branches. See [ADR 0003](docs/adr/0003-ml-stages-are-topics.md) and issue #2. The table above records the Phase 2 migration.

The prototype's placeholder stages ("Working with DataFrames", "Transforming data", "Tree-based models") get replaced by these.

### Book chapters → lessons

Every chapter is assigned reading in at least one course, so all of them start as **core** lessons. Extension lessons come later, out of "Going deeper" material. Slugs drop the number and keep the topic.

| 4080 file | Title | → Path / stage | New slug |
|---|---|---|---|
| `01-intro-data-mining` | Introduction | wrangling / 1 | `intro-data-mining` |
| `02-preparing-for-code` | Setting Up Your Python Environment | wrangling / 1 | `preparing-for-code` |
| `03-python-basics` | Python Basics | wrangling / 1 | `python-basics` |
| `04-jupyter` | Getting Started with Jupyter Notebooks | wrangling / 2 | `jupyter-notebooks` |
| `05-data-structures` | Introduction to Data Structures | wrangling / 2 | `data-structures` |
| `06-libraries` | Packages, Libraries, and Modules | wrangling / 2 | `libraries` |
| `07-importing-data` | Importing Data and Exploring DataFrames | wrangling / 3 | `importing-data` |
| `08-dataframes` | Deeper Dive on DataFrames | wrangling / 3 | `dataframes` |
| `09-subsetting` | Subsetting Data | wrangling / 3 | `subsetting-data` |
| `10-manipulating-data` | Manipulating Data | wrangling / 4 | `manipulating-data` |
| `11_aggregating_data` | Summarizing Data | wrangling / 4 | `aggregating-data` |
| `12-joining-data` | Relational Data | wrangling / 4 | `joining-data` |
| `13-data-viz-pandas` | Intro to Data Visualization with Pandas | wrangling / 5 | `data-viz-pandas` |
| `14-advanced-data-viz` | Advanced Data Visualization | wrangling / 5 | `advanced-data-viz` |
| `15-exploratory-data-analysis` | Exploratory Data Analysis | wrangling / 5 | `exploratory-data-analysis` |
| `16-control-statements` | Conditional Statements | wrangling / 6 | `control-statements` |
| `17-iteration-statements` | Repeating Work with Loops | wrangling / 6 | `iteration-statements` |
| `18-functions` | Writing Your Own Functions | wrangling / 6 | `functions` |
| `19-intro-ml-ai` | Introduction to ML and AI | ml / 1 | `intro-ml-ai` |
| `20-before-we-build` | Before You Build | ml / 1 | `before-you-build` |
| `21-correlation-regression` | Correlation and Linear Regression | ml / 2 | `linear-regression` |
| `22-regression-evaluation` | Evaluating Regression Models | ml / 2 | `regression-evaluation` |
| `23-logistic-regression` | Logistic Regression | ml / 3 | `logistic-regression` |
| `24-classification-evaluation` | Evaluating Classification Models | ml / 3 | `classification-evaluation` |
| `25-decision-trees` | Decision Trees | ml / 4 | `decision-trees` |
| `26-random-forests` | Random Forests | ml / 4 | `random-forests` |
| `27-feature-importance` | Feature Importance | ml / 4 | `feature-importance` |
| `28-cross-validation` | Cross-validation | ml / 5 | `cross-validation` |
| `29-hyperparameter-tuning` | Hyperparameter Tuning | ml / 5 | `hyperparameter-tuning` |
| `30-feature-engineering` | Feature Engineering | ml / 5 | `feature-engineering` |
| `31-clustering` | Unsupervised Learning and Clustering | ml / 6 | `clustering` |
| `32-dimension-reduction` | Dimension Reduction with PCA | ml / 6 | `dimension-reduction` |
| `33-modern-ml-algorithms` | Modern ML Algorithms | ml / 7 | `modern-ml-algorithms` |
| `34-ml-roadmap` | The ML Roadmap | ml / 7 | `ml-roadmap` |

**Size:** chapters run from 226 to 2,215 lines. The ML chapters are long: 24–31 are all over 1,000 lines, and `31-clustering` is 2,215. Splitting long chapters is a rewrite decision, so it waits for Phase 2b.

**Other book pages:**

| 4080 file | → Destination | Notes |
|---|---|---|
| `module-NN-overview` (14) | `weeks:` entries on the course pages | Tables become front-matter data; prose intros become each week's `intent` and `objectives`. |
| `module-07-overview` | 4080 course page, week 7 (project row) | It links the midterm project template. |
| `module-NN-cheatsheet` (13) | `resources/cheatsheets/<topic>.qmd` | Named by topic, not number (see below). |
| `99-anaconda-install`, `99-vscode-install` | `resources/setup/anaconda.qmd`, `resources/setup/vscode.qmd` | Colab is how lessons share code; these guides cover the local setup you also recommend (decision 10). |
| `index.qmd` | Course page intros | The 4080 and 7025 welcome pages become the top of each course page. |
| `references.qmd` + `references.bib` | `resources/references.qmd`, with the bib at the repo root | Only 4080 uses citations; check how many. |
| `summary.qmd` | Drop | Three lines, not in `_quarto.yml`. |
| `book/images/` (7.7 MB) | `paths/<path>/images/` | Split by which lessons use each image. |

**Cheat sheet names** (a fix to the Resources placeholder, which lists five wrangling sheets; there are six):

| Module | → Slug |
|---|---|
| 1 | `python-basics` |
| 2 | `notebooks-data-structures` |
| 3 | `importing-and-subsetting` |
| 4 | `manipulating-data` |
| 5 | `visualization-eda` |
| 6 | `control-flow-functions` |
| 8 | `ml-framing` |
| 9 | `regression` |
| 10 | `classification` |
| 11 | `tree-models` |
| 12 | `model-tuning` |
| 13 | `unsupervised` |
| 14 | `modern-ml` |

### Notebooks, labs, and slides

**Companion notebooks** (`notebooks/examples/`, 36 files) go to `paths/<path>/notebooks/<slug>.ipynb`, one per lesson, matching the template's `notebook:` link. Six other files there need a decision:

- `example_notebook` and `example_homework_notebook` are used by the week 2 deck and lab, and moved to `paths/wrangling/notebooks/`. `my_first_script.py` was used by `04-jupyter`; stage 2 removed it, since the Jupyter Notebooks lesson now writes its own script with `%%writefile`.
- `tutorial_deep_learning_basics` is linked from `33-modern-ml-algorithms` and the module 14 overview. It becomes an extension lesson in ml stage 7, marked `slow` (decision 9).
- `wk03_data_detective` and `wk04_data_detective` aren't referenced anywhere, so they stay behind (decision 3).

Each old week's material, and where it goes:

| Week | Deck | Lecture notebook | Lab |
|---|---|---|---|
| 1 | `week-01` (+ `week-01-lab`) | none | `lab-01-intro` |
| 2 | `week-02` | `week-02-lecture` | `lab-02-data-structures` |
| 3 | `week-03` | `week-03-lecture` | `lab-03-dataframes` |
| 4 | `week-04` | `week-04-lecture` | `lab-04-manipulation` |
| 5 | `week-05` | `week-05-lecture` | `lab-05-project-ideation` (+ unused `lab-05-visualization`) |
| 6 | `week-06` | `week-06-lecture` | none (project work time) |
| 7 | none | none | none (midterm project) |
| 8 | `week-08` | none | `lab-08-intro-ml` |
| 9 | `week-09` | `week-09-lecture` | `lab-09-regression` |
| 10 | `week-10` | `week-10-lecture` | `lab-10-classification` |
| 11 | `week-11` | `week-11-lecture` | `lab-11-trees` |
| 12 | `week-12` | `week-12-lecture` | `lab-12-model-tuning` |
| 13 | `week-13` | `week-13-lecture` | `lab-13-clustering` |
| 14 | `week-14` | none | none (`masters_extra_credit` isn't linked from any page) |

**Destinations:**

- **Material shared by both courses** (decks, lecture notebooks, labs for weeks 2–6 and 8–13) goes under the path, named by stage, not by week:
  - deck: `paths/<path>/slides/<stage-slug>.qmd`
  - lecture notebook: `paths/<path>/lectures/<stage-slug>.ipynb`
  - lab: `paths/<path>/labs/<stage-slug>.ipynb`

  Course pages link to them, so 7025 and 4080 share one copy.
- **Material that belongs to one course** goes under that course:
  - week 1 decks (they introduce different courses and TAs)
  - the week 5 project-ideation lab (its Canvas group wording differs)
  - week 14 (wrap-up, reflection, final project launch)
  - homework, projects, and quizzes

  Location: `courses/<course>/slides/`, `courses/<course>/labs/`, `courses/<course>/assignments/`.

  I need to split the week 1 deck: its chapters 1–3 content is shared, but its intro slides aren't.

**Done for weeks 1–6 (#19, 2026-12-03).** The wrangling stage slugs are `getting-started`, `data-science-ecosystem`, `dataframes-and-importing`, `manipulating-data`, `visualization-and-eda` and `automating-work`. Each stage has a deck in `paths/wrangling/slides/`; stages 2–6 have a lecture notebook in `paths/wrangling/lectures/`, and stages 1–4 a lab in `paths/wrangling/labs/`. The stage 1 deck holds the week 1 deck's shared chapter 1–3 slides plus the Python basics slides from `week-01-lab`. Both course pages link weeks 1–6 to them. The course-specific week 1 intro decks and the week 5 project-ideation lab are still to come (#21).

**Slide infrastructure:** `slides/styles.css` (290 lines in 4080; 7025's 18-line copy is older) and `slides/images/` move to `slides/` at the repo root, and the extensions in 4080's `slides/_extensions/` (appearance, highlight-text, timer) move to `_extensions/` at the repo root. All of it is shared by every deck. See [Slides](#slides).

### Assignments, projects, and data

| Item | 4080 | 7025 | → Destination |
|---|---|---|---|
| Homework notebooks | weeks 2, 4, and 5 (proposal) | the same, with small wording changes | `courses/<course>/assignments/` |
| Midterm project template | `assignments/midterm-project/midterm-project.ipynb` | `.qmd` version | `courses/bana-4080/assignments/` |
| Semester project | n/a | `project/semester-project-overview.qmd` (6 checkpoints) | `courses/bana-7025/project.qmd` |
| Project checkpoint notebooks | n/a | `notebooks/project-checkpoints/` has only a README | New work for both courses, separate from the labs (decision 2) |
| Quizzes (Canvas source) | weeks 1, 2, 4, 5, 6 | identical | `instructor/<course>/quizzes/`, kept local and out of git (decision 4) |
| Discussion prompts | README only | 5 prompts | `instructor/bana-7025/discussions/`, kept local and out of git (decision 4) |
| `planning/` (templates, Canvas docs, midterm rubric) | yes | n/a | Stays in 4080. It's instructor-facing. The templates feed the style guides. |
| `instructor/`, answer keys | gitignored | gitignored | Never migrated. |

**Data** (`data/`):

- **Size:** 4080's folder is 66 MB and 7025's is 52 MB. The biggest files are `transactions.csv` (7 MB), `completejourney/transactions.csv` (7.3 MB), and `product.csv` (6.4 MB). All are under GitHub's per-file limit.
- **Proposal:** one `data/` at the repo root, because Ames and Complete Journey are used in both paths. Datasets that only one lesson uses can stay there too. Nothing needs an external cache yet.
- **Not used by 7025's content** (12 files): `adult-census.csv`, `ames_clean.csv`, `blood_transfusion.csv`, `boston.csv`, `chinook.db`, `energy_consumption.csv`, `heart_data_dictionary.csv`, `json_example.json`, and `untidy1–4.csv`. I'll leave them out unless you say otherwise. `chinook.db` looks like it was meant for a SQL import example.

### ai-engineering-notes

**Contents:**

- **Published write-ups:** 8 dictionary entries, all Stage 1 (LLM mechanics), each 1,300–4,600 words of prose:
  - `token`
  - `tokenizer`
  - `next-token-prediction`
  - `context-window`
  - `base-model`
  - `reasoning-model`
  - `model-tier`
  - `sampling`
- **Samples only:** the topics, essays, prototypes, and tools sections. There are no real pages there yet.
- **Code and assets:**
  - **Interactive widgets:** `dictionary/widgets/`.
  - **Experiment scripts and notebooks:** `learning/llm-mechanics/experiments/`. These make live API calls and need an Anthropic API key.
  - **Site machinery:** filters, check scripts, and tests (`tests/`, `scripts/`) that validate front matter and views.

**Destinations** (when it migrates, not now):

- **Dictionary entries:** each becomes one lesson, restyled to [STYLE_GUIDE.md](STYLE_GUIDE.md) (no Definition callout), except `token` and `tokenizer`, which merge into one Tokens lesson. Stage 1 order: Tokens, Next-token prediction, Sampling, Context window, Model tiers (core), with Base model and post-training (extends Next-token prediction) and Reasoning models (extends Model tiers). There is no separate dictionary: the term auto-linker links a term to the lesson that teaches it. Spec in #29.
- **Front matter:**
  - `theme` + `stage` map to the path's stages, per [ADR 0001](docs/adr/0001-ai-engineering-themes-become-stages.md) and [ADR 0010](docs/adr/0010-ai-engineering-stages-stay-themes.md).
  - Leader content carries over as `## Leading this` only where a leader would act on it (decision 12).
- **Visuals:** the SVGs and widgets are restyled to the style guide (palette, dark mode, a code strip on every widget, recorded draws instead of browser randomness), and each lesson gains the new illustrations and Explainers listed in #29.
- **Experiments:** each notebook's code moves into its lesson, and the lesson notebook is built from the lesson. The lesson page shows Brad's results: he renders it with his key, through the record-and-replay wrapper (`paths/ai-engineering/src/field_guide_llm`), so re-rendering replays his saved replies. The notebook calls `anthropic` directly with the reader's own key. A reader without one runs the cells that need no key and reads the lesson for Brad's results, as a callout says (changed 2026-12-10, #223).

**Learning stays behind (2026-12-09).** ai-engineering-notes is now a learning-only repo: a scheduled job writes a daily Study there, and its published site retires once the dictionary entries above have moved here. New write-ups start from a "Write up: <topic>" issue in this repo that links the Studies and learning records they draw on, and are drafted here by an agent from Brad's direction, then reviewed by Brad (decision 11). See ai-engineering-notes [ADR-0003](https://github.com/bradleyboehmke/ai-engineering-notes/blob/main/docs/adr/0003-learning-here-publishing-in-the-field-guide.md).

**One rule stays behind.** ai-engineering-notes' CLAUDE.md says you write the first draft of every topic and dictionary page, and an agent never does. That rule stays in ai-engineering-notes, where drafting is how you learn. It doesn't come here: in the ai-engineering path an agent drafts from your direction and you review (decision 11, changed 2026-12-10).

### BANA 7075

**Current state:**

- **Book:** 13 chapters plus an appendix, split into Laying the Foundation, DataOps, ModelOps, DevOps, and Human Elements.
- **Slides and code:** 7 decks, with rendered HTML and `_files/` committed. There's also `DataOps/` and `ModelOps/` code: the apple-demand system with its MLflow runs committed, FastAPI, Streamlit, and Docker.
- **Environment:** conda (`bana7075.yml`).
- **Last content change:** March 2025.

**The redesign is in progress and has its own plan:**

- **Plan documents:** `revamp_spec.md` and `planning/` (curriculum map, decision log, backlog, roadmap).
- **Reference system:** a new repo, `uc-bana-7075-reference-system` (Rossmann forecasting, see that repo's ADR 0001), was being worked on as recently as 2026-11-25.
- **Schedule:** the roadmap runs from Nov 30 to the first day of class on **2027-03-01**. Its pilot module (Week 2, DataOps) is planned for Jan 4–15.
- **Content impact:** the hands-on sections of chapters 04 and 06–09 will be rewritten against the new reference system.
- **Weekly structure:** each week follows Learn It / See It / Try It / Apply It / Build It.

**Decision: placeholders now, chapters one at a time later** (decision 8 and question A).

- **What gets built now:** the ml-systems path's seven stages, one per redesigned week, with titles and intents from the 7075 redesign's curriculum (`revamp_spec.md` § 7), and a 7075 course page with seven week rows. Both are marked as placeholders.
- **What happens later:** you migrate the redesigned chapters into those stages one at a time, on the 7075 roadmap's schedule. There's no faithful-copy baseline of the current 7075 book.
- **What stays outside:** the reference system stays its own repo (`uc-bana-7075-reference-system`), and lessons link into it. The 7075 roadmap and backlog stay the plan for what gets written.
- **Leader content belongs here** (decision 12). 7075 serves MBA and AI certificate students who will manage ML systems, so its lessons can carry "Leading this" sections, as ai-engineering-notes does.
- **Structure:** 7075's per-week Learn It / See It / Try It / Apply It / Build It framework maps onto the lesson sections: Learn It becomes the Concept, See It and Try It become Hands-on, and Build It becomes extension lessons. Worth checking against STYLE_GUIDE.md when the first chapter moves.

> **Superseded for the stages:** the ml-systems path's stages are now topics, not 7075 weeks: eight stages, with 1–5 as a lifecycle spine and 6–8 as branches, plus "What's next". See [ADR 0008](docs/adr/0008-ml-systems-stages-are-lifecycle-topics.md) and issue #216. The 7075 course page maps its weeks onto them in its own order (the week rows are filled in later).

## 7025 vs 4080

For weeks 1–6, 7025 and 4080 differ only in the places listed below.

**Identical once course names, repo URLs, notebook numbers, and the project name are normalized:**

- all 18 chapters
- all 6 cheat sheets
- the 2 setup appendices
- `references.qmd`
- Tuesday notebooks for weeks 3–6
- quizzes

**Real differences:**

| Item | Difference | Resolution |
|---|---|---|
| `05-data-structures` | An example tuple: `('UC', 'BANA', '4080')` vs `'7025'` | Make it course-neutral. |
| `15-exploratory-data-analysis` | 4080: "This week's lab is where you will draft your midterm project proposals…" 7025: "Before your next project checkpoint…" | Make the lesson neutral and move each course's sentence to its course page. |
| `module-06-overview` | The Lab section is placed differently; same text | None. Overviews become course-page data. |
| `module-02-cheatsheet` | 7025 links `#code-execution-state-state`, which is a broken anchor; 4080 has it right | 4080 wins. |
| Notebook numbering | 7025 numbers its companion notebooks one lower (`05_libraries` = 4080's `06_libraries`). Contents are identical apart from saved outputs and the Colab badge | Moot. Notebooks are renamed by slug. |
| Labs 1–4 | 4080's are newer: links to the chapters, "Module 8" instead of "Module 7" for scikit-learn, and a progress tracker in lab 4 | 4080 wins. The scikit-learn "Module N" note becomes a link to the ml path. |
| Lab 5 (project ideation) | Canvas group wording: "Mid-Term Project" vs "Project Groups" | Each course keeps its own copy (course-specific). |
| Week 1 slides | Different courses: Data Mining vs Data Wrangling framing, a TA slide in 4080 | Course-specific decks. |
| Week 2–6 slides | 6–69 differing lines each after normalizing; 4080's `styles.css` is 290 lines vs 7025's 18 | Use 4080's decks and CSS; compare week 2 by hand in Phase 2. |
| Week 2 homework | 4080 numbers it "Homework 1" and adds an emoji header; 7025 adds a Colab badge and clearer submit steps | Course-specific; keep both. |
| Tuesday README | Wording | Not migrated. |
| Semester project (7025 only) | Complete Journey project with 6 weekly checkpoints | 7025 course page. Checkpoint notebooks don't exist yet. |
| AI Tutor (7025 only) | See below | |
| Python environment | 7025 has `pyproject.toml` + `uv.lock` (pandas ≥ 3.0.3); 4080 pins `requirements.txt` (pandas 2.3.0) | See [Dependencies](#dependencies-per-path). |

**A history note, flagged as the kickoff asks.** 4080's own `MIGRATION-SPEC.md` copied weeks 1–7 *from* 7025 into 4080. So 7025 was the source for the shared chapters when that spec was written. Since then, 4080 has the newer labs and the correct cheat sheet anchor, and everything else is identical. Using 4080 as the source loses nothing.

### The AI Tutor

**How it's set up in 7025:**

- `tutor/` holds configuration only, in four files:
  - **Allowed sources:** `allowed_sources.yml` lists the book, slides, example and Tuesday notebooks, labs (problem statements only), and the project overview.
  - **Restricted sources:** `restricted_sources.yml` blocks instructor files, answer keys, solutions, graded project materials, and the tutor config itself.
  - **Indexing settings:** `indexing_config.yml` sets 512-token chunks with 64 overlap, skips cell outputs, and tags each chunk by module and week.
  - **System prompt:** `system_prompt.md` sets the persona and the rules for graded work.

**What's missing:**

- **No index builder or front end.** The README says to run `python tutor/build_index.py`, but that script isn't in the repo. Neither is any front end. CLAUDE.md mentions "optional Vercel".
- **The book's link to it doesn't work.** The 7025 welcome page links to `tutor/`, which isn't a page in the book, so that link likely 404s.
- **Stale chapter names.** `indexing_config.yml` lists module 5 as `14-data-viz-matplotlib` and `15-data-viz-bokeh`, which aren't the current chapter names.

**What it would need here:**

- **Sources:** paths into the new layout, scoped per course. 7025 would get wrangling stages 1–6, its lecture notebooks and labs, and its course folder.
- **Metadata:** each chunk tagged by path, stage, and lesson slug instead of module.
- **Build step:** the missing index builder, plus wherever it's hosted.

**Decision: don't migrate it** (decision 5). It was never implemented, so the configuration stays in the 7025 repo and nothing comes over.

## Breakage risks

| Risk | Scale (4080) | Fix in Phase 2 |
|---|---|---|
| Cross-chapter links like `[text](10-manipulating-data.html)` | 75 | Mechanical rewrite with the slug table above. |
| `@sec-` / `@fig-` cross-references | 6 uses in 3 files. 5 point at other chapters: `@sec-anaconda-install` and `@sec-vscode-install` ×2 each, `@sec-importing-data`. `@fig-pca-2d-intuition` is in the same chapter | Cross-page `@sec-` refs don't work in a website. Replace them with links. Same-page `@fig-` keeps working. |
| Numbered references ("Chapter 26", "Module 8", "Week 1") | About 60 mentions in 11 chapters, mostly ML (24: 18, 28: 12, 27: 7, 29: 6) | Rewrite each as a link to the lesson. "Module N" becomes the stage name. |
| Colab links into `uc-bana-4080/blob/main/...` | About 160 across chapters, overviews, notebook badges, labs, and homework | Rewrite to `ds-ai-field-guide/blob/main/paths/<path>/...`. The notebook's own badge must match its new path. |
| Raw GitHub data URLs (`raw.githubusercontent.com/.../uc-bana-4080/.../data/...`) | About 20, in chapters, notebooks, labs, and slides (Colab needs URLs) | Rewrite to the new repo. The old URLs keep working while the old repo stays up, which is a safety net, not a plan. |
| Relative data paths (`../data/ames_raw.csv`) | About 30, mostly in chapters | Lessons sit one level deeper (`paths/<path>/`), so `../../data/`. Or set `execute-dir: project` and use `data/...`, which is my preference because it moves cleanly. |
| Slide links (`../slides/week-NN.html`) in overviews | 15 | Become `lecture: slides:` entries on course pages. |
| Book-only `_quarto.yml` settings | `number-depth: 2`, chapter numbering, `book.chapters`, `callout-appearance: simple`, `code-link: true`, the `flatly` / `superhero` themes, the `twitter` share button | Numbering is dropped (no global numbers). Keep `code-link: true`. The cosmo/darkly theme is already chosen. `callout-appearance: simple` would change how the AI callouts look, so I'll leave it off. |
| Execution model | 4080 runs every chunk on every render (no freeze), and its weekly CI is a full render as a dependency check | `freeze: auto` with `_freeze/` committed. The first render must run every lesson once in the path's environment. Tests (`nbmake`) take over the dependency check in Phase 4. |
| Slide decks are `self-contained: true` | The 4080 site is about 150 MB, mostly decks. Its workflow publishes with `force_orphan` for this reason | Inside one website, decks can share the reveal.js library instead of each carrying a copy. Turn `self-contained` off unless a deck must work offline. |
| `execute-dir: file` in slides, `eval: false` at the 7025 root | Settings differ by folder | One set in the path's `_metadata.yml`. |
| The timer extension script is pasted into every timer slide | Inline `<script src="_extensions/produnis/timer/timer.js">` | The relative path changes when decks move to `paths/<path>/slides/`. |
| `from google.colab import files` in `07-importing-data` | 1 | Must stay `eval: false` (it only runs in Colab). |

## Dependencies per path

**What's used** (imports in chapters, notebooks, labs, and slides):

| Path | Packages | Network | Secrets | Slow |
|---|---|---|---|---|
| wrangling | pandas, numpy, matplotlib, seaborn, bokeh, plotly (1 use), openpyxl (Excel import), completejourney-py, jupyter | Yes: `completejourney_py.get_data()` downloads at run time; 2 chapters read CSVs from URLs | None | None |
| ml | scikit-learn, pandas, numpy, matplotlib, seaborn, plotly (slides), scipy, ISLP (bundled datasets via `load_data`), xgboost and optuna (`33-modern-ml-algorithms` only), completejourney-py | Yes: completejourney-py; `fetch_california_housing` downloads on first use | None | Likely: 28 and 29 run `GridSearchCV` and `RandomizedSearchCV` about 30 times each, and 33 runs optuna and xgboost. Mark `slow` once timed. |

`requirements.txt` also lists torch, pytorch-lightning, lifelines, pygam, and statsmodels. The chapters don't import any of these directly. ISLP pulls in some of them, and `tutorial_deep_learning_basics.ipynb` presumably uses torch.

**Versions currently implied:**

| | 4080 (`requirements.txt`, CI on Python 3.12) | 7025 (`pyproject.toml` / `uv.lock`, Python ≥ 3.11) | 7025 CI |
|---|---|---|---|
| pandas | 2.3.0 | ≥ 3.0.3 | `requirements.txt`: pandas ≥ 2.0 |
| numpy | 2.0.2 | ≥ 2.4.6 | ≥ 1.24 |
| scikit-learn | 1.7.1 | ≥ 1.9.0 | ≥ 1.3 |
| matplotlib | 3.9.4 | ≥ 3.11.0 | ≥ 3.7 |
| bokeh | 3.4.3 | ≥ 3.9.1 | 3.4.3 |
| seaborn | 0.13.2 | ≥ 0.13.2 | ≥ 0.12 |
| xgboost / optuna | 3.1.1 / 4.5.0 | n/a | n/a |

**The conflict:**

- **The two courses disagree.** 4080's content is rendered and checked weekly against pandas 2.3. 7025's lock file resolves pandas 3, but its CI installs from `requirements.txt`, so 7025's published site was probably also built on pandas 2.x.
- **pandas 3 breaks old code.** Copy-on-write is on by default and the string dtype is new, so chained assignment and some `inplace=` patterns behave differently.
- **Recommendation:**
  - Start the wrangling and ml environments on 4080's working versions (pandas 2.3.x and friends), with Python 3.12.
  - Get every lesson green.
  - Then make the pandas 3 upgrade one tested PR, not part of the migration (decision 1). Revised 2026-12-04: that PR waits until Colab's default runtime ships pandas 3 (#25).

## Redirect plan

Proposed only. Nothing will be done until you approve it.

**What breaks:**

- **Old URLs:**
  - `bradleyboehmke.github.io/uc-bana-4080/book/<file>.html` and `.../slides/week-NN.html`
  - the same pattern for 7025
- **Who still has them:** Canvas pages from past terms, students' bookmarks, and links between old chapters.
- **Why the new site can't fix this alone:** the old URLs live in other repos, so Quarto `aliases` on new pages can't catch them. Aliases only redirect paths within the same site.
- **What keeps working regardless:** Colab links keep working as long as the old repos keep their files.

**Proposal:**

1. **Before Spring (Phase 2):** the new site goes live. You point Spring 2027 Canvas at the new course pages. The old sites stay exactly as they are.
2. **Redirect stubs in the old repos, when you approve:**
   - **A redirect map** in each old repo, `redirects.csv` with columns `old path, new URL`, generated from the slug tables in this plan.
   - **A script that writes stub pages** into `docs/` after render. Each stub uses a meta refresh plus a `rel=canonical` link to the new URL, and says "This page has moved" with a link.
   - **What each old page points to:**

     | Old page | New URL |
     |---|---|
     | chapter | its lesson |
     | `module-NN-overview` | the course page's week row (`#week-N`) |
     | `week-NN` slides | the new deck |
     | `index.html` | the course page |
     | cheat sheets | the new cheat sheet |

   - **Where it happens:** in the old repos' `publish-book.yml`. The source stays in place, so Colab links into those repos still work.
3. **Later:** archive the old repos read-only once a full term has passed with no traffic you care about.

**The new site needs one thing for this:** course week rows need stable anchors (`id="week-3"`). That's a small change to `filters/views.lua` in Phase 3.

**Lesson URLs inside the new site** are slug-based and stable. Week and stage numbers aren't in them, so renumbering later doesn't break links. If a slug changes later, add an `aliases:` entry to that lesson.

## Slides

**Recommendation: one deck per stage, living in the path.** Course pages link to decks, so 7025 and 4080 share one copy of weeks 2–6.

- **Why per stage:** today's decks are per week, and each covers one module's 2–3 chapters in about 75–90 minutes. With stages = modules, "one deck per stage" is the current practice unchanged. A deck per lesson would be 2–3 times as many decks and would break the Tuesday flow (see [SLIDE_STYLE_GUIDE.md](SLIDE_STYLE_GUIDE.md)).
- **Where:**
  - decks: `paths/<path>/slides/<stage-slug>.qmd`, each with its lecture notebook in `paths/<path>/lectures/`
  - shared CSS and images: `slides/` at the root; extensions: `_extensions/` at the root, where Quarto finds them from any deck folder
  - course-specific decks (week 1 intros, 4080 week 14): `courses/<course>/slides/`
- **How:** rendered by the website project itself, so there's no separate `render-slides.sh` step. Each deck sets `format: revealjs` in its front matter.
- **Linked from:** the course page's `lecture:` slot (already built) and a "Slides" link on each stage row of the path index (Phase 3).
- **Per-course footer text:** decks currently say "BANA 4080 | Week 12". Shared decks would say the path and stage instead, for example "Machine Learning with Python · Stage 5".

## Decisions

Your answers from the review page, 2026-11-28. "Accepted" means my recommendation stands.

| # | Question | Decision |
|---|---|---|
| 1 | pandas version | **Accepted.** Start on 4080's pins (pandas 2.3.x, Python 3.12). Upgrade to pandas 3 later as one tested PR. **Revised 2026-12-04:** stay on pandas 2.3.0 until Colab's default runtime moves to pandas 3. Colab runs pandas 2.2.3, and lessons should show what students see there (#25). |
| 2 | Project checkpoints | **Changed.** Checkpoints were meant for *both* 7025 and 4080 and were never built. Add them to both courses, separate from the weekly labs, as their own slot on each course page. |
| 3 | Unused 4080 files | **Accepted.** `lab-05-visualization`, `masters_extra_credit`, `wk03_data_detective` and `wk04_data_detective` stay behind. |
| 4 | Quizzes and discussion prompts | **Changed.** Migrate them, kept private or local, organized so they can be updated with Claude Code later. They go in `instructor/<course>/` (quizzes, discussions), which is gitignored. |
| 5 | AI Tutor | **Changed.** Don't migrate it. It was never implemented. |
| 6 | Stages = modules | **Accepted** for wrangling (6 stages). **Superseded** for ml by [ADR 0003](docs/adr/0003-ml-stages-are-topics.md): 9 topic stages. |
| 7 | Lesson slugs | **Accepted**, as in the chapter table. |
| 8 | BANA 7075 | **Changed.** Revise and migrate 7075 this spring, into the ml-systems path. See [BANA 7075](#bana-7075). |
| 9 | Deep learning tutorial | **Accepted.** Extension lesson in ml stage 7, marked `slow`. |
| 10 | Setup guidance | **Changed.** Colab is the main way code is shared in the courses. The Anaconda and VS Code guides stay in Resources, because you also recommend them (and use VS Code yourself). No move to uv for students. |
| 11 | Who drafts AI content | **Changed (2026-12-10, #29).** An agent drafts in every path, ai-engineering included, from your direction, and you review. "Brad drafts first" stays in ai-engineering-notes, where writing a definition yourself is how you check you understand it. |
| 12 | The Leader lens | **Changed.** Leader content is a focus of the ml-systems and ai-engineering paths. It stays out of wrangling and ml. |
| 13 | 4080 week 14 | **Accepted.** Week 14 lists the ml stage 7 lessons plus a course-specific wrap-up and launch deck. |

The style guide decisions (four) and slide guide decisions (three) are recorded in those files.

## Follow-up decisions

Answered 2026-11-28, after the decisions above.

| | Question | Decision |
|---|---|---|
| A | 7075 baseline | No baseline. Placeholders now; you migrate chapters one at a time later. |
| B | Checkpoints for Spring | Yes: checkpoints for both courses are ready for Spring 2027. 7025 gets its six semester-project checkpoints (weeks 2–7), and 4080 gets midterm project (weeks 2–6) and final project (weeks 8–13) checkpoints. Each is a short Colab notebook in `courses/<course>/checkpoints/`. |
| C | Backup of private files | Local only for now. `instructor/` stays gitignored, with no private repo. |

## Next

- **Phase 1 leftovers:**
  - the wrangling and ml stage titles
  - the ml-systems stages and the 7075 course page, as placeholders
  - stable week anchors (`#week-N`)
  - a project checkpoint slot on course pages
  - per-path `pyproject.toml`
  - `data/` and the gitignored `instructor/`
  - an About page
- **Phase 2 (December):** migrate the wrangling path, then ml, faithfully: reorganize, don't rewrite.
- **Phase 3:** course pages, including the project checkpoints for both courses, ready for Spring.
- **7075:** chapters move into ml-systems one at a time, when you're ready.
