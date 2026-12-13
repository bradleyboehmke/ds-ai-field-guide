# Slide style guide

How a deck is built: the shared, per-stage slides described in [#70](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/70). The template was piloted on wrangling stage 6, so [`paths/wrangling/slides/automating-work.qmd`](paths/wrangling/slides/automating-work.qmd) is the worked example for everything below, and [`data-science-ecosystem.qmd`](paths/wrangling/slides/data-science-ecosystem.qmd) (stage 2) for the Ask AI Try It. Writing rules for lesson pages are in [STYLE_GUIDE.md](STYLE_GUIDE.md). Terms such as Deck, Course intro and Lecture notebook are defined in [GLOSSARY.md](GLOSSARY.md).

The direction comes from the later BANA 4080 machine-learning decks (weeks 11–14): card grids, full speaker notes, interactive figures. Think-pair-share doesn't carry over. Try It (typed or Ask AI) and Predict It replace it.

## What a deck is for

- **A deck is the students' first look** at a stage's ideas. Most of the room hasn't read the lessons yet, so every idea starts from zero: why it matters, then one plain example, then a chance to predict and try. The lessons go deeper afterward, and the lab is where the ideas get fully applied.
- **It doesn't re-teach the reading.** It covers the core idea of each lesson, lets students try it once, and a **More in Your Readings** slide lists what the lessons add.
- **One section per lesson, in lesson order**, using the lesson's terms and examples. A student should be able to search the lesson for anything on a slide. Wrangling stage 1 is the one exception (see [Stage 1](#stage-1)), stage 3 moves one idea across a section line (see [Stage 3](#stage-3)), and stage 4 swaps the lessons' examples for one running dataset (see [Stage 4](#stage-4)). ML decks add their own rules (see [ML decks](#ml-decks)).
- **It fits a 75-minute session:** about 35 slides, because each Try It takes 5 minutes with its answer. Stage 6 runs 38: about 5 minutes of opening, 15–20 per lesson section, 12 for Putting It Together and 4 of wrap-up, with a minute of slack and two named cuts.
- **When it runs long, cut detail, not practice.** Variations on an idea (`np.select()`, defaults, `.apply()`, comprehensions in stage 6) go to the notes and the More in Your Readings slide. The Try Its, Predict Its and Putting It Together stay.

## Where decks live

- **One deck per stage, shared by every course** that teaches the stage, at `paths/<path>/slides/<stage-slug>.qmd`. It's paired with a lecture notebook at `paths/<path>/lectures/<stage-slug>.ipynb`.
- **Decks are course material** ([ADR 0011](docs/adr/0011-decks-and-labs-are-course-material.md)): path readers use the lessons, so a deck may name a course project, and a stage deck may carry a section a course needs, recorded as a deck section exception in `tests/path_stages.py` (`deck_sections`). It still names no week or weekday.
- **A course intro wraps the shared deck** when a course needs its own slides (today, only week 1 of BANA 4080 and 7025). The wrapper lives in `courses/<course>/slides/`, opens with the course intro, then pulls in the shared deck's content, so the instructor teaches from one deck. Weeks without a course intro link the shared deck directly. The reasoning is in [ADR 0003](docs/adr/0003-course-intros-wrap-shared-decks.md).
- **A deck that gets wrapped** keeps its slides in files whose names start with `_`, next to the deck: Getting Started's are in `paths/wrangling/slides/_getting-started-*.qmd`, one per section (see [Stage 1](#stage-1)). Quarto doesn't render `_` files. The stand-alone deck (`getting-started.qmd`) and each wrapper (`courses/bana-4080/slides/getting-started.qmd`, `courses/bana-7025/slides/getting-started.qmd`) write their own front matter, agenda and dividers, then include the `_` files (`{{< include ../../../paths/wrangling/slides/_getting-started-environment.qmd >}}` from a course). A wrapper's course intro comes first. Edit the slides once, in the `_` files.
  - **Links in the included file climb to the repo root** (`../../../paths/wrangling/python-basics.qmd`, `../../../slides/images/...`), because included text resolves links from the deck that includes it, and `paths/<path>/slides/` and `courses/<course>/slides/` are both three folders down.
  - **Nothing goes above the first heading**, not even an HTML comment: it becomes an empty slide. Put explanatory comments in the front matter, or after the first slide's heading.
  - **A course intro** opens with the look D title slide (no picture), naming the course and week in the kicker and footer, which a shared deck can't. Week 1's is the first of five sections and runs about 25 minutes, in this order: who the instructor is, why the course matters and what students will learn, how a week runs (Tuesday lecture, the readings, Thursday lab) and the semester's phases, then the projects and how grading works. The Canvas and course page slide opens the next section, Find Your Way Around. It has full speaker notes and "[your example: …]" placeholders for the instructor's own story. Grading names the parts (reading quizzes, assignments, projects) and one line on AI; weights, due dates, policies, TAs and office hours stay in Canvas.
  - **Slides the same in every course** live once, in `courses/_intro-*.qmd` (`_intro-you`, `_intro-week`, `_intro-canvas`), and each wrapper includes them between its own slides. They're included from `courses/<course>/slides/`, so their links resolve from there: `../index.qmd` is the including course's own page.
  - **Wrappers run the shared deck's Python** in the wrangling environment: `make course-decks` renders them. Quarto's freeze hash covers only the wrapper file, so `make check-freeze` also checks that each included file's current text is in the frozen results. After editing the `_` file, re-render the stand-alone deck and every wrapper.
- **A project deck replaces the stage's deck** in the week a project is introduced ([ADR 0004](docs/adr/0004-project-deck-replaces-stage-deck-in-kickoff-week.md)). It lives with the project, shared by every course that runs it: the Regork project's is `courses/regork-project/slides/regork-project.qmd`, with its lecture notebook in `courses/regork-project/lectures/`. It follows this template, but its sections are declared in `tests/path_stages.py` (`PROJECT_DECK_SECTIONS`), as stage 1's are, and it needs no lesson widget. Its Predict Its and Try Its go where the project needs them rather than one Try It per section: the Regork deck's three Try Its are all in Finding Your Question. Its What Good Looks Like section plays the part of Putting It Together. The stage's own deck stays on the path.
- **A course deck** is a whole session that belongs to one course, where no stage deck or project deck fits: BANA 4080's week 14, [`courses/bana-4080/slides/final-project.qmd`](courses/bana-4080/slides/final-project.qmd), wraps up the course, takes course feedback and walks through the Churn Project's requirements. It lives with the course and has the template's look: the look D title slide without a picture, numbered `Part N of M` dividers and a lesson strip, full speaker notes, and the 75-minute timing plan in the first slide's notes. Like a course intro, it may name its course and week, but due dates, points and weights stay in Canvas and the project write-up, and `make test-slides` checks it names none. It has no Try Its and no lecture notebook, so its sections are declared in `tests/path_stages.py` (`COURSE_DECK_SECTIONS`) and the template's Try It checks skip it. A project requirement on its slides must agree with the project brief, which is the source of truth.
- **Shared assets** live in `slides/` at the repo root: `styles.css`, which holds the deck look, and `images/`.
- **Extensions** (appearance, highlight-text, timer) live in `_extensions/` at the repo root, where every deck finds them.

## No weeks, no weekdays

A shared deck serves every course that teaches its stage, in whatever week and on whatever day that course meets. So it never names either:

| Write | Not |
|---|---|
| Welcome to Automating Repeated Work | Welcome to Week 6 |
| Last Time | Last Week, Week 5 Recap |
| This Week's Lab | Thursday's Lab |
| See your course page for what's due | Homework due Friday |

Week numbers live on course pages and in course intros. Homework, deadlines and grading stay in Canvas. Speaker notes follow the same rule, and `make test-slides` checks it.

## Deck setup

Each `slides/` folder has the same `_metadata.yml`, which every deck in it picks up: revealjs with `self-contained: false`, slide numbers, preview links, the appearance plugin, the highlight-text and timer filters, `slides/styles.css` and neutral mermaid. Copy `paths/wrangling/slides/_metadata.yml` when you start a new `slides/` folder.

A deck's front matter then holds only its own settings:

```yaml
---
title: "Automating repeated work"
subtitle: "Make a choice, wrap it in a function, then repeat it for every file."
kicker: "Data Wrangling with Python · Stage 6"
title-figure: ../../../slides/images/automating-work-title.svg
title-figure-alt: "Eleven monthly files go into check_month(path), which labels each month."
format: revealjs
footer: "Data Wrangling with Python · Stage 6"
template-partials:
  - ../../../slides/title-slide.html
title-slide-attributes:
  data-background-color: "#0f2740"
execute:
  echo: true
code-line-numbers: false
include-in-header:
  - text: |
      <link rel="stylesheet" href="../widgets/branch-tracer.css">
include-after-body:
  - text: |
      <script src="../widgets/branch-tracer.js"></script>
---
```

- **Title slide:** `slides/title-slide.html` lays it out as in look D: the path and stage as a small `kicker` above the stage's title, a one-line `subtitle` saying what the stage does, and on the right a `title-figure` drawn for the stage (an SVG in `slides/images/`, listed under `resources`, with `title-figure-alt`). The footer repeats the path and stage. No course names and no week.
- **`execute: echo: true`**, so every number on a slide is real. Decks freeze like lessons, and the freeze is committed.
- **`code-line-numbers: false`**, because code cards are short.
- **Widgets** are loaded once in the front matter, one stylesheet and one script per widget the deck uses (see [Widgets](#widgets)).
- **A hidden setup chunk** (`#| include: false`) right after the front matter runs `%xmode Minimal` (so errors show only their last line, as in the lessons), the imports, `np.set_printoptions(legacy='1.25')` (so values print as `12.0` and `True`, not `np.float64(12.0)` and `np.True_`; the lecture notebook's setup cell sets it too, with a comment), and the deck's colors.

## Structure of a deck

| Part | Slides |
|---|---|
| **Opening** (~5 min) | Title on navy · **Welcome**: today's plan, one numbered item per lesson plus Putting It Together, and under it the lessons' companion notebook banner (`.colab-launch`) linking the lecture notebook · **Last Time**, a 2×2 card grid recapping the previous stage, then a takeaway bar bridging to today · **Today's Question**, the business question the lessons build toward, with the stage rule if the stage has one |
| **One section per lesson** (~20 min each) | A navy lesson divider, then a **why it matters** slide (what goes wrong without the idea, before any syntax), then 3–5 concept and visual slides, 1–2 **Predict Its** and one **Try It** followed by its solution. |
| **Putting It Together** (~12 min) | A navy divider (`.pit-divider`, every lesson marked in the strip), then **The Plan**: Today's Question again, over a picture of how the stage's ideas fit together to answer it, with the answer still hidden (stage 6: the files go through the loop into `check_month()` and its `> 12` test, and every "flagged" cell is a question mark). Then 3–4 slides that answer it, the way each lesson's Putting It Together section does: build it, run it on the real data, check it, then **The Answer** in the asker's terms with one caveat. |
| **Wrap-up** (~5 min) | **Key Takeaways**, 3–5 bullets · **More in Your Readings**, a card grid of what the lessons cover beyond the deck, links to the lessons, and a callout naming one or two of the stage's optional extension lessons · **This Week's Lab** preview, if the stage has a lab · **Any Final Questions?**, one prompt per section, and a callout pointing to the stage's cheat sheet in `resources/cheatsheets/` |

## Stage 1

Stage 1's deck opens the path, and in a course it shares the first class with a 25-minute course intro. So it doesn't follow one section per lesson, and it's built differently from the other decks:

- **Its slides are split by section**, in `paths/wrangling/slides/_getting-started-find-your-way.qmd`, `_getting-started-environment.qmd`, `_getting-started-ai.qmd` and `_getting-started-wrap-up.qmd`. They hold only content slides.
- **Each deck writes its own title, agenda (`## Today {.agenda}` or `## Welcome {.agenda}`) and `Part N of M` dividers** around those includes, so no divider or welcome slide lands in the middle of a class. A course intro can put its own slides between the shared ones: the Canvas slide opens Find Your Way Around.
- **The sections**, after a course's own Welcome section:
  1. **Find Your Way Around:** a live tour of the field guide, with a fallback slide for each stop: paths, stages and lessons (on a faded journey picture, `slides/images/path-journey.svg`); lectures, lessons and labs, each with its own Colab notebook; then Resources and extensions (core lessons for newcomers, extensions for those with experience).
  2. **Our Environment:** why code and why Python, then Colab, with the lecture notebook's Colab button, then Try It 1: Hello, World (5 minutes, a hard stop for sign-in trouble). Try It 2 waits for the AI section, so students hear how to use AI before they try it.
  3. **Working with an AI Assistant:** the instructor's view, why it matters now, and how AI is used in the lessons (shown live on an AI challenge) and labs, then Try It 2: Colab's AI assistant writes a small program from a fixed prompt, students compare with a neighbor, and the answer slide checks it and notes that the coming weeks teach the skills to judge the code.
  4. **Wrapping Up:** This Week (the readings, the lab, the cheat sheet) and Any Final Questions.

Python Basics isn't in the deck: the lab teaches it hands-on, from its notebook, with no slides. Stage 1 has no Last Time, no Today's Question, no Putting It Together and no Key Takeaways, and it embeds no widget. `tests/path_stages.py` records the exceptions in the wrangling entry (`deck_sections`, `no_widgets`), so the template tests still cover everything else.

## Stage 3

Stage 3's deck builds each section around what a first-time student needs, in order: get the data in, see what you've got, keep only what you need. That moves one idea across a section line, on purpose:

- **Attributes vs methods and the first-look methods** (`.shape`, `.head()`, `.dtypes`, `.info()`, `.describe()`) come from Importing Data § A first look at a DataFrame, but the deck teaches them in the Deeper Dive on DataFrames section (A Quick Look), where students look at what they loaded. The Deeper Dive lesson opens by recalling them, and the section divider's notes point students to Importing Data.
- **Don't move them back** to the Importing Data section. The section dividers still follow the lessons' titles and order, so `make test-slides` checks them as usual.

## Stage 4

Stage 4's deck runs on one dataset from start to finish: the Complete Journey grocery data, loaded from the `completejourney_py` package (`transactions`, 1,469,307 rows, and `demographics`, 801 households), as the stage's lab loads it. That departs from the lessons' examples on purpose:

- **Manipulating Data and Summarizing Data teach on Ames, small Ames tables and the college COVID data.** The deck teaches every idea on Complete Journey instead, so each section builds on tables the room already knows, and the deck, lecture notebook and lab share one dataset. Their pictures are redrawn as deck pictures on small Complete Journey subsets (`slides/images/manipulating-data-*.svg`: six `transactions` rows, the six-household `demo6`, eight transactions from three households), and the lesson pictures stay as they are.
- **Relational Data already uses Complete Journey, but as a 100,000-row CSV sample**, so its counts are smaller than the deck's (56,372 matched transactions against 828,850) while its conclusions are the same. Its pictures are used unchanged: their `purchases` and `households` tables are already Complete Journey shaped. The deck's speaker notes and More in Your Readings tell students about the sample.
- **Don't move the deck back** to the lessons' Ames and college examples. The section dividers still follow the lessons' titles and order, so `make test-slides` checks them as usual.

## ML decks

The ML path's decks ([#20](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/20)) follow the template above. Stage 2's, [`paths/ml/slides/regression.qmd`](paths/ml/slides/regression.qmd), was the ML pilot and is the worked example for this section; its lecture notebook is [`paths/ml/lectures/regression.ipynb`](paths/ml/lectures/regression.ipynb).

- **Where they live:** `paths/ml/slides/<stage-slug>.qmd`, under the slugs `ml-framing`, `regression`, `classification`, `tree-models`, `modeling-workflow` and `unsupervised` (the cheat sheets' names), with the lecture notebook in `paths/ml/lectures/`. Render a deck in the ml environment: `uv run --project paths/ml quarto render paths/ml/slides/<deck>.qmd` (`make ml` renders it with the rest of the path).
- **The lessons' own data, one running dataset,** read from `data/` when the deck renders, never downloaded then. Once a deck's main dataset is on screen, every later example uses it, even where the lesson switches datasets: a jump to new columns costs the room more than the lesson's example is worth. Stage 2 opens on the lessons' eight ad weeks for the first line, then stays on the 200 Advertising markets for the plane, the residuals, the metrics, the overfitting figure and the Ask AI Try It, where the lessons use Ames. The ideas and terms are still the lesson's, so a student can find each one in the reading, even when the numbers differ. No Boston housing.
- **Equations build one step at a time.** A model's equation appears next to its picture, each form revealed in turn: the algebra-class line (*y* = *mx* + *b*), the same line as regression writes it (*y* = *b*~0~ + *b*~1~*x*), then the fitted numbers in the data's own words (sales = 3,605 + 1.65 × ad spend). A second feature adds a term (*b*~2~*x*~2~), and the line becomes a plane, shown as an interactive 3D figure students can rotate. Pandoc's `~0~` writes the subscripts; the decks load no math renderer.
- **Every coefficient gets read aloud in a sentence,** in the target's units: "For each additional \$1 of ad spend, we expect about \$1.65 more in weekly sales." With two or more features, the sentence says what's held fixed: "Holding TV fixed, each additional \$1,000 of radio: about 188 more units." Never "goes with". The slide that first shows a fitted slope carries that sentence in a `.rule-card`; a Try It that fits a model asks for it ("interpret the slope in one sentence"), and its answer slide shows it as the takeaway, with the units trap in the notes (a slope of 0.0475 in thousands of units per thousand dollars is 47.5 units per \$1,000).
- **Two-lesson stages (2, 3 and 6)** run two sections of about 20 minutes and a Putting It Together of about 20 that works one problem end to end, using both lessons. Its divider's label reads `[Both lessons]`, the lesson labels read `Lesson 1 of 2`, and it gets its own Try It, so every section, Putting It Together included, has at least one. Stage 2's first section has three: correlation, a line, and a second feature, so it runs about 34 minutes and the Evaluating section about 20. Stage 3's two lessons run about 25 minutes each and its Putting It Together about 14: Logistic Regression needs the student sign flip (a Predict It, Try It 2 and Why It Flipped), and Evaluating carries the Ask AI Try It, while Putting It Together is mostly a demo around Try It 5 on the model Try It 2 fit. Today's Question is the one Putting It Together answers; stage 2's is the Correlation lesson's newspaper question, answered with the Evaluating lesson's split too.
- **Three-lesson stages (4 and 5; stage 1 has its own exception)** run three sections of about 20 minutes and no Putting It Together: Today's Question is answered by **The Answer**, the last slide of the last section, with one caveat, and the lesson labels read `Lesson 1 of 3`. Stage 4's deck ([`tree-models.qmd`](paths/ml/slides/tree-models.qmd)) is the example. Its third section is **Feature Importance**, a stage 8 lesson that BANA 4080 teaches with trees and forests, recorded as a deck section exception in `tests/path_stages.py` (`deck_sections`). Its running dataset is the Ames homes with the five features and the 80/20 split all three lessons share, so every model in the deck is scored on the same 586 test homes; the lessons' ten homes appear only for the first tree and the Explainers built on them (the tree explorer's split and forest modes, the shuffle explorer). The heart patients stay in the reading: the classification tree slide asks a yes or no of Ames instead (over \$200,000?). Stage 4 has no optional extension lessons, so its More in Your Readings names two later lessons BANA 4080 doesn't teach (Gradient Boosting, SHAP) in their place.
- **Stage 1 ([`ml-framing.qmd`](paths/ml/slides/ml-framing.qmd)) is a deck section exception,** recorded in `tests/path_stages.py` (`deck_sections`). BANA 4080 opens the ML half of the course with it and launches the Churn Project the same week, so:
  - **Four sections:** its two core lessons, then **Responsible ML**, an optional extension on the path that the course teaches in class, then a short **The Churn Project** segment (about 5 minutes) just before This Week's Lab: the Regork Telecom case, the project's three parts and Checkpoint 1. The project divider's label reads `[Your project]` and it has no lesson strip. The project segment doesn't frame the churn problem any further, because the stage 1 lab has students do that themselves.
  - **No Putting It Together.** Three sections of about 20 minutes fill the time. Today's Question (the Introduction to ML and AI lesson's gym chain) is answered on **The Answer**, the last slide of the Responsible ML section, using all three lessons.
  - **No model is fit.** The lessons are about deciding what to build, so the typed Try Its use pandas the room already knows: a classification label made from Ames's `SalePrice`, the timeline test as a filter on `timeline`'s `known_day`, and selection rates by group with the four-fifths ratio. Where a lesson describes an example without rows (the hospital columns' days, the screened applicants at the lesson's 41% and 28%), the deck and lecture notebook build a small table at the lesson's numbers and say it's made up. The Ask AI Try It is Before You Build's meal-kit prompt, with the lesson's recorded reply and its documentation in the notebook cell; its check cell runs as it is, since it doesn't depend on the reply.
- **Fitted-model figures are frozen at render.** A figure that shows a model (training against test error, predictions against actual values) is built by hidden code (`#| echo: false`) from a real fit on the slide's data, as a Plotly figure in the site palette, and frozen with the deck's other results in `_freeze/paths/ml/slides/<deck>/`. Nothing is drawn by hand from numbers typed in. Stage 2 has five: the eight weeks' fitted line, Two Features Make a Plane (an interactive 3D plane of sales over TV and newspaper budgets), Each Market's Miss (residual bars for the first 20 markets), When the Training Score Lies (training and test MAE for all three channels fit on 160 markets and on 5) and Is the Score Honest? (the 40 test markets' predicted against actual sales, with each miss on hover). A lesson picture is used where it already shows the deck's data (the eight weeks' prediction, the 200-market holdout split); a new figure is for anything the lesson pictures on other data.
- **Numbers the notes quote are checked.** Where the notes or a solution quote a number the slide doesn't print (the Ask AI answer slide's test MAE of 1.46 and 3,600-unit worst miss, One Big Miss's 14% of the squared misses), a hidden setup chunk `assert`s it, so a change to the data or a library fails the render instead of leaving a wrong number in the notes.
- **Try Its take 3 minutes.** A typed Try It's timer is 180 seconds; an Ask AI Try It keeps 240, since pasting the prompt and reading the reply take time too. The cell has the data loaded and the parts that aren't the point already in place: the test values as a table (`budgets`), the split already made when the task is to compare models (`train`, `test`), or a loop over the feature lists to try. A task asks for one computation (a correlation table, a fit, a score) or one comparison, never a pipeline. Its solution card shows the predictions for every test value, or each model's score, as result chips. The notes name the usual slip (single brackets for `X`, scoring on the training rows, fitting on all the rows instead of `train`).
- **Explainers and widgets on slides are the lessons' own**, loaded from `../widgets/` in the front matter and wrapped in `.slide-widget`, with no slide-only copy. Stage 2 embeds the squares Explainer's fit mode, on the eight weeks it was built for; the notes point to the rest (the line fitter, the squares Explainer's R² mode, the error explorer) in the reading. A widget whose data is built in stays off a slide whose example has moved to other data: stage 2's One Big Miss is code on the Advertising markets, not the error explorer on the weeks. A widget slide costs about 3 minutes. Each reveals its answer only when a preset or a reveal button is clicked, so they don't use `.run-to-reveal`: the Predict It's notes say to ask the room before the click, and name the preset to click by its label or value.
- **The data's own weeks aren't course weeks,** but the no-weeks check can't tell them apart when they're 1 to 16: the eight ad weeks are numbered 1 to 8. Write "the eighth week" or "the sixth week", never "week 8", and never "last week" for the final row; `make test-slides` fails on either. The widgets' buttons and the lessons' `fig-alt` text don't count, since the check reads the slides' visible text.
- **The Ask AI prompt is on the deck's data.** Where the lesson's AI in practice prompt uses other data, the deck writes its own in the same shape: who's asking, the data loaded by name with its units, what they need, and "tell me which number to give" them. With no recorded reply to quote, the answer slide never invents one: it runs the checks on a model like the one the prompt asks for (stage 2: all three channels, an 80/20 split), and its card lists what to look for in a reply. The last check is the one an average hides (stage 2: which market has the biggest miss).
- **The Ask AI Try It's check cell** takes the reply's results by name: students set a variable or two to what the AI made, then run the same checks as the answer slide. Stage 2 sets `actual` and `predicted` to the AI's test target and test predictions; stage 4 sets `model` and `home` to its fitted forest and the new home's table. A name the AI's code may not share is set to `...` (stage 2's `predicted`, stage 4's `model` and `home`), never to a name the notebook already uses for something else, so a student who doesn't fill it in gets an error that points at it. Its lines ship commented out, so the lecture notebook still runs top to bottom with no reply pasted in.
- **An Explainer that lands after its deck** adds itself to that deck in its own PR, on the slide for the idea it shows, and joins the front matter's widget list.

## Slide types

All of these are styled in `slides/styles.css`. Copy the markup from the stage 6 deck.

### Lesson divider

```markdown
# [Lesson 1 of 3]{.lesson-label} Conditional Statements {#conditional-statements .lesson-divider background-color="#0f2740"}

::: {.lesson-strip}
[Conditional Statements]{.on} [Writing Your Own Functions]{} [Repeating Work with Loops]{}
:::
```

The heading text is the lesson's title, exactly, and the `{#id}` keeps the slide's link short. The strip lists every lesson in the stage, with the current one marked `.on`.

### Picture slide

When a slide explains **how something runs** (which lines run, what each pass does, why a test fails on a column), a picture beats code cards. Students seeing an idea for the first time follow a picture faster than two blocks of code they have to trace. Stage 6 shows five ideas this way: `if` Runs Only When True, Put the Strictest Test First, One Test, Every Row, A `for` Loop, and The Plan.

```markdown
## Put the Strictest Test First

![](../images/control-statements-chain.svg){fig-alt="..." width="100%" fig-align="center"}

::: {.notes}
...walk the picture here...
:::
```

- **Use the lesson's picture when it has one** (the SVGs in `paths/<path>/images/`), so students see the same picture in class and in the reading.
- **Fix the shared picture, don't fork it.** If a lesson picture leaves something out on a slide (stage 6: the chain picture was missing the indented `print()` lines), improve the file itself, so the lesson gets the better version too. Then update its `fig-alt` in the lesson, the lesson's companion notebook and the deck, and re-render the lesson so `make check-freeze` passes.
- **Draw a deck picture when no lesson has one,** as an SVG in `slides/images/` named after the deck (`automating-work-column.svg`, `automating-work-plan.svg`). Draw it in the lesson pictures' style:
  - code in a monospace font, exactly as Python would read it, and the real names (`df['sales_value']`, not `sales`);
  - green for True and for what runs, red for False and for errors, a grey dashed box for "not checked" or "skipped", orange to point at the part that matters;
  - real values: take the rows from the deck's data, as the column picture does with the first rows of `transactions.csv`, and keep the same rows on the slides that follow;
  - a real error message, word for word;
  - a full `aria-label` that says everything the picture shows, reused as the slide's `fig-alt`.
- **The picture carries the slide.** Show it at `width="100%"`, with no bullets or takeaway bar competing with it (an illustration slide, below, is different: there the picture sits beside the words). The walk-through, in the order you'll point at things, goes in the notes.
- **Preview a new SVG in Chrome before it goes on a slide.** Quote font names that contain a space or a digit (`'Source Sans 3'`): unquoted, the browser drops the whole font list and falls back to a serif.

### Illustration slide

Some slides have nothing to show visually: why the course matters, the instructor's view of AI, how the field guide is laid out. An illustration gives those slides a mood and something to look at while you talk. It doesn't teach anything, so it never replaces a picture slide, and it never goes on a code, Predict It or Try It slide. Stage 1 has six: Paths, Stages, Lessons; Why Learn to Code?; Why Python?; A Big Fan, When It's Used Well; Why Now; and How You'll Use AI Here.

Use one of two forms:

- **A faded background,** set on the heading, with the slide's words on top. Keep the opacity between about 0.15 and 0.45, so every word reads easily over it; check it on the busiest part of the picture.

  ```markdown
  ## Why Now {background-image="../../../slides/images/ai-adoption-rising.svg" background-size="cover" background-opacity="0.45"}
  ```

- **A clear illustration beside the words:** the cards stacked in a 48% column, the picture in a 52% column, and the takeaway bar under both.

  ```markdown
  ## How You'll Use AI Here

  :::: {.columns}
  ::: {.column width="48%"}
  ::: {.card-grid .cols-1}
  ...two cards...
  :::
  :::
  ::: {.column width="52%"}
  ![](../../../slides/images/ai-review.png){fig-align="center" fig-alt="..."}
  :::
  ::::

  ::: {.takeaway}
  ...
  :::
  ```

The files:

- Keep them in `slides/images/`, named for what they show (`ai-high-five.png`, `path-journey.svg`).
- Use an SVG, or a PNG with a transparent or white background, cropped to the subject. A picture that leaves half its canvas empty for text works as a background but leaves a gap beside the words, so crop it before using it there.
- Keep each file under about 1 MB: scale a generated PNG down to about 1,200 pixels wide.
- Give a picture beside the words a `fig-alt`. A faded background is decoration, so it needs none.
- A cartoon of the instructor, or of a student, stays a cartoon: no photos of real students.

Use them sparingly: a few per deck, on slides where the picture matches what you're saying. If a slide works without one, leave it plain.

### Concept slide with code cards

Code cards are for code the room should **read line by line**: two short, runnable examples side by side, each output shown as a result chip, and the point in a takeaway bar. Stage 6 keeps them for `return`, Not `print()` and Name Your Arguments.

````markdown
## `return`, Not `print()`

::: {.code-cards}
::: {.code-card}
[Ends with `return`]{.card-head}

```{python}
def add_fee(price):
    return price + 2

total = add_fee(10)
print(total * 2)
```
:::

::: {.code-card .wrong}
[Ends with `print()`]{.card-head}

```{python}
#| error: true
...
```
:::
:::

::: {.takeaway}
Without `return`, a function hands back `None`.
:::
````

- **`.wrong`** turns a card's result chip red.
- **The title states the takeaway** ("Put the Strictest Test First"), not the topic, in Title Case, on one line.
- **Keep the example tiny.** A two-line function with plain numbers (`add_fee(10)`) beats one that reads a file: the room should see the idea, not the plumbing.
- **A slide with one code block** skips the cards and pairs the code with a numbered list or a **Settings worth knowing** `callout-note`.
- **A table beside its code:** put the code and its output in `:::: {.columns}` (code about 58%, the table in a `.pit-table` column). Show the whole result rather than filtering it, and point at the rows that matter with a hidden (`#| echo: false`) pandas Styler chunk that highlights them, as Every Month: One Loop does for the flagged months. The room sees every month and which ones crossed the line.

### Predict It

The room commits to a guess, then the answer is revealed with a widget, a fragment or an interactive figure. One or two per section.

````markdown
## [Predict It]{.tag} Which Labels Change? {.scrollable}

Click **Tiers out of order**. Which values get a new label?

::: {.slide-widget .run-to-reveal}
```{=html}
<div class="branch-tracer" data-values="5.99,1.0,4.0,10.0,12.5,0.0"></div>
```
:::
````

The question is on the slide, in one sentence. The answer, and what to click, are in the notes. With `.run-to-reveal`, the widget shows its inputs and code but hides its answers until **Run** is clicked (see [Widgets](#widgets)), so the room predicts before it sees. A widget may scroll inside the slide (`{.scrollable}`).

### Try It and its solution

A 2–4 minute task applying code the students just saw. They do it in a numbered cell of the lecture notebook, which has the data loaded and starter code in place.

```markdown
## [Try It 1]{.tag} Label the temperature {.try-it}

::: {.try-grid}
::: {.try-task}
**Write an `if`/`elif`/`else` chain** that prints a label for `temperature`:

- over 85 → `'hot'`
- 60 to 85 → `'mild'`
- below 60 → `'cold'`

Test it with

::: {.vals}
`90` `85` `60` `59`
:::

[Lecture notebook · Try It 1: Label the temperature]{.nb}
:::

::: {.try-clock}
::: {.timer #try-it-1 seconds=180 starton=interaction}
:::
:::
:::
```

- **The task opens with what to write**, in bold (**Write an `if`/`elif`/`else` chain**, **Write a function**, **Write a `for` loop**), then the rule as a short list. A first-time student shouldn't have to work out which tool the task wants.
- **The timer waits for its Start button** (`starton=interaction`), so the instructor sets up the task before the clock runs. The same button then pauses and resumes it, and Reset puts it back to the full time. Each timer needs its own id.
- **The tag and the badge carry the number.** Try Its are numbered 1, 2, 3 through the deck, in slide order, and the task slide's tag says which one (`[Try It 1]`), as its solution slide's does. The badge gives the lecture notebook cell's full heading, `## Try It 1: Label the temperature`, so students can find the cell by number or by name. Keep the cell's name short enough that the badge stays on one line. Stages 1 and 6 still use the bare `[Try It]` tag and a number-only badge on their typed Try Its.
- **The next slide is the solution**: `## [Try It 1]{.tag} One Answer {.solution}`, with the executed code in `.solution-code` on the left and an **Every test value** `.code-card` on the right. That card runs the answer on each test value from the Try It and prints a result chip per value, using the deck's `chips()` helper in a hidden `#| output: asis` chunk, so the room sees the real result for every value, edge cases included. A chip can be red (`.res.bad`) for a trap value: stage 2's `chips()` takes a third item for it, to show `temps.sort()` giving back `None`. When there are no test values, the card can show the result another way: stage 2's Try It 4 runs the cell twice and shows each run's rolls, so the room sees the seeded list repeat and the unseeded one change.

### Ask AI Try It

A Try It where students paste a given prompt into an AI assistant, then check what comes back against something they can run or see. It came from students asking for more interactive lectures: every lesson has an AI in practice section, and this is where they practice it in class. Stage 2's is the Jupyter Notebooks lesson's broken notebook. Stage 1's Try It 2 (Colab's AI writes a small program) carries the tag, though its slide predates the What to check list and its answer slide has no recorded reply. Stage 5's is the Advanced Data Visualization lesson's spend-by-income chart, and stage 6's the Writing Your Own Functions lesson's percent-change function, tested with a week that doesn't exist.

```markdown
## [Ask AI · Try It 2]{.tag .ask-ai} Fix the Notebook {.try-it .ask-ai}

::: {.try-grid}
::: {.try-task}
**Paste the prompt into Colab's AI**, then check what comes back.

**What to check:**

- Does the fix run from a fresh start?
- Are the values about 67 and 78?
- Does every menu it names exist in Colab?

[Lecture notebook · Try It 2: Fix the broken notebook]{.nb}
:::

::: {.try-clock}
::: {.timer #try-it-2 seconds=240 starton=interaction}
:::
:::
:::
```

- **It's a Try It.** It keeps the `.try-it` class, the numbering (1, 2, 3 through the deck, typed and Ask AI together), the timer that waits for Start, the `Lecture notebook · Try It N: name` badge and a solution slide after it, so `make test-slides` checks it like any other. Only its kind differs: the slide carries `.ask-ai` beside `.try-it`, and its tag reads `[Ask AI · Try It N]{.tag .ask-ai}`, purple like the lessons' AI callouts, so the room knows it's an AI task before reading it. `make test-slides` checks that the slide's class and its tag agree.
- **The slide** gives the task in one line and a short **What to check** list: two or three checks the room can run or see. The prompt isn't on the slide.
- **The lecture notebook cell** holds the prompt, ready to copy (in a ` ```text ` block), the same checks, and an empty code cell for the reply. It names Colab's AI chat (the Gemini spark icon, ages 18 and up) and any chat assistant as the alternative, and says not to paste private data.
- **Use the lesson's AI in practice prompt** when it fits, so the recorded reply and its check already exist.
- **The answer slide** (`{.solution}`) shows the recorded reply from the lesson, cut down to a few bullets, beside the check run for real, and a takeaway bar with what the AI got wrong or left out. Stage 2's: the reply says **Kernel → Restart & Run All**, and Colab has no Kernel menu.
- **The notes** cover the age limit, the alternative assistant, and not pasting private data, before the clock starts.

### Run It Try It

A Try It that asks for no code: students run a given cell or command, change one setting (a configuration value or a parameter), and say what changed. Decks for students who don't code use it in place of the typed Try It: every Try It on an ml-systems deck is a Run It or an Ask AI Try It, and `make test-slides` fails on a typed one there.

```markdown
## [Run It · Try It 1]{.tag .run-it} Raise the Threshold {.try-it .run-it}
```

- **It's a Try It**, numbered, timed, badged and solved like the others. The slide carries `.run-it` beside `.try-it`, and its tag reads `[Run It · Try It N]{.tag .run-it}`, in teal.
- **The task opens with what to run or change**, in bold (**Run the cell**, **Change `threshold` to 0.7**), then what to look for. The lecture notebook cell holds the code, ready to run.
- **The answer slide** shows what changed, run for real, and why.

A typed Try It carries no kind class: `## [Try It 1]{.tag} Title {.try-it}`.

### Widgets

The path's lesson widgets run on slides unchanged: one implementation, shared by lessons and decks.

- **Load each widget once**, in the deck's front matter (see [Deck setup](#deck-setup)).
- **Wrap it in `.slide-widget`**, which scales it up for the room and supplies the `--bs-*` colors the widgets read from the site's theme.
- **Add `.run-to-reveal` for a Predict It** when the widget would show its answer as it opens. `slides/slide-widgets.js` (loaded in the front matter with the widgets) puts a **Run** button above the widget and hides its answers until it's clicked; changing any input hides them again. Which parts count as answers is set per widget in `slides/styles.css` under `.run-to-reveal.pending`: the if-runner's True/False mark, output and explanation; the branch tracer's results, labels and output (its code stays visible, without the highlight on the line that runs); the call binder's table and output. A widget that already reveals one step at a time, like the loop stepper, doesn't need it, and neither does one that shows its answer only when a preset or line is clicked (stage 2's run-order explorer and Python playground): there the notes say to ask the room before each click.
- **A widget that needs slide-specific sizing or behavior** gets a slide stylesheet rule or a slide mode, not a fork. Its Node tests then cover the slide mode.
- **Use plain values in a widget on a slide.** A call like `is_flagged(15, 12)` reads at a glance; `is_flagged(feb_pct, 12)` makes the room ask what `feb_pct` is. The call binder takes `data-presets="numbers"` for this.
- **The Python playground** (`python-playground`) handles slides where basic Python is enough. Anything that needs pandas becomes a Try It in the lecture notebook. Pyodide isn't used: the download is too large and it starts too slowly on student laptops.

### Interactive figures

Plotly figures are built by hidden code (`#| echo: false`) when the deck renders, then frozen. Use them where hovering or stepping through shows the idea, such as the exact decline rates hiding behind a rounded 12.0. Keep to the site's palette: navy `#0f2740`, blue `#2780e3`, and orange `#e8590c` for the values the slide is about.

## Speaker notes

Every slide has notes (`::: {.notes}`), and `make test-slides` checks it. The title slide is the one exception, because it's built from the front matter.

- **The Welcome slide's notes hold the timing plan:** a table of the sections with minutes, totalling 75, and the **first cut** to make if the class runs behind.
- **Every other slide's notes start with the timing** (`**Timing: ~3 minutes.**`), then what to say and what to ask, then a quoted **Transition** line.
- **Predict It notes** say when to stop and ask for votes, then give the answer.
- **Try It notes** give the minutes on the timer and the slip to watch for.
- **Personal stories go in as placeholders:** `[your example: a copy-paste bug you or your team shipped]`. Never invent the author's experiences. Existing anecdotes are kept word for word.
- **The voice** is the author's: plain, a little funny, and jargon explained the first time.

## Density

Keep slides uncluttered: the slide shows the idea, and the notes carry the explanation.

- **Titles fit on one line:** 34 characters at most, tag included. `make test-slides` checks it.
- **About 15 words of prose on a slide**, plus code. A prompt or task is one sentence. A takeaway bar is one short sentence, ten words or so.
- **One idea per slide.** When a slide needs more, split it or move the detail into the notes.
- **Visible code is 5–12 lines**, the core idea and nothing else. Lines in a code card are 32 characters at most (checked by `make test-slides`); full-width code stays under about 70.
- **Stack, don't split, when it's one thought.** Bullets with a related callout read better with the callout below them than beside them. Keep side-by-side for real comparisons: two code cards, before and after.
- **Don't shrink text to make it fit.** `{.smaller}` is for card grids only. Shorten the code or split the slide instead. `{.scrollable}` is for widgets.
- **Output is plain:** the setup chunk's `np.set_printoptions(legacy='1.25')` shows `12.0` and `True`. Don't wrap a result just to tidy it (`pd.Series(...)` around a dictionary): show what the student's own code would show.
- **Check the fit in a browser** before calling a deck done: at 1600×900 and 1280×800, no title wraps and nothing runs past the slide or out of its box.
- **Reveal in steps** with `. . .` where a guess should come before the answer.

## Visual conventions

The look (look D from the #70 comparison) is set in `slides/styles.css`, not deck by deck.

| Use | Color |
|---|---|
| Title slide, dividers, headings | navy `#0f2740` |
| Accent, tags, takeaway bars, timer | blue `#2780e3` |
| Lesson label on dividers | sky `#6fb1f5` |
| A right result chip | green `#11643a` on `#e3f4ea` |
| A wrong result chip | red `#a1271b` on `#fde8e6` |

- **Fonts:** Source Sans 3 for text, Source Code Pro for code.
- **Slide number:** bottom left, beside the menu button.
- **Card grids** (`card-grid .cols-2` / `.cols-3`, each `card` with a `[label]{.card-title}`) frame Last Time and More in Your Readings. Card titles start with an emoji, the one place emoji are used.
- **Callouts:** `callout-tip` for the notebook link and the lab preview, `callout-note` for settings worth knowing, `callout-warning` for the cost of getting something wrong.
- **The title slide** is navy, with the stage's drawing on the right. A stage may have one background photo instead if it earns its place, after its license is checked.
- **Illustrations** on talk slides follow the illustration slide's rules: a faded background or a clear picture beside the words, a few per deck.

## AI on slides

Students practice using an AI assistant, and checking it, in class. Every deck has one typed Try It per lesson section and **at least one Ask AI Try It** (see [Ask AI Try It](#ask-ai-try-it)), usually built on a lesson's AI in practice prompt. Beyond that, at most one AI slide per section, showing the prompt, the output and the check, as the lesson does. The lessons' other AI in practice sections go under More in Your Readings.

`make test-slides` checks that every stage deck has one ([#136](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/136)).

## Checklist for a new deck

- [ ] One deck for the stage. Each core lesson has its own section, in lesson order, behind a navy lesson divider that uses the lesson's exact title.
- [ ] No week numbers or weekdays anywhere, notes included. The data's own weeks (stage 6's week 48 to 54) are fine: a term never runs past week 16.
- [ ] About 35 slides. Welcome with today's plan and the notebook banner; its notes hold the 75-minute timing plan with a named first cut.
- [ ] Last Time is a 2×2 card grid with a bridge.
- [ ] Each section has 1–2 Predict Its and one typed Try It with a timer (a Run It Try It on an ml-systems deck), followed by its solution.
- [ ] The deck has at least one Ask AI Try It: `{.try-it .ask-ai}`, tagged `[Ask AI · Try It N]{.tag .ask-ai}`, numbered with the other Try Its, the prompt in the notebook cell, a What to check list on the slide, and an answer slide with the recorded reply, the check run for real and what the AI got wrong.
- [ ] Each Try It's tag carries its number (`[Try It N]`), and its badge names the lecture notebook cell (`Lecture notebook · Try It N: name`), and the notebook has a `## Try It N:` cell with the data loaded and starter code in place. No solutions in the notebook.
- [ ] Widgets are the lesson's own, loaded once in the front matter.
- [ ] Every slide has speaker notes: timing first, a transition last, `[your example: …]` where a story would fit.
- [ ] Each lesson section opens with a why it matters slide, written for someone who hasn't read the lesson.
- [ ] Putting It Together opens with The Plan (the question over a picture, answer hidden), answers Today's Question with every idea from the stage, and ends on The Answer with one caveat.
- [ ] Slides that explain how something runs use a picture: the lesson's, improved in place if needed, or a new one in `slides/images/` drawn from the deck's real data.
- [ ] Any illustrations sit on talk slides only, as a readable faded background or beside the words, each file under about 1 MB.
- [ ] Each Try It opens with what to write in bold, then the rule as a short list.
- [ ] Widgets on slides use plain values, not variables from earlier slides.
- [ ] Predict Its with a widget use `.run-to-reveal`, so answers stay hidden until Run, unless the widget shows its answer only on a click (then the notes say to ask first).
- [ ] Titles fit on one line. About 15 words of prose per slide. Visible code is 5–12 lines, card lines 32 characters at most, and nothing is shrunk to fit.
- [ ] Try It timers wait for Start, and each solution shows the result for every test value.
- [ ] Key Takeaways, More in Your Readings (with one or two optional extensions named), the lab preview (if there's a lab) and Final Questions (with the cheat sheet link) close the deck.
- [ ] The stage is added to its path's `redesigned` set in `tests/path_stages.py`, its week's lecture slot on the course page is filled, and `make test-slides` passes after a render.
