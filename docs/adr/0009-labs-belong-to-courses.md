# Labs belong to courses, not paths

The glossary defined a lab as "tied to a stage, shared by every course that teaches that stage", and ADR 0005 put homework questions in those shared labs. Deciding what a BANA 7075 week is made of (#207) showed that a lab is a course's session, not path content. A 7075 Thursday revisits the week's lessons, runs a team activity on a case study or the team's own project, and works hands-on with the reference system, in whatever mix that week needs. None of that serves a path reader, who already runs each lesson's code in its **lesson notebook**. So a **lab** is now the hands-on session a course runs in one week, on that week's content. It may name the course's project and draw on any stage the week teaches. Courses that teach a week the same way (BANA 4080 and BANA 7025) may still share one lab.

## Considered Options

- **Labs stay on the path, tied to a stage, written course-neutrally**: rejected because a 7075 lab's team activity is about the course's project, and course-neutral wording would hollow it out for no reader's benefit.
- **Only 7075's labs belong to the course, other paths keep shared stage labs**: rejected because it leaves two meanings of "lab" in one repo.
- **Fold 7075's hands-on work into the lessons and drop the lab**: rejected because the course wants a structured, in-class run of the system with an instructor nearby, and graded questions don't belong on the path.

## Consequences

- New 7075 labs live with the course in `courses/bana-7075/labs/`. The existing wrangling and ml labs stay where they are; moving them is a later, separate choice, not needed for Spring 2027.
- ADR 0005's homework questions still mark a lab's graded challenges. In 7075 they are the questions its Canvas lab checks grade. Its note that path readers see the markers no longer holds for labs kept with a course.
- A 7075 lab's hands-on part takes students through the run, observe, explain and modify sequence the lessons teach (ADR 0007), in class, and then goes further by breaking the system on purpose to show a concept, then turns to the team's project. Which failure goes in which week is #210's question.
- Lab shapes vary week to week: some lean on the project, some on case studies. Labs share no fixed template.
- A lab's team activity can be done with the team or alone. Async students do it on their own, and the lab urges them to compare notes with their team virtually.
- The rest of a 7075 week keeps its shape: lessons (with any videos) on the path, a deck and lecture notebook on the path (`paths/ml-systems/slides/`), and the week's analysis and project checkpoints in Canvas and on the course page.
