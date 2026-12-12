# Decks and labs are course material

Decks and labs serve the author's UC courses. Readers of a path use its lessons, each with its companion notebook; nobody outside a course teaches from a deck or works a lab on their own. So a deck or lab may name a course project, and a stage deck may carry a section a course needs, such as the Churn Project introduction at the end of ML stage 1's deck or Feature Importance as ML stage 4's third section, recorded as a deck section exception (`deck_sections` in `tests/path_stages.py`). This supersedes #70's user story 6, a stand-alone version of every deck for path readers, and extends ADR 0009, which made the same call for labs alone.

What doesn't change:

- **No week numbers or weekdays.** A deck still says "Last Time" and "This Week's Lab", so a stage can move to another week, or another course can teach it, without an edit.
- **Wrapper decks (ADR 0003) stay for week 1,** where BANA 4080 and BANA 7025 share a deck but each needs its own course intro. None is added for the ML weeks: only BANA 4080 teaches them, so a section the course needs goes in the stage deck itself.
- **Decks and lecture notebooks stay on the path,** at `paths/<path>/slides/<stage>.qmd` and `paths/<path>/lectures/<stage>.ipynb`, named by stage, as the wrangling ones are.

## Considered Options

- **Keep decks course-neutral, with a wrapper deck for every week a course adds something** (ADR 0003's pattern): rejected because it means two decks to maintain for a section a few minutes long, in weeks only one course teaches.
- **Move decks into each course's folder**: rejected because BANA 4080 and BANA 7025 share the wrangling decks, and copies drift.
- **Keep #70's stand-alone deck for path readers**: rejected because no reader uses one; the lessons already carry everything a deck shows, and more.

## Consequences

- The ML stage decks (#20) may name the Churn Project and Regork Telecom where a course needs them, and stage 1's deck ends with a short project segment.
- A deck section exception is recorded in `tests/path_stages.py`, so the template tests still check its dividers.
- The no-week-numbers check (`make test-slides`) is unchanged and still covers every deck on the template, speaker notes included.
- Course intros keep their own job: the first class of a course, which is the one place a deck names the course and its week.
- **Amended (#192):** a course deck is the other such place. A whole session that only one course has, with no stage or project behind it (BANA 4080's week 14: a course wrap-up, course feedback and the Churn Project's requirements, as #20 specified), lives with that course in `courses/<course>/slides/` and may name its course and week. Due dates and points still stay in Canvas, and `make test-slides` checks it names none. Its sections are declared in `tests/path_stages.py` (`COURSE_DECK_SECTIONS`).
