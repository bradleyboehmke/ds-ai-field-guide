# Data Science & AI Field Guide

[![Publish site](https://github.com/bradleyboehmke/ds-ai-field-guide/actions/workflows/publish.yml/badge.svg)](https://github.com/bradleyboehmke/ds-ai-field-guide/actions/workflows/publish.yml)
[![Test notebooks](https://github.com/bradleyboehmke/ds-ai-field-guide/actions/workflows/notebooks.yml/badge.svg)](https://github.com/bradleyboehmke/ds-ai-field-guide/actions/workflows/notebooks.yml)
![Status: in progress](https://img.shields.io/badge/status-in%20progress-orange)

**Read it at <https://bradleyboehmke.github.io/ds-ai-field-guide/>.**

The Data Science & AI Field Guide is where Brad Boehmke keeps his learning material on data science and AI. It serves two purposes:

- **Course material.** It holds the material for the courses Brad teaches at the University of Cincinnati, BANA 7025, BANA 4080, and BANA 7075, and replaces their separate course books.
- **Broader learning.** It also holds material on topics Brad is exploring beyond the classroom, such as AI engineering, whether or not a UC course teaches them.

## How it's organized

Content lives in **paths**. A path is an ordered sequence of **stages** on one subject, and each stage holds a few **lessons**. **Course pages** hold no content of their own: each one lists, week by week, which lessons to read, plus that course's slides, labs and projects. A lesson two courses share exists once, so both always see the same version.

```mermaid
flowchart LR
  subgraph Paths
    W[Data Wrangling<br/>with Python]
    M[Machine Learning<br/>with Python]
    S[Designing<br/>ML Systems]
    A[AI Engineering]
  end
  C1([BANA 7025]) --> W
  C2([BANA 4080]) --> W
  C2 --> M
  C3([BANA 7075]) --> S
```

| Path | What you learn |
|---|---|
| [Data Wrangling with Python](https://bradleyboehmke.github.io/ds-ai-field-guide/paths/wrangling/) | Load, clean and reshape real business data in pandas |
| [Machine Learning with Python](https://bradleyboehmke.github.io/ds-ai-field-guide/paths/ml/) | Build and honestly evaluate supervised models |
| [Designing ML Systems](https://bradleyboehmke.github.io/ds-ai-field-guide/paths/ml-systems/) | Take a model from notebook to production |
| [AI Engineering](https://bradleyboehmke.github.io/ds-ai-field-guide/paths/ai-engineering/) | Build, evaluate and run applications on large language models |

Grades, policies and deadlines stay in Canvas.

## What a lesson looks like

Every lesson teaches the skill first, then shows how an AI assistant can speed it up, then asks you to check the AI's work. [Python Basics](https://bradleyboehmke.github.io/ds-ai-field-guide/paths/wrangling/python-basics.html) is the reference lesson.

- **Open in Colab.** A banner at the top opens the lesson's companion notebook in Google Colab. Nothing to install.
- **Objective.** What you'll be able to do by the end of the lesson, including the mistake it teaches you to avoid.
- **One section per idea.** Each idea is explained once, next to its illustration, its code and its real output.
- **Interactive widgets.** Most sections have one: a small explorer that shows the data, marks what the code touches, and shows the Python and its output as you change the inputs.
- **Putting it together.** A realistic business question, answered with the lesson's skills, ending in the answer and a caveat.
- **AI in practice.** One worked example with a recorded AI response, checked a second way and fixed where it went wrong.
- **Check yourself.** A short quiz answered from memory, with instant feedback.
- **Practice.** Skill exercises, then an AI challenge with a checklist for testing what the assistant gives you.

**Companion notebooks are built from the lesson.** `scripts/build_notebook.py` turns a lesson into its Colab notebook: each section's code with its intro sentence, "Try it" notes, "Your turn" tasks, and answers hidden under **Show answer**.

## Working on the site

You need [Quarto](https://quarto.org/docs/get-started/) and [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/bradleyboehmke/ds-ai-field-guide.git
cd ds-ai-field-guide
quarto preview
```

**Each path has its own Python environment** (`paths/<path>/pyproject.toml`, managed with uv). Lesson code runs once, locally, and Quarto stores the results in `_freeze/`, which is committed.

```bash
make wrangling        # run a path's lesson code and update _freeze/ (or: make ml)
make site             # render the whole site from the stored results
make notebook LESSON=paths/wrangling/python-basics.qmd   # rebuild a companion notebook
make test-notebooks   # run every companion notebook, lecture notebook and lab top to bottom
make test-widgets     # test the widgets' logic (Node's built-in test runner)
make test-slides      # check every rendered deck and the course pages' week links
```

**Rendering a single lesson** while `quarto preview` is running: add `--execute-daemon-restart`, so the lesson runs in a fresh Python session. Otherwise it reuses the preview's session, and the stored output picks up its numbering (a traceback shows `In[172]` instead of `In[4]`). Delete any file a lesson writes, like `movie_snacks.py`, before rendering, or the stored output says "Overwriting" instead of "Writing".

```bash
uv run --project paths/wrangling quarto render paths/wrangling/<lesson>.qmd --execute-daemon-restart
```

**GitHub Actions workflows keep it running.** Four checks run on every PR, and a PR can't merge until they pass:

- **Site checks** ([`checks.yml`](.github/workflows/checks.yml)) renders the site from `_freeze/`, then runs the deck, course-page and widget tests and the word-count check.
- **Check frozen results** ([`freeze.yml`](.github/workflows/freeze.yml)) fails when a lesson changed but its `_freeze/` results didn't. Render an edited lesson locally and commit its `_freeze/` changes.
- **Test notebooks** ([`notebooks.yml`](.github/workflows/notebooks.yml)) runs every companion notebook, lecture notebook and lab when a PR changes one of them, an environment or a data file. It also runs each Monday, to catch what breaks with no change here, like a moved data link or a package that stopped installing.
- **Changelog** ([`changelog.yml`](.github/workflows/changelog.yml)) checks that the PR adds a change note.

Two more run around them. **Review tier** ([`tier.yml`](.github/workflows/tier.yml)) labels each PR `tier:low`, `tier:mid` or `tier:high`: low merges once the checks pass, mid after an AI review, and high after the owner reads it ([ADR 0012](docs/adr/0012-review-tiers.md)). **Publish site** ([`publish.yml`](.github/workflows/publish.yml)) renders the site from `_freeze/` and deploys it to GitHub Pages on every push to `main`.

**To add a lesson,** copy [`_templates/lesson.qmd`](_templates/lesson.qmd) into its path folder, add it to that path's sidebar in `_quarto.yml`, and follow [`STYLE_GUIDE.md`](STYLE_GUIDE.md).

## Repository layout

```
index.qmd               landing page
paths/<path>/           a path: index.qmd, _metadata.yml (stages), one .qmd per lesson
  notebooks/            companion notebooks, built from the lessons
  slides/               one reveal.js deck per stage, named by stage slug
  lectures/             lecture notebooks that go with the decks (Colab)
  labs/                 labs (Colab)
  widgets/              interactive widgets (JavaScript and CSS)
  images/               lesson illustrations (SVG)
courses/<course>/       a course page: `weeks:` front matter links into the paths
slides/                 CSS and images shared by every deck
resources/              cheat sheets, setup guides, datasets
about/                  About page
data/                   datasets shared by every path
filters/                Lua filters: lesson header, Colab banner, callouts, quizzes, tiles
scripts/                build_notebook.py, and the changelog, tier, word-count and frozen-results checks
tests/widgets/          widget logic tests, checked against real Python (make test-widgets)
tests/                  deck and course-page checks on the rendered site (make test-slides)
notes/<path>/<lesson>/  recorded AI prompts and responses for AI in practice (not published)
styles/                 site CSS
_templates/             starting point for new lessons (not rendered)
_freeze/                stored code results (committed)
.github/workflows/      site-check, frozen-results, notebook-test, changelog, review-tier and publish workflows
.github/review-tiers.toml  the path rules for review tiers
docs/                   ADRs (docs/adr/), agent job docs (docs/agents/), research notes
changelog.d/            change notes, one per change; filed by week once summarized
```

## Documentation

- **Writing:** [`STYLE_GUIDE.md`](STYLE_GUIDE.md) for lessons, [`SLIDE_STYLE_GUIDE.md`](SLIDE_STYLE_GUIDE.md) for slides
- **Vocabulary:** [`GLOSSARY.md`](GLOSSARY.md)
- **Decisions:** [`CHANGELOG.md`](CHANGELOG.md) (weekly summaries) and the change notes in [`changelog.d/`](changelog.d/), [`docs/adr/`](docs/adr/) and [`MIGRATION_PLAN.md`](MIGRATION_PLAN.md)
- **Agent workflow:** [`docs/agents/`](docs/agents/)

## Contributing

This is a personal teaching project. Corrections and suggestions are welcome as [issues](https://github.com/bradleyboehmke/ds-ai-field-guide/issues).

## License

[MIT](LICENSE).
