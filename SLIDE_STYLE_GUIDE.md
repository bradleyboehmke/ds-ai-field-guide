# Slide style guide

How the Tuesday lecture decks are built, drawn from the latest BANA 4080 decks, weeks 11–14 (`uc-bana-4080/slides/week-11.qmd` … `week-14.qmd`, reworked November 2026). Weeks 11–13 are the model for a normal teaching week. Week 14 is a wrap-up and project launch, so it's noted separately. Writing rules for lesson pages are in [STYLE_GUIDE.md](STYLE_GUIDE.md).

4080's `planning/templates/tuesday_template_usage_guide.md` describes an older version of the same approach: think-pair-share, gentle introduction, a lab preview. Where the two differ, the week 11–14 decks win, since they're the latest practice.

## Where decks live

- **One deck per stage**, at `paths/<path>/slides/<stage-slug>.qmd`. It's paired with a lecture notebook (today's "Tuesday Your Turn") at `paths/<path>/lectures/<stage-slug>.ipynb`.
- **Course-specific decks**, such as a course intro or wrap-up, go in `courses/<course>/slides/`.
- **Shared assets** live in `slides/` at the repo root:
  - `styles.css`
  - `images/`, for pictures used inside slides. The old per-week title photos stayed behind (decision 3).
- **Extensions** (appearance, highlight-text, timer) live in `_extensions/` at the repo root. Quarto only looks for extensions in a deck's own folder and the folders above it, so the root is the one place every deck finds them.

The reasoning is in [MIGRATION_PLAN.md § Slides](MIGRATION_PLAN.md#slides).

## Deck setup

Each `slides/` folder has a `_metadata.yml` that every deck in it picks up. It turns on revealjs with `self-contained: false`, `slide-number`, `preview-links`, the appearance plugin, the highlight-text and timer filters, `slides/styles.css` and neutral mermaid. The file is the same in every folder, because `paths/<path>/slides/` and `courses/<course>/slides/` are both three levels down. Copy `paths/wrangling/slides/_metadata.yml` when you start a new `slides/` folder.

A deck's front matter then needs only its own text:

```yaml
---
title: "Data Wrangling with Python"
subtitle: "Stage 1: Getting started"
format: revealjs
footer: "Data Wrangling with Python · Stage 1"
---
```

Add `execute: echo: true` if the deck runs code. `paths/wrangling/slides/getting-started.qmd` is a full example, and `make test-slides` checks every deck after a site render.

**Timers.** Write a timer as a div. The timer filter writes the start-up script and loads `timer.js` once for the whole deck:

```markdown
::: {.timer #tps1 seconds=180 starton=slide}
:::
```

Each timer needs its own id. `starton` is `slide` (start when the slide shows) or `interaction` (start on a click). Decks never hand-write timer script tags. Don't paste `<script src="_extensions/produnis/timer/timer.js">` or an `initializeTimer(...)` script into a slide, as the 4080 decks did: the path breaks once the deck moves, and the filter already does both.

## How a deck maps onto its reading

- **One deck covers one stage:** all of its lessons, usually 2–3 (week 11 covers chapters 25–27).
- **The deck comes first.** It's students' first look at the ideas, before they read. The opening notes for week 11 say: "This is a gentle introduction before students read chapters 25-27."
- **The deck doesn't re-teach the reading.** It covers the core idea of each lesson, then a **More in Your Readings** slide lists what the lessons add, as cards. In week 13, those cards are hierarchical clustering, DBSCAN, when K-Means struggles, and how PCA works.
- **Section dividers follow the lessons in order**, one section per lesson, plus a recap section at the start and a "Looking Forward" section at the end:

  > Week 11 Recap · All Models Are Wrong, But Some Are Useful · Decision Trees · Random Forests · Feature Importance · Looking Forward

- **Its terms match the lesson's,** so a student can search the lesson for anything on a slide.

## Structure of a deck

The same sequence every week (weeks 11–13):

| # | Slide | What's on it |
|---|---|---|
| 1 | Title | Course title; subtitle "Week N: Topic"; full-bleed background image chosen for the topic |
| 2 | **Welcome to Week N** | Today's plan as 4–6 bullets, one per section. The speaker notes hold the timing plan for the whole deck (see below). |
| 3 | **Follow Along in the Notebook** | A `callout-tip` with the Colab badge for the lecture notebook |
| 4 | Section: **Week N−1 Recap** | Dark divider |
| 5 | **Last Week in 60 Seconds** | A 2×2 `card-grid`, one card per idea from last week, then a fragment with a `callout-tip` bridging to today |
| 6 | Sections, one per lesson | A dark divider, then 5–12 content slides: the idea, a demo, a think-pair-share |
| | Section: **Looking Forward** | |
| | **Key Takeaways** | 3–5 bullets |
| | **More in Your Readings** | A `card-grid` of what the lessons cover beyond the deck |
| | **Thursday's Lab** | A `callout-tip` "This Week's Lab Preview" (3–4 bullets), then a `callout-important` for homework |
| | **Any Final Questions?** | 2–3 prompts, one per section |

## Density

Measured on weeks 11–13. The counts are approximate, because callout headings inside slides are counted as slides.

| | Week 11 | Week 12 | Week 13 |
|---|---:|---:|---:|
| Content slides | about 55 | about 40 | about 40 |
| Section dividers | 6 | 6 | 5 |
| Median words on a slide (excluding code and notes) | 36 | 28 | 29 |
| 90th percentile words | 86 | 77 | 74 |
| Slides with speaker notes | 58% | 69% | 68% |

**Rules that follow:**

- **About 30 words on a typical slide, and no more than about 80.** When a slide needs more, split it or move the detail into the notes.
- **Most slides use `{.smaller}`**: about 100 of them across the four decks. Treat it as the default for content slides.
- **One idea per slide.** The title says what it is ("Scale Before You Cluster", "Unscaled, PC1 is just 'proline'"). A title can state the takeaway rather than the topic.
- **Reveal content in steps** with `. . .` pauses (fragments), usually two or three per slide. The last step is often a callout that lands the point.

## Code on slides

- **Visible code is short.** Shown chunks (`#| echo: true`) are typically 5–12 lines, the core API call and nothing else:

  ```python
  kmeans = KMeans(n_clusters=3, n_init=10, random_state=42)
  cluster_labels = kmeans.fit_predict(customers_scaled)
  ```

- **A callout after the code names the settings worth knowing** (`n_init`, `random_state`) in a bullet each.
- **Use `{.scrollable}`** on the rare slide whose output is long.
- **Charts are generated by hidden code** (`#| echo: false`, `#| fig-align: center`). Most code in these decks is hidden and builds interactive Plotly figures with sliders: an optimism gap that grows as you try more settings, K-Means step by step, PCA in 3D. Roughly 40 hidden chunks vs 30 shown across weeks 11–14.
- **Shared setup goes in a hidden `#| include: false` chunk** right after the first slide: imports, a color pair (`ORANGE, BLUE = '#e58139', '#399de5'`, the same across weeks), and helper functions.
- **Decks execute** (`execute: echo: true` in the front matter), so every number on a slide is real.

## Interaction and pacing

- **Think-pair-share, 2–3 per deck.** Two columns:
  - **Left (70%):** the prompt and 3–5 lettered scenarios.
  - **Right (30%):** a timer, usually 3 minutes (`::: {.timer #tps1 seconds=180 starton=slide}`, see [Deck setup](#deck-setup)).

  The notes hold the answers and a debrief question.
- **Live demos** happen in the lecture notebook, not on the slide. The notes say "Live in the notebook if the room is following along."
- **Every content slide's notes start with `**Timing: ~N minutes.**`**, then what to say, then a `**Transition:**` line quoted as speech:

  > **Transition:** "We asked for 3 clusters because we drew the data and could see three groups. With 14 features, you can't draw it. So how do you choose K?"

- **The first slide's notes hold the timing plan:** a table of sections with minutes and a total. It names the first slide to cut if the class runs behind. Week 12: "Check the clock when you reach 'How Lucky Was Your Split?'… if you're behind, skip it." Plans run about 90 minutes for a 75-minute class, with named cuts.

## Visual conventions

**Section dividers** are level-1 headings on a dark background: `# Title {background="#43464B"}`. Content slides are level 2.

**Card layouts** (`styles.css`, introduced in week 8):

- **`card-grid .cols-2` / `.cols-3` / `.cols-4`:** a grid of cards.
- **`card` with a `[label]{.card-title}`:** a short title, starting with an emoji, plus 1–2 lines. These are the one place emoji are used, as icons for the card.
- **`flow`:** cards joined by `arrow` elements for a left-to-right process.
- **`lane-label` and `scored-on` badges:** used for "wrong way vs right way" comparisons (week 12).
- **`big-statement`, `scenario`, `answer`, `legend`:** for single claims, scenarios, and voting slides.

**Callouts:**

| Callout | Use |
|---|---|
| `callout-tip` | Bridges, the notebook link, the lab preview |
| `callout-warning` | "The consequence: …", the cost of getting it wrong |
| `callout-important` | Homework |
| `callout-note` | Settings worth knowing, side detail |

**Colors:**

| Use | Color |
|---|---|
| Headings and dark UI | `#2c3e50` |
| Highlights | orange `#e58139`, blue `#399de5` |
| "Wrong" | red `#b03a2e` |
| Neutral | gray `#95a5a6` |
| Section dividers | `#43464B` |

**Title slide:** a full-bleed background image per topic (`data-background-image`, `cover`), with near-white title text when an image is present. In the Field Guide, the title slide is plain by default (decision 3).

**Front matter settings:** `slide-number: true`, `preview-links: auto`, the `appearance` plugin, the `highlight-text` and `timer` filters, `mermaid: theme: neutral`. In the Field Guide these come from the folder's `_metadata.yml` (see [Deck setup](#deck-setup)).

## Changes for the Field Guide

- **Footer.** Shared decks can't say "BANA 4080 | Week 12". They say the path and stage ("Machine Learning with Python · Stage 5"). Course-specific decks keep the course and week.
- **Title.** The course title becomes the path title. The subtitle names the stage, not the week.
- **"Week N−1 Recap" becomes "Last Time".** The 60-second recap covers the previous stage, which is the previous week in both courses.
- **"Thursday's Lab" stays**, linking to the stage's lab. 7025 and 4080 both run Thursday labs in weeks 2–5; 7025's project checkpoints are an open question in the migration plan.
- **Homework goes in course notes, not the slide.** Homework differs by course, so the shared deck says "See your course page for this week's homework".
- **`self-contained: false`.** Inside one website, decks share the reveal.js library instead of each carrying a copy (the 4080 site is about 150 MB, mostly decks).
- **Timers are divs.** The `<script src=…>` tags pasted into each 4080 timer slide are gone. Use the `.timer` div from [Deck setup](#deck-setup), and the extension loads `timer.js` once.
- **Week 14** (wrap-up, reflection, final project launch) has a median of 110 words per slide and long code blocks. It's a course-specific deck and doesn't follow the density rules above.

## Checklist for a new deck

- [ ] One deck for the stage. Each lesson in the stage has its own section, in lesson order.
- [ ] Welcome slide with today's plan. Its notes hold a timing plan with a named first cut.
- [ ] Notebook slide links the stage's lecture notebook in Colab.
- [ ] "Last Time" recap in a 2×2 card grid, plus a bridge.
- [ ] About 30 words per content slide, no more than about 80. `{.smaller}` by default.
- [ ] Visible code is 5–12 lines, followed by a callout naming the settings worth knowing.
- [ ] 2–3 think-pair-share slides with timers, answers in the notes.
- [ ] Every content slide's notes open with **Timing** and end with a **Transition**.
- [ ] Key Takeaways, More in Your Readings, the lab preview, and Final Questions close the deck.
- [ ] Terms match the lessons. No numbered chapter references ("Chapters 31-32" becomes the lesson names).
- [ ] AI appears the way it does in the lessons: one AI slide per section at most, showing the prompt, the output, and the check, matching the lesson's AI challenge. The 4080 decks have no AI slides yet, so this rule is new (decision 1).

## Decisions

Recorded 2026-11-28 from the review page.

1. **AI on slides.** Accepted: at most one AI slide per section, showing the prompt, the output and the check, mirroring the lesson's AI challenge.
2. **Emoji in card titles.** Accepted: kept on slides, where they work as icons.
3. **Title slide images.** Changed: a plain title slide is the default. A stage may have one background photo if it earns its place, after its license is checked. The old per-week photos don't carry over by default.
