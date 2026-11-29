# Each path's code runs in that path's own uv environment. Render a path with its
# environment first (this executes its code and updates _freeze/), then render the
# whole site, which reuses the frozen results instead of re-running code.

PATHS_WITH_CODE := wrangling ml

.PHONY: all site preview datasets notebook $(PATHS_WITH_CODE)

all: $(PATHS_WITH_CODE) datasets site

$(PATHS_WITH_CODE):
	uv run --project paths/$@ quarto render paths/$@

# The Resources datasets page previews the data with pandas, so it uses the wrangling environment.
datasets:
	uv run --project paths/wrangling quarto render resources/datasets.qmd

site:
	quarto render

# Rebuild a lesson's companion notebook from the lesson file:
#   make notebook LESSON=paths/wrangling/python-basics.qmd
notebook:
	python3 scripts/build_notebook.py $(LESSON)

preview:
	quarto preview
