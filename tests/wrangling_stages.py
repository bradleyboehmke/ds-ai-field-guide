"""The wrangling path's stages, shared by the deck and course-page tests."""

# Stage (and course week) number -> slug of its deck, lecture notebook and lab.
STAGES = {1: "getting-started", 2: "data-science-ecosystem", 3: "dataframes-and-importing",
          4: "manipulating-data", 5: "visualization-and-eda", 6: "automating-work"}

# Stages whose decks follow the shared-deck template (#70; SLIDE_STYLE_GUIDE.md). Each stage
# joins when its deck is rebuilt, and the template tests in test_slides.py then cover it.
REDESIGNED = {2, 3, 4, 5, 6}
