# Writing style guide

How lessons in the Field Guide are written. This guide is drawn from the seven published dictionary entries in ai-engineering-notes, which are its model. It also lists where the 4080 and 7025 chapters differ, because those differences are what Phase 2b rewrites change. Slides have their own guide: [SLIDE_STYLE_GUIDE.md](SLIDE_STYLE_GUIDE.md).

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

Every core lesson uses this order. The template is [`_templates/lesson.qmd`](_templates/lesson.qmd), which Phase 2b updates to match.

```
front matter (title, description, tier, stage, order, prerequisites, courses, notebook)

[In short callout]            the lesson in 3–5 sentences
[Follow along in Colab]       one line plus the link

## Concept                    the idea, taught without AI
## Hands-on                   code and output, step by step, with AI callouts and challenges in the flow
## AI in practice             one worked example with an AI assistant, end to end
## What to avoid              common wrong beliefs, each corrected
## Going deeper               extension lessons and related lessons, one line each
## Sources                    only when the lesson cites facts that can change
```

This is the kickoff template plus two sections from the model pages: **What to avoid** and **Sources**. The kickoff's prerequisites box is handled by the meta strip under the title, so it doesn't need a section.

### The opening

The model pages open with a definition callout that holds the whole idea, so a reader who stops there still leaves with it. The definition ends on the caveat that matters most:

> The context window is the cap on how many tokens a single request can use in total: everything the model is given (instructions, conversation, tools, files, images) plus everything it writes back, reasoning included. The limit is fixed per model, and input and output share it. A bigger window raises the cap but doesn't make a fuller request a better one.

For lessons this becomes an **In short** callout (`::: {.callout-tip title="In short"}`), using the same rules:

- **What it is and why it matters:** state the idea, then why you'd use it.
- **End on a limit:** the last sentence is the caveat that matters most.
- **No new terms:** don't use a term the lesson hasn't defined yet, unless it's linked to its prerequisite lesson.

**What it replaces:** the opening quotation ("*During the course of doing data analysis…*" — Wes McKinney), the "In our previous chapter" recap (the meta strip links prerequisites), and the "By the end of this chapter, you will be able to" list. Learning objectives move to the course page's week `objectives:`, where students already see them. See open question 1.

### Concept

Teach the idea before any AI. Break it into `###` subsections, and phrase a heading as a question when the section answers one:

- "What counts toward the window?"
- "How big is it?"
- "Bigger isn't the goal" (a claim, when the section argues one)
- "Simple example: one piece of text, one token" → "Complex example: one word, several tokens" (easy case first, then the case that breaks it)

Each subsection follows the same pattern:

- **Open:** start with a sentence that frames it ("Let's start with a question: when you hit send, what actually lands in the window? More than your message.").
- **Body:** then the explanation.
- **Close:** end with what it means for the reader ("This is the trick that lets a fixed vocabulary represent words it has never seen before, including jargon, names and even typos.").

### Hands-on

Code comes after the idea it demonstrates, never before. For each block:

1. **One sentence before:** what the code does and why ("Counting tokens takes only a few lines of Python: load a tokenizer, encode the text, and take the length of the result.").
2. **The code and its real output.** Lessons execute, so output is always real. The model pages label recorded output explicitly ("recorded output, not reconstructed"). Do the same whenever output is pasted rather than run, such as AI responses.
3. **What to notice.** Point at the specific line or number that matters ("Notice anything? In the second run, `max_tokens` was 1,024 and the reply was 425. The setting is a ceiling, not a target length.").

**Keep each block short enough to explain in a sentence or two.** The 4080 chapters already do this well. Keep it in the rewrite.

**AI callouts and challenges** go in this section, next to the step they apply to. The kickoff spells out their contents. Style rules:

- **Keep them short.** An AI callout is 2–5 bullets or one short paragraph. Name what to ask for, the context to give, and the specific way it goes wrong *for this topic*. Skip generic advice ("always check AI output").
- **The verification checklist is runnable.** Each checklist item should be an assertion, a row count, or a comparison against a known answer. "Make sure it looks right" doesn't count.
- **Use the same name every time:** "your AI assistant". Name a tool only when the step depends on it.

### AI in practice

One worked example per lesson. It follows the shape of the model pages' **Usage example**:

1. **The task:** what you asked for, with the prompt shown.
2. **What came back:** recorded and labeled as recorded.
3. **The check:** how you checked it, with the code.
4. **The fix:** what was wrong and what you changed.

It uses the course datasets (Ames, Complete Journey, and so on). Add a data-privacy line where it applies naturally ("this is public data; don't paste customer data into a public tool").

### What to avoid

Taken directly from the model pages. Each bullet is a wrong belief in quotes and italics, followed by the correction in one or two sentences:

> - *"`max_tokens` is how long the reply will be."* It's a cap. The run above asked for up to 1,024 and got 425.
> - *"Cached tokens don't count toward the window."* They still occupy it. Caching affects cost, not capacity.

**Aim for 3–6 bullets.** Where possible, point the correction back at something the lesson showed ("The run above…"). For students, this section absorbs the scattered "Common mistake" tips in today's chapters.

### Going deeper

Use the model pages' **Related terms** format, one bullet each:

- bold link
- one sentence on how it relates

Extension lessons come first, then related lessons on other paths. Items that aren't pages yet are allowed, as bold text without a link, which the model pages also do.

### Sources

Only when the lesson cites facts that change, such as library behavior that differs by version, documentation, or published results. Each source says what it was used for, and if it can change, when it was read:

> [Claude Platform Docs, "Models overview"](https://platform.claude.com/docs/en/models/overview): window sizes and max output, read 2026-11-18.

Most wrangling lessons won't need this section. Some ML lessons will.

## Voice

- **Write to the reader as "you".** Use "Let's" to start a walkthrough. Avoid "we" for the author ("we encourage you to follow along" becomes "Follow along in the notebook").
- **Short sentences, about 15 words on average.** Mix in a short one for emphasis ("It's the part of the budget you didn't have to spend.").
- **Use contractions** (it's, doesn't, you'll). The model pages use about 20 per 1,000 words.
- **No em dashes.** Use a colon, a period, parentheses, or a comma. The model pages have none.
- **No emoji** in headings, callout titles, or prose.
- **Bold the lead-in phrase of a bullet**, then explain it in plain sentences:

  > - **Count before you send.** The token counting API gives you an estimate of the input.

  Don't bold words in the middle of a sentence for emphasis.
- **Define a term the first time it's used**, in the same sentence, or link it to the lesson that defines it.
- **Plain claims, then the hedge that's actually true.** "The docs don't give a fill level where quality starts to slip, so the only honest answer is to test your own task at different sizes." Don't hedge everything.
- **Opinions go in a "My take" callout**, in first person, at most once per lesson:

  > A bigger window changes what *fits*, not what's *worth including*.

- **When the explanation simplifies, say so** in a "Simplified" callout, and say what's left out.

**For students, not practitioners.** The model pages assume an experienced engineer, and the wrangling path assumes no Python at all. Keep the voice and structure, but take smaller steps:

- one new idea per subsection
- every code block run and shown
- no step that skips "how would I know that"

## Length and splitting

- **Target 2,000–3,500 words.** This keeps a lesson at roughly one sitting.
- **Above about 4,500 words, consider splitting** into a core lesson and an extension lesson. Candidates in 4080: `25-decision-trees` (5,900 words), `31-clustering` (2,215 lines), `26-random-forests`, `30-feature-engineering`.
- **Splits happen in Phase 2b, not during migration,** and each split is flagged in its commit because it changes what students read.

## Callouts

| Callout | Use for | Title |
|---|---|---|
| `callout-tip` | The **In short** opener | "In short" |
| `callout-note` | Follow along in Colab; "Simplified"; side notes that would break the flow | Sentence case, no emoji |
| `callout-ai` | How to use AI for this step | Short and specific ("Using AI to rename columns") |
| `callout-ai-challenge` | Do it with AI, then verify | "AI challenge: …" |
| `callout-note` + `collapse="true"` | "What to watch for" inside a challenge; long optional detail | As appropriate |
| `callout-warning` | Something that will silently give a wrong answer | Rare |
| "My take" (`callout-note`) | One opinion | "My take" |

**At most one callout in a row.** Two callouts back to back usually means one of them belongs in the text.

## Figures, tables, and code

- **Figures:** diagrams are SVG where possible. Each figure has `fig-alt` that states what the figure shows, not "diagram of X". From the model pages: "cat becomes one token with ID 8837, and ! becomes one token with ID 0."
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

## Decisions

Recorded 2026-11-28 from the review page. All four recommendations were accepted.

1. **Objectives list.** Dropped from lessons. Objectives live on the course page's week row.
2. **Exercises.** Keep both: the skill exercise ("Knowledge check", "Try it yourself") first, then the AI challenge.
3. **What to avoid for beginners.** Used from wrangling stage 1, kept to three concrete bullets in the early stages.
4. **"My take".** Kept, at most once per lesson.

**Code in lessons is shared through Colab.** Every lesson's companion notebook opens in Colab, which is how students run code in the courses. Anaconda and VS Code setup guides live in Resources for students who want a local setup.
