# How ML systems curricula divide and order the subject

Research for [issue #205](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/205), which feeds the decision on the Designing ML Systems path's stages (map: [#203](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/203)). It surveys how established books and courses split ML systems into units, in what order, what they assume, and where they stop. It does not choose the stages; it ends with options.

Researched 2026-12-10. The session's network allowed only GitHub, so most sources were read from the repositories that publish them (book companion repos, course-site sources). Two were not fetched directly; their sections say so.

## Sources at a glance

| Source | Kind, year | Units | Organizing idea |
|---|---|---|---|
| Huyen, *Designing Machine Learning Systems* (DMLS) | Book, 2022 | 11 chapters | Project lifecycle, then platform and people |
| Made With ML (Mohandas) | Free course, 2023 version | 8 modules | Lifecycle of one project, dev → prod |
| Full Stack Deep Learning (FSDL) | Course, 2022 | 9 lectures + labs | Mixed: tooling first, then lifecycle, then org |
| DataTalksClub MLOps Zoomcamp | Course, current | 6 modules + project | Tool layers added to one model |
| Google Cloud, *MLOps: CD and automation pipelines* | Architecture doc | 3 maturity levels | Degree of automation, not topics |
| Stanford CS 329S | University course, Winter 2022 | ~12 lectures + tutorials | Follows DMLS chapters |
| Kästner, *Machine Learning in Production* (CMU 17-645) | Book (MIT Press 2025) + course | 29 chapters in 6 parts | Software-engineering disciplines |

The last row is the one addition: an MIT Press book with a matching CMU course, and the only source organized by discipline rather than by lifecycle step.

## Source by source

### Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022)

Chapters, in order ([chapter summaries](https://github.com/chiphuyen/dmls-book/blob/main/summary.md), [ToC](https://github.com/chiphuyen/dmls-book/blob/main/ToC.pdf)):

1. Overview of Machine Learning Systems
2. Introduction to Machine Learning Systems Design (business and ML objectives, requirements, framing the problem)
3. Data Engineering Fundamentals
4. Training Data
5. Feature Engineering
6. Model Development and Offline Evaluation (includes experiment tracking and versioning)
7. Model Deployment and Prediction Service
8. Data Distribution Shifts and Monitoring
9. Continual Learning and Test in Production
10. Infrastructure and Tooling for MLOps (deployment, model store, feature store)
11. The Human Side of Machine Learning (users, teams, responsible AI)

- **Order:** chapters 2–9 follow one project's lifecycle; 10 and 11 step back to the platform and the organization. The summary of chapter 10 notes it skips monitoring "since it's already covered in Chapter 8", so infrastructure is a cross-cutting layer, not a step.
- **Prerequisites:** basic ML; the repo ships "a very short review of basic ML concepts" for readers who need it. Written for engineers, but the README says readers "without strong technical backgrounds might benefit the most from Chapters 1, 2, and 11" ([README](https://github.com/chiphuyen/dmls-book#who-this-book-is-for)).
- **Modeling boundary:** modeling is inside the book (chapter 6), but treated as model selection, experiment tracking, and evaluation, not as algorithms.
- **LLM boundary:** none in DMLS. The author's later book draws the line explicitly: "DMLS focuses on building applications on top of traditional ML models, which involves more tabular data annotations, feature engineering, and model training. AIE focuses on building applications on top of foundation models" ([AI Engineering README](https://github.com/chiphuyen/aie-book#reading-ai-engineering-aie-with-designing-machine-learning-systems-dmls)). That split matches this repo's ml-systems / ai-engineering split.

### Made With ML (Goku Mohandas)

Course page: <https://madewithml.com/courses/mlops/>; code: <https://github.com/GokuMohandas/Made-With-ML>.

- **Units, in order:** eight modules, Design → Data → Model → Develop → Utilities → Test → Reproducibility → Production. *Not fetched directly* (madewithml.com was blocked); the module order is the course page's as returned by a web search, and the lesson list on the page is an image in the README. From the course as last published, the lessons are roughly: Design (setup, product design, systems design); Data (preparation, exploration, preprocessing, distributed); Model (training, tracking, tuning, evaluation, serving); Develop (scripting, command line); Utilities (logging, documentation, styling, pre-commit); Test (code, data, models); Reproducibility (versioning, Docker); Production (jobs and services, CI/CD workflows, monitoring, data engineering). Treat lesson-level detail as unverified.
- **Order:** the README frames the course as going "from experimentation (model design + development) to production (model deployment + iteration)" ([mlops-course README](https://github.com/GokuMohandas/mlops-course#overview)). Software-engineering hygiene (scripts, testing, versioning) sits between modeling and production, as the step that makes production possible. Continual learning is the closing step, built on CI/CD plus monitoring (same README, "Continual learning").
- **Prerequisites:** none stated beyond Python; the audience is "all developers", graduates, and "product/leadership". ML basics live in a separate Made With ML *Foundations* course, so modeling is split off by design.
- **LLM boundary:** not a topic; the running example fine-tunes a BERT model for text classification (class `FinetunedLLM` in [`madewithml/models.py`](https://github.com/GokuMohandas/Made-With-ML/blob/main/madewithml/models.py)), used as an ordinary model in the pipeline.

### Full Stack Deep Learning (2022)

Schedule: [course/2022 index](https://github.com/full-stack-deep-learning/website/blob/main/docs/course/2022/index.md).

| Week | Lecture | Lab |
|---|---|---|
| pre | — | Pre-labs 1–3: CNNs, Transformers, PyTorch Lightning |
| 1 | Course Vision and When to Use ML | Lab overview |
| 2 | Development Infrastructure & Tooling | Experiment management |
| 3 | Troubleshooting & Testing | Troubleshooting & testing |
| 4 | Data Management | Data annotation |
| 5 | Deployment | Web deployment |
| 6 | Continual Learning | Model monitoring |
| 7 | Foundation Models | — |
| 8 | ML Teams and Project Management | — |
| 9 | Ethics | — |

- **Order:** framing first (lecture 1 covers when to use ML, feasibility, product archetypes), then tooling, testing, data, deployment, continual learning (FSDL's name for monitoring plus retraining), then organization and ethics. Data comes *after* development tooling and testing, unlike every other source.
- **Prerequisites and boundaries:** lecture 1 says the course is "about the unique aspects you need to know beyond training models" and does not "teach you ML or software engineering from scratch" nor "cover the full spectrum of MLOps" ([lecture 1](https://github.com/full-stack-deep-learning/website/blob/main/docs/course/2022/lecture-1-course-vision-and-when-to-use-ml/index.md#this-course)). Model training is pushed into pre-labs.
- **LLM boundary:** in 2022 foundation models were one lecture inside the course. In 2023 FSDL split LLMs into a separate "LLM Bootcamp" ([site nav](https://github.com/full-stack-deep-learning/website/blob/main/mkdocs.yml)), the same split Huyen made with a second book.

### DataTalksClub MLOps Zoomcamp

Syllabus: [README](https://github.com/DataTalksClub/mlops-zoomcamp#syllabus).

1. Introduction (what MLOps is, a maturity model, the NY Taxi running example)
2. Experiment Tracking & Model Management (MLflow, model registry)
3. Orchestration & ML Pipelines (notebook → parameterized script → orchestrator)
4. Model Deployment (online web/streaming vs offline batch)
5. Model Monitoring (Evidently, Prometheus, Grafana; services and batch jobs)
6. Best Practices (unit and integration tests, linting, pre-commit, CI/CD, Terraform)
7. Final project

- **Order:** each module adds a tool layer to the same trip-duration model. Testing and CI/CD come *last*, as polish, the opposite of Made With ML.
- **Prerequisites:** Python, Docker, command line, machine learning (e.g. their ML Zoomcamp), a year of programming ([README](https://github.com/DataTalksClub/mlops-zoomcamp#prerequisites)). Modeling is fully outside; there is no data-validation or data-management module.
- **Maturity model:** module 1 uses Microsoft's Azure MLOps maturity model, not Google's ([01-intro](https://github.com/DataTalksClub/mlops-zoomcamp/blob/main/01-intro/README.md)).
- **LLM boundary:** none; DataTalksClub runs a separate LLM Zoomcamp.

### Google Cloud, *MLOps: Continuous delivery and automation pipelines in machine learning*

<https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning>. *Not fetched directly* (host blocked); confirmed by web search, last reviewed 2024-08-28 per the search result. Structure as published:

- **The steps of an ML project:** data extraction, data analysis, data preparation, model training, model evaluation, model validation, model serving, model monitoring.
- **Level 0, manual process:** every step run by hand; a trained model is handed off and deployed; no CI/CD, no monitoring.
- **Level 1, ML pipeline automation:** the *pipeline* is deployed, not just the model, enabling continuous training (CT); adds data and model validation, a feature store, metadata management, and pipeline triggers.
- **Level 2, CI/CD pipeline automation:** pipeline code is itself built, tested, and deployed automatically.

It is not a curriculum: its levels describe how much of the same lifecycle is automated. It also adds CT to DevOps's CI and CD, which makes "continuous training" a named concept other sources treat as continual learning (DMLS 9, FSDL 6).

### Stanford CS 329S: Machine Learning Systems Design (Winter 2022)

[Syllabus source](https://github.com/stanford-cs329s/stanford-cs329s.github.io/blob/master/syllabus.html); [course page source](https://github.com/stanford-cs329s/stanford-cs329s.github.io/blob/master/index.html). Taught by Huyen; lectures track DMLS.

Lectures: understanding ML production → ML and data systems fundamentals → training data → feature engineering → model selection, development, training → offline evaluation → deployment → failures, distribution shifts, monitoring → monitoring and continual learning → ML infrastructure and platform → integrating ML into business. Tutorials and guest talks (evaluation, deployment, experiment tracking, monitoring tools, fairness/governance) are interleaved by week.

- **Prerequisites:** non-trivial programming (CS106B), "good understanding of machine learning algorithms" (CS229 or similar), a DL framework, basic probability.
- **Shape:** the lectures are topic-shaped; the calendar adds week-shaped things (tutorials, guest lectures, project workshop, demo day). Business integration closes the course, while DMLS opens with it (chapter 2).

### Kästner, *Machine Learning in Production* (MIT Press 2025; CMU 17-645)

[Book ToC](https://github.com/mlip-cmu/book/blob/main/SUMMARY.md); [course README](https://github.com/mlip-cmu/s2025/blob/main/README.md).

Six parts: **Setting the Stage** (models to systems, ML in a nutshell) → **Requirements Engineering** (when to use ML, goals and measures, requirements, planning for mistakes) → **Architecture and Design** (quality attributes, deploying a model, automating the pipeline, scaling, planning for operations) → **Quality Assurance** (model, data, pipeline, system quality; testing and experimenting in production) → **Process and Teams** (process models, interdisciplinary teams, technical debt) → **Responsible ML Engineering** (versioning and reproducibility, explainability, fairness, safety, security, transparency).

- **Order:** by discipline, not lifecycle. Testing is one part covering model, data, pipeline, and system; deployment and monitoring planning sit together under architecture.
- **Prerequisites:** "basic exposure to machine learning and basic programming skills, but do not require software engineering experience."
- **LLM boundary:** included, not split: the book assumes "you can train a model or build prompts", treating an LLM as another component.

## Synthesis

### The common spine

Every lifecycle-ordered source (DMLS, Made With ML, Zoomcamp, CS 329S, Google's step list) runs the same five moves in the same order:

1. **Framing:** why ML, which business objective, which requirements (DMLS 1–2, FSDL L1, MLIP part 2, CS 329S lecture 1; Zoomcamp only briefly).
2. **Data:** pipelines, training data, features, validation (DMLS 3–5, MWML Data, FSDL L4; absent from Zoomcamp).
3. **Model development as a process:** tracking, versioning, registry, offline evaluation (DMLS 6, MWML Model, FSDL L2/lab 4, Zoomcamp 2).
4. **Deployment and serving:** batch vs online, a prediction service (DMLS 7, MWML Production, FSDL L5, Zoomcamp 4; all seven sources).
5. **Monitoring and iteration:** drift, monitoring, continual learning / continuous training, testing in production (DMLS 8–9, FSDL L6, Zoomcamp 5, Google level 1).

All seven sources cover deployment and monitoring; that pair is the only content with no exceptions.

### Where they disagree

- **Testing and CI/CD placement.** Zoomcamp puts it last as "best practices"; Made With ML puts it in the middle, before production; FSDL early (week 3); Kästner makes quality assurance a whole part spanning model, data, pipeline, and system; Google treats CI/CD as the top maturity level. Testing has no agreed position, which suggests it is a cross-cutting topic rather than a step.
- **Pipelines and orchestration.** A module for Zoomcamp (3) and a level for Google (1); a lesson inside a larger unit for Kästner and Made With ML; mostly implicit in DMLS.
- **Infrastructure and platform** as its own unit (DMLS 10, CS 329S, FSDL L2) vs spread through the topics that use it (Made With ML, Zoomcamp).
- **Business framing position.** First (DMLS, FSDL, MLIP), last (CS 329S's "integrating ML into business"), or barely present (Zoomcamp). Two of seven give people/teams/ethics a closing unit (DMLS 11, FSDL 8–9); Kästner gives responsible engineering a whole part.
- **How much modeling is inside.** Zoomcamp and FSDL exclude it (prerequisite or pre-lab); DMLS, CS 329S, and Made With ML keep a model-development unit framed as process (tracking, evaluation), not algorithms.
- **LLMs.** The two sources that had LLM material in one course later split it off (FSDL → LLM Bootcamp; Huyen → *AI Engineering*, which describes itself as a companion to DMLS). Kästner keeps LLMs inside as components. Nobody puts LLM-specific technique in an ML systems spine.

### Topic-shaped vs week-shaped units

- **Topic-shaped** (a reader could enter, learn it, and leave; they reappear across sources under similar names): problem framing and requirements; data pipelines and validation; experiment tracking and model registry; deployment and serving; testing and CI/CD; monitoring and drift; continual learning / retraining; responsible ML (fairness, explainability, governance); team and organization.
- **Week-shaped** (exist because of a calendar or a running build): Zoomcamp's "Introduction" with environment setup and its "Best Practices" grab bag (tests + linting + IaC); Made With ML's "Develop" and "Utilities" (scripting, logging, styling, the code-hygiene steps one project needs before shipping); FSDL's "Development Infrastructure & Tooling" tour and its pre-labs; CS 329S's tutorials, guest lectures, project workshop, and demo day; every final project.
- **A different axis entirely:** Google's maturity levels. They cut across all the topics (each level automates more of the same steps), so they fit better as a lens or an ordering principle inside topics than as stages.

### Options for the path's stage structure

These map the findings onto the spine-plus-branches pattern in [ADR 0003](/docs/adr/0003-ml-stages-are-topics.md). The decision is left to the map issue.

- **A. Lifecycle spine, cross-cutting branches.** Spine: framing → data pipelines and validation → tracking and registry → deployment and serving → monitoring and drift. Branches: testing and CI/CD, pipeline automation and orchestration (Google's maturity levels as its frame), architecture and platform, responsible ML and teams. Matches DMLS and the five-move spine; puts the most contested topic (testing) where it is least bound to a position.
- **B. Lifecycle all the way (DMLS order).** One linear sequence with testing slotted where the reference system needs it. Closest to the most-cited sources and to a course's week order, but repeats the problem ADR 0003 rejected: contested topics get pinned to one course's pacing.
- **C. Discipline-shaped (Kästner).** Requirements → architecture/deployment → quality assurance → operations → process and responsibility. Coherent for software readers, but no other source orders it this way and it splits deployment and monitoring away from the data they act on.
- **D. Maturity-shaped (Google).** Stages as levels: a manual system end to end, then pipeline automation and CT, then CI/CD. Tells a clean story for a single system improving over time, but each stage would revisit every topic, which conflicts with "stages are topics".

Boundary evidence common to all options: modeling technique belongs to the ml path (sources either exclude it or reduce it to tracking and evaluation), and foundation-model applications belong to the ai-engineering path (the two sources that once mixed them have since split them).
