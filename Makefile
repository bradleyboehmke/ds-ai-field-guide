# Each path's code runs in that path's own uv environment. Render a path with its
# environment first (this executes its code and updates _freeze/), then render the
# whole site, which reuses the frozen results instead of re-running code.

PATHS_WITH_CODE := wrangling ml

.PHONY: all site preview $(PATHS_WITH_CODE)

all: $(PATHS_WITH_CODE) site

$(PATHS_WITH_CODE):
	uv run --project paths/$@ quarto render paths/$@

site:
	quarto render

preview:
	quarto preview
