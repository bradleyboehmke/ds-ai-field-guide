# Data Science & AI Field Guide

A single website that holds UC data science and AI teaching content once, organized by subject into paths, with thin course pages that sequence that content for a specific class.

## Language

### Content

**Path**:
An ordered sequence of stages on one subject (e.g. wrangling, ml, ml-systems, ai-engineering). Paths hold the content.
_Avoid_: Track, book, course (for the content itself)

**Stage**:
A position within a path's order, holding one or more lessons in a fixed order.
_Avoid_: Module, step, unit, theme

**Lesson**:
A page that sits on a path, within a stage. Every lesson is either core or extension.
_Avoid_: Chapter, write-up, path page, page (too broad)

**Lesson notebook**:
The Colab notebook that goes with a lesson, where a reader runs the lesson's code. In the ml-systems path it's a small, self-contained demonstration of the lesson's concept, not the reference system itself (ADR 0011). It belongs to the path and never carries graded questions.
_Avoid_: Companion notebook, lab

**Core lesson**:
A lesson a reader needs to meet its stage's intent. Whether a course assigns it is a separate choice: courses assign core and extension lessons alike.
_Avoid_: Required, main

**Extension lesson**:
An optional lesson, linked from the core lesson it extends.
_Avoid_: Optional, bonus, appendix

**Math extension**:
An extension lesson that derives the method its core lesson teaches, building it from scratch and checking it against the library. It may assume calculus and linear algebra, which core lessons don't.
_Avoid_: Theory lesson, appendix, deep dive

**Build extension**:
An extension lesson that implements or extends the system component its core lesson runs and modifies. It may assume the reader writes Python and uses Git, which core lessons don't. It appears in the ml-systems path.
_Avoid_: Engineering track, deep dive, lab (for the lesson itself)

**Spine**:
The run of a path's early stages that every later stage assumes. Stages after the spine are branches: each depends on the spine and on the branches it names, not necessarily on every stage before it.
_Avoid_: Foundation, prerequisites (for the stages themselves)

**Reference system**:
The one end-to-end ML system that anchors the ml-systems path: lessons show where their concept lives in it, and course labs run, break and modify it (ADR 0011). BANA 7075 students follow it every week. The path's stages and lessons describe the part of the system they teach, not one particular system, so a different reference system could take its place. Today it forecasts day-ahead electricity demand from EIA-930 data.
_Avoid_: Canonical system, course system, demo system, the forecaster (for the role)

**One-off demonstration**:
A lesson notebook, or occasionally a small repository, that shows a concept on a system other than the reference system, because that concept looks different from system to system or needs a kind of problem the reference system isn't (fairness on decisions about people, for example). It lives on the path.
_Avoid_: Side example, toy system

**Leader lens**:
Content written for someone who leads or reviews the work rather than doing it. It appears in the ml-systems and ai-engineering paths, never in wrangling or ml.
_Avoid_: Leadership track, manager content

**Team role**:
A kind of work on an ML system and the part of the system it owns, named by its industry job title: product owner, data engineer, data scientist, ML engineer, platform or MLOps engineer. Taught on the ml-systems path. A course's project roles (BANA 7075's product, data, ML, platform and reliability leads) are separate, and their project brief maps them onto team roles.
_Avoid_: DataOps, ModelOps, DevOps (as names for people), lead (for the path's roles)

**Illustration**:
A static picture in a lesson (an SVG in the path's `images/`) that shows one idea. It also carries the idea in the notebook, where widgets don't run.
_Avoid_: Diagram, figure (for a chart that code draws)

**Widget**:
A small interactive calculator or explorer in a lesson. It shows the data, marks what the code touches, then shows the line of Python and the output it prints. It runs only on the site.
_Avoid_: Demo, applet, interactive

**Explainer**:
A widget whose main canvas draws the idea itself, such as r drawn as a sum of signed rectangles, rather than the data and the code. It still shows one line of real Python and its output, and it sits after the illustration of the same idea without replacing it. Its files use the `-explainer` suffix.
_Avoid_: Animation, visualization, simulation

### Courses

**Course page**:
A thin page for one UC course that sequences links into paths, week by week, plus that course's projects, labs, and slides. Grades, policies, and deadlines stay in Canvas.
_Avoid_: Syllabus, course site

**Week**:
A slot in a course page's schedule. Weeks belong to courses, never to paths.
_Avoid_: Module, session

**Lab**:
The hands-on session a course runs in one week, on that week's content. Labs belong to courses, not paths: a path reader works in lesson notebooks instead. Courses that teach a week the same way may share a lab. What a lab holds varies by week; a lab may revisit the week's lessons, run a team activity, and work hands-on with code or a system.
_Avoid_: Assignment, homework, lesson notebook, Try It (in BANA 7075's planning sense)

**Team activity**:
A part of a lab where a project team discusses a case study, or how the week's ideas apply to its project. It's written so a student can also do it alone, and it's ungraded: it feeds the week's analysis or the team's next project checkpoint.
_Avoid_: Group discussion, breakout

**Project lab**:
A lab that a course gives to project group work, kept with the project and shared by every course that runs it. In the weeks it's used, it takes the place of that week's lab.
_Avoid_: Group work session, project workshop

**Homework question**:
A lab challenge whose answer students submit for a grade, marked as such in the lab. Labs carry no homework numbers, points or due dates: those stay in Canvas.
_Avoid_: Homework problem, graded challenge, quiz question, lab check (BANA 7075's Canvas name for the quiz that grades them)

**Deck**:
The slides for one class session, built around the lessons a course teaches that week. Those are usually one stage's lessons, but a deck may draw lessons from other stages. Shared by every course that teaches the same lessons in the same session. A deck is course material, not path content (ADR 0011): it may name a course project, but never a week number or weekday. A course deck, below, is the one kind of deck that may.
_Avoid_: Lecture, slides (for the deck itself), week-N deck

**Project deck**:
The slides that introduce a course project, kept with the project and shared by every course that runs it. In the week a project is introduced, it takes the place of that week's deck; that deck is still there for any course that teaches its lessons.
_Avoid_: Kickoff deck, project lecture, week-N deck

**Course intro**:
A course's own opening slides, placed ahead of a deck in a week where that course differs from the others (such as the first class, which covers the course's intent and projects).
_Avoid_: welcome slides

**Course deck**:
A deck that belongs to one course, for a session no stage deck or project deck covers, kept with the course. It may name its course and week, as a course intro does, but due dates and points stay in Canvas. BANA 4080's week 14 deck, a course wrap-up and the Churn Project's requirements, is one.
_Avoid_: Wrap-up deck, week-N deck

**Lecture notebook**:
The notebook that goes with a deck, which students open in Colab to follow along in class.
_Avoid_: Tuesday notebook, Your Turn notebook

**Try It**:
A 2–4 minute task on a deck slide, done in a numbered cell of the lecture notebook, with a timer that waits for Start and the solution on the next slide. A Try It is typed (students write the code themselves), a Run It Try It, or an Ask AI Try It.
_Avoid_: Your Turn, exercise, think-pair-share. BANA 7075's planning documents use "Try It" for a graded, guided activity on the reference system; that is not this term.

**Run It Try It**:
A Try It where students run a given cell or command, change one setting (a configuration value or a parameter), and say what changed. It asks for no code, so it's the kind used in decks for courses whose students don't code, such as the ml-systems decks, where every Try It is a Run It or an Ask AI Try It. Numbered, timed and solved like any Try It; its slide carries the `.run-it` class and its tag reads Run It.
_Avoid_: Config Try It, guided Try It

**Ask AI Try It**:
A Try It where students paste a given prompt into an AI assistant, then check what comes back against something they can run or see. It's numbered, timed and solved like any Try It; only its kind differs: its slide carries the `.ask-ai` class and its tag reads Ask AI. Its answer slide shows a recorded reply, the check run for real, and what the AI got wrong or left out. Every stage deck has at least one, and `make test-slides` checks it.
_Avoid_: AI exercise, AI demo

**Predict It**:
A deck slide where the room commits to a guess about what code will do before a widget, a fragment or an interactive figure reveals it.
_Avoid_: Quiz, poll, quick vote

**Analysis**:
A course's individually graded written analysis of a case study, a design decision or a system, assigned in a given week. Its prompt and grading stay in Canvas; the course page lists it by title and links any reading it uses. A case study worth keeping goes on a path as content, so readers outside the course can use it.
_Avoid_: Apply It, case study (for the assignment itself), essay

**Project checkpoint**:
A step of one course's project, due in a given week. It belongs to the course, not the path, and is separate from that week's lab.
_Avoid_: Milestone, lab

**Project brief**:
A course project's page on the site: what the project is for, its data, and which lessons feed it. Submission, points and the full question list stay in Canvas.
_Avoid_: Project write-up (the Canvas or Google Doc version), project page

### Records

**Change note**:
One change's detailed record: what changed and why, at the level a future maintainer needs. Each merged change adds its own; an issue can have several.
_Avoid_: Changelog entry, fragment, news file

**Weekly summary**:
One week's overview of the change notes merged that week, for someone keeping up with the guide. The changelog holds only weekly summaries; the change notes hold the detail.
_Avoid_: Release notes, digest, changelog entry

**Week**:
A Monday-to-Sunday ISO week, by the date a change merged to `main`. A change belongs to the week it merged in, not the week it was written.
_Avoid_: Sprint, iteration

**Review tier**:
How much review a PR gets before it merges: low (merges itself once the required checks pass), mid (AI review and automatic fixes, then auto-merge) or high (AI review, then the owner merges by hand). Fixed rules set it from the files the PR changes and its issue's `tier:` label; the label can raise it but never lower it, and only the owner lowers a PR's tier. Shown as one `tier:low`, `tier:mid` or `tier:high` label on the PR. See ADR 0012.
_Avoid_: Risk level, review level, priority

**Post-merge fix**:
A PR that fixes a slip another PR let through to `main`, instead of reverting it. Labelled `post-merge-fix`, with a body that says `Post-merge fix for #<that PR>`. The weekly summary counts post-merge fixes and reverts against the tier of the PR they fixed, so the owner can tell whether a review tier lets mistakes through.
_Avoid_: Hotfix, follow-up, patch

### Legacy

**Module** / **Chapter**:
Units of the old per-course Quarto books. Used only when referring to those books (e.g. "4080 Module 3"), never for new content. BANA 7075's planning documents also call one week's instructional unit a module, made of Learn It, See It, Try It, Apply It and Build It. In this repo that is a week on the course page: its lessons (Learn It), the videos inside its lessons (See It), its lab (Try It), its analysis (Apply It) and build extensions (Build It).

**Theme**:
A grouping in ai-engineering-notes, the repo where AI engineering is learned before it is written up here. Each theme with a stage is one stage of the ai-engineering path, however many lessons it grows; themes without one share its last stage, Alongside the path.
