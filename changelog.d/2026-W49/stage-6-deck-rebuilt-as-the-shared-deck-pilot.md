# Stage 6 deck rebuilt as the shared-deck pilot (#70)

- **The template.** Decks are now one per stage, shared by every course that teaches it, and never name a week number or weekday ("Last Time", "Before Next Time"). Course intros will wrap a shared deck where a course needs its own slides ([ADR 0003](/docs/adr/0003-course-intros-wrap-shared-decks.md)); only week 1 of BANA 4080 and 7025 needs one, which is the next piece of #70. Glossary: **Deck**, **Course intro** and **Lecture notebook**.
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
