# Writing style guide

How lessons in the Field Guide are written. This guide is drawn from the seven published dictionary entries in ai-engineering-notes, which are its model. It also lists where the 4080 and 7025 chapters differ, because those differences are what Phase 2b rewrites change. The rewritten [Python Basics](paths/wrangling/python-basics.qmd) lesson is the reference for student lessons. Slides have their own guide: [SLIDE_STYLE_GUIDE.md](SLIDE_STYLE_GUIDE.md).

The model pages are `token`, `tokenizer`, `next-token-prediction`, `context-window`, `base-model`, `reasoning-model`, and `model-tier`. Quotes below come from them unless marked.

## At a glance

| | ai-engineering-notes (the model) | 4080 / 7025 chapters today |
|---|---|---|
| Opens with | A definition callout: the whole idea in 3–5 sentences | A quotation, then "In our previous chapter…", then "By the end of this chapter, you will be able to" |
| Headings | `##` for fixed sections, `###` subsections often phrased as questions ("What counts toward the window?") | Topic labels ("Renaming Columns"), numbered chapters |
| Voice | "you", with occasional "Let's"; "I" only in a "My take" callout | "we" as often as "you" |
| Sentences | Median 13–15 words | Median 16–20 words |
| Em dashes | None | About 6 per 1,000 words |
| Emoji | None | In callout titles and headers ("📓 Follow Along in Colab!") |
| Bold | Bold lead-in phrase starting a bullet, then the explanation | Bold for emphasis mid-sentence |
| Examples | Real recorded output, labeled as recorded, with what to notice | Code and output, explained after |
| Misconceptions | A "What to avoid" section of quoted wrong beliefs, each corrected | Scattered tips and warnings |
| Facts that change | Dated, with a source ("read 2026-11-18") | Rarely dated |
| Length | 1,400–4,700 words (median about 2,400) | 1,500–6,000 words; ML chapters are the long ones |

## Page structure

Every core lesson uses this order. The template is [`_templates/lesson.qmd`](_templates/lesson.qmd). [Python Basics](paths/wrangling/python-basics.qmd) is the reference lesson: when this guide and that page disagree, the page shows the intent.

```
front matter (title, description, tier, stage, order, prerequisites, courses, notebook, resources)

[Companion notebook banner]   added automatically from `notebook:`; never written by hand
[Objective callout]           what the reader can do by the end, in 1–2 sentences
[Business problem]            method lessons: the question, and which tool answers each part; no heading

## <Topic>                    one section per idea: explanation, visual, Explainer, code, widget, AI tip
## <Topic>                    usually two to four topic sections
## Putting it together        optional: a business question answered with the lesson's skills
## AI in practice             one worked example with an AI assistant, end to end
## Check yourself             a short interactive quiz, answered from memory
## Practice                   skill exercises, then the AI challenge
## What to avoid              common wrong beliefs, each corrected
## Going deeper               extension lessons and related lessons, one line each
## Sources                    only when the lesson cites facts that can change
```

**One exception: the [Introduction](paths/wrangling/intro-data-mining.qmd).** It has no code, so it leaves out AI in practice and the AI challenge. Its Practice tasks end with a short AI step instead, done in any AI chat. Its other AI material lives in [Working with an AI Assistant](paths/wrangling/working-with-ai.qmd), two lessons later.

**Why topic sections, not Concept then Hands-on.** The first draft of the Python Basics rewrite explained each idea in a Concept section, then explained it again next to its code in Hands-on. It read as choppy and repetitive. One section per idea explains it once, with its picture, code and widget together.

**Keep headings few.** A topic is a `##`. Use a `###` only when a topic has a genuinely separate part (Python Basics has one: "When types collide"). Inside AI in practice, use bold lead-ins ("**The task.**"), not subheadings. Python Basics has ten `##` headings and one `###`.

### The companion notebook banner

Every lesson with a `notebook:` URL in its front matter gets an "Open in Colab" banner directly under the header, with a notebook icon. `filters/page-meta.lua` builds it, so the lesson body never mentions the notebook again.

### The companion notebook

The notebook is built from the lesson, never edited by hand: `make notebook LESSON=paths/<path>/<slug>.qmd` runs `scripts/build_notebook.py`. Students see it without the lesson's prose, so it carries just enough to work on its own, without copying the lesson:

- **A header cell:** what the notebook covers, a link to the lesson, a linked list of sections, and how to run cells and recover.
- **One heading per topic section,** linking to that section of the lesson.
- **Before each code cell,** the sentence that introduces it in the lesson (which the lesson needs anyway), plus the illustration that goes with it.
- **"Try it" notes** after key cells: one change to make, and a prompt to predict the result first.
- **"Your turn" tasks** after most topics: a one-line task, an empty or starter code cell, and a hidden answer.
- **The Practice exercises,** each with an empty cell and a hidden answer, then the AI challenge with its checklist and a hidden possible answer.
- **Links to the widgets and Explainers** in the lesson, since they only run on the site, and a closing link to Check yourself.

Answers are hidden by default, under a click-to-open **Show answer** (HTML `<details>`, which Colab and Jupyter both render). Every answer is checked by running it.

Notebook-only content lives in the lesson, in `::: {.notebook-only}` blocks placed right after the code it belongs to. The site drops them (`filters/notebook-only.lua`). Inside one, a paragraph becomes a text cell, a `python` code block becomes a code cell, and a `::: {.answer}` block becomes a hidden answer. For Practice, put one notebook-only block after the exercise list holding one `::: {.answer}` per exercise, in order. An exercise done outside a code cell (a text cell, a yes-or-no judgment) uses `::: {.answer .no-code}`, and the builder leaves out its `# Your code here` cell. For the AI challenge, put the notebook-only block inside the challenge callout.

**Callouts don't reach the notebook.** The builder leaves them out, so when the notebook's text depends on one (a step to open the data file, an explanation of f-strings), add a shorter `notebook-only` copy right after it.

**Data and render setup.** Lesson code reads `data/<file>` from the project root, and the builder points those reads at the same file on GitHub, so the notebook runs in Colab. On the site, say so once, at the lesson's first read, in a "Following along in the companion notebook" note. A chunk labelled `site-only` (or `site-only-<name>`) is render setup the notebook leaves out, such as `%xmode Minimal`, which keeps this machine's install paths out of stored error messages.

A starter cell that raises an error on purpose ("fix this line") starts with `#| error: true`, as a lesson code chunk would. The builder drops that line and tags the cell `raises-exception`, so the weekly notebook test runs past it. The lesson's own `#| error: true` chunks get the same tag. In a hand-written notebook, tag such cells yourself, and tag Colab-only cells (file uploads) `skip-execution`.

````markdown
::: {.notebook-only}
**Try it:** change `17` to `23` in both lines. Predict both answers before you run the cell.

**Your turn:** how many full weeks are in 100 days, and how many days are left over?

```python
# Your code here
```

::: {.answer}
```python
print(100 // 7)   # 14 full weeks
print(100 % 7)    # 2 days left over
```
:::
:::
````

### The opening

The model pages open with a definition callout that holds the whole idea, so a reader who stops there still leaves with it. The definition ends on the caveat that matters most:

> The context window is the cap on how many tokens a single request can use in total: everything the model is given (instructions, conversation, tools, files, images) plus everything it writes back, reasoning included. The limit is fixed per model, and input and output share it. A bigger window raises the cap but doesn't make a fuller request a better one.

Lessons open differently: with an **Objective** callout (`::: {.callout-tip title="Objective"}`) that says what the reader will be able to do by the end. A reader who stops there knows what the lesson is for and whether they need it.

> By the end you can rename columns, create new columns from existing ones, and change the values in a column so the changes stick, while knowing which changes can quietly create missing values. You can also find the missing values in a real dataset and decide how to handle each one based on what it means: a gap that says "doesn't have one" or a value nobody recorded.
>
> (Manipulating Data)

- **Start with "By the end you can".** Then name two to four things the reader can do. Keep it to one or two sentences, with no list.
- **Tasks, not functions.** Name what the reader can do with data ("change the values in a column"), not the methods they'll learn (`.replace()`, `.map()`). The topic sections teach the functions.
- **Include the risk.** At least one part names the judgement the lesson teaches, the mistake it guards against, or a point that's easy to get wrong ("knowing which changes can quietly create missing values").
- **Only what the lesson delivers.** Every part should be something a topic section teaches and Check yourself or Practice tests.
- **No new terms:** don't use a term the lesson hasn't defined yet, unless it's linked to its prerequisite lesson.

**What it replaces:** the opening quotation ("*During the course of doing data analysis…*" — Wes McKinney), the "In our previous chapter" recap (the meta strip links prerequisites), and the "By the end of this chapter, you will be able to" list of functions. Course-level learning objectives still live on the course page's week `objectives:`.

**Then the business problem, for a lesson that teaches a method.** Between the Objective (and any whole-lesson video) and the first topic section, a few short paragraphs, with no heading, pose the question a business would ask, the questions that actually decide it, and which tool in the lesson answers each. Say why the tool is worth using. The first topic section then starts the work without restating the problem. [Correlation and Linear Regression](paths/ml/linear-regression.qmd) opens with a marketing director's budget, three questions (do sales move with ad spend, how much does a dollar buy, which channel earns its keep), and correlation, simple regression and multiple regression answering them in order. Its first section starts "Start with the first question, …". A lesson that teaches a concept rather than a method, such as Introduction to ML and AI, makes the same case in its first section instead.

### Topic sections

Each topic section teaches one idea, before any AI. Open with a sentence that frames it, explain, and close with what it means for the reader ("When a result lands exactly on a boundary, check which operator you used.").

Within a section, put things in this order, leaving out what the idea doesn't need:

1. **The idea in a few sentences.** Define each new term in the same sentence it first appears.
2. **A visual** in place of a table or a paragraph of description: cards, tiles or an illustration (see [Visuals and interactives](#visuals-and-interactives)).
   - **An Explainer** right after the illustration, when the idea is one a static picture asks the reader to take on trust (see [Explainers](#explainers)).
3. **Code and its real output.** One sentence before it says what it does. Lessons execute, so output is always real. After it, point at the line or number that matters ("Notice the middle line…").
4. **A widget**, when the idea is easier to see than to describe.
5. **An AI tip** (`callout-ai`), when there's a specific way AI goes wrong on this idea.

**Teach the core, and point to the rest.** A beginner lesson covers the few ideas everything after it relies on. Deeper Dive on DataFrames teaches four: what a DataFrame is, a column as a Series, a row by its index label, and summarizing a column. Something later lessons use but this one doesn't need (`.reset_index()`) gets a sentence. Something that's only interesting (repeated index labels) is cut, or left to a video "to learn more".

**Start small, then go real.** When an idea is about the shape of data, build a small example the reader can see whole (six Ames houses typed in as a dictionary), and use the same one in the illustrations and widgets. Putting it together then runs the same steps on the full file.

**Anchor new ideas to what readers already use.** A short `callout-note` at the first mention can compare the idea with a familiar tool ("A DataFrame is a lot like a spreadsheet"), including where the comparison stops. A callback to an earlier lesson names the specific skill or term and where it was learned, applied to the case at hand: "the group-by summarization skills you learned on the data wrangling path could answer this question", or "in the terms of Introduction to ML and AI, this is a supervised regression problem, and the label you're trying to predict is weekly sales". A vague nod ("as you saw earlier") makes the reader go and look.

**Let readers see the data.** When a dataset first appears, link to the file on GitHub, where it shows as a table, and to its entry on the Datasets page.

**Label what prints.** When a cell prints several values, split it into short cells, or label each value: `print('Average sale price:', round(sale_prices.mean(), 2))`. A row of bare numbers makes the reader count to find the one they want.

**Videos are optional extras,** introduced with "Prefer video?" and the part to watch, then embedded on the next line with the `{{< video URL >}}` shortcode, never left as a bare link. One that covers the whole lesson goes above the first topic section; one that covers a single idea goes in that idea's section.

**Keep each code block short enough to explain in a sentence or two.** Every code block runs and shows its output, including errors (`#| error: true`).

**AI tips are short and specific.** One short paragraph or 2–4 bullets: what to ask for, what context to give, and how it goes wrong *for this topic*. Skip generic advice ("always check AI output"). Call it "your AI assistant" unless the step depends on a specific tool.

### Putting it together

Optional, but most lessons have one. It answers a question someone in a business might actually ask, using every topic in the lesson, so the reader sees why the skills exist and not only how they work. Manipulating Data asks for a real estate agency: how much less do homes without a garage sell for?

- **Open with the question and who's asking,** in bold, with a sentence on why they want to know.
- **Each step says which part of the question it serves.** Price per square foot is there because homes without a garage are also smaller, not because the lesson taught new columns.
- **Start from the raw file,** the way you would on a new question, rather than from wherever the topic sections left the data.
- **Check before you answer,** with the lesson's own check (two columns that should agree, a row count).
- **End with the answer in a sentence,** in the asker's terms ("about $39 less per square foot, or 30%"), and one caveat they need to hear, such as what the number doesn't prove.
- **Use only skills the path has taught.** A question that needs a later lesson's tool (grouping, joins) belongs in that lesson.

### AI in practice

One worked example per lesson, with four parts, each started by a bold lead-in:

1. **The task.** What you asked for, with the prompt shown as a quote, written the way a student would write it. When the prompt includes code, show each cell or file as its own code block inside the quote, not as inline snippets.
2. **What came back.** A real response, recorded, and labeled with the model and date ("recorded from Claude Sonnet on 2026-11-29"). Never write a response and present it as recorded. Show the code; summarize the prose around it.
3. **The check.** Run the code from the top, the way a fresh session would, then one plain sanity check a beginner can follow: a quick bit of arithmetic, a known answer, a row count. Matching the assistant's own prediction isn't a check. Keep it short: a reader who has to puzzle over the check has lost the point of it. Build a longer, independent check only when the code's result is the whole point of the example.
4. **The fix.** What was wrong or unhelpful, the follow-up prompt, and the recorded reply.

**Good examples run without an error and are still wrong:** an Excel read that lands on an empty sheet, a total that adds a column already inside another. They teach that a check means looking at the data, not at whether the code ran. When the check needs the data's documentation (what each column counts), quote it. A follow-up whose code uses the next lesson's idea is a good lead-in; link to that lesson rather than teaching it.

**Send readers to the data.** Invite them to download the file from the Datasets page and open it in Excel or Google Sheets, so they have their own answer to check the assistant's against ("Try it: open the file yourself").

**Explain syntax the response uses that the path hasn't taught yet,** such as f-strings, in a short `callout-note` with a link to a fuller guide. Code a reader can't read is code they can't check.

Start the section with the data and a privacy line ("This is public data, so it's fine to paste into an AI tool."), then one paragraph on how to follow along: Colab's built-in assistant (the Gemini spark icon in the notebook footer, 18+), or Claude, ChatGPT or Copilot. Say that their reply won't match word for word, and that they should check it the same way. Cite the Colab FAQ in Sources.

To record a response, run the prompt with no tools through a chat assistant or `claude -p`, and keep the raw output with the lesson's working notes: `notes/<path>/<lesson>/`, one numbered `N-prompt.txt` and `N-response.json` per exchange. `notes/` is in the repo but not rendered or published.

### Check yourself

A short interactive quiz, answered from memory ("Answer from memory, without scrolling up."), adapted from the teach skill and ai-engineering-notes. Retrieval is what makes a lesson stick.

- **4–6 questions**, covering every topic section and the AI in practice lesson.
- **Wrong options are real misconceptions,** the same beliefs What to avoid corrects.
- **Options are the same length and shape,** so the right one doesn't stand out. Order doesn't matter: the browser shuffles them.
- **Every question has an explanation,** shown after answering. Point it back at the lesson where you can.

Write it as a numbered list, with the options as a task list and the right one ticked. `filters/check-yourself.lua` turns it into the quiz:

```markdown
::: {.check-yourself}
1. What does `x = 5` do?

   - [x] Stores 5 as x
   - [ ] Checks x equals 5
   - [ ] Prints x and 5
   - [ ] Makes x a string

   `=` assigns: it puts the name on the left onto the value on the right. `==` is the one that compares.
:::
```

### Practice

Skill exercises first, as one numbered list with a bold lead-in per exercise, not one callout per exercise. Students write the code themselves in the notebook, starting from an empty cell, so each exercise names everything it needs: the imports ("Import `random` and set `random.seed(1)`"), the starting values, and any file to load. Follow the lesson's topic sections in order, about one exercise per core idea. When the lesson teaches more than one way to do something, practice each: Importing Data reads files by URL and also has readers upload one to Colab and read it by path. Then one AI challenge (`callout-ai-challenge`):

- **The task:** what to ask their AI assistant to do, usually extending one of the exercises.
- **A runnable checklist:** each item a specific input and the output it should give, a row count, or a comparison against a known answer. Include the boundary case that a plausible mistake would get wrong. "Make sure it looks right" doesn't count.
- **What to watch for:** a closing paragraph inside the same callout. Never a callout nested inside it.

### What to avoid

Taken directly from the model pages. Each bullet is a wrong belief in quotes and italics, followed by the correction in one or two sentences:

> - *"`max_tokens` is how long the reply will be."* It's a cap. The run above asked for up to 1,024 and got 425.
> - *"Cached tokens don't count toward the window."* They still occupy it. Caching affects cost, not capacity.

**Aim for 3–6 bullets,** three in the early wrangling stages. Where possible, point the correction back at something the lesson showed ("The run above…").

### Going deeper

Use the model pages' **Related terms** format, one bullet each:

- bold link
- one sentence on how it relates

Extension lessons come first, then related lessons on other paths. Items that aren't pages yet are allowed, as bold text without a link, which the model pages also do.

### Sources

Only when the lesson cites facts that change, such as library behavior that differs by version, documentation, product UI, or published results. Each source says what it was used for, and if it can change, when it was read:

> [Google Colab FAQ](https://research.google.com/colaboratory/faq.html): opening Colab's AI from the Gemini spark icon, fix suggestions for errors, and the 18+ age requirement, read 2026-11-29.

### Math extensions

A **math extension** is an extension lesson that derives the method its core lesson teaches, builds it from scratch, and checks it against the library (see the [glossary](GLOSSARY.md)). [The Math Behind Linear Regression](paths/ml/linear-regression-math.qmd) is the first, and the reference for the rest. It uses this order:

```
front matter (tier: extension, extends: the core lesson, prerequisites, courses: [], notebook, resources)

[Objective callout]
[Opening]                  the core lesson's result and the question it leaves (".fit() found 1.65; how?"); no heading
## What you need           the calculus and linear algebra the lesson uses, one bullet each, and a small NumPy cell
## <Derivation>            usually three, each ending in a check against the library
## AI in practice          an assistant derives or codes the math, and running it is the check
## Check yourself
## Practice                two or three exercises, then the AI challenge
## What to avoid
## Going deeper
## Sources                 only when needed
```

The opening replaces the business problem, because the core lesson already posed it. There's no Putting it together: each derivation's check against the library does that job.

- **Start from the core lesson's numbers.** Use its data and quote its results, so the reader recognizes what the math produces: 3,605 and 1.65, and a total of 1,510,531.
- **Assume the math, and refresh it.** A math extension may assume calculus and linear algebra, which core lessons don't. "What you need" covers only what the lesson uses (a partial derivative, a matrix times a vector, a transpose, an inverse), a line or two each.
- **End every derivation in the library's answer.** Compute the formula in NumPy and print the same labeled numbers the library gives, in the next cell. The reader shouldn't have to take the algebra on trust.
- **Code reads like the math.** NumPy throughout, with `@` and `.T`. A one-feature formula uses plain `.sum()`. Where the equation shows an inverse, the code calls `np.linalg.solve()`, and What to avoid says why.
- **Keep the core lesson's notation.** The ML path writes $b_0$, $b_1$, $b_j$ and a bold **b** for the vector. Introduce *X* with its column of 1s, and say once that many books write $\beta$.
- **Callouts hold the results; the text holds the steps.** Each equation the reader needs to keep goes in a math callout, in the core lesson's format. The steps between them sit in the text as display math, one step per line, each with a sentence on what changed.
- **About 1,500 to 2,000 words of prose,** shorter than a core lesson, since it goes deep on one idea.
- **An illustration per derivation, and an Explainer for a process.** When a derivation is a process a figure can't show moving, such as gradient descent's steps, an Explainer follows its illustration, as in core lessons.
- **The core lesson links back.** Each of its math callouts that promises the extension ends with a **Go deeper:** line linking the section that derives that equation.

## Voice

The lessons are written in the author's voice: a data scientist and ML engineer who leads an engineering team at 84.51° and teaches data science and machine learning at the University of Cincinnati. The voice is plain, a little funny, and never assumes the reader finds this easy. The rules below say how, and [Sounding like a person](#sounding-like-a-person) and [Length budget for voice](#length-budget-for-voice) keep it from turning into padding.

- **Write to the reader as "you".** Use "Let's" to start a walkthrough. Avoid "we" for the author ("we encourage you to follow along" becomes "Follow along in the notebook").
- **Short sentences, a median of 13–15 words, and none over about 30.** Vary the length: mix in a short one for emphasis ("It's the part of the budget you didn't have to spend."), but not one per paragraph (see the tells below).
- **Never call it easy.** Don't write "simple", "simply", "easy", "easily", "obvious", "obviously", or "just" in the sense of "just do X". What's easy for the author isn't easy for someone seeing it for the first time, and a reader who finds it hard now also feels slow. `make word-count` flags these words for a person to check.
- **Explain every technical term in plain words**, right where it's used. A PhD-sized word is fine; leaving it unexplained isn't. "Statisticians call data like this **skewed**: a few values far out on one side pull the average toward them."
- **Use the field's sayings, then translate them.** "There's no free lunch", "garbage in, garbage out", "all models are wrong, but some are useful": students will hear these at work, so name them, then say in plain English what they mean here. Use at most one per lesson.
- **Show a hard idea from a second angle.** After the mechanism, give an analogy, a different reading ("read `=` as 'gets'"), or the consequence. Rephrasing that helps is welcome; rephrasing that repeats is padding. Spend this on the lesson's two or three hardest ideas, not every paragraph.
- **Humor and a little sarcasm, aimed at the situation, never at the reader.** "That isn't the database team being difficult." At most one aside per section.
- **"I" for real experience, anywhere it helps.** The author's work at 84.51° and in the classroom is what makes a risk feel real ("I've reviewed analyses where…"). It must be true: when drafting, never invent the author's experience. Leave a `[your story: …]` placeholder instead, for the author to fill or cut. Opinions still go in "My take".
- **Use contractions** (it's, doesn't, you'll). The model pages use about 20 per 1,000 words.
- **No em dashes.** Use a colon, a period, parentheses, or a comma. The model pages have none.
- **No emoji** in headings, callout titles, or prose.
- **Bold the lead-in phrase of a bullet**, then explain it in plain sentences:

  > - **Count before you send.** The token counting API gives you an estimate of the input.

  Don't bold words in the middle of a sentence for emphasis.
- **Define a term the first time it's used**, in the same sentence, or link it to the lesson that defines it.
- **Plain claims, then the hedge that's actually true.** "The docs don't give a fill level where quality starts to slip, so the only honest answer is to test your own task at different sizes." Don't hedge everything.
- **Don't predict the reader's future.** Avoid "you'll only ever use a handful" or "everything else lives in other people's code". Readers go on to very different work, so say what's common instead ("most analysts use a few of these every week; some use dozens").
- **Say it plainly.** Stock phrases read as generated: "This lesson opens one up", "That's the difference between the two kinds of thing you reach with a dot". Say what's next in concrete words ("Now let's look at what a DataFrame is made of: its columns, its rows, and the labels that name them").
- **Say what a term isn't, when it's easy to misread.** "An index label is a name for the row, not its location: `homes.loc[1]` means the row named 1, not the first row."
- **Use the field's usual terms.** "Plot" and "plotting" for any data visualization, not "chart" or "charting" ("summarize it or plot it", "the summaries and plots in EDA"). "Third-party packages" for code installed from PyPI, not just "packages", so it stays distinct from the standard library.
- **Describe a coefficient as "each additional X suggests about Y more"**, or "is associated with about Y more": "Each additional dollar of ad spend suggests about \$1.65 more in weekly sales." Vary the wording, but never "goes with" ("each extra dollar goes with \$1.65"); the author never says it. Either phrasing stays clear of cause and effect, which the data usually can't show. Prefer "additional" to "extra".
- **Opinions go in a "My take" callout**, in first person, at most once per lesson:

  > A bigger window changes what *fits*, not what's *worth including*.

- **When the explanation simplifies, say so** in a "Simplified" callout, and say what's left out.

**For students, not practitioners.** The model pages assume an experienced engineer, and the wrangling path assumes no Python at all. Keep the voice and structure, but take smaller steps:

- one new idea per subsection
- every code block run and shown
- no step that skips "how would I know that"

### Sounding like a person

Some habits mark text as machine-written, whoever wrote it. This list is adapted from the community [humanizer skill](https://github.com/blader/humanizer), which draws on Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing). Check a draft for them before it's done. The strongest are the first five: one sighting is worth an edit.

- **A run-up before the point.** "Here's the uncomfortable truth about joins:" Start with the point: "pandas almost never complains about a join."
- **Dramatic one-line fragments.** "That should bother you." "Read that again." One per section can carry an argument; one per paragraph is a tic.
- **"Not X, but Y" for weight.** "That's a safety feature, not a bug." Keep it when it corrects a real misreading (see "Say what a term isn't"); otherwise state the claim.
- **Lines that only sound wise.** A generic line that sounds deep and says nothing. A field saying followed by what it means here is fine; a made-up aphorism isn't.
- **Arguing with no one.** Rebutting an approach nobody in the lesson suggested.
- **Forced threes.** "No error, no warning, no clue." Use three only when there are three things.
- **The same opening, sentence after sentence.** Vary how sentences start.
- **Stock words.** "Delve", "crucial", "pivotal", "showcase", "testament", "landscape", "robust", "seamless", "leverage" (as a verb).
- **"Serves as", "boasts", "features"** where "is" or "has" would do.
- **A bolted-on "-ing" clause.** "…, highlighting the importance of checking your joins." Cut it, or make it its own sentence with a real claim.
- **A first sentence that repeats the heading, or the lesson's intro.** After a business-problem opening, the first section picks up from it ("Start with the first question, …") instead of setting the scene again.

**Tells that come from cutting.** Shortening a lesson tends to swap a sentence's reasoning for a verdict. Watch for these after a trim:

- **A setup line in place of the point.** "The catch is in the label column." Say the catch: "A model can only learn a label someone recorded."
- **A sweeping clause that closes a definition.** "That's exploratory data analysis, and most business questions start there." Give the reason instead: it comes first because you can't predict or group anything well until you've seen what the data says.
- **A maxim as a topic sentence.** "Plot before you calculate anything." Keep the advice, and give the why in the same sentence or the next.
- **A verdict that ends a paragraph.** "A prediction nobody acts on is trivia." "One definition, two different models." If the paragraph already made the point, cut it; if not, write out the reasoning.
- **Mirrored phrasing.** "The question decides the label, and the label decides the problem." Say it once, plainly.
- **A sentence with no verb.** "Within a few cents of `.fit()`'s line, and closer with more steps." "The calculus answer again, without building the inverse." Give it a subject and a verb: "That's within a few cents of `.fit()`'s line, and more steps would close the gap."
- **A colon that ends on a label instead of a clause.** "…and gets `v` back: an inverse's job, done without building the inverse." "…the prediction: the 1s give the intercept a column to multiply." Use a colon to introduce a list, code, or an equation. Otherwise end the sentence and write the next one in full.
- **A count or a setup as the lead-in.** "Four ideas, and only this much of each:" "The payoff is more features." Say what the reader needs and why: "You need four pieces of math for this lesson, and only a little of each:"
- **A section or a tool as the speaker.** "What to avoid says why." "The follow-up reported both numbers." Make the person or the code the subject: "[What to avoid](#what-to-avoid) explains why", "The code never builds the inverse."
- **A comparison squeezed until it's a riddle.** "Overshoots the bottom by more than it started away." Spell out both sides: "jumps past the bottom and lands farther away than it started."

The fix usually adds a few words: a "because" or a "so" that was cut. That's a good use of length.

**The cure is a specific, true detail, not a cleverer phrase.** A real number from the data, the author's experience, a named saying with its meaning. When no true detail is at hand, write a plainer sentence.

Our conventions win over the list: bold lead-ins on bullets and in AI in practice stay, because readers scan them.

### Length budget for voice

Most lessons are already over the 3,000-word target, so voice has to come at no net cost in length.

- **Rewrite, don't add.** Most of the voice comes from saying the same sentence differently. A joke replaces a flat sentence; it doesn't sit next to it.
- **Elaborate only where readers struggle:** the two or three hardest ideas in a lesson, usually the risks its Objective names. Everything else stays tight.
- **Pay for flourishes with cuts.** A joke or an aside costs words a voice pass has to find elsewhere. Repeated boilerplate is the first place to cut.
- **Reasoning is worth a little length.** Putting back the "because" a trim removed is allowed. A voice pass may make a lesson up to 10% longer for this, and a lesson may sit a little over 3,000 words because of it. Cut a whole idea before you cut the reasoning in one.
- **Measure it.** `make word-count` lists every lesson's prose words, and `python3 scripts/word_count.py --base main <lesson>` compares a lesson with main.

## Length and splitting

- **Target 2,000–3,000 words of prose,** and go up to 4,500 only when the content needs it. This keeps a lesson at roughly one sitting. The PR check fails a lesson the PR changes that ends above 4,500 words and got longer; between 3,000 and 4,500 it reports the count for the review to weigh. Code, quizzes, widgets and Explainers don't count toward it, but they add time, so a lesson with three widgets should sit at the low end. The prose around an Explainer does count: each pilot added about 100 to 200 words.
- **Above about 4,500 words, consider splitting** into a core lesson and an extension lesson. Candidates in 4080: `25-decision-trees` (5,900 words), `31-clustering` (2,215 lines), `26-random-forests`, `30-feature-engineering`.
- **Splits happen in Phase 2b, not during migration,** and each split is flagged in its commit because it changes what students read.

## Callouts

**Use few, and never nest them.** Python Basics has four: the opener, one AI tip, the AI challenge, and My take. A box inside a box, or two boxes in a row, means one of them belongs in the text.

| Callout | Use for | Title |
|---|---|---|
| `callout-tip` | The **Objective** opener | "Objective" |
| `callout-tip` | A rule of thumb worth keeping, in one or two sentences | Short and specific ("Read IDs as text") |
| `callout-ai` | An AI tip for one step | Short and specific ("Using AI to read an error message") |
| `callout-ai-challenge` | The AI challenge in Practice | "AI challenge: …" |
| "My take" (`callout-note`) | One opinion, at most once per lesson | "My take" |
| `callout-note` | "Simplified", or a side note that would break the flow | Sentence case, no emoji |
| `callout-note` | Something to do off the page, such as browsing PyPI or opening a data file in a spreadsheet | "Try it: …" ("Try it: browse PyPI") |
| `callout-note` | A comparison with a tool readers already use, at the first mention | The comparison ("A DataFrame is a lot like a spreadsheet") |
| `callout-note` | Syntax an AI response uses that the path hasn't taught, with a link to more | The question ("What's an f-string?") |
| `callout-note` | Once per lesson, at the first `data/` read: the notebook reads the same files from GitHub | "Following along in the companion notebook" |
| `callout-note` | Material worth seeing now but not needed for this path, at the top of its section | "Not critical for this path" |
| `callout-math` | A model's equation, walked through a piece at a time | "Reading the equation: …" ("Reading the equation: least squares") |
| `callout-warning` | Something that will silently give a wrong answer, when prose won't do | Rare |

**Equations go in a math callout.** A core lesson shows a model's equation so the reader knows what the library computes, then explains it in plain words; the derivation belongs to a math extension. Each `callout-math` holds, in order:

- the equation, as display math (`$$ … $$`);
- a paragraph that starts **Take it a piece at a time.** and names every symbol in the reader's terms, using the lesson's own example ("*x* is the feature you predict from, here ad spend");
- what the equation rewards or means, if it isn't plain from the symbols;
- a closing **Go deeper:** line naming the math extension that derives it, or the lesson or Explainer that shows it another way. An extension that isn't written yet is bold text without a link, as in Going deeper.

Keep the sentence that sets up the equation, and any "In words: …" restatement, outside the box: the companion notebook skips callouts, so those lines are what it shows. Math callouts don't count toward "use few", since a lesson needs one per equation, but two in a row still means one belongs in the text. [Correlation and Linear Regression](paths/ml/linear-regression.qmd) has four: correlation, the fitted line, least squares, and multiple regression.

When a later idea depends on an equation, tie it back in a sentence. Dummy columns open with "every feature enters as $b_j x_j$, a slope times a value. That only works when $x_j$ is a number", and then write the fitted model out to show the dummy switching its term on and off.

The companion notebook is a banner, not a callout. Exercises are a list, not callouts. A surprise like floating-point rounding is usually a short paragraph, not a warning box.

## Visuals and interactives

### Visuals instead of tables

Python Basics replaced all three of its tables with visuals. Prefer these whenever a table lists a small set of things to learn:

- **Type cards** (`::: {.type-cards}`): one card per kind of thing, with a name, a short description and example values. Each item is the name in backticks, the description, then the examples in backticks.
- **Operator tiles** (`::: {.op-tiles}`): one tile per operator, showing an expression, its result and a label. A result of `True` or `False` is colored green or red automatically.

```markdown
::: {.op-tiles}
- `17 // 5` `3` whole groups
- `3 >= 3` `True` greater than or equal to
:::
```

- **Expandable cards** (raw HTML `<details class="expand-card">` inside `<div class="expand-cards">`): one full-width row per kind of thing, which opens to show more. Use them when each item has more to show than a name and an example, such as when you'd use it and how it's written. Data Structures uses them for choosing a structure, and Packages, Libraries, and Modules for where code comes from. The summary holds the name and a one-line description; the body holds two `<div>`s, shown side by side. Colour variants are classes in `styles/field-guide.css`; use `expand-orange`, `expand-green` and `expand-pink` for categories that aren't Python types.

`filters/tiles.lua` builds type cards and tiles. Keep real tables for data and for reference material that's read, not learned.

**Visuals use the full text width.** Type cards stretch to fill their row, and long code inside a card or tile wraps rather than spilling into the next one. Keep the code on a card short anyway: one call, not a whole line of a program.

**The notebook gets a link, not the cards.** Expandable cards, widgets and Explainers only work on the site, so the notebook says "Open it in the lesson". If the cards hold a rule the reader needs, add it in a `notebook-only` text cell as well.

### Illustrations

Every topic section before Putting it together gets an SVG illustration of its idea: what an operator does, how a value moves, where a boundary falls. Leave one out only when it would repeat what the code output or another figure already shows, and would add clutter rather than help. Python Basics has four: `+` with each type, variables as labels, `//` and `%` as full groups and a remainder, and `>` versus `>=` on a number line.

- **One idea per illustration,** with a short caption line inside it.
- **Draw pairs that get confused side by side:** selecting versus filtering, a column versus a row as a Series, an attribute versus a method.
- **Show a process one step per column,** when the idea is a pipeline: the `year` values, the `True` and `False` mask they give, and the rows that are kept, with their labels.
- **They work in light and dark mode.** Use filled shapes with white text, and mid-gray (`#868e96`) for captions and lines. Don't use black text on a transparent background.
- **Use the shared palette:** `int` blue `#1c7ed6`, `float` violet `#7048e8`, `str` teal `#0c8599`, `bool` amber `#f08c00`, a variable label orange `#e8590c`, `True` green `#198754`, errors and `False` red `#e03131`.
- **Keep type colours for types.** When an illustration or set of cards shows categories that aren't Python types (steps in a process, kinds of structure), use orange `#e8590c`, green `#198754` and pink `#d6336c`, so a reader doesn't take a blue box to mean `int`.
- **Every figure has `fig-alt`** stating what it shows, and the SVG has a matching `<title>`.
- Files go in `paths/<path>/images/`, named `<lesson>-<idea>.svg`.

### Widgets

A widget is a small interactive calculator or explorer. Every topic section before Putting it together and AI in practice gets one, unless it would add nothing: the idea has no input worth changing, or the next section's widget already covers it. Python Basics has four, one per idea: a string slicer, a Python playground for variables, a comparison playground, and a revenue-goal calculator.

- **One widget per idea, in the section that teaches it.** Prefer one script with a mode per section over a separate script for each, so a lesson usually has one to three scripts. Manipulating Data's column explorer has rename, arithmetic and replace modes.
- **Show the data, mark it, then show the code and its output.** Start from the data the code runs on (the column, or the whole small table), mark what the code touches (the cells a selection keeps; a ✓ or ✗ beside each value a condition tests), then show the line it ran and what pandas gave back. The reader sees the cause and the result together.
- **Build the line from controls when typing it is the hard part.** Subsetting Data's filter builder has dropdowns for the column and the comparison and a box for the value, and writes the mask and the filter from them.
- **Show the Python.** A widget displays the code and the output Python would print, including its real error messages, so it teaches the code, not only the concept.
- **Follow Python's rules exactly,** edge cases included, and test those cases against real Python.
- **Presets that teach.** Offer example buttons, and make some of them the cases that surprise people (`"10" < "9"`, landing exactly on the goal).
- **Introduce it in the prose,** and ask the reader to predict before they click.
- **Build it on the theme.** Use Bootstrap variables (`--bs-border-color`, `--bs-secondary-color`, `--bs-danger` for errors) and check it in light and dark mode.
- **One widget can serve several sections.** Data Structures uses one Python playground in Lists, Tuples and Dictionaries, each with its own setup line and presets. The DataFrame explorer has modes (`data-mode="columns"`, `"rows"`, `"methods"`) for three sections of one lesson. Load its stylesheet and script once, at the first embed; the script waits for the page to finish loading (`DOMContentLoaded`) so it finds the embeds further down.
- **Say what it doesn't cover.** When a reader types something the widget can't run, show a short note to try it in the notebook. Never invent a Python error.
- **Keep its tests.** Export the logic (`module.exports`) and test it in `tests/widgets/` with Node's built-in test runner (`make test-widgets`). Expected values come from real Python or pandas, re-recorded with `make widget-fixtures`. Test what the page marks as well as what it prints: the subsetting explorer's ✓ marks must match the rows pandas keeps for that condition alone.
- Files go in `paths/<path>/widgets/<name>.js` and `.css`, are listed under `resources:` in the lesson's front matter, and are embedded with a raw HTML block (see the template). Start each file with a comment giving its markup and what it does.

### Explainers

An Explainer is a widget whose main canvas draws the idea itself, rather than the data and the code (see the [glossary](GLOSSARY.md)). The two pilots set the pattern. The correlation Explainer in Exploring Many Variables at Once draws r as a sum of signed rectangles. The resampling Explainer in Advanced Data Visualization builds `sns.barplot()`'s whisker from a pile of 1,000 resampled means. An Explainer is a kind of widget, so every widget rule above applies unless this section says otherwise.

**When to build one.** Build an Explainer when the lesson's hardest idea is statistical or geometric, and a sentence and a static picture leave the reader taking the rule on trust. Good signs:

- the idea is a shape: r is an area, a confidence interval is the spread of a pile;
- it moves: a window slides, a pile grows;
- it has a parameter worth turning, such as group size or table size;
- an equation has a picture: total signed area ÷ (n − 1) = r;
- it corrects a common wrong belief, such as "r near 0 means no relationship".

When the idea is about what code does to a table (which rows a mask keeps, how a join matches keys), a widget is the better fit. When there's nothing worth changing, the illustration is enough. Explainers are rarer than widgets: usually one per lesson, for its hardest idea.

**Canvas and code strip.** The canvas draws the idea, and it doesn't have to show the data as a table. Below it, an Explainer always shows one line of real Python and what it prints, for the state on screen. The pilots settled three rules for that line:

- **Use the lesson's own names,** and name the table the canvas really draws. The correlation Explainer's 60-home preset shows `homes = rest.sample(60, random_state=0)` and then `homes[...]`, not `ames[...]`, because a sample of 60 isn't `ames`. At 2,930 homes it shows `ames[...]`, or `rest[...]` without the partial sales, which print the lesson's 0.707 and 0.727.
- **Wrap a bare number in `print(round(..., n))`.** Under NumPy 2, a bare `.corr()` or `.mean()` echoes `np.float64(0.7071...)` at full precision. Rounding keeps the output to what a reader can read, and it stays exact. Round half to even, as Python does (0.0625 prints 0.062), everywhere the Explainer shows a number: the code strip, the live text and any labels on the canvas.
- **One line, more only to build the state.** A sample or a filter that sets up the line can sit above it (`group = households[households['income'] == '200-249K']`). A full pile can show the `pd.Series` of means and its two quantiles.

**Placement.** In the topic section that teaches the idea, in this order:

1. the illustration of the same idea, which stays and is never redrawn or replaced;
2. a short paragraph on how the canvas is built: what the rectangles measure, or what one resample is;
3. a predict-first prompt, as its own line ("Before you load the U-curve: what will r be?", "Which group's pile will be wider?");
4. the embed;
5. a `notebook-only` line: "The lesson has a correlation Explainer that draws each point's rectangle and adds them up to r. Open it in the lesson to try it."

The illustration still carries the idea in the notebook and on a quick read. An Explainer can also open a second time further down the lesson, in a different state, for a different point: the correlation Explainer's second embed opens on 60 homes with the three Edwards partial sales in, under "A few odd rows.". Before writing the prose around an embed, check that the story it tells is what the numbers say. r falls there mainly because the partial sales nearly double living area's standard deviation, which shrinks every other home's rectangle, not because their own rectangles cancel the rest.

**Presets and opening state.** The markup says what the Explainer opens on: `data-preset` (`"none"`, `"ames-60-odd"`) or, for a script with modes, `data-mode` plus a setting such as `data-group`. Make presets the cases that teach: the shapes the lesson's illustration already shows (the correlation Explainer reads its four sets of dots from the illustration's SVG, so they match exactly), the real data at two sizes, and the surprise (the U-curve, whose r is -0.027). Offer a reset.

**Exactness.** Every number an Explainer prints matches what real pandas, NumPy or seaborn gives:

- **A preset's numbers come from a recorded fixture.** The reference script runs the code strip's own lines against the lesson's real data and records what they print.
- **The data line is written from the fixture.** `scripts/build_widget_data.py` writes the Explainer's `const DATA =` line from `tests/widgets/<name>.expected.json`, so the Explainer and its tests can't drift apart.
- **States the reader makes** by dragging or adding points are computed by the same exported function the tests check against pandas, so they're exact by construction.

**Randomness.** The browser makes no random numbers. Each random step is a real pandas call with `random_state=k`, for k counting up from 0, recorded as a fixture and shown in the code strip, so a reader can rerun any draw in their notebook. Record only what the canvas needs. The resampling Explainer stores the rows drawn for the first 20 resamples, which the stacking animation shows, and only the means for all 1,000. So "Resample once" works 20 times, and after that its hint points to "Resample 1,000×". When the library has its own random step, as seaborn's `errorbar=('ci', 95)` does, record the library's own result too (with `seed=0`) and draw it beside the Explainer's, labelled as the library's run ("seaborn's run"). The two differ a little, and that's worth seeing: two bootstrap runs never agree exactly.

**In the ML path.** An ML Explainer draws a fitted model, not a summary of a table, so the path adds three rules and a note on fixtures to the ones above. The boost Explainer in Gradient Boosting already follows them.

- **Fitted models are fixtures.** A preset's numbers come from fitting the lesson's own scikit-learn model in the reference script, on the lesson's split: coefficients, cut points and leaf values, scores, `predict` output. The browser never fits a model to make up a preset. A state the reader makes by dragging (a moved week, a moved home, a line set by hand) is computed by an exported function, such as closed-form least squares, a scan of every cut point, a count of pairs in order or a penalized solver, and the tests check that function against scikit-learn on edited inputs, not only on the presets.
- **Stepping through a fit shows the real steps.** When the canvas plays a fit one step at a time (k-means' assign and update, boosting's trees, a split scan across cut points), each intermediate state is recorded from the library or computed by the tested function, never eased in or approximated for the animation. The motion runs between true states. The boost Explainer's `residual` mode records each tree's cut points and step values from the hand-built loop the lesson shows, and its `gradient` mode moves one district's prediction by the learning rate times that tree's value, so every frame is a prediction NumPy would print.
- **Upgrade a widget mode rather than add a second interactive.** When an Explainer covers the same idea as an existing widget mode in the same section, it replaces that embed or upgrades the mode in place, and it keeps that mode's controls: the Decision Trees split Explainer upgrades the tree explorer's `split` mode and keeps its cut-point slider and "Best split" button. A section never has two interactives for one idea. An upgraded mode that draws its own random numbers switches to recorded draws under **Randomness**, as the tree explorer's `forest` mode did.
- **ML fixtures use the ML environment.** An ML reference script runs with `uv run --project paths/ml`, as a line in the same `widget-fixtures` target, so scikit-learn's version is the one the lessons pin (`tests/widgets/boost_reference.py` writes `boost-explainer.expected.json`).

**Look and motion.** Explainers use the site theme: Bootstrap variables, checked in light and dark mode, on the page's own background. The 3Blue1Brown quality comes from motion, not from a dark canvas:

- **Shapes ease rather than jump.** Both pilots use the same cubic ease-in-out. Points slide to a new preset, rectangles grow out from the crosshair, a resample's mean slides into the pile as a tick, and the pile's middle 95% lifts onto the bar as a whisker.
- **Keep it short.** About 0.7 seconds for a change of preset, 1.5 for one resample, and under 3 for a step that builds a whole result.
- **A change mid-animation carries on from what's on screen,** rather than jumping to the old end state first.
- **A fast path skips the show.** "Resample 1,000×" fills the pile in one step rather than playing a thousand animations.
- **When the canvas is too full to edit, it says so.** At 2,930 homes, or past 200 points, the correlation Explainer's rectangles drop to low opacity, and dragging and adding stop.

**Colour.** Explainers use the site palette and Bootstrap's `--bs-primary` for what the reader is following (the mean line, the pile, the whisker), and grey for what's left out (unpicked households, the pile's outer 5%). There's one exception: **an Explainer that previews a chart uses that chart's colours**, even when they clash with the site palette. The correlation Explainer's rectangles use `RdBu_r`, red for positive and blue for negative, to match the heatmap two sections later, though the site uses red for errors. Use the colours one step in from the palette's ends (`#b2182b` and `#2166ac`): the true ends almost vanish at low opacity in dark mode.

**Accessibility baseline.** Every Explainer has all of these:

- **Every control is a real `<button>`,** and a toggle or a choice of preset sets `aria-pressed`.
- **Draggable points can be focused with Tab** and moved with the arrow keys (a tenth of a standard unit per press, a whole one with Shift). A point isn't a button, since Enter and Space do nothing to it: give it `role="img"`, `aria-roledescription="movable point"`, a label with its values, and `aria-describedby` pointing at the hint. Delete or Backspace removes a focused point, and the hint says so.
- **Touch and mouse work alike.** Only a primary press (left button or a finger) drags, adds or removes. A point is added when the press is released and only if the pointer stayed within 8 px, so a finger that scrolls the page from the chart adds nothing.
- **A polite live line restates the state** after each change, with the numbers a sighted reader sees ("r = 0.41: positive area 27.5, negative area 2.0, 63 homes"; "Pile of 1,000 means; middle 95%: $1,734 to $4,444. seaborn's run: $1,734 to $4,414."). The chart points to it.
- **`prefers-reduced-motion` skips the animation** and shows the end state at once, in the script and in any CSS transition.
- **It fits a phone.** At 375 px wide there's no horizontal scroll.

**Naming and modules.**

- **The `-explainer` suffix** names the script, the stylesheet, the CSS class and the test: `correlation-explainer.js`, `.css` and `tests/widgets/correlation-explainer.test.js`. The reference script follows the existing widget pattern, `tests/widgets/correlation_reference.py`.
- **An idea shared across lessons gets one Explainer script with a mode per lesson.** The resampling Explainer has `data-mode="bootstrap"`, and its `DATA`, exported logic and mount function are keyed by mode, so `funnel` and `balance` (Summarizing Data) are added beside it, not in a new file.
- **An idea tied to one lesson becomes a new mode on that lesson's existing widget,** such as a window-composition mode on the rolling explorer. It keeps the widget's name, and it follows this section only in that mode.
- **Explainers live with the path's widgets,** in `paths/<path>/widgets/`. They move to a shared folder only when a second path embeds one. Data and presets come from `data-*` attributes and the recorded fixture, never from the lesson's text, so a move is a file move.

**Testing.** Explainers use the widget test seam. The script exports its logic (`module.exports`), and `tests/widgets/<name>.test.js` checks it under `make test-widgets` against what the reference script records under `make widget-fixtures`. Test what a reader would see, given a preset, some edited points, or a group and k: the data, every number, the code strip and what it prints, and the live text. For a drawing that encodes an equation, test the equation (the signed areas sum to r × (n − 1)); for a random step, test the stored draws against pandas and the summary against NumPy (`numpy.percentile` of the means). Re-recording the fixtures should reproduce them byte for byte.

Code doesn't test rendering, animation, keyboard, touch or reduced motion, since the repo has no browser-test seam. Two checks cover them instead:

- **Before review,** the builder loads the Explainer on a static page in a headless browser, with the theme's light and dark variables. They go through every preset and control, drag, the keyboard keys, and 375 px with reduced motion, and look for console errors and horizontal scroll. The PR says what was and wasn't checked.
- **The author reviews it on a local site preview** in light and dark mode, with the keyboard and reduced motion on, before merging.

Re-render the lesson so `make check-freeze` passes. A session without Quarto says so in the PR, and the author re-renders it.

## Figures, tables, and code

- **Tables:** a table that holds facts which change gets a caption naming its source and date.
- **Code style:** follows each path's conventions (pandas method chains where readable, `random_state` set everywhere). Variable names describe the data (`ames`, `transactions`), not `df` when there's more than one table in play.

## What doesn't carry over to student lessons

From ai-engineering-notes:

- **The Leader lens, in wrangling and ml.** Those paths leave out "Leading this" sections, the `lens:` front matter, and Leader pages: students there are learning to do the work. Leader content is a focus of the **ml-systems** and **ai-engineering** paths, where it carries over in the model pages' form: a `## Leading this` section of bold-lead-in bullets, placed before What to avoid.
- **Learning-in-public framing.** Leave out learning records, "maturity: draft", and the `date:` stamp on every page. The meta strip and git history cover them.
- **Live API requirements in core lessons.** The model pages ask readers for their own Anthropic API key. Core lessons can't require a paid key. Use recorded output, and make live calls optional.
- **Vendor model tables.** They go out of date in weeks. Lessons that need them link to the vendor page instead.
- **The "Brad drafts first" rule** belongs to ai-engineering-notes. In the wrangling and ml paths, I draft the AI content and you edit it, per the kickoff. It returns for the ai-engineering path.

From the 4080 and 7025 chapters:

- epigraphs
- "In our previous chapter"
- objective lists at the top of each lesson
- emoji
- em dashes
- numbered references ("Chapter 23", "Module 8"), replaced by links
- "midterm" vs "semester" project wording inside lessons (it goes on the course page)

## Labs

A **lab** is the hands-on session for a stage, shared by every course that teaches it (`paths/<path>/labs/<stage>.ipynb`). Every lab follows one structure, so students know where the guided part ends and the challenges start without reading the whole notebook. The rebuilt [Getting Started lab](paths/wrangling/labs/getting-started.ipynb) is the reference. `tests/test_notebook_text.py` checks the structure and the homework markers of every lab listed in its path's `standard_labs` set (`tests/path_stages.py`); a lab joins the list when it's reviewed.

A **project lab** ([ADR 0005](docs/adr/0005-homework-questions-live-in-shared-labs.md)) gives a course's lab session to project group work. It lives with its project (`courses/<project>/labs/<name>.ipynb`), not on a path, and follows this standard where it fits: the Regork proposal lab has every section, with Part A for forming the team and the proposal's sections as Part B's homework questions (each keeps its section heading, and its marker says what the team submits: "You'll submit: …"); an agenda lab with no guided part or challenges doesn't. `STANDARD_PROJECT_LABS` lists the project labs the test checks. Its answer key is `instructor/labs/<name>-answer-key.ipynb`.

### Structure

The level-2 headings, in this order. The test matches each by how its heading starts.

```
# Lab: <title>              with the Open in Colab badge, and one or two sentences on why it matters
## What this lab practices  objectives, and a table of the lessons it goes with, one per Part A section
## Setup                    save a copy in Drive, imports, data loading: everything Part A needs
## Part A: Guided practice  one ### section per core lesson of the week (A1., A2., ...)
## Q&A and transition       a few minutes and two or three prompts
## Part B: Challenges       easiest first: fill in the blanks, then a start, then from scratch
## Extension (optional)     only if the group finishes early; may be left out
## Wrap-up                  timed; what they practiced, the one or two errors they'll hit, what to reread
```

- **Part A sections are whole numbers.** No A2.5: an idea that needs its own section belongs to a lesson, and a lesson gets one section. Use `####` headings inside a section for its steps.
- **A lesson with no code to practice** (such as an introduction) gets no Part A section. "What this lab practices" says so in a line.
- **Troubleshooting is one short list in the wrap-up,** or nothing. Reflection prompts go.
- **Times** go on Part A, the Q&A, Part B and the wrap-up, and add up to the class session (75 minutes in both courses).

### Aligned to the readings

"Aligned to the readings" means the lessons the course page lists for that week:

- each Part A section practices one of them;
- anything no listed lesson covers is cut or moved to the Extension, with two exceptions: a Part B challenge that asks students to find it (see Part B challenges), and a homework question that needs it, which gets a short step in the closest Part A section, a link to the lesson that covers it, and a line in "What this lab practices" saying so;
- code uses the same APIs and terms as the lessons;
- no lab repeats a lecture notebook Try It, or a lesson's Practice exercise, word for word.

### Homework questions

A **homework question** is a Part B challenge whose answer some courses grade ([ADR 0005](docs/adr/0005-homework-questions-live-in-shared-labs.md)). Its heading is a normal challenge heading, followed by one marker line that says what its result will be asked about:

```markdown
### Challenge 1: Ticket revenue

> **📝 Homework question.** You'll be asked: what is the total revenue?
```

- **📝 is the one emoji in labs.** Lessons use none; the marker needs to be found at a glance.
- **Markers appear only in Part B.** Guided practice is never mistaken for graded work. The test fails a marker anywhere else.
- **No homework numbers, points or due dates.** The courses number homework differently, and grading stays in Canvas. Part B's intro says only that some courses grade the marked challenges.
- **Frozen.** A homework question's task, data, seed and answer don't change: changing one means changing a Canvas quiz in both courses. Wording fixes, clearer instructions, hints, starter code and bug fixes are fine. A change that would alter an answer or remove a homework question isn't made: the PR lists it for the instructor to decide.
- **Order isn't frozen.** Homework questions can be reordered to fit Part B's progression (below). The PR's Canvas follow-up gives their new numbers.
- **Old numbers can stay.** When a lab's homework questions already carry numbers that Canvas quizzes cite, such as Q0 to Q12, they can keep them as their headings (`### Q5: Spending by income level`) in place of Challenge numbers, and keep their order. Part B's intro then describes the progression by those numbers.

### Part B challenges

These rules hold for every challenge, homework question or not.

- **Part B gets harder as it goes.** Challenge 1 gives most of the code, with `____` blanks to fill in. Challenge 2 gives a few lines with blanks, and students write the lines that finish the task. From Challenge 3 on, students start from an empty cell. Part B's intro says so.
- **A challenge can ask students to find a tool** the lessons haven't covered. Its hints say where to look (how the tool works, or what to search for) but never show the code.
- **Each step says what it works on and what to do with the result.** Name the value a step starts from, and say whether to print the result or save it. When steps could chain, say whether they do: "check for `"King"` in the original `movie_title`", not "check if `"King"` is in the title" after a step that uppercases it.
- **Other challenges are free.** Cut, simplify or merge them so Part B fits the session alongside the homework questions.
- **Starter cells must run, or say they won't.** A starter cell with `____` blanks gets the `raises-exception` cell tag, so `make test-notebooks` runs the lab as it ships.

### Answer keys

Each lab has one answer-key notebook, `instructor/labs/<stage>-answer-key.ipynb`. It's the lab with every homework question's cell filled in and run, ending in a table of the recorded answers and the questions' old homework numbers. The `instructor/` folder is gitignored: answer keys are never committed, because the repo is public. Work on a lab therefore runs in the main checkout, not a cloud agent or a fresh worktree.

## Decisions

Recorded 2026-11-28 from the review page. All four recommendations were accepted.

1. **Objectives list.** Dropped from lessons. Objectives live on the course page's week row.
2. **Exercises.** Keep both: the skill exercise ("Knowledge check", "Try it yourself") first, then the AI challenge.
3. **What to avoid for beginners.** Used from wrangling stage 1, kept to three concrete bullets in the early stages.
4. **"My take".** Kept, at most once per lesson.

**Code in lessons is shared through Colab.** Every lesson's companion notebook opens in Colab, which is how students run code in the courses. Anaconda and VS Code setup guides live in Resources for students who want a local setup.

Recorded 2026-11-29 from the review of the Python Basics sample rewrite:

5. **Topic sections replace Concept and Hands-on.** Each idea is explained once, next to its code.
6. **Fewer headings and callouts, never nested.** Exercises are a list, and the notebook is a banner.
7. **Every lesson has a Check yourself quiz,** in the format of the teach skill.
8. **Visuals instead of tables, illustrations for key ideas, and widgets** where an idea is easier to see than to describe.
9. **AI in practice uses recorded responses** labeled with the model and date, and tells readers how to follow along in Colab or with their own assistant.
10. **Companion notebooks are built from the lesson,** with Try it notes, Your turn tasks, and answers hidden by default.

Recorded 2026-11-30 from the review of wrangling stage 3:

11. **Beginner lessons teach a few core ideas,** and trim the rest to a sentence or a "to learn more" video. Deeper Dive on DataFrames was rebuilt around four.
12. **Readers check AI answers against the data itself:** they're sent to open the file in a spreadsheet, and the check quotes the data's documentation when meaning is the question.
13. **Widgets show the data, mark what the code touches, then the code and its output.**

Recorded 2026-12-01 from the review of wrangling stage 4:

14. **Lessons open with an Objective callout,** saying what the reader can do by the end, in tasks rather than functions, replacing the In short summary. Every wrangling lesson uses it.
15. **Every topic section gets an illustration and a widget** unless it would only add clutter. Stage 4 has one in each section, with the exceptions explained in the review.
16. **Putting it together answers a business question,** opening with who asks and why, and ending with the answer in their terms and a caveat.

Recorded 2026-12-01 from the voice review:

17. **Lessons are written in the author's voice** (see [Voice](#voice)): plain words with every term explained, field sayings translated, humor aimed at the situation, and never "easy" or "simple".
18. **"I" is for the author's real experience,** anywhere it helps. Opinions stay in "My take". Drafts never invent experience; they leave a placeholder.
19. **Voice doesn't make lessons longer.** A voice pass may add at most 5%, checked with `make word-count`, and a draft is checked for the [tells of machine-written text](#sounding-like-a-person). *Revised by 20.*

Recorded 2026-12-04 from the review of ML stage 1:

20. **Shortening must not cut the reasoning.** Trimmed lessons had picked up verdict lines in place of explanations ("The catch is in the label column"). A voice pass may now add up to 10% when the words go to reasoning, and the [tells that come from cutting](#sounding-like-a-person) are checked after every trim.
21. **Videos are embedded,** with the `{{< video >}}` shortcode, not linked. The ML stage 1 lessons had linked theirs.

Recorded 2026-12-04 from the review of the two Explainer pilots (#87):

22. **Explainers draw the idea itself** (see [Explainers](#explainers)). Each sits after the illustration it builds on and never replaces it, shows one line of real Python and its output, makes no random numbers in the browser, and meets the accessibility baseline. The pilots changed three things from the plan: the code strip names the table the canvas really draws and wraps a bare number in `print(round(..., n))`, and a chart-matching palette uses the colours one step in from its ends.
