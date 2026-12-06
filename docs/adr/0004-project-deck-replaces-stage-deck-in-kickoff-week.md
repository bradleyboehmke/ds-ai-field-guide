# A project deck replaces the stage's deck in the week a project is introduced

In the week the Regork project is introduced (week 5 in BANA 4080 and BANA 7025), the lecture is about the project, not the stage's lessons: its brief, deliverables and rubric, a worked example of good EDA, and time to find a question, ahead of a lab where teams pick one. So the project gets its own project deck, kept with the project in `courses/regork-project/slides/` and shared by every course that runs it. That week's course pages link it in place of the stage 5 deck, which stays on the path for readers outside a course and is rebuilt on its own.

## Considered Options

- **A wrapper deck per course, with project slides before the whole stage 5 deck** (as ADR 0003 does for week 1): rejected because the stage deck alone fills the 75 minutes, and both courses would need the same project slides.
- **Rewriting the stage 5 deck around the project**: rejected because path decks serve readers who aren't in any course.

## Consequences

- Students meet the stage 5 ideas only briefly in class (one section placing them in the wrangling process) and get the rest from the lessons.
- The project deck follows the shared-deck rules (no week numbers or weekdays, course-neutral wording) and is held to the same slide tests, with its sections declared explicitly, as stage 1's are.
