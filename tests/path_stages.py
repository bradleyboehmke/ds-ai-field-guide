"""Each path's stages, shared by the deck, course-page and notebook tests.

One entry per path that BANA 4080 and BANA 7025 teach from (#20): its stages' slugs, the
course week each is taught in, which decks follow the shared-deck template, the recorded
exceptions, and which labs follow the lab standard. A path's decks, lecture notebooks and labs
live at paths/<path>/slides/<slug>.qmd, paths/<path>/lectures/<slug>.ipynb and
paths/<path>/labs/<slug>.ipynb.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class PathStages:
    # Stage number -> slug of its deck, lecture notebook and lab.
    stages: dict[int, str]
    # The course week stage 1 is taught in: the courses teach the stages in order, one a week.
    first_week: int
    # The courses whose pages list these weeks.
    courses: tuple[str, ...]
    # Stages whose decks follow the shared-deck template (#70; SLIDE_STYLE_GUIDE.md). Each
    # stage joins when its deck is built or rebuilt, and the template tests in test_slides.py
    # then cover it. The course page links a stage's deck and lecture notebook exactly when
    # it's here.
    redesigned: set[int]
    # Deck section exceptions: stages whose section dividers follow this list instead of
    # the stage's core lessons.
    deck_sections: dict[int, list[str]] = field(default_factory=dict)
    # Stages whose decks embed no lesson widget.
    no_widgets: set[int] = field(default_factory=set)
    # Stages with a lab on the path, linked from the course page.
    labs: set[int] = field(default_factory=set)
    # Labs that follow the lab standard (STYLE_GUIDE.md § Labs): the lab rule in
    # test_notebook_text.py checks their sections and homework-question markers. Each
    # joins when it's reviewed.
    standard_labs: set[int] = field(default_factory=set)

    def week(self, stage):
        return self.first_week + stage - 1


PATHS = {
    "wrangling": PathStages(
        stages={1: "getting-started", 2: "data-science-ecosystem", 3: "dataframes-and-importing",
                4: "manipulating-data", 5: "visualization-and-eda", 6: "automating-work"},
        first_week=1,
        courses=("bana-4080", "bana-7025"),
        redesigned={1, 2, 3, 4, 5, 6},
        # Stage 1 opens the path, so its deck isn't one section per lesson (SLIDE_STYLE_GUIDE.md
        # § Stage 1): it tours the field guide, sets up Colab, and covers AI, and Python Basics
        # is taught hands-on in the lab.
        deck_sections={1: ["Find Your Way Around", "Our Environment",
                           "Working with an AI Assistant", "Wrapping Up"]},
        # Stage 1's Try Its happen in Colab itself.
        no_widgets={1},
        labs={1, 2, 3, 4},
        standard_labs={1, 2, 3, 4},
    ),
    # BANA 4080 teaches ML stages 1-6 in weeks 8-13 (#20). Each stage's deck and lab join as
    # they're built. Stage 2's deck is the ML pilot (SLIDE_STYLE_GUIDE.md § ML decks).
    "ml": PathStages(
        stages={1: "ml-framing", 2: "regression", 3: "classification", 4: "tree-models",
                5: "modeling-workflow", 6: "unsupervised"},
        first_week=8,
        courses=("bana-4080",),
        redesigned={1, 2, 3, 4, 5, 6},
        # Stage 1's deck teaches its optional Responsible ML lesson as a third section, then
        # ends with a short Churn Project segment, since BANA 4080 launches the project in
        # the same week. Stage 4's deck teaches Feature Importance, a stage 8 lesson, as its
        # third section, the way BANA 4080 teaches it with trees and forests
        # (#20; SLIDE_STYLE_GUIDE.md § ML decks).
        deck_sections={1: ["Introduction to ML and AI", "Before You Build", "Responsible ML",
                           "The Churn Project"],
                       4: ["Decision Trees", "Random Forests", "Feature Importance"]},
        labs={1, 2, 3, 4, 5, 6},
        standard_labs={1, 2, 3, 4, 5, 6},
    ),
}

# Weeks where a course opens with its own course intro, wrapping the stage's shared deck
# (ADR 0003): (course, week) -> the slug of the wrapped wrangling deck. The wrapper is
# courses/<course>/slides/<slug>.qmd, and the course page links it instead of the shared deck.
COURSE_INTROS = {("bana-4080", 1): "getting-started", ("bana-7025", 1): "getting-started"}

# Project decks (ADR 0004): (course, week) -> the project whose deck that week's lecture is.
# In the week a project is introduced, the course page links the project deck,
# courses/<project>/slides/<project>.qmd, and its lecture notebook,
# courses/<project>/lectures/<project>.ipynb, in place of the stage's deck and notebook.
PROJECT_DECK_WEEKS = {(course, 5): "regork-project" for course in ("bana-4080", "bana-7025")}

# Each project deck's sections, declared explicitly as stage 1's are (deck_sections), since
# the one-section-per-lesson rule doesn't apply. The template tests in test_slides.py cover
# these decks too.
PROJECT_DECK_SECTIONS = {"regork-project": ["Exploring and Explaining Data", "The Regork Project",
                                            "What Good Looks Like", "Finding Your Question"]}

# Course decks: (course, week) -> the slug of a deck that belongs to the course itself, not
# to a path stage or a shared project, at courses/<course>/slides/<slug>.qmd. BANA 4080's
# week 14 deck wraps up the course and walks through the Churn Project (#192). The course
# page links it as the week's slides, with no lecture notebook.
COURSE_DECKS = {("bana-4080", 14): "final-project"}

# Each course deck's sections, declared as a project deck's are. A course deck may name its
# course and week, like a course intro, so the no-weeks check doesn't cover it, and it has
# no Try Its, so the Try It checks don't either.
COURSE_DECK_SECTIONS = {"final-project": ["Looking Back", "Course Feedback",
                                          "The Churn Project", "Questions"]}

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


def stage_decks():
    """(path, stage) for every deck on the template, in path then stage order."""
    return [(p, n) for p, s in PATHS.items() for n in sorted(s.redesigned)]


def course_weeks(course):
    """(week, path, stage) for every stage week a course page lists from PATHS."""
    return [(s.week(n), p, n) for p, s in PATHS.items() if course in s.courses
            for n in sorted(s.stages)]
