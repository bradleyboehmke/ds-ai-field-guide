"""The wrangling path's stages, shared by the deck and course-page tests."""

# Stage (and course week) number -> slug of its deck, lecture notebook and lab.
STAGES = {1: "getting-started", 2: "data-science-ecosystem", 3: "dataframes-and-importing",
          4: "manipulating-data", 5: "visualization-and-eda", 6: "automating-work"}

# Stages whose decks follow the shared-deck template (#70; SLIDE_STYLE_GUIDE.md). Each stage
# joins when its deck is rebuilt, and the template tests in test_slides.py then cover it.
REDESIGNED = {1, 2, 3, 4, 5, 6}

# Stage 1 opens the path, so its deck isn't one section per lesson (SLIDE_STYLE_GUIDE.md
# § Stage 1): it tours the field guide, sets up Colab, and covers AI, and Python Basics is
# taught hands-on in the lab. Its section dividers follow this list instead of the lessons.
DECK_SECTIONS = {1: ["Find Your Way Around", "Our Environment",
                     "Working with an AI Assistant", "Wrapping Up"]}

# Stages whose decks embed no lesson widget: stage 1's Try Its happen in Colab itself.
NO_WIDGETS = {1}

# Weeks where a course opens with its own course intro, wrapping the stage's shared deck
# (ADR 0003): (course, week) -> the slug of the wrapped deck. The wrapper is
# courses/<course>/slides/<slug>.qmd, and the course page links it instead of the shared deck.
COURSE_INTROS = {("bana-4080", 1): "getting-started", ("bana-7025", 1): "getting-started"}

# Project decks (ADR 0004): (course, week) -> the project whose deck that week's lecture is.
# In the week a project is introduced, the course page links the project deck,
# courses/<project>/slides/<project>.qmd, and its lecture notebook,
# courses/<project>/lectures/<project>.ipynb, in place of the stage's deck and notebook.
PROJECT_DECK_WEEKS = {(course, 5): "regork-project" for course in ("bana-4080", "bana-7025")}

# Each project deck's sections, declared explicitly as stage 1's are (DECK_SECTIONS), since
# the one-section-per-lesson rule doesn't apply. The template tests in test_slides.py cover
# these decks too.
PROJECT_DECK_SECTIONS = {"regork-project": ["Exploring and Explaining Data", "The Regork Project",
                                            "What Good Looks Like", "Finding Your Question"]}

# Stages whose labs follow the lab standard (STYLE_GUIDE.md § Labs): the lab rule in
# test_notebook_text.py checks their sections and homework-question markers. Each stage
# joins when its lab is reviewed.
STANDARD_LABS = {1, 2, 3, 4}

# Weeks where a course gives the lab to Regork project group work (ADR 0005): (course, week)
# -> the slug of the project lab, courses/regork-project/labs/<slug>.ipynb. The course page
# links it in place of the stage's lab, the way COURSE_INTROS swaps the deck.
PROJECT_LABS = {(course, week): slug for course in ("bana-4080", "bana-7025")
                for week, slug in ((5, "proposal"), (6, "dig-deeper"))}

# Project labs that follow the lab standard where it fits: the lab rule in
# test_notebook_text.py checks them too. The dig-deeper lab is a short agenda, with no
# guided part or challenges, so it's left out.
STANDARD_PROJECT_LABS = {"proposal"}

# The line that marks a lab challenge as a homework question (STYLE_GUIDE.md § Labs).
HOMEWORK_MARKER = "📝 Homework question"
