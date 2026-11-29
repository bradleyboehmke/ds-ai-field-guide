# Data Science & AI Field Guide

A single Quarto website for Brad Boehmke's data science and AI learning material, organized into learning paths. It holds his University of Cincinnati course materials and topics he explores beyond them, such as AI engineering.

![Status: Prototype](https://img.shields.io/badge/status-prototype-orange)

## Description

Three UC courses (BANA 7025: Data Wrangling, BANA 4080: Data Mining, and BANA 7075: ML Design in Business) are currently published as separate Quarto books, and much of their content is duplicated between them. This site keeps each piece of content in one place, organized into **paths** (`wrangling`, `ml`, `ml-systems`, `ai-engineering`). **Course pages** stay thin: each one is a week-by-week list of links into the paths, plus that course's projects, labs, and slides. Grades, policies, and deadlines stay in Canvas.

The site is published to GitHub Pages at <https://bradleyboehmke.github.io/ds-ai-field-guide/> (published by GitHub Actions on every push to `main`).

## Installation

Requires [Quarto](https://quarto.org/docs/get-started/) and [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/bradleyboehmke/ds-ai-field-guide.git
cd ds-ai-field-guide
quarto preview
```

Lesson code runs in each path's own environment. To re-run it after editing a lesson:

```bash
make wrangling   # or: make ml (runs that path's code, updates _freeze/)
make site        # renders the whole site from the stored results
make test-notebooks   # runs every companion notebook top to bottom
```

Pushing to `main` publishes the site (`.github/workflows/publish.yml`). That build doesn't run code: it renders from `_freeze/`, so render an edited lesson locally first and commit its `_freeze/` changes. A second workflow (`.github/workflows/notebooks.yml`) runs every companion notebook each Monday and whenever a notebook or environment changes.

Each path has its own Python environment, `paths/<path>/pyproject.toml`, managed with uv (`cd paths/wrangling && uv sync`). The wrangling and ml environments are pinned to BANA 4080's working versions.

## Repository layout

```
index.qmd            landing page (reveal cards)
paths/<path>/        a path: index.qmd, _metadata.yml (stages), one .qmd per lesson
courses/<course>/    a course page: `weeks:` front matter links into the paths
resources/           cheat sheets, setup guides, datasets, AI guidance
about/               About page
data/                datasets shared by every path (lessons read data/<file>)
instructor/          quizzes and discussion prompts: local only, gitignored, never published
filters/             Lua filters: lesson header, AI callouts, generated views
styles/              site CSS
_templates/          starting point for new lessons (not rendered)
```

To add a lesson, copy [`_templates/lesson.qmd`](_templates/lesson.qmd) into its path folder and add it to that path's sidebar in `_quarto.yml`.

## Documentation

- Vocabulary: [`GLOSSARY.md`](GLOSSARY.md)
- Migration plan and style guides: [`MIGRATION_PLAN.md`](MIGRATION_PLAN.md), [`STYLE_GUIDE.md`](STYLE_GUIDE.md), [`SLIDE_STYLE_GUIDE.md`](SLIDE_STYLE_GUIDE.md)
- Structural decisions: [`CHANGELOG.md`](CHANGELOG.md) and [`docs/adr/`](docs/adr/)
- Agent workflow configuration: [`docs/agents/`](docs/agents/)

## Contributing

This is a personal teaching project. Suggestions and corrections are welcome through issues.

## License

[MIT](LICENSE).

## Bugs & Enhancements

Report issues via [GitHub Issues](https://github.com/bradleyboehmke/ds-ai-field-guide/issues).
