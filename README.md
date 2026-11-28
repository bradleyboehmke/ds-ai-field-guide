# Data Science & AI Field Guide

A single Quarto website that brings together Brad Boehmke's University of Cincinnati data science and AI course materials into learning paths.

![Status: Prototype](https://img.shields.io/badge/status-prototype-orange)

## Description

Three UC courses (BANA 7025: Data Wrangling, BANA 4080: Data Mining, and BANA 7075: ML Design in Business) are currently published as separate Quarto books, and much of their content is duplicated between them. This site keeps each piece of content in one place, organized into **paths** (`wrangling`, `ml`, `ml-systems`). **Course pages** stay thin: each one is a week-by-week list of links into the paths, plus that course's projects, labs, and slides. Grades, policies, and deadlines stay in Canvas.

The site is published to GitHub Pages at <https://bradleyboehmke.github.io/ds-ai-field-guide/> (not yet live).

## Installation

Requires [Quarto](https://quarto.org/docs/get-started/) and [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/bradleyboehmke/ds-ai-field-guide.git
cd ds-ai-field-guide
quarto preview
```

Each path will have its own Python environment (`paths/<path>/pyproject.toml`); setup details will be added as paths are built.

## Documentation

- Agent workflow configuration: [`docs/agents/`](docs/agents/)

## Contributing

This is a personal teaching project. Suggestions and corrections are welcome through issues.

## Bugs & Enhancements

Report issues via [GitHub Issues](https://github.com/bradleyboehmke/ds-ai-field-guide/issues).
