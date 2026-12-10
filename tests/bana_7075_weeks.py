"""What each BANA 7075 week holds, shared by the deck and course-page tests (#218).

A 7075 week (#207) reads lessons from the Designing ML Systems path, has a Tuesday deck and
lecture notebook on that path, a Thursday lab kept with the course (ADR 0009), and may have
an analysis and a project checkpoint. Weeks vary, so each item is optional. Adding a week's
materials means filling in its row here, then writing the same items in the course page's
front matter (courses/bana-7075/index.qmd); the tests check the page against this table.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Analysis:
    title: str
    # Its reading as the page writes it: a .qmd page, relative to the course page, or a URL.
    reading: str | None = None


@dataclass(frozen=True)
class Week:
    # The deck's source, by repo path: an ml-systems deck (paths/ml-systems/slides/<slug>.qmd)
    # or, where 7075 needs its own slides (week 1), a course intro wrapping one
    # (courses/bana-7075/slides/<slug>.qmd, ADR 0003). The page links its rendered .html.
    deck: str | None = None
    # The lecture notebook, by repo path (paths/ml-systems/lectures/<slug>.ipynb).
    notebook: str | None = None
    # The lab, by repo path: kept with the course (courses/bana-7075/labs/<slug>.ipynb,
    # ADR 0009), a project lab that gives Thursday to project work, or a lab on another
    # path. The ml-systems path keeps no labs.
    lab: str | None = None
    analysis: Analysis | None = None
    # The project checkpoint, by repo path.
    checkpoint: str | None = None


# Every week starts with its title and intent only; rows fill in as content lands (#203).
WEEKS = {week: Week() for week in range(1, 8)}

# ml-systems decks (paths/ml-systems/slides/<slug>.qmd) -> their section dividers' headings,
# in order. A deck may draw lessons from several stages (ADR 0008), so its sections are
# declared here, as project decks' are. Every ml-systems deck must be listed: the
# shared-deck template tests in test_slides.py then cover it, its lecture notebook at
# paths/ml-systems/lectures/<slug>.ipynb.
ML_SYSTEMS_DECK_SECTIONS: dict[str, list[str]] = {}
