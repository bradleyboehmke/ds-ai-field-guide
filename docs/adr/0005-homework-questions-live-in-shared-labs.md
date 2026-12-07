# Homework questions live in the shared labs

BANA 4080 and BANA 7025 assign the same homework in the wrangling weeks: a week 2 homework on Python basics, data structures and libraries, a week 4 homework that repeats the week 4 lab's questions word for word, and a week 5 project proposal. Each was a separate notebook in the old course repos, so students opened two notebooks for one set of skills, and the week 4 homework duplicated its lab. We moved the homework into the labs: each homework item becomes a lab challenge marked as a **homework question**, and Canvas points students to the lab. A lab marks which challenges are homework questions but carries no homework numbers, points or due dates, because the two courses number their homework differently and grading stays in Canvas. Answer keys are kept in the gitignored `instructor/labs/` folder, one notebook per lab, never in the repo.

The project weeks follow the same idea. In weeks 5 and 6, the lab is a **project lab**: kept with the Regork project and shared by both courses, it replaces the stage's lab, like the project deck does for the stage's deck (#141). The week 5 project lab is the proposal template, so the proposal's sections are its homework questions.

## Considered Options

- **Keep homework as separate notebooks beside the labs**: rejected because it doubles what students open each week and the week 4 pair was already the same questions.
- **Name the graded challenges on the course page only, with no marker in the lab**: rejected because students work in the lab, not the course page, and need to see which answers they'll submit while they work.
- **Commit answer keys with the labs**: rejected because the repo is public, so students would see them.

## Consequences

- A homework question's task, data, seed and answer are frozen: changing any of them means changing a Canvas quiz in both courses. Challenges that aren't homework questions can be simplified freely.
- Path readers outside a course see the homework markers. The markers say only that some courses grade these answers.
- Work on a lab needs the local `instructor/` folder, so it runs in the main checkout, not a cloud agent or a fresh worktree.
