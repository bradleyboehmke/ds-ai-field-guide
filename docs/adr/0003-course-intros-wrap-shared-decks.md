# Course intros wrap the shared deck instead of living in it

Every deck lives on its path and is shared by every course that teaches that stage. Where a course needs its own slides, as in week 1 (BANA 7025 is wrangling with one project; BANA 4080 is wrangling plus machine learning with two), the course gets a wrapper deck in `courses/<course>/slides/`. The wrapper holds the course intro, then pulls in the shared deck's content, so the instructor teaches from one deck. Weeks with no course intro link the shared deck directly, and the path keeps a stand-alone version with no intro.

Because a deck is shared, it never names a week number or a weekday ("Last Time", not "Last Week"; "This Week's Lab", not "Thursday's Lab"). Week numbers live on course pages and in course intros.

## Considered Options

- **A separate short intro deck, shown before the shared deck**: rejected because it means switching between two decks in class.
- **No course slides at all; course matters only on the course page and in Canvas**: rejected because the first class needs slides on each course's intent and projects.
- **Course-specific copies of each deck** (the old per-course books): rejected because 4080 and 7025 teach the same first seven weeks, and copies drift.

## Consequences

- A stage whose deck is wrapped renders twice, once on the path and once per wrapping course, so its Python runs (and is frozen) more than once.
- The shared deck's content has to be written so it can be pulled into a wrapper: its title slide and front matter stay outside the part that gets included.
- Course intro slides that are the same in every course (who the instructor is, how a week runs, Canvas and the course page) are kept once, in `courses/_intro-*.qmd`, and each wrapper includes them between its own slides, for the same reason: copies drift.
