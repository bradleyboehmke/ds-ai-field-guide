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

**Core lesson**:
A lesson a reader needs to meet its stage's intent. Whether a course assigns it is a separate choice: courses assign core and extension lessons alike.
_Avoid_: Required, main

**Extension lesson**:
An optional lesson, linked from the core lesson it extends.
_Avoid_: Optional, bonus, appendix

**Math extension**:
An extension lesson that derives the method its core lesson teaches, building it from scratch and checking it against the library. It may assume calculus and linear algebra, which core lessons don't.
_Avoid_: Theory lesson, appendix, deep dive

**Spine**:
The run of a path's early stages that every later stage assumes. Stages after the spine are branches: each depends on the spine and on the branches it names, not necessarily on every stage before it.
_Avoid_: Foundation, prerequisites (for the stages themselves)

**Illustration**:
A static picture in a lesson of one idea: what an operator does, how a value moves, where a boundary falls. It is the only picture a lesson's notebook carries.
_Avoid_: Diagram, figure (for the idea picture itself)

**Widget**:
An interactive explorer in a lesson that starts from the data the code runs on, marks what the code touches, and shows the code and what Python gives back. It runs only on the site.
_Avoid_: Interactive, demo, app

**Explainer**:
A widget whose main canvas draws the idea itself (a correlation as a sum of areas, a confidence interval as a pile of resampled averages) rather than marking a table. It still shows one line of real Python and its output, and sits after the illustration of the same idea, which it does not replace.
_Avoid_: Special visualization, animation, simulation

**Leader lens**:
Content written for someone who leads or reviews the work rather than doing it. It appears in the ml-systems and ai-engineering paths, never in wrangling or ml.
_Avoid_: Leadership track, manager content

### Courses

**Course page**:
A thin page for one UC course that sequences links into paths, week by week, plus that course's projects, labs, and slides. Grades, policies, and deadlines stay in Canvas.
_Avoid_: Syllabus, course site

**Week**:
A slot in a course page's schedule. Weeks belong to courses, never to paths.
_Avoid_: Module, session

**Lab**:
The hands-on session tied to a stage, shared by every course that teaches that stage.
_Avoid_: Assignment, homework

**Deck**:
The slides for one stage, kept on the path and shared by every course that teaches that stage. It gives students a first look at the stage's ideas before they read the lessons.
_Avoid_: Lecture, slides (for the deck itself), week-N deck

**Course intro**:
A course's own opening slides, placed ahead of a deck in a week where that course differs from the others (such as the first class, which covers the course's intent and projects).
_Avoid_: Course deck, welcome slides

**Lecture notebook**:
The notebook that goes with a deck, which students open in Colab to follow along in class.
_Avoid_: Tuesday notebook, Your Turn notebook

**Project checkpoint**:
A step of one course's project, due in a given week. It belongs to the course, not the path, and is separate from that week's lab.
_Avoid_: Milestone, lab

### Legacy

**Module** / **Chapter**:
Units of the old per-course Quarto books. Used only when referring to those books (e.g. "4080 Module 3"), never for new content.

**Theme**:
A grouping in the ai-engineering-notes site. Each theme with a stage becomes a stage of the ai-engineering path; themes without one become extension lessons.
