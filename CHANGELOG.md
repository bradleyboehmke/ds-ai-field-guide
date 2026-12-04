# Changelog

Structural decisions for the Data Science & AI Field Guide, newest first. Terms are defined in [GLOSSARY.md](GLOSSARY.md).

## 2026-12-04: BANA 4080 project checkpoints (#23)

The midterm and final project checkpoints from follow-up decision B. Each is a short Colab notebook in `courses/bana-4080/checkpoints/`, separate from the week's lab, listed in its week on the course page.

- **Midterm project (weeks 2–6):** the BANA 7025 checkpoints 1 to 5, reworded for a team project due in week 7: Pick your question, Get to know your data, Build your analysis table, Explore and plot, Repeat it for every group. The week 6 checkpoint ends with the week 7 report outline, since week 7 has no checkpoint of its own.
- **Final project (weeks 8–13):** six new checkpoints on one running example, a household table built from Complete Journey with features from January to September 2017 and targets from October to December (`q4_spend` for regression, `lapsed` for classification). Students can keep the example or swap in their own target.
  1. **Frame your prediction problem** (week 8): a framing template, the household table, a leakage check, and who's in the table.
  2. **A first regression model** (week 9): a test set, a mean baseline, linear regression, RMSE, MAE and R².
  3. **Classify and pick a metric** (week 10): logistic regression, the confusion matrix, precision and recall, and a threshold tied to the cost of each mistake.
  4. **Trees, forests and what drives them** (week 11): a readable tree, a random forest, and permutation importance.
  5. **Validate, tune and engineer features** (week 12): a ratio feature, demographics with a `"no profile"` category, one pipeline, cross-validation and a grid search, then one test.
  6. **Segment households and outline the report** (week 13): K-Means segments, the model's recall per segment, and the final report outline.
- **Format:** as the 7025 checkpoints: Colab badge, an About section, the week's lessons, three or four steps, and a Before you submit checklist. Fill-in cells carry `raises-exception`, and no later cell depends on one, so each notebook runs as it ships. All eleven run in the wrangling environment, which has scikit-learn.
- **Tests:** `tests/test_course_pages.py` checks each 4080 week links its checkpoint in Colab, and `tests/test_notebook_text.py` covers the new notebooks.

## 2026-12-04: BANA 7025 project checkpoints (#22)

The six semester-project checkpoints from follow-up decision B, one per week from 2 to 7. Each is a short Colab notebook in `courses/bana-7025/checkpoints/`, separate from the week's lab, and builds one piece of a single Complete Journey project.

- **The checkpoints:**
  1. **Pick your question** (week 2): load the data, read about the tables, and fill in a question template (who's asking, the question, the decision, the tables, what a useful answer looks like). Then ask an AI assistant to poke holes in it.
  2. **Get to know your data** (week 3): shape, types, missing values and ranges, then narrow to the rows and columns the question needs and note what will shape the analysis.
  3. **Build your analysis table** (week 4): joins checked by row count, new columns, a summary at the level of the question, and one number checked by hand.
  4. **Explore and plot** (week 5): one variable at a time, compare groups, ask who's missing, then the EDA lesson's findings template.
  5. **Repeat it for every group** (week 6): one calculation, then a function, then a loop over every group collected into one DataFrame.
  6. **Assemble the report** (week 7): a restart-and-run-all checklist, a report outline (answer first), a read-through as the person who asked, and a last check with an AI assistant.
- **Format:** each opens with the Colab badge and the same About the project section, links the week's lessons, and ends with a Before you submit checklist. Fill-in cells carry the `raises-exception` tag, as the labs do. Each loads only `transactions`, `products` and `demographics`, since `promotions` alone is 20 million rows. Week 7 says "a final report and notebook", so the checkpoints ask students to keep one project notebook and copy finished cells into it.
- **Course page:** weeks 2 to 7 get a `checkpoint:` entry. A checkpoint now names its notebook by repo path (`notebook:`), like a lab, and `filters/views.lua` builds the Colab link; `href:` still works. A project week (week 7) shows its checkpoint under the project text.
- **Tests:** `make test-notebooks` and the weekly notebook workflow run `courses/*/checkpoints` in the wrangling environment. `tests/test_course_pages.py` checks each week links its checkpoint in Colab and that the filter handles checkpoints in project weeks, and `tests/test_notebook_text.py` checks the checkpoints for em dashes.

## 2026-12-03: ML stage 1 rewritten (Phase 2b)

Introduction to ML and AI and Before You Build are rewritten to the style guide (#11), and the stage is reorganized into two core lessons plus an optional one. None of the three has code or a companion notebook.

- **Stage layout:** Before You Build now covers framing and leakage only. Train and test splits are cut: Evaluating Regression Models (stage 2) already teaches them in code, and a reader with no model yet had nothing to attach them to. The split section, its diagram (`images/before-you-build-split.svg`, kept but unused) and the readiness explorer's split mode are to move into Evaluating Regression Models in its rewrite (#12). Fairness, privacy and explanation became a new extension lesson, **Responsible ML**, linked from Before You Build's leakage section, What to avoid and Going deeper, and listed as optional in week 8 of BANA 4080.

- **Openings:** each starts with an Objective callout. The "Learning Objectives" lists, the recap of the wrangling path, Before You Build's "Picture This" box and both Summary sections are gone.
- **Topic sections:** Introduction to ML and AI is organized around the two questions that sort a request: Describe, predict or discover; Is the answer already in your data?; Was the answer recorded?; A number or a category?; and No answers: finding groups. This was chosen from four drafted approaches (a map of the field, two questions, an Ames case study, and starting from chat assistants), borrowing one Ames example and one paragraph on chat assistants from the last two. Before You Build has Framing the question, Two ways to measure success, and Data leakage; its "garbage in" material shrinks to the "Ask the people who own the data" callout. Responsible ML has Is it fair?, Is personal data protected?, and Can you explain it?
- **Illustrations:** eleven SVGs replace the two chapter 19 images and the four Mermaid diagrams, including a two-question decision path for sorting a request a proxy column (zip code standing in for race), and, in Responsible ML, three columns that re-identify a person and global vs. local explanations. `ai_ml_dm.png` and `regression_vs_classification.jpg` are deleted.
- **Widgets:** `problem-sorter` asks the reader to sort business requests into regression, classification, clustering or "no model: summarize", and marks the words that give each one away. Its steps mode walks each request through the lesson's two questions, then number or category. `readiness-explorer` has a split mode (random, by time and by customer, on four customers over three months) and a leak mode (keep or drop eight loan-application columns, then see when each becomes known). Both are tested in `tests/widgets/`.
- **The collapsible callouts became lists and cards.** The specialized-learning callouts are expandable cards. The splitting and leakage callouts are bold-lead-in bullets. The Knowledge Check callouts are folded into the widgets, Putting it together and Practice.
- **Both lessons use the full page structure, code or not.** The wrangling Introduction's exception (no AI in practice, AI steps in Practice) isn't extended to the ML path: Introduction to ML and AI has Putting it together (a gym chain's "can ML help us keep members?", sorted into a summary, a classifier, a regression and clustering), AI in practice, and an AI challenge. Its two hidden code cells, which printed example tables, are now Markdown tables, so its `_freeze/` entry is gone.
- **Introduction to ML and AI's AI in practice:** an assistant sorts five requests correctly, including refusing ML for a summary question, but assumes the hospital's records hold low, medium and high risk labels. The records show only readmitted yes or no, and the recorded follow-up switches to predicting readmission with cutoffs the hospital sets. The prompts and replies are in `notes/ml/intro-ml-ai/`.
- **The "other kinds" cards are modernized** and sit in the first section, where generative AI comes up: generative AI and LLMs, self-supervised learning (how LLMs learn from unlabeled text), transfer learning and fine-tuning, and reinforcement learning (including the feedback step that tunes chat assistants). Each card says how it connects to supervised and unsupervised learning. Semi-supervised learning and ensembles are dropped; stage 4 teaches ensembles.
- **Before You Build gets AI in practice:** a churn feature list from a recorded assistant reply, checked against the table's documentation, which shows three columns were pulled after the prediction date. The prompts and replies are in `notes/ml/before-you-build/`. Putting it together frames the TechFlow ticket request from the old Knowledge Check, without its split step. The four pitfall scenarios are Practice exercises, and the fifth is the AI challenge.
- **Responsible ML's AI in practice:** an assistant reviews a hiring model's columns and names every proxy (zip code, commute distance, university, employment gaps) plus the biased label, but keeps `years_experience`. A made-up check of interview rates by gender (41% vs. 28%) shows the gap anyway, and the recorded follow-up explains how features and labels carry gender. The prompts and replies are in `notes/ml/responsible-ml/`.
- **Course page:** extension lessons in a week's readings are labelled "optional" (`filters/views.lua`, tested in `tests/test_course_pages.py`). Week 8's objectives drop train/test splits, which week 9 already lists.
- **Cheat sheet:** `ml-framing` drops the train/test split code and pitfalls, and its framing, leakage and ethics sections match the lessons.
- **Length:** Before You Build goes from 6,109 to 2,973 words of prose, and Responsible ML has 2,103. Introduction to ML and AI goes from 3,239 to 2,933.
- **Real cases instead of story placeholders:** Before You Build's Data leakage cites the 2008 KDD Cup, where patient IDs predicted breast cancer because each data source had its own ID range. Responsible ML's Is it fair? cites Amazon's resume-screening model, which marked down resumes containing "women's" (Reuters, 2018). Both are sourced inline and aren't written as the author's own experience.
- **Shared styles:** expandable cards get `expand-orange`, `expand-green` and `expand-pink` classes for categories that aren't Python types, documented in the style guide.

## 2026-12-03: Stage 6 deck rebuilt as the shared-deck pilot (#70)

- **The template.** Decks are now one per stage, shared by every course that teaches it, and never name a week number or weekday ("Last Time", "Before Next Time"). Course intros will wrap a shared deck where a course needs its own slides ([ADR 0003](docs/adr/0003-course-intros-wrap-shared-decks.md)); only week 1 of BANA 4080 and 7025 needs one, which is the next piece of #70. Glossary: **Deck**, **Course intro** and **Lecture notebook**.
- **`paths/wrangling/slides/automating-work.qmd`, rewritten** (38 slides, about 74 minutes) in the look picked from the comparison page (look D). Its sections follow the lessons: Conditional Statements, Writing Your Own Functions, Repeating Work with Loops. Each section opens with a why it matters slide (Why Code Needs to Decide, Why Write a Function, Why Use a Loop) before any syntax, written for students seeing the ideas for the first time. A **Putting It Together** section then answers today's question with all three: `check_month()`, a loop over the eleven files, the October Predict It and The Answer (February, March and November, with October as the caveat). `np.select()`, defaults, `.apply()` and comprehensions moved to the notes and More in Your Readings to fit 75 minutes. The Welcome slide carries the lessons' companion notebook banner, styled for slides. Titles fit on one line, prose is cut to a sentence or two per slide, and the explanation lives in the notes. It's built on the monthly card files and `check_month(path, threshold=12)`, with the stage rule "things, not rows" and `.apply()` as the slow path. The old VIP discount, commission, CLV and Complete Journey `get_data()` examples are gone.
- **Interactivity:**
  - five Predict Its: the if-runner, branch-tracer, call-binder and loop-stepper widgets embedded as they are in the lessons (the first three hide their answers until a **Run** button is clicked, through the new `slides/slide-widgets.js`), the copy-paste bug revealed as a fragment, and a Plotly chart of the exact monthly decline rates (October's 11.981 against February's 12.008, both rounded to 12.0);
  - three timed Try Its (temperature labels, `size_label()`, a list of row counts in thousands), each followed by its solution. The timers wait for a Start button, and each solution shows the executed result for every test value as result chips.
  - Every slide but the title has speaker notes. The Welcome slide's notes hold the 75-minute timing plan with two named cuts, and `[your example: …]` placeholders mark where the author's own stories go.
- **Review round:**
  - each Try It opens with what to write (an `if`/`elif`/`else` chain, a function, a `for` loop) and lists the rule;
  - "A Column Isn't One Value" became two slides: **One Test, Every Row** (a picture of one value giving one True against a column giving one per row, then the `if` error as a fragment) and **`np.where()`: A Label per Row** (the code beside each row's test and label);
  - `return`, Not `print()` uses a two-line `add_fee()` in place of `decline_rate()`;
  - Name Your Arguments and the call binder use plain numbers (`is_flagged(15, 12)`) in place of `feb_pct`, through a new `data-presets="numbers"` option on the call binder (tested against Python);
  - the branch tracer shows its code while the answers are hidden, beside the values, and picking a value hides the answers again;
  - Any Final Questions points to the Control Flow and Functions cheat sheet.
- **Second review round:**
  - three code-card slides now show the lessons' own pictures: `if` Runs Only When True (`control-statements-if.svg`), Put the Strictest Test First (`control-statements-chain.svg`) and A `for` Loop (`iteration-statements-for-pass.svg`);
  - Putting It Together opens with **The Plan**: today's question over a new picture, `slides/images/automating-work-plan.svg`, of the eleven files going through the loop into `check_month()` and its `> 12` test, with each lesson labeled and every flagged value still a question mark;
  - the column slides use `df['sales_value']`, so the column reads as a pandas column;
  - One Month shows `check_month()`'s dictionary as it is, without `pd.Series()`. The deck and the lecture notebook set `np.set_printoptions(legacy='1.25')`, so it prints `12.0` and `True`, not `np.float64(12.0)` and `np.True_`;
  - More in Your Readings calls out two optional extensions, More Control Flow and Testing Your Functions.
- **Third review round:**
  - the lessons' `elif` chain picture (`control-statements-chain.svg`, shared by Conditional Statements and the deck) now shows the indented `print()` line under each test, marked runs or skipped;
  - the loop pass picture (`iteration-statements-for-pass.svg`, shared by Repeating Work with Loops and the deck) has its `row_count` tag pointing right;
  - One Test, Every Row is now one picture, `slides/images/automating-work-column.svg` (drawn from the first rows of `transactions.csv`): one value gives one True and the `if` runs; the column gives a True or False per row, all of them arrive at one `if`, and Python raises the ambiguous-truth-value `ValueError`;
  - Every Month: One Loop shows the whole eleven-row `summary`, with the flagged months highlighted by a hidden pandas Styler chunk, in place of `summary[summary['flagged']]`.
- **Lecture notebook `paths/wrangling/lectures/automating-work.ipynb`, rebuilt** as the Try It workbook: setup, follow-along cells for each section, and `## Try It 1`–`3` cells with the data loaded and starter code that runs, and a Putting It Together section. No solutions.
- **Look D in `slides/styles.css`** (shared by every deck):
  - Source Sans 3 and Source Code Pro;
  - navy title and lesson dividers, each divider with a "Lesson N of 3" label and a lesson strip;
  - code cards with result chips, takeaway bars, Predict It and Try It tags, the Try It and solution layouts;
  - `--bs-*` colors so lesson widgets render on slides;
  - the slide number moved beside the menu button.
  
  The older decks keep their own layout and pick up the fonts, navy headings and the timer buttons.
- **Title slide** (`slides/title-slide.html`, a template partial): the look D layout, with the path and stage above the title, a one-line subtitle, and a drawing of the eleven monthly files going through `check_month()` with Feb, Mar and Nov flagged (`slides/images/automating-work-title.svg`).
- **Timer:** the vendored `_extensions/produnis/timer/timer.js` gains Pause and Reset buttons under the ring, and Reset restarts a finished timer. With `starton=interaction` the first button reads Start. Clicking the ring still pauses it, and a paused ring is light blue rather than pink.
- **SLIDE_STYLE_GUIDE.md, rewritten** for the template: what a deck is for, where decks and wrappers live, the no-weeks rule, deck setup, the deck structure, markup for each slide type, widgets, speaker notes, density, colors and a checklist.
- **Tests** (`make test-slides`): stages listed in `REDESIGNED` (`tests/wrangling_stages.py`, stage 6 for now) are checked for:
  - no week numbers or weekdays, notes included;
  - lesson dividers matching the stage's core lessons in order;
  - speaker notes on every slide;
  - titles of 34 characters or fewer, and code-card lines of 32 or fewer, so nothing wraps or runs off a card;
  - every Try It having a timer that waits for Start, a `Lecture notebook · Try It N` badge numbered in order, a matching `## Try It N:` notebook cell, and a solution slide after it;
  - every embedded widget's script and stylesheet loading.

  The old-setup check now bans hand-written timer scripts and title background photos rather than any `<script` or `title-slide-attributes`.

## 2026-12-03: ML path migrated (Phase 2, stages 1–7)

All 16 BANA 4080 ML chapters (19–34), their 12 companion notebooks and the module 8–14 cheat sheets are on the site (#2, #11–#17). Prose and code are unchanged. Only these changed, in every stage:

- **Front matter** added (title, description, `tier: core`, stage, order, the previous lesson as prerequisite, `courses: [bana-4080]`, the Colab `notebook:` link where one exists); the chapter's `# Title {#sec-...}` line moved into it.
- **Links:** Colab and GitHub links point at `paths/ml/notebooks/<slug>.ipynb`, and data links at this repo's `data/`. Code reads `data/<file>` instead of `../data/<file>`, since lessons run from the project root.
- **Chapter numbers became links.** "Chapter 23" is now "the [Logistic Regression](logistic-regression.qmd) lesson", "Chapters 25-27" "the tree-based models lessons" (linking the stage), and "Module 8" "stage 1". A chapter's references to itself say "this lesson". One code comment in Evaluating Classification Models names the lesson in plain text.
- **Companion notebooks** moved to `paths/ml/notebooks/<slug>.ipynb` with outputs kept. Their Colab badges, data URLs and "Chapter N of the BANA 4080 textbook" links now point at this repo and the lessons on the site. Feature Engineering's local data fallback is `../../../data/` from its new folder.
- **Citations:** Random Forests and Hyperparameter Tuning cite sources, so 4080's `references.bib` moved to the repo root and `paths/ml/_metadata.yml` points at it.
- **Cheat sheets** moved to `resources/cheatsheets/`, named by stage, with their section links pointing at the lessons. The Resources page links all seven.
- **Sidebar:** all seven ml stages are listed.
- **BANA 4080 course page:** weeks 8–14 list their lessons, the learning objectives copied word for word from the 4080 module overviews, and the stage's cheat sheet. Week 14 lists the two core lessons, not the extension (decision 13). Decks, lecture notebooks and labs for weeks 8–13 are still to come.
- **Rendered** in the ml environment, with `_freeze/paths/ml/` committed. Modern ML Algorithms' `fetch_california_housing()` downloads from `ndownloader.figshare.com`, so rendering it needs that host.
- **Notebooks run under test.** All 12 companion notebooks pass `make test-notebooks` as migrated; none needed a `raises-exception` tag.

Per stage:

- **Stage 1, Introduction to machine learning (#11):** `19-intro-ml-ai` → `intro-ml-ai`, `20-before-we-build` → `before-you-build`, with the chapter 19 images in `paths/ml/images/`. Neither chapter has a notebook. Cheat sheet: `ml-framing`.
- **Stage 2, Regression (#12):** `21-correlation-regression` → `linear-regression`, `22-regression-evaluation` → `regression-evaluation`, with notebooks. Cheat sheet: `regression`.
- **Stage 3, Classification (#13):** `23-logistic-regression` → `logistic-regression`, `24-classification-evaluation` → `classification-evaluation`, with notebooks. Cheat sheet: `classification`.
- **Stage 4, Tree-based models (#14):** `25-decision-trees`, `26-random-forests` and `27-feature-importance` replace the Phase 1 placeholders `decision-trees` and `random-forests` and add `feature-importance`, with notebooks. Cheat sheet: `tree-models`.
- **Stage 5, Model optimization and validation (#15):** `28-cross-validation` → `cross-validation`, `29-hyperparameter-tuning` → `hyperparameter-tuning`, `30-feature-engineering` → `feature-engineering`, with notebooks. Cheat sheet: `model-tuning`.
- **Stage 6, Unsupervised learning (#16):** `31-clustering` → `clustering` (still 2,215 lines; splitting it waits for Phase 2b), `32-dimension-reduction` → `dimension-reduction`, with notebooks and the chapter 32 image. Cheat sheet: `unsupervised`.
- **Stage 7, Modern ML and where to go next (#17):** `33-modern-ml-algorithms` → `modern-ml-algorithms`, `34-ml-roadmap` → `ml-roadmap`. Neither has a notebook. Cheat sheet: `modern-ml`.
- **Deep Learning Basics, a new stage 7 extension (#17, decision 9).** `tutorial_deep_learning_basics.ipynb` (the MIT tutorial) is now `paths/ml/notebooks/deep-learning-basics.ipynb`, and `paths/ml/deep-learning-basics.qmd` (`tier: extension`, `order: 10`, extending Modern ML Algorithms) is built from its cells unchanged, minus the Colab badge (the banner replaces it) and with its two in-page links fixed to Quarto's heading ids. Modern ML Algorithms' Colab link points at the new notebook. The lesson sets `execute: warning: false` so TensorFlow's stderr logs (CPU, CUDA and Keras notices, with this machine's paths) stay off the page. It renders in about six minutes on a CPU, reaching 99.0% test accuracy on MNIST.
- **The tutorial uses TensorFlow, not torch.** The plan guessed torch; the notebook imports `tensorflow`, `cv2` and `six`. The ml environment's `deep-learning` group is now `tensorflow==2.19.0`, `opencv-python-headless==4.11.0.86` and `six==1.17.0` (4080 never installed these; the tutorial only ran in Colab, which has them).
- **Slow notebooks.** The lesson has `slow: true` in its front matter, and the notebook `"field_guide": {"slow": true}` in its metadata. `paths/ml/notebooks/conftest.py` skips slow notebooks unless `RUN_SLOW=1`, so `make test-notebooks` and the weekly workflow don't need TensorFlow. `make test-slow-notebooks` runs them with the `deep-learning` group (about five minutes; it passes). Rendering the lesson needs that group too: `uv run --project paths/ml --group deep-learning quarto render paths/ml/deep-learning-basics.qmd`.

## 2026-12-03: From Notebook to Script (new stage 6 extension)

- **New extension lesson, `paths/wrangling/notebook-to-script.qmd`** (#63), extending Repeating Work with Loops (`tier: extension`, `stage: 6`, `order: 11`, `courses: []`), listed after Testing Your Functions. Topic sections: what changes in a script (a script ending on `round(decline_pct, 1)` prints nothing; `print()` shows `January decline rate: 11.8`; a new Python each run, so imports go at the top and run order can't matter), moving `check_month()` into `monthly_checks.py` (the same file and version as Testing Your Functions, with the threshold check) and importing it from a notebook, run directly or imported (a try-out line prints January above the script's table until it goes under `if __name__ == '__main__':`), inputs from the command line (`argparse` with `folder` and `--threshold`, `type=float`, `default=12`; `os.listdir()` with `startswith('Month-')` so `Month-12.csv` is found; the generated `--help` and the missing-folder error), and saving the result (`monthly_summary_` + `date.today().isoformat()` + `.csv`, read back as 11 months and 698,159 transactions). Putting it together runs `--threshold 12` (February, March, November) and `--threshold 11.9` (adds October only), with the caveat that a same-day rerun replaces the file and the file doesn't record the threshold, and points to scheduling (cron, Task Scheduler, cloud jobs) without covering it. The issue named the module `monthly_check.py` with the `functions.qmd` version of `check_month()`; the lesson uses Testing Your Functions' `monthly_checks.py` so the tests and the script import the same function.
- **AI in practice** asks for the loop as a script that takes the folder and threshold and saves a dated CSV. The recorded script is right at 12 (glob, `__main__`, `type=float`, an extra `--out-dir`), but its Colab download line has the recording date typed in, and it pastes in its own copy of `check_month()` without the threshold check, so `--threshold 0.12` flags all 11 months with no error, while ours stops with the `ValueError`. The follow-up asks for both fixes; the reply imports from `monthly_checks` and builds the download name with `date.today()`, and the fixed version refuses 0.12. Recorded from an empty folder, since from the repo the no-tools CLI wrote fake tool calls. Recordings are in `notes/wrangling/notebook-to-script/`.
- **Rendering:** dated output is shown as `YYYY-MM-DD` through a site-only helper, and the render deletes the files it writes, so the freeze doesn't change by day. The companion notebook starts by downloading the monthly files into `data/monthly_data`, because a script can't list a GitHub folder. Written files are gitignored.
- **Four SVG illustrations** (cell output against a script's print, one module imported by notebook, script and tests, run directly against imported, what argparse makes of a command).
- **Links:** Repeating Work with Loops and Testing Your Functions list it in Going deeper, Jupyter Notebooks' "When a script is the better tool" and Packages, Libraries, and Modules' "Importing a module" point to it. The control flow and functions cheat sheet gets a "From notebook to script (extension)" section and two Common Pitfalls rows.
- **Word count:** 2,672, with no em dashes or banned-word flags.

## 2026-12-03: Exploring Many Variables at Once (new stage 5 extension)

- **New extension lesson, `paths/wrangling/many-variables.qmd`** (#62), extending Exploratory Data Analysis (`tier: extension`, `stage: 5`, `order: 10`, `courses: []`), listed after Exploring Change over Time. Topic sections: a wide table (82 columns: 43 text, 39 numbers; `Order`, `PID` and `MS SubClass` are codes, leaving 36 measures; `Pool QC` has a value for only 13 of 2,930 homes), what a correlation measures (living area and price, r = 0.707), ranking 35 features against `SalePrice` (Overall Qual 0.80, Gr Liv Area 0.71, Garage Cars 0.65; Garage Cars and Area overlap at 0.89), a readable heatmap (`RdBu_r`, `vmin=-1, vmax=1`), looking before you trust the number (a pairplot; three `Partial` sales in Edwards of 4,676 to 5,642 sq ft move r from 0.707 to 0.727; Year Built r is -0.016 before 1950 and 0.571 after; Overall Qual median steps grow from about $7,500 to about $92,000), and neighborhood box plots (medians $88,250 to $319,000; `Landmrk` is one sale). Putting it together builds a six-feature shortlist with one caveat each.
- **AI in practice** asks which features "drive" price. The recorded code ranks `Pool QC` second among categories (0.53) because `.dropna()` left 13 homes, and its `coolwarm` heatmap has no pinned scale, so 0.32 shows dark blue. The follow-up's fix (fill blanks with `'None'`) drops Pool QC to 0.018, but its one-sentence summary for the manager says price "is driven" by quality, size and neighborhood, after the first reply said "association, not cause". Recordings are in `notes/wrangling/many-variables/`.
- **Four SVG illustrations** (three kinds of column, r = 0 / 0.5 / 0.9 and a curve with r = 0, a stretched versus pinned colour scale, outliers pulling r).
- **Links:** Exploratory Data Analysis's Going deeper and Advanced Data Visualization's heatmap paragraph link to the lesson. The Visualization and EDA cheat sheet gets an "Exploring many variables (extension)" section and three Common Pitfalls rows. The ML path's regression lesson (#12) doesn't exist yet, so that link waits for it.
- **Word count:** 2,622, with no em dashes or banned-word flags.

## 2026-12-03: Exploring Change over Time (new stage 5 extension)

- **New extension lesson, `paths/wrangling/change-over-time.qmd`** (#61), extending Exploratory Data Analysis (`tier: extension`, `stage: 5`, `order: 9`, `courses: []`), listed after it. Running example: Complete Journey daily sales, `resample('D').sum()`. Topic sections: checking the dates before plotting (366 buckets but 365 days with rows; Christmas at $0 is a real zero; the last bucket is four hours of 2018 at $1,893 and is trimmed; 1 January 2017 starts at 11:53 a.m. and is kept but noted), smoothing with `.rolling(7).mean()` (the average day-to-day move falls from $1,998 daily to $622 with a 5-day window, $240 with 7 and $120 with 14; 7 because every window holds one of each weekday; trailing against `center=True`, with Thanksgiving's low on 30 against 27 November), patterns within a week (grouping by `index.dayofweek` and `index.day_name()` with no `.dt`; Sunday has 53 days; the weekend is the busiest day in 50 of 52 full weeks, the exceptions being the weeks of July 4 and Thanksgiving), comparing periods fairly (`.pct_change()` on totals against per day: February's total is down 5.6% but up 4.5% per day, and February, March, April and November change direction; December per day open is up 9.4% rather than 5.9%; the first `'W'` bucket holds one day), and what one year can tell you (claim what repeats, report one-off events as "in 2017", and don't call anything seasonal or growth; the second half is 2.6% higher per day, inside the monthly swings). Putting it together gives a store operations manager a three-sentence finding with one chart.
- **AI in practice** asks for month-over-month percent changes. The recorded code runs and its notes warn about partial months and month lengths, but it uses totals and reports January 2018 as "down 99.6%" and February as "down". The follow-up gives the date range and the day counts; the reply filters before 2018 and divides by `days_in_month`. It read "which months change direction?" as months that reversed the month before, so the lesson notes the ambiguity and answers the intended question itself. Recordings are in `notes/wrangling/change-over-time/`.
- **New rolling explorer widget** (`widgets/rolling-explorer.js`/`.css`): windows of 1, 3, 5, 7, 14 and 28 days, trailing or centered, drawing 2017 daily sales with the rolling mean on top and printing the 20 to 31 December slice. Tested against pandas in `tests/widgets/rolling-explorer.test.js`, with fixtures from `rolling_reference.py`; added to `make widget-fixtures` and `scripts/build_widget_data.py`.
- **Four SVG illustrations** (the date coverage strip, the trailing and centered window, January against February as totals and per day, the three kinds of claim).
- **Links:** Exploratory Data Analysis' Going deeper, Intro to Data Visualization with Pandas' Change over time section, AI in practice and Going deeper, and Working with Dates and Times' `.dt` weekday paragraph and Going deeper point to the lesson. The visualization and EDA cheat sheet gets an "Exploring change over time (extension)" section and three Common Pitfalls rows.
- **Word count:** 2,471, with no em dashes or banned-word flags.

## 2026-12-03: NumPy Arrays (new stage 2 extension)

- **New extension lesson, `paths/wrangling/numpy-arrays.qmd`** (#60), extending Packages, Libraries, and Modules (`tier: extension`, `stage: 2`, `order: 10`, `courses: []`), listed after Sets. Running example: the six Ames houses from Deeper Dive on DataFrames. Topic sections: a list versus an array (`price_list * 1.05` raises `TypeError`, `price_list * 2` quietly gives 12 items; `prices * 1.05` works), math on a whole array (`prices / sqft` pairs values by position, so the order of both arrays matters; `.mean()` 186900.0, `.max()`, `.sum()` 1121400), one type per array (`np.array([215000, 105000, "172000"])` turns all three into text, dtype `<U21`, and `mixed + 1` fails), boolean masks (`prices > 190000`, `prices[mask]`, `mask.sum()` 3, and a mask from one array filtering another), `np.where()` (six values in, six labels out), and where this goes next (a pandas Series is an array with labels). No widget: the Python playground doesn't support NumPy, so the examples are static.
- **AI in practice** asks for the price per square foot and the average for houses over $190,000. The recorded code is right, $122.45, checked by hand. The follow-up asks whether that average equals total price over total square feet. The reply says no, gives both ($122.45 against $121.88, pooled), and recommends the pooled figure while saying to state which one you used. Recordings are in `notes/wrangling/numpy-arrays/`.
- **Five SVG illustrations** (list against array, two arrays matched by position, one dtype per array, the mask lining up with its values, `np.where()`).
- **Links:** Packages, Libraries, and Modules' Going deeper lists the lesson first. Deeper Dive on DataFrames' "Columns are Series", Subsetting Data's "Filtering rows" and Conditional Statements' first `np.where()` point to it. The notebooks and data structures cheat sheet gets a "NumPy arrays (extension)" section.
- **Word count:** 2,098, with no em dashes or banned-word flags.

## 2026-12-03: Sets: Unique Values and Comparing Lists (new stage 2 extension)

- **New extension lesson, `paths/wrangling/sets.qmd`** (#59), extending Introduction to Data Structures (`tier: extension`, `stage: 2`, `order: 9`, `courses: []`), listed after Packages, Libraries, and Modules. No pandas and no loops. Running example: the 12 `household_id` values for store 288 in week 9 of `transactions.csv`, typed in by hand (6 households), and the 5 store 288 households that are in `demographics.csv`. Topic sections: making a set (`set()`, `len()` 12 against 6, no order, `TypeError` on indexing, `sorted()`, `{}` is a dict), checking membership (`in` on a list against a set, `"1507"` not matching `1507`), comparing two sets (`&`, `|`, `-` both ways, in a Venn diagram using Relational Data's green, orange and pink), changing a set (`.add()`, `.discard()`, `.remove()` and its `KeyError`), and a fourth `set` card in Choosing a structure. Putting it together splits week 9 into offer, survey and win-back groups (3, 3 and 2), checks them, and links the groups to the inner join and to `indicator=True`'s `left_only` and `right_only`. It gives Relational Data's 801, 1,595 and 0 for the full file and says plainly that a 12-item sample doesn't match those proportions.
- **AI in practice** asks how many households shopped, which have no demographics, and what percent do. The recorded reply uses sets and is right (6, then 533, 1507 and 1758, then 50.0%), which a hand count confirms. The follow-up asks for the share of items instead. The reply uses `sum(map(week_9.count, matched))` and gives 4 of 12 (33.3%), which a subtraction with `.count()` confirms. The lesson's point is that a set keeps "who" and loses "how much"; on the full file, Relational Data shows the reverse pattern (a third of households, 56,372 of 100,000 items). Recordings are in `notes/wrangling/sets/`.
- **Three SVG illustrations** (list to set, `in` on a list against a set, the Venn diagram of `&`, `-` and `|`). No widget: `python-playground` doesn't support sets.
- **Links:** Data Structures' Going deeper (replacing the "Sets" placeholder) and Relational Data's "Checking a join" point to the lesson. The notebooks and data structures cheat sheet gets a "Sets (extension)" section and two Common Pitfalls rows.
- **Word count:** 2,486, with no em dashes or banned-word flags.

## 2026-12-03: Wrangling decks, lecture notebooks and labs

- **Copy now, align later (#19, author decision).** BANA 4080's week 1–6 decks, Tuesday lecture notebooks and labs move into the wrangling path close to as-is, named by stage slug: `paths/wrangling/slides/<slug>.qmd`, `lectures/<slug>.ipynb` and `labs/<slug>.ipynb`. Course wording is stripped (course numbers, TAs, Canvas, semester, homework, quiz and midterm references, week numbers), chapter references become links to the lessons, images point at `slides/images/`, and timers become `.timer` divs. Content is not rewritten to match the Phase 2b lessons: stage 2 keeps sets, stage 5 keeps its five-step EDA framework, and stage 6 keeps its old order. A follow-up issue will align them. Anecdotes and recorded AI prompts stay verbatim, and the week 1 and week 3 tinyurl activity links stay unchanged (author decision).
- **Stage 1, `getting-started` (#19):** the week 1 deck's shared chapter 1–3 slides plus the Python basics slides from the old week 1 lab deck (author decision), and the lab from `lab-01-intro`. No lecture notebook.
- **Stage 2, `data-science-ecosystem` (#19):** deck, lecture notebook and lab (from `lab-02-data-structures`). Links to the example notebooks now point at `paths/wrangling/notebooks/`.
- **Stage 3, `dataframes-and-importing` (#19):** deck, lecture notebook and lab (from `lab-03-dataframes`). Data loads from this repo's `data/` on GitHub.
- **Stage 4, `manipulating-data` (#19):** deck, lecture notebook and lab (from `lab-04-manipulation`).
- **Stage 4 lab facts corrected (#19).** The lab's Complete Journey facts now match the data: one year, about 1.47 million transactions and 2,469 households (801 with demographics).
- **Stage 5, `visualization-and-eda` (#19):** deck and lecture notebook. The 4080 midterm project section is stripped (author decision); issue #21 places it under `courses/bana-4080/`. No shared lab: the week 5 project-ideation lab is course-specific (#21), so the deck has no "Thursday's Lab" slide and points at the course page for homework, as stage 6 does.
- **Stage 6, `automating-work` (#19):** deck and lecture notebook, with the 4080 midterm project section removed. No lab.
- **Notebooks run under test.** Cells that fail on purpose (fill-in-the-blank starters, "run this, it will fail" examples) carry the `raises-exception` tag (author decision), and lecture notebooks install `completejourney_py` only when it's missing. `make test-notebooks` and the Test notebooks workflow now run `paths/*/lectures` and `paths/*/labs` as well as `paths/*/notebooks`.
- **No em dashes in lecture notebooks and labs.** The stage 2 lecture notebook and lab and the stage 5 lecture notebook use colons, commas, periods and parentheses instead, per STYLE_GUIDE.md § Voice, including a few plot titles and printed labels.
- **Notebook links on slides.** Every deck links its lecture notebook (or, in stage 1, its lab) with a Colab badge in a `callout-tip`, as SLIDE_STYLE_GUIDE asks.
- **Every deck freezes.** The decks run Python, so each commits `_freeze/paths/wrangling/slides/<slug>/` and `make check-freeze` covers them. The `.gitignore` note that decks run no code is reworded.
- **Course pages link the week's materials (#19).** Both BANA 4080 and BANA 7025 link weeks 1–6 to that stage's deck, lecture notebook and lab (Colab). `filters/views.lua` now turns a `lecture.slides` `.qmd` path into `.html`, as it already did for lessons and cheat sheets, and labels the links "Slides" and "Lecture notebook" instead of "Week N slides" and "Your Turn notebook". A week's `lecture.notebook` and `lab.notebook` are repo paths such as `paths/wrangling/labs/getting-started.ipynb`; views.lua builds the Colab link from one URL prefix. The course-specific week 1 intro decks are still to come (#21).
- **Tests.** `tests/test_slides.py` checks every deck under `paths/*/slides/` and `courses/*/slides/`, not only the sample deck: shared reveal.js, appearance plugin, shared styles, timer and highlight filters where a deck uses them, images that exist, and no hand-written `<script>`, `initializeTimer`, `title-slide-attributes` or `uc-bana-` in the source. New `tests/test_course_pages.py` checks that each course page links weeks 1–6 to the right deck, lecture notebook and lab, and that views.lua converts deck paths. New `tests/test_notebook_text.py` fails if a lecture notebook or lab has an em dash. The stage slugs live once, in `tests/wrangling_stages.py`. `make test-slides` runs all three.
- **Sample deck removed.** `paths/wrangling/slides/sample.qmd` (#18) is deleted, as planned. SLIDE_STYLE_GUIDE.md now points at `getting-started.qmd` as the example deck.

## 2026-12-03: Testing Your Functions (new stage 6 extension)

- **New extension lesson, `paths/wrangling/testing-functions.qmd`** (#57), extending Functions Other People Can Use (`tier: extension`, `stage: 6`, `order: 10`, `courses: []`), listed after More Control Flow. Topic sections: from checking by hand to `assert` (January's 54,535 transactions and 11.8%, and what a failing `assert` with a message looks like), which cases to test (a known answer, the boundary pair February 12.008% and October 11.981%, which both show 12.0%, bad input, and hand-made data such as eight rows with one decline, 12.5%), running tests with pytest (`%%writefile` for `monthly_checks.py` and `test_monthly_checks.py`, `!python -m pytest -q`, `pytest.raises` and `tmp_path`; 5 passed), and breaking it on purpose (rounding before `>` fails the February test; rounding before `>=` fails the October test; each half of the pair catches the mistake the other misses). The issue expected the rounded `>` to break October; it breaks February, since 12.0 > 12 is False.
- **AI in practice** asks for a pytest file for `check_month()`. The recorded file has 38 tests that all pass. With the round-first version only one fails, a made-up 1-in-3 file, while all 11 real-file tests still pass with February unflagged, because they check that results make sense, not that they're right. The follow-up supplies January, February and October; the reply pins them, the broken version fails February's test, and the working version passes all 41. Recorded with a one-line system prompt ("You are a helpful assistant."), since with no tools and no system prompt the CLI wrote fake tool calls instead of answering. Recordings are in `notes/wrangling/testing-functions/`.
- **Four SVG illustrations** (`assert` passing and failing, the February/October number line, what pytest finds and prints, the two breaking changes against the two tests). Files the lesson writes with `%%writefile` are gitignored, as for Jupyter Notebooks.
- **Links:** Functions Other People Can Use's "Writing tests" placeholder now links to the lesson, Writing Your Own Functions and Repeating Work with Loops list it in Going deeper, and Repeating Work with Loops' February/October paragraph points to it. The control flow and functions cheat sheet gets a "Tests with `assert` and pytest (extension)" section and a Common Pitfalls row.
- **Word count:** 2,461, with no em dashes or banned-word flags.

## 2026-12-03: Reshaping Data: Wide and Long (new stage 4 extension)

- **New extension lesson, `paths/wrangling/reshaping-data.qmd`** (#53), extending Summarizing Data (`tier: extension`, `stage: 4`, `order: 10`, `courses: []`), listed after Method Chaining. Running example: Complete Journey sales for PRODUCE, MEAT, DELI and PASTRY by month, 2017 only. Topic sections: wide and long (six typed-in totals), long to wide (`.pivot()` raising `Index contains duplicate entries, cannot reshape` because 11,883 PRODUCE rows share January's cell; `pivot_table(aggfunc='sum')`; leaving out `aggfunc` silently gives means, 2.24 instead of $26,639.25; `.unstack()` gives the same grid, checked with `.equals()`), wide to long with `melt()` (`id_vars`, `var_name`, `value_name`; without `.reset_index()` the departments vanish), stacking `Month-01` to `Month-03` with `pd.concat()` (152,174 rows; `ignore_index=True`; concat against merge), and checking a reshape (48 groups = 48 cells = 48 long rows, $848,600.08 both ways; a renamed column turns 10 columns into 11). Putting it together builds the grid from the raw tables, finds each department's peak month with `.idxmax(axis=1)`, melts it and plots it with seaborn, with the caveat that February's dip is mostly its 28 days.
- **AI in practice** asks for the department-by-month grid from the raw tables, telling the assistant the data is 2017. The recorded code (`pivot_table` on `.dt.month`) runs and says "`dt.month` is safe here: the data covers a single year", but the data runs to 3:34 a.m. on 1 January 2018, so 91 rows ($294.81) land in January 2017's column. The follow-up gives the date range; the reply adds a 2017 filter and four checks, and mentions `dt.to_period('M')`. Recordings are in `notes/wrangling/reshaping-data/`.
- **Four SVG illustrations** (wide against long, why `pivot` fails and `pivot_table` works, `melt()`'s three arguments, stacking against joining).
- **Links:** Summarizing Data's Going deeper, Relational Data's "Combining tables by stacking" placeholder, Advanced Data Visualization's first `.unstack()` and Importing Data's AI challenge answer (`pd.concat()`) point to the lesson. The manipulating data cheat sheet gets a "Reshaping data (extension)" section.
- **Word count:** 2,335, with no em dashes or banned-word flags.

## 2026-12-03: Working with Dates and Times (new stage 4 extension)

- **New extension lesson, `paths/wrangling/dates-and-times.qmd`** (#54), extending Manipulating Data (`tier: extension`, `stage: 4`, `order: 11`, `courses: []`), on the monthly card files. Topic sections: text that looks like a date isn't one (`object` dtype, `TypeError` on subtraction, `.dt` refusing text, US-style dates sorting wrong), converting (`pd.to_datetime()`, `parse_dates=`, the `Z` as UTC in one paragraph linking Advanced Data Visualization, `format='%d/%m/%Y'` against pandas' month-first guess, `errors='coerce'` and counting `NaT`), parts with `.dt` (`.dt.date`, `.dt.month`, `.dt.hour`, `.dt.day_name()`, `.dt.dayofweek` for calendar order; weekday decline rates show no pattern, 10.8% to 12.9%, while 1 to 7 a.m. UTC runs 22% to 41% in six of seven hours), filtering a date range (`.between('2009-01-01', '2009-01-07')` drops all 2,139 January 7 transactions; end with `<` the next day), and time between dates (Timedeltas, `.dt.days` rounding 8 days 23 hours down to 8, `.dt.normalize()`, `.dt.to_period('W')` after `tz_localize(None)`, and a pointer to `.resample()`). Putting it together answers a card-operations manager: overnight declines are high every week of January (33.8% against 10.5%), with the UTC and volume caveats.
- **AI in practice** asks for the January 1 to 7 decline rate. The recorded code filters with `.dt.day <= 7`, which is right for one month and matches the `<` filter's 13,496 rows, but rests on "since the file is only January". The follow-up asks about stacking all eleven months; the reply says the filter would quietly keep days 1 to 7 of every month and adds `.dt.month == 1`. Run on January and February stacked, the old filter pulls in 10,724 February rows. Recordings are in `notes/wrangling/dates-and-times/`.
- **Five SVG illustrations** (text versus datetime, `errors='coerce'`, the parts of a timestamp, the `.between()` midnight cutoff, a Timedelta and `.dt.days`).
- **Links:** Manipulating Data's Going deeper (replacing the "Text and dates" placeholder), Importing Data's Month-01 exercise answer, Intro to Data Visualization with Pandas (first `.resample()`) and Exploratory Data Analysis (first `.dt.normalize()`) point to the lesson. The manipulating data cheat sheet gets a "Dates and times (extension)" section and two Common Pitfalls rows.
- **Word count:** 1,818, with no em dashes or banned-word flags.

## 2026-12-03: Reading and Writing Messier Files (new stage 3 extension)

- **New extension lesson, `paths/wrangling/messier-files.qmd`** (#56), extending Importing Data (`tier: extension`, `stage: 3`, `order: 9`, `courses: []`), listed after Subsetting Data. Topic sections on one messy export: lines above the header (a plain read gives 2,932 rows and 1 column; `skiprows=2` or `header=2`), a different separator (`sep=';'` gives 2,930 by 13), missing values written as text (`N/A` is read already, `-` isn't; `na_values='-'` gives 159 and 23 missing, and a dictionary limits it to some columns), reading only what you need (`nrows=`, `usecols=`, and the `ValueError` for `'Sale Price'`), types (`dtype={'PID': str}`, and `parse_dates=` linking to Dates and Times), strange characters (UTF-8 read as cp1252 turns `ft²` into `ftÂ²`), writing a CSV (`Unnamed: 0` without `index=False`; read back, PIDs lose their zeros and dates are text again), and Parquet (`to_parquet`/`read_parquet` keep the types, `.equals()` is `True`; pyarrow is preinstalled in Colab). Putting it together answers an appraiser: 157 of 2,930 sales had no garage, not the 159 blank garage years, checked against `ames_raw.csv`'s `Garage Type`.
- **New data file, `data/ames_sales_export.csv`**: the 2,930 Ames sales with two title lines, semicolons, `N/A` and `-` for missing values, a `Sale Month` such as `2010-05`, and a `Living Area (ft²)` column, built from `ames_raw.csv` by `scripts/build_messy_export.py` and documented in `data/README.md` and a new "Ames sales export" section of the Datasets page (whose `preview()` now takes `read_csv` options).
- **New dependencies:** `pyarrow==26.0.1` (already in the lock as a transitive dependency) and `pytest==9.2.0` move into the wrangling environment's main dependencies, for this lesson and Testing Your Functions.
- **AI in practice** asks for code that reads the export and saves a clean CSV for a teammate. The recorded code is right and the file holds the zeros, but read back with plain `pd.read_csv()` the PIDs come back as `526301100` and the garage years as `1960.0`; the reply had warned only about Excel. The follow-up gets Parquet, and the PID keeps its zero. Recordings are in `notes/wrangling/messier-files/`.
- **Four SVG illustrations** (the export's problems and the option for each, `-` before and after `na_values=`, the index trap, CSV versus Parquet round trips). Files the lesson saves are gitignored.
- **Links:** Importing Data's Going deeper and its formats cards, Manipulating Data's Missing values section and Dates and Times' Going deeper point to the lesson. The importing and subsetting cheat sheet gets a "Reading and writing messier files (extension)" section and two Common Pitfalls rows.
- **Word count:** 2,568, with no em dashes or banned-word flags.

## 2026-12-03: Working with Text (new stage 1 extension)

- **New extension lesson, `paths/wrangling/working-with-text.qmd`** (#55), extending Python Basics (`tier: extension`, `stage: 1`, `order: 9`, `courses: []`), listed before Reading Error Messages. Plain Python only: no loops, `if` or pandas. Four topic sections: putting values into text (f-strings against `+` and `str()`, expressions in a field, and the missing `f` that prints the braces), formatting numbers (`,`, `.2f`, `,.0f`, `.1%` and `02d` in a table; display only, so format when you print; `.1%` on a value that's already a percent shows 583.0%, and `.1%` hides a 0.04% change as 0.0%), cleaning text with methods (`.strip()`, `.upper()`, `.lower()`, `.title()`, `.replace()`, `.split()`, `.startswith()`, and the trap: `raw.strip()` on its own line changes nothing), and chaining (left to right; `.replace()` before `.strip()` gives `__north_ames_`). Putting it together compares the 1960 North Ames house ($215,000) with the neighborhood median from Summarizing Data ($140,000): the first draft prints 0.5% with `.1f`, the hand check catches it, and `.1%` gives 53.6%, with the caveat that part of the gap is house size.
- **AI in practice** asks for code that cleans `"  north ames "` so it matches the data. The recorded code, `raw.strip().title()`, prints a tidy `North Ames` that matches no row: the data and its documentation use `NAmes`, and `neighborhood == "NAmes"` is `False`. The follow-up gives the code; the reply builds `NAmes` with `.split()` and indexing, says that works only for this one name, and points to dictionaries. Formatting-only prompts were tried first and came back right three times out of three, so the lesson uses the cleaning task. Recordings are in `notes/wrangling/working-with-text/`.
- **Three SVG illustrations** (an f-string's parts, the `,.2f` and `.1%` specs piece by piece, a method's new string lost or saved) and three embeds of the Python playground. **The playground now runs f-strings** (fields, `!r`/`!s`, `{{`/`}}`, and Python's f-string `SyntaxError` messages) **and format specs** (fill and align, sign, width, 0-padding, `,` and `_` grouping, precision, and the `d`, `f`, `%` and `s` types, rounding half to even as Python does, with Python's `ValueError` messages for a spec that doesn't fit its value). **String methods** gain `capitalize`, `lstrip`/`rstrip`, `strip` with characters, `startswith`/`endswith`, `count`, `find`, `index`, `isdigit`, `zfill` and `join`. A real `str` method it doesn't run now gets a "not in this playground" note instead of a false `AttributeError`. A new test case of 64 lines, checked against real Python.
- **Links:** Python Basics' AI in practice (where f-strings first appear) and its Going deeper, Data Structures' AI in practice, Manipulating Data's column-name cleanup and Repeating Work with Loops' AI in practice (the `:02d` file paths) now point to the lesson. The Python basics cheat sheet gets a "Working with text (extension)" section and two Common Pitfalls rows.
- **Word count:** 2,451, with no em dashes or banned-word flags.

## 2026-12-03: Reading Error Messages (new stage 1 extension)

- **New extension lesson, `paths/wrangling/reading-errors.qmd`** (#58), extending Python Basics (`tier: extension`, `stage: 1`, `order: 10`, `courses: []`). Order 9 is left for Working with Text (#55). Four topic sections: the parts of an error (the last line, the arrow and the line number, and that lines above the arrow already ran while a `SyntaxError` means nothing ran), five errors to know first (`SyntaxError`, `NameError`, `TypeError`, `ValueError` and `IndexError` as expandable cards, with `KeyError`, `AttributeError`, `FileNotFoundError` and `ModuleNotFoundError` previewed in a line each), when the arrow points at the wrong line (`tickets_sold = "56"` fails two lines later, and `tickets_sold * 2` gives `'5656'` with no error), and a four-step routine. Putting it together fixes the club treasurer's broken cell one error at a time (a `SyntaxError`, a `TypeError` caused two lines up, a `NameError` typo) and answers that "Python for Everyone" made $588, short of the $600 match.
- **AI in practice** pastes a `NameError` without the cell that sets `revenue_goal`. The recorded fix invents `revenue_goal = 500`, which runs and prints `True`; with the real $600 goal it's `False`. The follow-up gives the goal and the disconnect, and the reply says to rerun the first cell. Recordings are in `notes/wrangling/reading-errors/`.
- **Three SVG illustrations** (the parts of a traceback, where Python noticed versus where the mistake was made, the four-step routine), and two embeds of the Python playground. **The playground now runs `int()`, `float()` and `str()`**, and multiplying text by a non-integer gives Python's `can't multiply sequence by non-int` message. A new test case of 53 lines in `tests/widgets/python-playground.cases.json`, checked against real Python. `.expand-card.expand-error` (red) is added to `styles/field-guide.css`.
- **Links:** Python Basics' "When types collide" paragraph and its Going deeper now point to the lesson, and Working with an AI Assistant, Jupyter Notebooks and Packages, Libraries, and Modules list it in Going deeper. The Python basics cheat sheet gets a "Reading error messages (extension)" section and two Common Pitfalls rows.
- **Word count:** 2,495, with no em dashes or banned-word flags.

## 2026-12-02: Shared slide setup

- **Slide infrastructure (#18):** BANA 4080's `styles.css` (290 lines) and `images/` are copied to `slides/` at the repo root. The appearance, highlight-text and timer extensions go to `_extensions/` at the root instead of `slides/_extensions/`. Quarto only finds extensions in a deck's own folder or the folders above it. Each `slides/` folder gets a `_metadata.yml` that every deck in it picks up. It sets revealjs with `self-contained: false`, so decks share the site's one copy of reveal.js. It also turns on slide numbers, link previews, the appearance plugin and the highlight-text and timer filters. It adds `slides/styles.css` and neutral mermaid. A deck's front matter now needs only its title, subtitle, `format: revealjs` and footer.
- **Title-slide photos dropped (decision 3).** The 4080 per-week title backgrounds (`title-slide-image.jpg`, `pandas-icon.png` and nine more) and their unused alternate copies stay behind, as does the extensionless `ml-real-world-examples` duplicate. A grep of the 4080 decks shows each was used only as a `data-background-image` or not at all. `slides/images/` keeps 43 files (18 MB), down from 60 (38 MB).
- **Timers load from the extension.** The 4080 decks pasted `<script src="_extensions/produnis/timer/timer.js">` into each timer slide, a path that breaks once decks move to `paths/<path>/slides/`. A timer is now a `.timer` div, and the filter loads `timer.js` once per deck. SLIDE_STYLE_GUIDE.md § Deck setup documents both.
- **Sample deck,** `paths/wrangling/slides/sample.qmd`, not linked from the site, shows a section divider, a card grid, callouts, a code block, highlighted text, a timer and speaker notes. The first stage deck (#19) replaces it. `make test-slides` checks the rendered deck after a site render. Quarto's copy of reveal.js in `_freeze/site_libs/` is ignored, since decks run no code.

## 2026-12-02: Wrangling cheat sheets brought up to date

- **Cheat sheet refresh (#50):** all six wrangling cheat sheets in `resources/cheatsheets/` are rewritten against their stage's current lessons. They follow `_quarto.yml` lesson order and use the lessons' own examples and data. Topics no lesson teaches are gone, such as `*args`, `enumerate()` and the row-by-row `apply(lambda ...)` pattern in stage 6. Each sheet carries its stage's main idea, such as the stage rule or the question-first EDA loop. Extension material is marked "(extension)". Each `## Common Pitfalls` table uses the same three columns and comes from the lessons' "What to avoid" sections. Each sheet is at most 1,250 words. Every snippet was run against the lessons' data, and every claimed output checked. Dead anchors are fixed, and em dashes and banned-word flags are at zero. The stage 2 subtitle's "the The" typo is fixed. `resources/index.qmd` descriptions match the new sheets.

## 2026-12-02: Stage 6 restructure: review fixes

- **Review fixes (#48):** the three core lessons share one stage-rule callout ("The stage rule: things, not rows"), now also stated in Repeating Work with Loops; Conditional Statements' Objective names a risk; reusable-functions quotes its recording exactly and says how the assistant's checks differ from the lesson's; uneven quiz options, long sentences and the cheat sheet's `switch` and `.apply()` claims are fixed; three orphan SVGs are deleted; `build_notebook.py` now points f-string `data/` paths at GitHub, so More Control Flow's notebook runs the recorded loop; the call binder builds its `def` line from its constants. Word counts: 2,771, 2,626, 2,835, 2,214 and 2,008.

## 2026-12-02: Stage 6 restructure: Writing Your Own Functions

- **Moved before loops (order 2, after Conditional Statements) and rebuilt around the stage's running example** (#48): checking each monthly file's decline rate against a 12% line. Four topic sections: why write a function (January's check pasted for February and March, with a real copy-and-paste bug, then wrapped as `decline_rate(path)`, with the stage rule box), getting the answer back with `return` (`return` versus `print()` and the `None` trap, given the most room, then `if` and `return` as `month_label()`), arguments and parameters (`is_flagged(decline_pct, threshold=12)`: position, the swapped call that quietly unflags February, keywords, defaults, and scope in one paragraph), and running a function on every row with `.apply()`, framed by the stage rule as the slow path. Putting it together writes `check_month(path, threshold=12)`, which returns a dictionary, tests it on January's known answer, and finds February over the line by 4 declines.
- **Moved to Functions Other People Can Use:** type hints, docstrings, `raise` and `try`/`except`. AI in practice keeps the `sales_pct_change` recording, with a line each pointing there for `raise` and `try`/`except`. Practice drops the docstring and check exercises and adds a "fix this code" task (a function that prints instead of returning) and keeps the `.apply()` task. No loops in the lesson or its practice.
- **Five SVG illustrations** (a function's parts, `return` versus `print()`, position versus keyword binding, a call's own workspace, `.apply()` one call per value), redrawn for the monthly data. **The call binder now runs `is_flagged()`** with the lesson's `jan_pct`, `feb_pct` and `mar_pct`; its decline rates come from real pandas (`tests/widgets/call_reference.py`, `scripts/build_widget_data.py`), and its parameter count and function name come from its own constants.
- **Word count:** 2,932 → 2,668.

## 2026-12-02: Stage 6 restructure: More Control Flow (new extension)

- **New extension lesson, `paths/wrangling/more-control-flow.qmd`,** extending Repeating Work with Loops (`tier: extension`, `order: 9`, `courses: []`). It takes the material the core lessons dropped (#48): `continue` and `break` and the second loop stepper (the one with `if` controls) from Iteration Statements, and the dictionary lookup, `.get()` and `match` from Conditional Statements. Everything runs on the stage's running example, `check_month()` over the 11 monthly files.
- **Four topic sections:** `continue` and `break` (three flagged months reported; `break` stops after two files at February), `while` with the stop-condition trap (300,000 transactions takes six months; a target of a million runs off the end of `paths` with an `IndexError` until a second test caps it), dictionary lookups (`[]` raises `KeyError`, `.get()` gives a default, `match`, and `.map(dict)` on a column, where a missing key leaves a silent `NaN` in six months), and dictionary comprehensions, read next to the loop they replace.
- **AI in practice** asks for a loop that stops at the first month over 12%. The recorded code is right (February, 12.008%) but prints "12.0%" next to "over 12%"; asked to make the printout consistent, the follow-up rounds before comparing and stops at November. The lesson keeps the unrounded comparison. Recordings are in `notes/wrangling/more-control-flow/`.
- **Three SVG illustrations** (`continue` versus `break` over the 11 months, the guarded `while` cycle, three ways a missing key behaves) and the existing loop stepper. No widget change.
- **Word count:** 2,043 prose words, zero em dashes and zero voice flags.

## 2026-12-02: Stage 6 restructure: Functions Other People Can Use (new extension)

- **New extension lesson of Writing Your Own Functions** (`paths/wrangling/reusable-functions.qmd`, `tier: extension`, `courses: []`), holding the material #48 moves out of the core functions lesson. It builds on `check_month(path, threshold=12)` in three topic sections: type hints, a NumPy docstring and `help()` (hints aren't checked, so `threshold=0.12` flags January at 11.8%), `raise ValueError` with a message that names the bad value, and `try`/`except FileNotFoundError` in a loop over the 11 monthly files with one mistyped path, so ten months are checked, the skipped path is reported, and Feb, Mar and Nov are still flagged. Why to name the error rather than use a bare `except:` closes the section.
- **AI in practice** asks an assistant to make `check_month()` safe for a team. The recorded code is careful (column, status and month checks, a named-error loop), but its 0 to 100 range check lets a fraction, 0.12, through; the follow-up adds a check for thresholds between 0 and 1. Recordings are in `notes/wrangling/reusable-functions/`.
- **Three SVG illustrations** (hints and a docstring, the threshold check, a loop that skips one missing file). No widget: the ideas have no input worth changing that the code cells don't already show.
- **Word count:** 2,172, with no em dashes or banned-word flags. Refs #48.

## 2026-12-02: Stage 6 restructure: Conditional Statements

- **Lesson 1 of the restructured stage (#48), and the start of its running example.** The `if` section now states the stage rule in a callout: `if`, loops and functions are for things such as files, months and settings, and rows inside a DataFrame get column tools. Applying a rule to every row explains the "ambiguous" error with that rule.
- **New Putting it together:** a payments team lead asks whether a month's card decline rate went over 12%. It loads `data/monthly_data/Month-01.csv`, computes the rate with a column mask (11.79%, checked against 6,430 declines in 54,535 rows), labels it `'alert'`, `'watch'` or `'ok'` with an `if`/`elif`/`else` chain (January is `watch`), then repeats the steps for February (12.01%, `alert`). Copying the steps for each month is the hand-off to Writing Your Own Functions. The coupon-share example is gone.
- **Moved to More Control Flow:** the dictionary lookup section, `.get()` and `match`. The elif section links there instead. The truthy-values paragraph is cut, and `.apply()` is now named as a per-row tool that breaks the stage rule, with no promise that Functions teaches it.
- **Practice:** the file-name task now builds a month's path and checks that month's decline rate (November, 12.13%), and a new "fix this code" task has a chain with its tests in the wrong order. The fee-lookup and `np.where()` discount tasks are cut. The recorded AI in practice is kept.
- **Word count:** 2,990 → 2,722, with zero em dashes and zero voice flags.

## 2026-12-02: Stage 6 restructure: Repeating Work with Loops

- **Renamed and narrowed** from Controlling Repetition with Iteration Statements (slug `iteration-statements` kept, so the old URL works). Now core lesson 3 of the stage, after Conditional Statements and Writing Your Own Functions, both listed as prerequisites. Four topic sections: `for` loops (running total, new list, the reset-inside-the-loop bug, with the simplified loop stepper only), collecting results (a list of dictionaries turned into a DataFrame), looping over files with `check_month()` and `.items()`, and reading comprehensions (one example, rewritten as the loop it stands for). `break`, `continue`, `while` and the second stepper (the one with the `if` controls) move to the More Control Flow extension, linked from Going deeper.
- **Running example shared with the other two core lessons:** `check_month(path, threshold=12)` is redefined here so the lesson runs on its own. Putting it together loops it over all 11 monthly files: 698,159 rows, three months flagged (February, March, November). The trap: February, March and October all display 12.0, but October is 11.981 and not flagged, because the function compares before rounding.
- **AI in practice** keeps the distinct-accounts recording unchanged.
- **Practice is all data tasks,** including a "fix this code" task with a total reset inside the loop. Fibonacci, the random walk and the names list are gone. The AI challenge asks for declines "for every month of the year", where a `range(1, 13)` loop hits a `Month-12.csv` that doesn't exist.
- **SVGs:** new `iteration-statements-collect.svg` (list of dictionaries to DataFrame); `iteration-statements-comprehension.svg` redrawn on the flagged-months example. The old break/continue and while SVGs are deleted, since More Control Flow draws its own.
- **Word count:** 2,088 → 2,800, with zero em dashes and zero voice flags.

## 2026-12-02: Stage 6 renamed to Automating repeated work

- **Stage 6 is now "Automating repeated work"** (was "Writing efficient code", which suggested the lessons were about speed). The new intent: make decisions with `if`, wrap a check in a function, and loop it over many files. Renamed in `_quarto.yml`, `paths/wrangling/_metadata.yml`, both course pages, the control-flow cheat sheet and MIGRATION_PLAN.md.
- **New order:** Conditional Statements, Writing Your Own Functions, Repeating Work with Loops, then two extensions, Functions Other People Can Use (`reusable-functions`) and More Control Flow (`more-control-flow`). Functions now comes before loops so the loop lesson can run `check_month` over every file. `iteration-statements` keeps its slug, so the old URL still works under the new title.
- **Course pages** list the three core lessons in the new order, with week 6 objectives rewritten to match (`while` and type hints moved to the unassigned extensions). The extensions aren't course readings; they show on the path index from their front matter, as Method Chaining does.
- **Links updated** in Data Structures, Importing Data, Manipulating Data and Method Chaining to the new titles. Method Chaining no longer says the functions lesson covers `lambda`. The cheat sheet's headings now link to the lesson that teaches each topic, including the two extensions, without section anchors the rewrites may not keep.

## 2026-12-02: Stage 6 rewrite: Iteration Statements

- **Rewritten to the style guide, in the author's voice.** Four topic sections: `for` loops (one pass per item, `range()`, the running-total accumulator and the reset-inside-the-loop bug, then what a loop can walk through: strings, dictionary keys, `.items()`, a DataFrame's column names), skipping and stopping with `continue` and `break`, list and dictionary comprehensions, and `while` loops (three heads in a row, infinite loops and a cap on passes). Then Putting it together, AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. The Think About It callout, objectives list, three videos, `__iter__`/`next()` walkthrough, Summary and the five "Try it yourself" video exercises are gone; the `os.chdir("paths")` workaround and `glob` reads are replaced by `data/` paths that the notebook points at GitHub. Section anchors used by the control-flow cheat sheet are kept.
- **Putting it together asks whether declines grew with volume** across the 11 monthly files: transactions more than double from 44,380 (February) to 94,315 (November), while the declined share stays between 10.8% and 12.1%. The check matches Importing Data's 698,159 rows; the caveat is that there's no December file.
- **AI in practice** asks for distinct accounts per month and across the year. The recorded code is right (475,413, using a set), and the check shows why: 4,638 January accounts also shop in February, so summing monthly counts (541,511) double-counts. The follow-up rewrites it without sets or f-strings. Recordings are in `notes/wrangling/iteration-statements/`.
- **Four SVG illustrations** (one pass per item with a running total, `continue` versus `break`, loop versus comprehension, the `while` cycle) and **one widget, the loop stepper,** used twice. In `for` loops it has no `if`: pick a running total, a new list of each count in thousands (`row_count // 1000`), or the reset-inside-the-loop bug, then step through pass by pass. In Skipping and stopping it adds an `if` with `continue` or `break`. The loop variable is `row_count`, in the widget and the lesson alike. It's tested against real Python traced line by line with `sys.settrace` (`tests/widgets/loop_reference.py`).
- **Word count:** 2,092 → 2,074, with 6 em dashes and 10 voice flags down to zero.

## 2026-12-02: Stage 6 rewrite: Writing Your Own Functions

- **Rewritten to the style guide, in the author's voice, around one function built up step by step.** `store_sales(data, store, week, column='sales_value')`, on the repo's 100,000-row `data/transactions.csv` sample, runs through four topic sections: why write a function (a real copy-and-paste bug, `def`, `return` versus `print`), arguments and parameters (position, keyword, defaults, a swapped call that quietly returns 0.0, and scope), running a function on every row with `.apply()` (the size rule from Conditional Statements, matching its `np.select()` counts), and type hints, docstrings and checks (Python doesn't enforce hints, so `raise` and `try`/`except` do the checking). Putting it together ranks the three stores with the most purchases over the holiday weeks with a loop, checks the totals against a direct filter, and says the top two are tied within the sample. Then AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources.
- **Cut to the core:** functions versus methods, `*args`/`**kwargs`, `global`/`nonlocal`, `assert`, `finally` and the separate lambda section are gone or reduced to a Going deeper line; lambda appears once in Putting it together, linking to Method Chaining. The video callouts, objectives list, Summary and old exercises are replaced.
- **AI in practice** asks for a function returning a store's percent change in sales between two weeks. The recorded code runs, but `.get(week, 0.0)` turns a week that doesn't exist into a 100% drop and a store ID typed as text into `NaN`; the follow-up gets checks that raise `ValueError` instead. Recordings are in `notes/wrangling/functions/`.
- **Five SVG illustrations** (a function's parts, position versus keyword binding, a call's own workspace, type hints and a docstring, checks at the top of the body) and **one widget, the call binder:** type or pick a call to `store_sales()` and see which argument each parameter gets, by position, keyword or default, then the result or Python's real error. Its matching and messages are tested against real Python and pandas (`tests/widgets/call_reference.py`), and `scripts/build_widget_data.py` writes its totals.
- **Practice** builds `percent_change()` up through a default, a docstring and a check, then applies `is_incorporated()` to `data/companies.csv`. The AI challenge asks for a stricter version, with Cincinnati Financial as the case a substring check gets wrong; its answer uses string methods, not regular expressions.
- **Word count:** 4,258 → 2,932, with 5 em dashes and 23 banned-word flags down to zero.

## 2026-12-02: Stage 6 rewrite: Conditional Statements

- **Rewritten to the style guide, in the author's voice.** Four topic sections: one decision with `if` (blocks and indentation, `else`, `and`/`or`, values that count as `False`), several outcomes with `elif` (the first `True` test wins, so order matters), looking a value up with a dictionary and `.get()`, and applying a rule to every row (`if` on a Series raises the "ambiguous" error; `np.where()` for two labels, `np.select()` for more). Then Putting it together, AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. The video callouts, objectives list, Summary, "Try it yourself" video answers and the dictionary-of-functions example are gone; `.apply()` gets a sentence pointing to Writing Your Own Functions. Links in Python Basics, Data Structures and Iteration Statements now use the title Conditional Statements.
- **Facts corrected.** Python does have a matching statement since 3.10 (`match`/`case`); the old lesson said it had none. The unsourced "`np.where` is over 2.5 times faster than `apply()`" claim is cut. Data now comes from the repo's `data/transactions.csv` (100,000 rows) instead of `completejourney_py`.
- **Putting it together asks how much of sales comes through a coupon:** about 1.5% of rows and 1.8% of sales dollars in the sample. The check shows 816 of the 1,507 coupon rows also had a store discount, so testing the store discount first would have shrunk the coupon group to 691 without an error.
- **AI in practice** asks for small/medium/large labels on `sales_value`. The recorded code gets both boundaries right (1,120 rows at $5 and 251 at $10 land in medium), but labels 772 rows of $0, 608 of them with a quantity of 0, as small purchases; the follow-up adds a `'no sale'` label tested first. Recordings are in `notes/wrangling/control-statements/`.
- **Four SVG illustrations** (what an `if` runs for two values, the same value through tests in two orders, a chain of `==` tests against a dictionary lookup, `np.where()` row by row) and **two widgets.** The **if runner** sits in the `if` section: set `sales_value`, change the test, add an `else` or indent `print('done checking')`, and see which lines run, which are skipped and what prints. It's tested against real Python with a line tracer (`tests/widgets/if_reference.py`). The **branch tracer** is an editable `if`/`elif`/`else` chain run on six values, marking each test `True`, `False` or not checked, with an `np.select()` mode. A value or threshold that isn't a number gets a short note to try it in the notebook. It's tested against real Python and NumPy (`tests/widgets/branch_reference.py`).
- **Word count:** 1,681 → 2,956, with 5 em dashes and 5 banned-word flags down to zero. The old lesson's prose was short because its exercises were videos; the new one stays inside the 3,000 target.

## 2026-12-02: Stage 5 rewrite: Exploratory Data Analysis

- **Rewritten to the style guide, in the author's voice, as one complete EDA students can use as a template.** One business question (a marketing manager asks who the most valuable households are, and what's known about them) runs through six topic sections in the order of an analysis: start with a question, check the data before you chart it, build the table at the level of the question, look at one variable at a time, compare groups and count them, and ask who's missing. Then Putting it together (rebuilt from `transactions` and checked against the lesson's totals, then a chart and a written findings template: question, data, findings, caveats, next questions), AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. The scenario callout, framework callout, objectives list, "Telling the Story" and "Project Checkpoint" sections are gone; course-specific project wording stays on the course page.
- **Facts corrected and checked against the rendered output.** The data is one year from 2,469 households (801 with demographics), not "53 weeks from 2,500 households". The checks section finds 53 Sundays, no trips on Christmas, and gasoline rows whose `quantity` reaches 89,638, and cites Advanced Data Visualization's time zone warning. The old time-of-day and weekday findings, which assumed local time, are cut.
- **New findings:** the top 20% of households carry 55% of spend; every shopper type spends a median of $22 to $29 a trip, so value comes from visits; and demographics cover none of the 345 households that shop less than monthly against 64% of those that shop twice a week or more.
- **AI in practice** asks for code comparing the top 20% of households by spend with everyone else. The recorded code is careful, but its "everyone else" is the 23% of other households that have demographics, against 71% of the top group; the follow-up adds coverage by spend decile and works out the top 20% again within the 801. The check also notes that the three highest income groups hold only 11, 5 and 11 households. Recordings are in `notes/wrangling/exploratory-data-analysis/`.
- **Six SVG illustrations** (the EDA steps, five checks, three levels of the data, skewed spend, total versus per household, demographics coverage) and **one widget, the segment explorer:** `profiles.groupby(column)[metric].agg(['size', summary])` over the 801 households, with each household as a dot, groups under 30 flagged and blank labels counted. It's tested against real pandas (`tests/widgets/segment_reference.py`), and `scripts/build_widget_data.py` writes its data.
- **Word count:** 3,612 → 3,583, with 58 em dashes and 15 banned-word flags down to zero. The lesson stays over the 3,000 target on purpose, as a complete worked analysis.

## 2026-12-02: Stage 5 rewrite: Advanced Data Visualization

- **Rewritten to the style guide, in the author's voice.** Topic sections: picking a library, seaborn (one call per statistical chart, `hue=`, what `sns.barplot()` computes by default), Matplotlib (figure and axes, the `ax` methods that fix any chart, side-by-side panels, styles), and Bokeh (`ColumnDataSource`, hover tools). Then Putting it together, AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. The three "Try This!" callouts, the three video callouts and the pre-objective "explore a library and share in class" challenge are gone; Plotly, Altair and hvPlot move to Going deeper. Matplotlib styling, cut from the pandas lesson, lands here as `plt.style.context()`.
- **Putting it together asks when to add register staff:** average trips by weekday and hour, dividing by the number of each weekday (2017 has 53 Sundays). A warning callout says the data's time zone isn't documented. Read as local time, the rush is 8 p.m. to midnight; converted from UTC to US Eastern, it's 4 to 8 p.m. The old lesson read the same chart as "quiet mornings, busy evenings".
- **AI in practice** asks for a seaborn chart of spend by income group for a slide. The recorded code is correct arithmetic, but its dip at 200–249K rests on 5 households; the follow-up merges the top groups and adds confidence intervals and counts. Recordings are in `notes/wrangling/advanced-data-viz/`.
- **Four SVG illustrations** (what draws each library's chart, seaborn's column mapping, figure and axes, how Bokeh finds its data) replace `figax.png`, and **one widget, the figure explorer,** has an estimator mode (seaborn's mean, median or sum, with or without error bars, on the 27 highest-income households) and an anatomy mode (one `ax.` call at a time). It's tested against real seaborn and Matplotlib.
- **`scripts/build_plot_explorer.py` becomes `scripts/build_widget_data.py`,** which writes the data line for both data-backed widgets.
- **Datasets page:** Complete Journey covers one year, not two, and the page now notes the 801 households with demographics and the undocumented time zone.
- **Word count:** 3,893 → 3,150 in total; site prose is about 3,000.

## 2026-12-02: Stage 5 rewrite: Intro to Data Visualization with Pandas

- **Rewritten to the style guide, in the author's voice.** Four topic sections, each named for the question its chart answers: how values are spread (histogram, box plot), comparing groups (bar charts, top N plus Other), change over time (`resample()`, line charts) and two numbers together (scatter plots). Then Putting it together, AI in practice, Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. The Matplotlib styling section moves to Advanced Data Visualization.
- **Putting it together answers the scenario's old question,** how spending varies by age group: 45–54 has the biggest total only because it has the most households, while 35–44 spends the most per household. The caveat is that only 801 of 2,469 households have demographics.
- **AI in practice** asks for a monthly sales trend. The recorded code plots four hours of New Year's Day 2018 as a month, and the assistant's suggested `.iloc[1:-1]` would also drop a full January. Recordings are in `notes/wrangling/data-viz-pandas/`.
- **Five SVG illustrations** (question to chart, histogram bins, Series to `barh`, `resample()` buckets, one row per dot) and **one widget, the plot explorer,** with histogram, bars and resample modes. Its data comes from real pandas via `tests/widgets/plot_reference.py`, and `scripts/build_plot_explorer.py` writes it into the widget. `make widget-fixtures` runs both.
- **The companion notebook installs `completejourney_py`** when it's missing, since Colab doesn't ship it.
- **Word count:** 3,048 → 3,212 in total, but 2,966 of prose on the site; the rest is notebook-only answers.

## 2026-12-02: Stage 4 in the author's voice

- **Voice pass on the three remaining stage 4 lessons** (Relational Data was the pilot). Word counts compared with main: Manipulating Data 3,538 → 3,565 (+0.8%), Summarizing Data 3,563 → 3,590 (+0.8%), Method Chaining 3,529 → 3,549 (+0.6%).
- **Second angles on each lesson's hardest ideas:**
  - `.rename()` handing back a copy;
  - vectorized arithmetic as filling a formula down a column in Excel;
  - split-apply-combine as sorting receipts into piles;
  - a lambda as a note left for pandas;
  - the order of steps as grading on a curve.
- **Manipulating Data's one saying** is "correlation isn't causation", on the garage caveat.
- **AI in practice follow-along paragraphs shortened** in all three. The banned words in three recorded prompts are kept as sent.

## 2026-12-02: Stage 3 in the author's voice

- **Voice pass on all three stage 3 lessons.** Word counts compared with main: Importing Data 4,038 → 4,082 (+1.1%), Deeper Dive on DataFrames 3,119 → 3,134 (+0.5%), Subsetting Data 1,792 → 1,816 (+1.3%).
- **Second angles on each lesson's hardest ideas:**
  - a dtype as pandas' educated guess;
  - a row label as a jersey number, which Subsetting Data reuses for `.loc`;
  - a boolean mask as the guest list at the door;
  - chained assignment as correcting a photocopy.
- **Terms and sayings:** Deeper Dive defines "skewed". Importing Data's AI in practice opens with "garbage in, garbage out" instead of "the way a beginner would".
- **AI in practice follow-along paragraphs shortened** in all three. The "just" in Subsetting Data's recorded prompt is kept as sent.

## 2026-12-02: Stage 2 in the author's voice

- **Voice pass on all three stage 2 lessons.** Word counts compared with main: Jupyter Notebooks 3,132 → 3,133 (+0.0%), Data Structures 3,299 → 3,331 (+1.0%), Packages, Libraries, and Modules 3,932 → 3,942 (+0.3%).
- **Second angles on each lesson's hardest ideas:** the kernel as a whiteboard, an index as steps from the start, `.sort()` returning `None`, a seed as the page you start reading from, and installing versus importing as buying a book versus taking it off the shelf.
- **AI in practice follow-along paragraphs shortened** in all three. The "just" in two recorded prompts is kept as sent.

## 2026-12-02: Stage 1 in the author's voice

- **Voice pass on all four stage 1 lessons.** Word counts compared with main: Introduction 1,420 → 1,457 (+2.6%), Setting Up 1,875 → 1,872 (−0.2%), Python Basics 2,239 → 2,249 (+0.4%), Working with an AI Assistant 3,138 → 3,186 (+1.5%).
- **AI in practice follow-along paragraphs shortened** in Setting Up, Python Basics and Working with an AI Assistant, which paid for most of the additions.
- **One banned word kept:** the "just" in Working with an AI Assistant's prompt, because the prompt is recorded as it was sent.

## 2026-12-01: Lessons are written in the author's voice

- **STYLE_GUIDE.md's Voice section** now describes the author's voice: plain words with every technical term explained, field sayings translated into plain English, humor aimed at the situation, and never "easy" or "simple". "I" is allowed anywhere for the author's real experience (decisions 17–19).
- **Two new subsections.** "Sounding like a person" lists the tells of machine-written text, adapted from the community humanizer skill. "Length budget for voice" caps a voice pass at 5% longer.
- **`make word-count`** (`scripts/word_count.py`) lists each lesson's prose words against the 2,000–3,000 target, compares a lesson with a git ref, and flags em dashes and banned words.
- **Pilot: Relational Data** rewritten in the new voice, 3,652 → 3,805 words (+4.2%). It cut the AI in practice follow-along boilerplate to pay for the additions.

## 2026-12-01: Frozen results are checked on every PR

- **Publish site failed** on the merges of #35 and #36: a one-line edit to Data Visualization with pandas wasn't re-rendered, so its frozen results went stale and the publish build, which has no Python, tried to run it. #37 re-rendered it.
- **New check:** `.github/workflows/freeze.yml` runs `scripts/check_freeze.py` on any PR that touches a `.qmd` or `_freeze/`. It fails when a lesson with code has no frozen results, or when its text no longer matches the hash Quarto stored with them. `make check-freeze` runs it locally.

## 2026-12-01: Stages 1–3 brought up to the stage 4 rules

- **Every stage 1–3 lesson opens with an Objective** instead of In short, naming tasks rather than functions and the risk each lesson teaches.
- **Illustrations and widgets, section by section** (decision 15), extending existing widgets with modes where they could:
  - **Python Basics:** a Python playground for Variables.
  - **Working with an AI Assistant:** the goal checker gets an `assert` mode, where 48 attendees catches the assistant's `>`.
  - **Jupyter Notebooks:** run-order gets a display mode (which lines show output), plus SVGs of run order and of `%%writefile`.
  - **Data Structures:** SVGs of tuple unpacking and of a list of dictionaries as a table, and a playground for the nested structure.
  - **Packages, Libraries, and Modules:** SVGs of the import forms, a seed, `NameError` versus `ModuleNotFoundError`, and Colab versus a laptop. Run-order gets import and install modes.
  - **Importing Data:** a new **import explorer** (`widgets/import-explorer.js`) with paths, dtypes and sheets modes, and SVGs of a raw versus page URL and of a workbook's sheets.
  - **Subsetting Data:** an SVG of chained assignment versus `.loc`, and an assign mode in the subsetting explorer that shows pandas' real `SettingWithCopyWarning`.
  - **No additions:** Introduction and Setting up, which are conceptual, and DataFrames, which was already covered.
- **Putting it together answers a business question** (decision 16), with every number checked against the data:
  - **Python Basics:** does a club's event reach the activities office's $600 match? Yes, at exactly $600, and one refund loses it.
  - **Data Structures:** what range should an agent quote for a 3-bed in North Ames? $122,500 to $180,000, median $148,000, from only 7 sales.
  - **DataFrames:** a relocation firm asks what to budget for a house in Ames: A median of $160,000, from 2006–2010 sales.
  - **Subsetting Data:** how many Embraer planes were built in 2004 or later? 128 of 299, or up to 134, since 6 have no year.
  - **Importing Data** gains one: how many households have demographics, and is home ownership known? 801, and ownership is known for 568, with the 233 blanks unknown rather than renters.
  - **Lessons without one:** the stage 1 and 2 lessons with no data still have none.
- **Phones:** long words and URLs in lesson text wrap, so Working with an AI Assistant no longer scrolls sideways. All 14 wrangling lessons fit at 375px.
- **Style guide:** Python Basics' widget count is updated, and decision 14 now covers every lesson.

## 2026-12-01: Lessons open with an Objective

- **The In short callout becomes Objective:** one or two sentences starting "By the end you can", naming the tasks a reader can do after the lesson rather than the functions it teaches, with at least one part naming the risk or judgement it teaches. `STYLE_GUIDE.md` (The opening, the callout table, decision 14), the lesson template and the README describe it.
- **Stage 4's four lessons** (Manipulating Data, Summarizing Data, Relational Data, Method Chaining) use it now. Earlier stages keep In short until they're updated.

## 2026-12-01: Putting it together answers a business question

- **Manipulating Data's Putting it together** now answers a real estate agency's question: how much less do homes without a garage sell for? It starts from the raw file, renames and cleans the columns, adds price per square foot (homes without a garage are also smaller), fills `garage_type`'s `NaN` with "No garage" (otherwise the 157 homes drop out of `.value_counts()`), spells out the garage codes, checks the label against `garage_area`, and answers: about $92 against $131 per square foot, roughly $39 or 30% less, with the caveat that those homes are also older (median build year 1945 against 1990) and in older neighborhoods.
- **Summarizing Data** asks for a brokerage: which neighborhood should a new agent specialize in? Totals, medians and counts by neighborhood, checked to add up to 2,930 sales and $529,732,456. The answer is NAmes, with $64.3M (12% of sales) from 443 sales at a $140,000 median, its count reported with it; GrnHill's high median rests on 2 sales. Caveat: NridgHt beat it in 2009.
- **Relational Data** asks for a grocery chain's marketing team: which income bands spend the most per household, for a premium coupon mailing? The join is checked (unique key, `validate`, `indicator`), the 43,628 unmatched purchases are set aside, and sales are divided by households: totals would pick 50-74K, the band with the most households, but per household the bands from 125K up spend $314 to $454 against $175 to $231 below 100K. Caveat: the 1,595 households without demographics spent $85 each. Age stays in AI in practice and the AI challenge.
- **Method Chaining** asks for a buyer's agent: which neighborhoods give a client the most living space for the money? One chain cleans, keeps normal sales, adds price per square foot and summarizes neighborhoods with 20 or more sales: SWISU, MeadowV, IDOTRR, OldTown and BrDale, at $85 to $97 per square foot against $119 for all of Ames. Caveat: three are 1920s neighborhoods, and two have smaller homes.
- **`STYLE_GUIDE.md`:** Putting it together opens with who's asking and why, ties each step to the question, starts from the raw file, checks before answering, and ends with the answer in the asker's terms and a caveat (decision 16).

## 2026-12-01: A visual and a widget for every stage 4 topic section

- **The style guide** now asks for an illustration and a widget in every topic section before Putting it together, leaving one out only when it would add clutter (decision 15). Widgets are counted per idea, as modes of one script where they can be.
- **Manipulating Data:** a `.replace()` versus `.map()` SVG and a **column explorer widget** (`widgets/column-explorer.js`) with three modes: rename (does the change stick, with and without `ames =` and `columns=`), arithmetic (a column with a number or another column, row by row) and replace (tick dictionary keys, see both methods' results and NaN counts).
- **Summarizing Data:** an SVG of the `.agg()` dictionary and a **summary explorer widget** (`widgets/summary-explorer.js`) on Hawaii's `cases_2021`, two blanks and three real zeros: pick a summary and see which cells went in and which blanks were skipped, or tick several to build an `.agg()` result.
- **Relational Data:** SVGs of an inner join and of a duplicated key multiplying rows, and a **join explorer widget** (`widgets/join-explorer.js`) with modes for `how`, keys with different names (pandas' real `KeyError` and `MergeError`) and checking a join (`indicator=True`, `validate=`). Keys and Joining two tables have no widget of their own, since the join explorer in the next section covers them, and Keys with different names has no drawing, which would repeat its output.
- **Method Chaining:** an SVG of why `lambda d:` sees the table so far and `ames[...]` doesn't, and a **chain stepper widget** (`widgets/chain-stepper.js`): click a step to see the table it hands on, switch the order of two steps, and find where a typo empties the table.
- **Tests and theme:** each new widget is tested against real pandas, marks included (`make test-widgets`, 600 pass). Widget code backgrounds no longer use `--bs-secondary-bg`, which stays light in the dark theme. Long code in Check yourself questions and answers now wraps, so no lesson page scrolls sideways on a phone.

## 2026-11-30: Wrangling stage 4 rewritten, with a new Method Chaining lesson

- **Stage 4's three lessons** (Manipulating Data, Summarizing Data, Relational Data) now follow `STYLE_GUIDE.md`, with AI in practice from recorded Claude Sonnet 5.5 responses (kept in `notes/wrangling/`). Code reads `data/<file>`; the `../data/` paths and tinyurl links are gone. Each companion notebook is rebuilt from its lesson.
- **Manipulating Data:** sections on renaming columns (`.rename()` returns a new DataFrame, and without `columns=` nothing changes), creating and changing columns, `.replace()` versus `.map()`, and missing values. Three SVGs (saving a change back, column arithmetic, the two meanings of NaN) and a **missing-values explorer widget** (`widgets/missing-explorer.js`) on six Ames houses. AI in practice fills `lot_frontage` with each neighborhood's mean; the code runs but leaves 3 gaps, because two neighborhoods have no recorded values. Practice uses `heart.csv`.
- **Summarizing Data** (`aggregating-data`): sections on summarizing a column, `.describe()` and `.agg()`, and `.groupby()` with named aggregation and two-column groups. Two SVGs (row by row versus a summary; split, apply, combine) and a **groupby explorer widget** (`widgets/groupby-explorer.js`). AI in practice totals 2021 COVID-19 cases by state: South Dakota shows 43, but 10 of its 11 colleges are blank, caught with `count` versus `size`. The four old PNGs are removed.
- **Relational Data** (`joining-data`): keys, inner, left, right and outer joins, `left_on`/`right_on`, `indicator` and `validate`, first on small typed-in tables, then on this repo's `transactions.csv` and `demographics.csv` instead of `completejourney_py`. Two SVGs replace the three join PNGs. AI in practice's left join is right, but households without demographics show up as a NaN age group, and the suggested `.dropna()` does nothing because NaN is now an index label.
- **Method Chaining** (extension, BANA 7025) is written: one step per line in parentheses, `.assign()` with `lambda` (and the `KeyError` from naming the DataFrame mid-chain), why order matters (a flag before or after a filter), and checking a chain with `.pipe()` and `.equals()`. Two SVGs. AI in practice chains a count of planes by maker and misses that `AIRBUS` and `AIRBUS INDUSTRIE` are one maker; the fix adds a `.replace()` step.
- **Widgets are tested against real pandas** like stage 3's (`make test-widgets`, `make widget-fixtures`); `scripts/build_notebook.py` knows both new widgets by name.
- **Datasets and links:** the grocery transactions and households CSVs are listed on the Resources page. The cheat sheets' and other lessons' links point to the new headings and titles.

## 2026-11-30: Wrangling stage 3 rewritten

- **Stage 3's three lessons** (Importing Data, Deeper Dive on DataFrames, Subsetting Data) now follow `STYLE_GUIDE.md`, with AI in practice from recorded Claude Sonnet 5.5 responses (kept in `notes/wrangling/`). Code reads `data/<file>` from the project root: the `../data/` paths, the "original book" comment cells and the tinyurl links are gone. Each companion notebook is rebuilt from its lesson.
- **Importing Data** (shortened from "Importing Data and Exploring Pandas DataFrames"): sections on a file to a DataFrame, file paths, reading from a URL, a first look, checking what pandas guessed, and Excel and other formats. File paths covers relative versus absolute paths and the working directory on your own computer versus Colab's `/content`, using example paths only, so the stored output no longer shows a local path. Checking what pandas guessed shows `year` turning float because of missing values and Ames PIDs losing their leading zeros until read with `dtype={'PID': str}`. AI in practice: the assistant's `read_excel` reads the empty first sheet of `products.xlsx` without an error; listing the sheets finds the data. Two SVGs replace `import-framework.png` in this lesson.
- **Deeper Dive on DataFrames,** reworked after review around four ideas: what a DataFrame is (rows, columns, and labels on both edges, using six Ames houses built from a dictionary), a column is a Series, a row is found by its index label with `.loc`, and Series methods summarize a column. The index section is trimmed: `.set_index()` with the save-it-back step, `.reset_index()` in a sentence, and the indexes video for more; repeated labels are gone. Two SVGs (the parts of a DataFrame; a column versus a row as a Series) and the **DataFrame explorer widget** (`widgets/dataframe-explorer.js`), now in three modes: click a column, click a row label (with a `set_index('pid')` button), or run `.sum()`, `.mean()`, `.median()`, `.min()`, `.max()`, `.count()`, `.idxmax()` and `.idxmin()` on a number column. Putting it together summarizes Ames `SalePrice` (min, max, mean). AI in practice, recorded from Claude Sonnet 5.5, gets the min, max and mean of college COVID-19 cases, then the University of Cincinnati's total: the assistant adds `cases` and `cases_2021`, and the NYT's column definitions show that counts 2021 twice. Readers are sent to open `colleges.csv` in a spreadsheet to check. A note explains f-strings, which the assistant's code uses, with a link to DataCamp's tutorial. Index labels are described as names, not positions. Practice follows the four ideas with the airports data, and the AI challenge summarizes `cases_2021`, where blanks mean not reported.
- **Subsetting Data:** sections on selecting columns, filtering rows, rows by label or position, rows and columns together, changing values in a subset, and putting it together. A new **subsetting explorer widget** (`widgets/subset-explorer.js`) runs `[]`, `.loc`, `.iloc` and masks on eight planes rows and lights up what's kept. An SVG of `.loc` versus `.iloc` replaces the three `selecting_*.png` images. AI in practice filters the colleges data and fixes the assistant's mixed `&` / `and` advice. The Project Checkpoint (`completejourney_py`) and the per-exercise videos are dropped. Revised after review: two more SVGs, selecting versus filtering versus both, and how a mask keeps the True rows with their labels. Filtering rows has a single-column filter builder (pick a column, a comparison and a value; the column's values get a ✓ or ✗, then the mask and the filtered table show), and the explorer marks every cell a condition tests with ✓ or ✗, so combined conditions show which one each row passed. The marks are checked against pandas.
- **Widgets are tested against real pandas:** `tests/widgets/` checks both new widgets' output, cell values included, against fixtures recorded from pandas (`make widget-fixtures`).
- **Notebooks:** `scripts/build_notebook.py` points `'data/<file>'` reads in code cells and hidden answers at the same file on GitHub, so notebooks work in Colab, and leaves out chunks labelled `site-only` (the hidden setup that keeps local paths out of stored error messages).
- **Datasets:** `colleges.csv`, `products.xlsx` and the monthly transaction files are copied into the site and listed on the Resources page. Links to the renamed Importing Data lesson (Data Structures, Manipulating Data, the cheat sheets) are updated.

## 2026-11-30: Style guide updated from the stage 3 review

- **Topic sections:** teach a lesson's few core ideas and trim the rest to a sentence or a "to learn more" video; start with a small example the reader can see whole, then run the same steps on the full file; compare new ideas with tools readers already use; link each dataset where it first appears; label printed values.
- **AI in practice:** good examples run without an error and are still wrong; send readers to open the data file in a spreadsheet; quote the data's documentation when the question is what a column means; explain syntax the path hasn't taught yet (f-strings) in a short note.
- **Practice** follows the topic sections and practices each way the lesson teaches. **Voice:** say it plainly, without stock phrases, and say what a term isn't when it's easy to misread.
- **Callouts:** a tip for a rule of thumb, and notes for a comparison with a familiar tool, unfamiliar syntax, and following along in the notebook.
- **Visuals and widgets:** draw confusable pairs side by side and processes one step per column; widgets show the data, mark what the code touches, then the code and its output, and are counted by script, not by embed. Their marks are tested against pandas too.
- **Notebooks:** callouts don't reach the notebook, so add a notebook-only copy when its text depends on one; `site-only` chunks and the `data/` to GitHub rewrite are documented.
- **Jupyter Notebooks:** the last-line example shows two calculations, and a new cell prints both with `print()`.

## 2026-11-29: Style guide updated from the stage 1 and 2 reviews

- **AI in practice:** the check is now a fresh top-to-bottom run plus one plain sanity check a beginner can follow; a longer independent check only when the result is the point. Code inside a quoted prompt is shown as code blocks.
- **Practice:** each exercise names its imports, starting values and files, since students start from an empty cell.
- **Visuals:** expandable cards (`.expand-cards`) join type cards and tiles; visuals use the full text width; the notebook gets a link to cards and widgets, plus a `notebook-only` cell when they hold a rule. Category colours (orange, green, pink) are kept apart from type colours.
- **Widgets:** one widget can serve several sections; it says what it can't run instead of inventing an error; its logic is tested in `tests/widgets/` (`make test-widgets`, with `make widget-fixtures` to re-record real Python's output).
- **Voice and callouts:** don't predict the reader's future; "plotting" not "charting"; "third-party packages". Two more `callout-note` uses: "Try it: …" and "Not critical for this path". Videos are placed above the first topic when they cover the whole lesson.
- **README:** render a single lesson with `--execute-daemon-restart` while the preview runs, and delete files a lesson writes before rendering.

## 2026-11-29: Wrangling stage 2 rewritten

- **Stage 2's three lessons** (Jupyter Notebooks, Data Structures, Packages, Libraries, and Modules) now follow `STYLE_GUIDE.md`: In short, topic sections, AI in practice from recorded Claude Sonnet 5.5 responses (kept in `notes/wrangling/`), Check yourself, Practice with an AI challenge, What to avoid, Going deeper and Sources. Objectives lists, summary tables and collapsed exercise callouts are gone. Each companion notebook is rebuilt from its lesson.
- **Jupyter Notebooks:** sections on code and text cells, Markdown (an SVG of what you type next to what it shows), the kernel and run order, `.py` files, and when a script is the better tool. A new **run-order widget** (`widgets/run-order.js`) lets you run three cells in any order, restart, and watch kernel memory, `In [n]` numbers and `NameError`s, which a top-to-bottom render can't show. AI in practice diagnoses a run-order `NameError`; the assistant's Jupyter-only menu advice is corrected for Colab. The `%run` example writes its script with `%%writefile`, so `notebooks/my_first_script.py` and the DataCamp Markdown image are removed. One of the four videos is kept.
- **Data Structures:** sections on lists, tuples, dictionaries, choosing a structure, and putting it together. Two SVGs (list positions, keys pointing to values), type cards, and operator tiles for list functions. A new **list playground widget** (`widgets/list-playground.js`) shows what each list method returns and how the list changes, `None` and errors included, checked against real Python on 171 cases. AI in practice finds the most expensive of five Ames houses, then switches to a dictionary keyed by PID and catches `max()` comparing keys. The claim that dictionaries are unordered is gone; they keep insertion order.
- **Packages, Libraries, and Modules:** sections on where code comes from, importing a module, the standard library, installing third-party packages, and the data science stack. Two SVGs (where code comes from; a list versus an array under `** 2`) replace the comparison table. AI in practice simulates two dice, checked against 6/36, then asks for NumPy with a seed. The stored output no longer shows a local file path: `os.getcwd()` is now a notebook-only Try it. The SciPy interpolation example and the reflection exercise are dropped.
- **Links:** the notebooks and data structures cheat sheet's section links point to the new headings. `scripts/build_notebook.py` knows the two new widgets by name.
- **Review fixes:** the two new widgets take their error and line colours from Bootstrap variables, so they follow dark mode. The SVGs use only palette colours, with no type colour standing in for a library. `.gitignore` covers the scripts the Jupyter answers write.
- **Jupyter Notebooks, revised after review:** an SVG of a notebook (text cell, code cell with its output, text cell) replaces the two cell cards. Writing Markdown has a new **Markdown practice widget** (`widgets/markdown-practice.js`): type on the left, see the formatted cell on the right, with buttons that add each symbol. A note opens Notebooks and `.py` files, saying scripts aren't needed for this path but are worth trying now. The AI in practice prompt shows each cell as a code block, and its check is now a fresh top-to-bottom run plus a quick check of the math. Type cards now stretch to fill the row (`auto-fit`), so two or three cards no longer sit on one side of the page.
- **Data Structures, revised after review:** the video moves above Lists. The list playground is replaced by a **Python playground** (`widgets/python-playground.js`), used in Lists, Tuples and Dictionaries: a variable is already made, and the reader clicks or types any line (`len`, indexing, methods, assignment, unpacking, `del`) and sees it logged like a notebook cell, with Python's real output and error messages and what each variable now holds. It's a small interpreter for this stage's Python, checked against Python 3.12 on 174 lines. Choosing a structure's cards now open to show when you'd use each structure and how it's written (`.expand-cards`, plain `<details>`). The notebook gets the choosing rule of thumb as a text cell. Tuples are now framed as values that must stay exactly as they are (a student's ID numbers, a fixed set of store IDs), with a note that a tuple stops changes, not reading, so sensitive values still need the privacy care from Working with an AI Assistant.
- **Packages, Libraries, and Modules, redrafted after review:** the lesson now centres on the standard library versus third-party packages. Click-to-open cards (Built in, Standard library, Third-party, as `.expand-cards` with new blue, teal and violet variants) replace `images/libraries-sources.svg`, which is removed. New section Colab versus your own computer: Colab comes with more than 600 packages installed (Google's published `pip-freeze.txt`), not including `completejourney_py`, and its installs don't survive a new session. The data science stack is grouped by job, with type cards for the four this path leans on (pandas, NumPy, matplotlib, seaborn). The standard library's type cards and operator tiles are gone. AI in practice is new: why `import seaborn` works in Colab but not on a laptop, checked with `sys.stdlib_module_names`, `importlib.util.find_spec` and a fresh install, then the `pip install sklearn` trap (recordings replace `notes/wrangling/libraries/`). Check yourself, Practice and the AI challenge (where does this module come from?) follow the redraft. A "Try it: browse PyPI" note sends readers to pypi.org to search for a package and read its page. The AI tip is now about asking an assistant to find a package on PyPI for a job (Excel files, NFL data, stock analysis), then checking each suggestion on PyPI. "Charts" is now "plotting" throughout, and an SVG of the install, import, use pattern (with pandas, NumPy and seaborn rows) closes The data science stack.
- **Tiles and cards no longer overlap:** `.op-tile` and `.type-card` wrap long code inside their own card (`min-width: 0`, `pre-wrap`), for every lesson. At phone width, code-cell plots scale to the column and long inline code wraps. `scripts/build_notebook.py` keeps line breaks in multi-line blockquote prompts and the language of plain fences in AI in practice.

## 2026-11-29: Wrangling stage 1 rewritten, with a new AI lesson

- **Stage 1 is four lessons,** all to `STYLE_GUIDE.md`: Introduction, Setting up, Python Basics, and the new **Working with an AI Assistant** (`working-with-ai`, order 4, core, both courses). It's in the wrangling sidebar and in week 1 of BANA 7025 and 4080, after Python Basics.
- **Introduction:** In short, three topic sections (from the classroom to real data, why Python, what learning to code feels like), Check yourself, three no-code Practice tasks, What to avoid and Going deeper. The objectives list, Wrap-up and collapsed callouts are gone. Its AI material and the "Can you help Taylor?" exercise moved to the new lesson, so it has no AI in practice or AI challenge. A workflow SVG replaces the autocorrect meme. The Python usage figure now cites the 2025 Stack Overflow survey (57.9%, fourth).
- **Setting up:** Colab first, then the three environments as one SVG instead of pros and cons lists and screenshots, then choosing a path. AI in practice asks for a 12-inch pizza's area (recorded from Claude Sonnet 5.5) and checks it by hand. The AI challenge asks for the primes up to 100, with 2 as the edge case. The companion notebook is now built from the lesson.
- **Working with an AI Assistant:** what assistants are good at (prediction, with an SVG), keeping data private (fine to paste versus keep out, with what Colab's FAQ says Google collects), and checking AI-written code (four checks, `assert`, row counts and keys). AI in practice counts transactions in `data/transactions.csv` (recorded from Claude Sonnet 5.5), finds that a row is a product rather than a trip, and checks the basket key. The Taylor exercise became the Practice tasks and the AI challenge, using this repo's `transactions.csv` and `demographics.csv`. The original's product table was dropped: `data/products.xlsx` matches only about 3% of the transactions' products.
- **Links:** Python Basics' Going deeper and the three Resources "Working with AI" items now link to the new lesson's sections. The Python basics cheat sheet's section links point to the new headings.
- **Removed images:** the autocorrect meme and the Anaconda screenshot, no longer used.
- **Decisions:** the Introduction is the one lesson without AI in practice or an AI challenge (recorded in STYLE_GUIDE). Instead, two of its Practice tasks end with an AI step: examples of data-driven decisions by business area, and questions an assistant suggests for the Ames Housing data. Its first section now shows the illustration of Taylor overwhelmed, from the BANA 4080 slides, and Why Python has an English-to-Python widget: five plain-English questions about the Ames data, each shown as the pandas line that answers it, with matching words and code color-paired. Working with an AI Assistant names the assistants UC provides and says Colab's is enough for the path. Setting up now strongly recommends a local environment instead of requiring one.
- **Working with an AI Assistant, revised:** Keeping data private now explains organizations' approved AI tools (enterprise versions of ChatGPT, Claude, Gemini and Copilot, and UC's BearcatGPT and Microsoft 365 Copilot Chat) as the place for work data, and that even column names can reveal what a company tracks. Its illustration has three columns: public tool, approved tool only, and never or ask first. Checking AI-written code is now a beginner's introduction to evaluation, built on three questions: does it run (start to finish, in a fresh session), is it right (known answer, tiny test, edge case, `assert`), and is it right for my question (explain every line, say what it computes, sanity-check). Check yourself has a new question on restarting and running everything, and the privacy question asks where confidential data should go.
- **Review fixes:** `transactions.csv` and `demographics.csv` are now copied into the site, so the lesson's download links work. Setting up gives Anaconda's documented 5 GB disk requirement (cited) instead of "about 3 GB". Exercises done outside a code cell (`::: {.answer .no-code}`) no longer get a `# Your code here` cell in the notebook. The raw recorded AI responses for both lessons are kept, unpublished, in `notes/wrangling/`.

## 2026-11-29: GitHub Actions publish the site and test the notebooks

- **Publishing:** every push to `main` renders the site and deploys it to GitHub Pages (`.github/workflows/publish.yml`). The build runs no code; it renders from the committed `_freeze/` results, so it needs no Python. A lesson edited without re-rendering it locally fails the build.
- **Weekly notebook test:** `.github/workflows/notebooks.yml` runs every companion notebook top to bottom with nbmake, in its path's locked environment. It runs Mondays at 11:00 UTC, on any change to a notebook, environment or data file, and by hand. This replaces 4080's weekly full render as the dependency check. `make test-notebooks` runs the same test locally.
- **Errors on purpose are tagged.** Cells that raise an error to teach it carry `raises-exception`; Colab-only cells (file uploads) carry `skip-execution`. `scripts/build_notebook.py` adds the tag for `#| error: true` chunks and for notebook-only starters that begin with `#| error: true`.
- **Notebook fixes found by the first run:** two exercise cells in iteration-statements began with a stray `python` line (a migration leftover), and importing-data read `products.xlsx` from a relative path that doesn't exist in Colab; it now reads it from the repo.

## 2026-11-29: Companion notebooks built from the lesson

- **`scripts/build_notebook.py`** (`make notebook LESSON=...`) builds a lesson's Colab notebook from the lesson file. It adds:
  - a header with how to use the notebook and links to each section
  - section headings linking back to the lesson
  - each code cell's intro sentence and illustration
  - "Try it" notes and "Your turn" tasks
  - the Practice exercises and AI challenge
  - links to the lesson's widgets and quiz
- **Answers are hidden by default** under "Show answer". All answers were checked by running them.
- **Notebook-only content lives in the lesson** in `::: {.notebook-only}` blocks, which `filters/notebook-only.lua` drops from the site.
- **The Python Basics notebook** is rebuilt this way (92 cells), with five Your turn tasks, seven Try it notes, and answers for the four exercises and the AI challenge.
- The style guide and template describe the format.

## 2026-11-29: Path sidebars collapse to stages

- **Sidebars:** the wrangling and ml sidebars show only the stage headings, with the current lesson's stage open (`collapse-level: 1`). Readers can still open any stage. The sidebar generator keeps the setting.

## 2026-11-29: Python Basics rewritten (Phase 2b sample)

- **Stage 1 becomes four lessons.** Introduction, Setting up, and Python Basics stay. A new lesson, Working with an AI assistant, will come last in the stage and become the one place for AI guidance: what assistants are good at, data privacy, and checking AI-written code. The Resources "Working with AI" items will link to it. It isn't written yet.
- **Python Basics** is the sample rewrite to `STYLE_GUIDE.md`, for review before the other lessons are rewritten. It's about 2,500 words of prose, down from about 3,800.
  - **Sections:** In short, then Values and types, Variables, Comparisons, Putting it together, AI in practice, Check yourself, Practice, What to avoid and Going deeper. Concept and Hands-on are merged into topic sections, so each idea is explained once, next to its code. The objectives list, the "What's next" preview and emoji are gone.
  - **Fewer boxes:** four callouts (In short, one AI tip, the AI challenge, My take), none nested. The Colab link is a plain sentence. Exercises are one numbered list under Practice. AI in practice uses bold lead-ins instead of subheadings.
  - **Illustrations:** two SVGs, one of what `+` does with each type and one of variables as labels on values. Both read in light and dark mode.
  - **Interactive:** a revenue goal calculator (`paths/wrangling/widgets/goal-checker.js`) shows the lesson's Python updating as you change attendees, price, goal and `>=` versus `>`. A six-question Check yourself quiz gives instant feedback.
  - Every code block runs and shows its output, including the `TypeError` from joining text and a number.
  - AI in practice compares two Ames houses using a real response, recorded from Claude Sonnet on 2026-11-29, then checks it independently and asks for a version that uses only this lesson's Python.
- **Check yourself quizzes** for any page: `filters/check-yourself.lua` turns a `::: {.check-yourself}` numbered list into a quiz. Each question lists options as a task list with the right one ticked, then the explanation. Options are shuffled in the browser. Adapted from the ai-engineering-notes quiz component.
- **Companion notebook** rebuilt to match the lesson's sections and code, with a code cell after each Practice exercise.
- **Companion-notebook banner:** every lesson with a `notebook:` in its front matter now shows an "Open in Colab" banner, with a notebook icon, directly under the header. `filters/page-meta.lua` adds it, so authors don't write it by hand.
- **Tables became visuals.** `filters/tiles.lua` turns a short list into type cards (`::: {.type-cards}`) or operator tiles (`::: {.op-tiles}`, with True and False colored). Python Basics uses them for data types, math operators and comparison operators, plus two new SVGs: `//` and `%` as full groups and a remainder, and `>` versus `>=` as open and filled circles on a number line.
- **String slicer:** a second Python Basics widget (`paths/wrangling/widgets/string-slicer.js`) shows which characters a slice picks, with positive and negative positions and the excluded stop position. It follows Python's slice rules, including negative steps.
- **Comparison playground:** a third Python Basics widget (`paths/wrangling/widgets/compare-playground.js`), at the end of Comparisons. The learner types two values and picks an operator. It shows the line of Python, what it prints, each value's type, and why. It follows Python's rules, including `"10" < "9"`, `"5" == 5`, the `TypeError` from `"5" < 3`, and the `NameError` from text without quotes.
- **AI in practice** now says how to follow along: Colab's built-in assistant (the Gemini spark icon in the notebook footer, 18+), or Claude, ChatGPT or Copilot. A new Sources section cites the Colab FAQ.
- **Style guide and template** updated to match, with Python Basics as the reference lesson: topic sections instead of Concept and Hands-on, few callouts and never nested, the Colab banner, Check yourself, Practice as a list, visuals instead of tables, illustration and widget rules, and recorded AI responses. Decisions 5–9 record the review.
- **AI callouts fixed.** `callout-ai` and `callout-ai-challenge` were rendering as plain text without a box or title, because Quarto builds callouts before user filters run. `filters/ai-callouts.lua` now builds them with `quarto.Callout`. This also fixes Decision Trees and Method Chaining.

## 2026-11-29: Course pages list the wrangling weeks

- **BANA 7025 and 4080, weeks 1–6:** each week's title and intent come from its wrangling stage. It lists the stage's core lessons and its cheat sheet. Learning objectives are copied word for word from the 4080 module overviews.
- **Placeholders removed:** the Phase 1 sample slides, labs and checkpoints, which were dead `#` links. Method Chaining is no longer listed on week 4, since it's still a placeholder.
- **Week 7:** the 7025 semester project and the 4080 midterm project keep their one-line descriptions, with no brief link yet.
- **BANA 4080, weeks 8–14:** title and intent from the ml stages, marked "Coming soon" until the ml lessons move over.
- **Course weeks show only what exists.** The lecture section appears once a week has slides or a notebook. The lab section appears once it has a lab, and until then the cheat sheet shows under "Reference". A project with no brief link shows its text only. Objectives display inline code.
- **Phase 3:** decks, lecture notebooks, labs and project checkpoints.

## 2026-11-29: Dataset links and site scope

- **Datasets:** each dataset on the Resources page has a View link and a Download link. Complete Journey links to the `completejourney_py` documentation instead.
  - View opens a new Datasets page (`resources/datasets.qmd`). For each file it shows the size, the first five rows, and the line that loads it in Colab. GitHub can't show the larger CSVs as a table, so the preview lives on the site.
  - Download serves a copy of the file from the site (`project.resources` in `_quarto.yml`), so the browser saves it instead of opening it as text.
  - Resource cards accept a `links:` list. A link with `download: true` saves the file.
  - The Datasets page runs pandas, so `make datasets` renders it in the wrangling environment.
  - Card text corrected: the clean Ames file has 1,460 sales and the raw file has 2,930. NYC flights has airlines, airports and planes, but no flights file.
- **Scope:** the About page, the README and the home page subtitle now say the site holds broader learning material, such as AI engineering, as well as the UC course material.

## 2026-11-29: Wrangling stage 6 migrated (Phase 2)

- **Lessons:** 4080 chapters 16–18 are now `control-statements`, `iteration-statements` and `functions` in stage 6 (Writing efficient code). Prose and code are unchanged. Only the front matter and the Colab, GitHub and data links changed.
- **Companion notebooks:** `control-statements.ipynb`, `iteration-statements.ipynb` and `functions.ipynb`. Only the links in them changed, including their links back to the chapter, which now point at the lesson on this site.
- **Cheat sheet:** the module 6 cheat sheet is now `resources/cheatsheets/control-flow-functions.qmd`, linked from the Resources page.
- **Wrangling is fully migrated.** All 18 chapters, their notebooks and the six cheat sheets are on the site. Next is a sample Phase 2b rewrite of one lesson.

## 2026-11-29: Wrangling stage 5 migrated (Phase 2)

- **Lessons:** 4080 chapters 13–15 are now `data-viz-pandas`, `advanced-data-viz` and `exploratory-data-analysis` in stage 5 (Visualization and EDA). Prose and code are unchanged. Only the front matter and the Colab and GitHub links changed.
- **Companion notebooks:** `data-viz-pandas.ipynb`, `advanced-data-viz.ipynb` and `exploratory-data-analysis.ipynb`. Only the Colab badge changed.
- **Cheat sheet:** the module 5 cheat sheet is now `resources/cheatsheets/visualization-eda.qmd`, linked from the Resources page.

## 2026-11-29: Wrangling stage 4 migrated (Phase 2)

- **Lessons:** 4080 chapters 10–12 are now `manipulating-data` (replacing its placeholder), `aggregating-data` and `joining-data` in stage 4 (Manipulating data). Prose and code are unchanged. Only these changed:
  - front matter
  - Colab, GitHub and data links
  - `@sec-importing-data` became a link to the importing-data lesson
- **Companion notebooks:** `manipulating-data.ipynb`, `aggregating-data.ipynb` and `joining-data.ipynb`. Only the links in them changed.
- **Cheat sheet:** the module 4 cheat sheet is now `resources/cheatsheets/manipulating-data.qmd`, linked from the Resources page.
- **Still a placeholder:** the Phase 1 `method-chaining` extension lesson is unchanged. It has no 4080 source, and its notebook doesn't exist.

## 2026-11-29: Wrangling stage 3 migrated (Phase 2)

- **Lessons:** 4080 chapters 07–09 replace the Phase 1 placeholders `importing-data`, `dataframes` and `subsetting-data` in stage 3 (DataFrames and importing data). Prose and code are unchanged. Only these changed:
  - front matter
  - Colab and GitHub links
  - data download links now point at this repo's `data/` folder
  - "the techniques from Chapters 7–9" became "the techniques from the lessons in this stage"
- **Data paths:** the source book rendered from its `book/` folder, so lesson code reads `'../data/...'`, and the importing-data lesson teaches relative paths around exactly that. A hidden first chunk runs the lesson from `paths/`, so those paths reach the repo's `data/` folder and the text stays as written.
- **Companion notebooks:** `importing-data.ipynb`, `dataframes.ipynb` and `subsetting-data.ipynb`. Only the links in them changed.
- **Cheat sheet:** the module 3 cheat sheet is now `resources/cheatsheets/importing-and-subsetting.qmd`, linked from the Resources page.

## 2026-11-29: Wrangling stage 2 migrated (Phase 2)

- **Lessons:** 4080 chapters 04–06 are now `jupyter-notebooks`, `data-structures` and `libraries` in wrangling stage 2 (The Python data science ecosystem). Prose and code are unchanged. Only these changed: the front matter, and the Colab and GitHub links.
- **Companion notebooks:** `paths/wrangling/notebooks/jupyter-notebooks.ipynb`, `data-structures.ipynb` and `libraries.ipynb`. Only the links in them changed.
- **Course files:** `example-notebook.ipynb`, `example-homework-notebook.ipynb` and `my_first_script.py` moved to `paths/wrangling/notebooks/`. The week 2 deck and lab use the two notebooks. The Jupyter lesson runs `my_first_script.py`, so it keeps its name.
- **Cheat sheet:** the module 2 cheat sheet is now `resources/cheatsheets/notebooks-data-structures.qmd`, with its links pointing at the lessons. It's linked from the Resources page.
- **Sidebar:** built from lesson front matter, so each stage is listed when it has lessons.

## 2026-11-28: Wrangling stage 1 migrated (Phase 2)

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

## 2026-11-28: Phase 1 finished

- **Stages:** wrangling has 6 stages and ml has 7, one per old module, with titles and intents in each `_metadata.yml`. The placeholder lessons moved into their real stages (wrangling 3–4, ml 4), and the sidebars list only stages that have lessons.
- **Designing ML Systems:** seven placeholder stages from the BANA 7075 redesign's curriculum, and a 7075 course page with seven placeholder weeks.
- **Course pages:**
  - every week row has a stable `#week-N` anchor, and every stage row a `#stage-N` anchor, for redirects and links
  - a `checkpoint:` slot for project checkpoints, separate from the lab, shown as a fourth section and a "Checkpoint" quick link
  - empty stages and weeks say "Coming soon"
- **Environments:** `paths/wrangling/pyproject.toml` and `paths/ml/pyproject.toml`, pinned to BANA 4080's versions (pandas 2.3.0, Python 3.12). torch is in an optional `deep-learning` group. Both are locked (`uv.lock`) and install cleanly with uv.
- **Data:** `data/` holds 4080's datasets (52 MB), minus `masters_data/` and `completejourney/`. Code runs from the project root (`execute-dir: project`).
- **Private files:** `instructor/` (gitignored) holds the 4080 and 7025 quizzes and the 7025 discussion prompts.
- **About page:** linked from the footer, so the navbar stays as the kickoff set it.
- **License:** MIT, matching 4080 and 7025.
- **Next:** Phase 2, migrating the wrangling path, then ml.

## 2026-11-28: Plan decisions recorded (Phase 0b approved with changes)

- **Answers:** all 20 open questions answered on the review page; 12 recommendations accepted, 8 changed. Recorded in [MIGRATION_PLAN.md § Decisions](MIGRATION_PLAN.md#decisions) and in each style guide.
- **BANA 7075 joins the site for Spring 2027**, for its first class on 2027-03-01, instead of waiting until after the term.
- **Leader lens:** a focus of the ml-systems and ai-engineering paths; kept out of wrangling and ml. Added to the glossary.
- **Project checkpoints:** added to both 7025 and 4080 as their own course-page slot, separate from labs. Added "Lab" and "Project checkpoint" to the glossary.
- **Not migrated:** the 7025 AI Tutor (never implemented) and four unused 4080 files.
- **Kept private:** quizzes and discussion prompts migrate to a gitignored `instructor/` folder.
- **Colab first:** lessons share code through Colab; Anaconda and VS Code guides stay in Resources.
- **Slides:** plain title slides by default.
- **Follow-ups:** 7075 gets placeholders now (seven ml-systems stages, seven course-page weeks), and you migrate its chapters one at a time later, with no faithful-copy baseline. Project checkpoints for both courses are ready for Spring 2027. `instructor/` stays local, with no private repo.
- **Next:** Phase 1 leftovers, then Phase 2 (wrangling and ml migration).

## 2026-11-28: Audit and plan (end of Phase 0b, awaiting approval)

- **Deliverables:** [MIGRATION_PLAN.md](MIGRATION_PLAN.md) (inventory, 7025 vs 4080 diff, breakage risks, dependencies, AI Tutor, redirect plan, slides, 7075), [STYLE_GUIDE.md](STYLE_GUIDE.md) (writing), and [SLIDE_STYLE_GUIDE.md](SLIDE_STYLE_GUIDE.md) (Tuesday decks).
- **Proposed, not yet approved:**
  - each old module becomes one stage (6 wrangling, 7 ml)
  - one deck, lecture notebook, and lab per stage, shared by both courses
  - lesson sections Concept / Hands-on / AI in practice / What to avoid / Going deeper / Sources, opened by an "In short" callout
  - 7075 waits for its redesign and migrates after its spring term
- **Next:** your answers to the open questions in the three documents, then Phase 2.

## 2026-11-28: Paths renamed; AI Engineering path added

- **Renamed:** "Data Wrangling with AI" is now **Data Wrangling with Python**, "Machine Learning with AI" is now **Machine Learning with Python**, and "Designing ML Systems with AI" is now **Designing ML Systems**. Slugs (`wrangling`, `ml`, `ml-systems`) are unchanged.
- **New path:** **AI Engineering** (`paths/ai-engineering/`), a stub for now. Its six stages are the staged themes of ai-engineering-notes (see [ADR 0001](docs/adr/0001-ai-engineering-themes-become-stages.md)); content migrates later.

## 2026-11-28: Site structure adopted (start of Phase 1)

- **Promoted to the site:** the chosen layout moved from `layout-prototypes/` (profile `c`) to the repo root as the site. It is now one `_quarto.yml` with no profiles, plus `freeze: auto`. The prototype variants (A, B, C1, C2) were removed and remain in git history.
- **Resources page:** groups (wrangling and ML cheat sheets named by topic, setup, datasets, working with AI) shown as expandable rows of item cards. It was added after the layout was chosen and uses the same look as course pages.
- **Lesson template:** added `_templates/lesson.qmd`. Front matter fields: `tier`, `stage`, `order`, `prerequisites`, `extends`, `courses`, `notebook`.
- **Views ADR:** the front-matter views and why they don't use Quarto listings are recorded in [ADR 0002](docs/adr/0002-front-matter-views-built-by-lua-filter.md).
- **Placeholder content:** lessons, course weeks, and resource items are still placeholders modeled on 4080 and 7025. They will be replaced in Phase 2.
- **Next:** Phase 0b audit (inventory, 7025 vs 4080 diff, style guides).

## 2026-11-28: Layout chosen (end of Phase 0a)

- **Lesson pages:** variant C. A meta strip under the title (path, stage, tier, prerequisites, courses), plus a per-path sidebar and prev/next links on lesson pages only.
- **Landing page:** three large cards (UC course, learning on my own, how the guide is organized). Clicking a card opens its content in a full-width panel below the row ("panels" look, from option C1).
- **Path index:** stages shown as numbered circles on a vertical timeline. Each stage expands to list its lessons; extension lessons carry a badge ("timeline" look, from option C2).
- **Course pages:** weeks in one compact table, each row showing the week's title, its intent, and quick Slides / Notebook / Lab links. Expanding a week shows objectives, then three columns: lessons with Colab notebooks, the Tuesday lecture slides and notebook, and the lab and cheat sheet. Project weeks are highlighted ("timeline" look, from option C2).
- **Data lives in front matter:** stage intents go in each path's `_metadata.yml`, the `weeks:` list on each course page, and a `notebook:` field on each lesson. A Lua filter builds the views, reading each lesson's title and Colab link from the lesson itself.
- **Next:** promote the chosen layout to the site (done; see above).

## 2026-11-28: Planning session

- **Deadline:** BANA 4080 and 7025 are taught from the new site in Spring 2027 (early January). The work through Phase 2 (migrating the wrangling and ml paths) must be done by then. The Phase 2b rewrite, the ml-systems path, and full CI continue during the semester.
- **Phases reordered:** a new **Phase 0a (layout prototypes)** runs before the audit. The original Phase 0 becomes **Phase 0b (audit and plan)** and still stops for approval before migration.
- **Phase 0a scope:**
  - **Variants:** three variants, each a minimal real Quarto project under `layout-prototypes/{a,b,c}/` on branch `prototype/layouts`.
    - **A, close copy of ai-engineering-notes:** no sidebar, a strip of badges under each title, and a listing-driven path index.
    - **B, docs style:** a per-path sidebar with stages as collapsible sections, plus prev/next links.
    - **C, hybrid:** A's badge strip and path index, plus B's sidebar and prev/next on lesson pages only.
  - **Shared across all three:** the navbar (Start Here | Paths | Courses | Resources | GitHub), a landing page with two routing cards (UC course, self-learner), a BANA 4080 course page as a single week table, and the `cosmo` theme with a `darkly` dark mode.
  - **Content:** placeholder lessons modeled on the real 4080 and 7025 pages, not copies of them.
    - wrangling path: 2 stages × 2 lessons, plus 1 extension lesson
    - ml path: 1 stage × 2 lessons, including one long lesson
    - mock `.callout-ai` and `.callout-ai-challenge` callouts
    - the 4080 course page covers 3 weeks
    - lessons use the kickoff sections (Concept / Hands-on / AI in practice / Going deeper) until `STYLE_GUIDE.md` exists
  - **Done when:** each variant is published as an Artifact with notes on what it does well and badly. The chosen variant, or a mix, becomes the Phase 1 scaffold.
- **Vocabulary:** path, stage, lesson (core or extension), course page, and week are defined in the glossary. Module and chapter refer only to the old books.
- **Stages hold lessons:** a stage holds one or more lessons in a fixed order, so lesson front matter needs both `stage:` and an order within the stage.
- **ai-engineering-notes themes become stages** of the future ai-engineering path. See [ADR 0001](docs/adr/0001-ai-engineering-themes-become-stages.md).
