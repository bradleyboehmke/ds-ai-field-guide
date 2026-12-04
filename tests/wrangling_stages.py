"""The wrangling path's stages, shared by the deck and course-page tests."""

# Stage (and course week) number -> slug of its deck, lecture notebook and lab.
STAGES = {1: "getting-started", 2: "data-science-ecosystem", 3: "dataframes-and-importing",
          4: "manipulating-data", 5: "visualization-and-eda", 6: "automating-work"}

# Stages whose decks follow the shared-deck template (#70; SLIDE_STYLE_GUIDE.md). Each stage
# joins when its deck is rebuilt, and the template tests in test_slides.py then cover it.
REDESIGNED = {6}

# Weeks where a course opens with its own course intro, wrapping the stage's shared deck
# (ADR 0003): (course, week) -> the slug of the wrapped deck. The wrapper is
# courses/<course>/slides/<slug>.qmd, and the course page links it instead of the shared deck.
COURSE_INTROS = {("bana-4080", 1): "getting-started", ("bana-7025", 1): "getting-started"}
