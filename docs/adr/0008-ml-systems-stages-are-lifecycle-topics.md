# ml-systems stages are lifecycle topics with cross-cutting branches

The Designing ML Systems path was set up with seven placeholder stages, one per BANA 7075 week (MIGRATION_PLAN, BANA 7075). That is the pattern ADR 0003 rejected for the ml path: it pins every topic to one course's pacing. It also leaves no clean home for topics that cut across the lifecycle, such as Git and collaboration, testing and CI, responsible AI, the people around a system, and architecture and design documents. We replaced the placeholders with eight topic stages and a "What's next" stage. Stages 1–5 are a spine that follows the lifecycle most books and courses teach (#205): ML systems and their framing, data pipelines and validation, model development as a process, deployment and serving, and monitoring and retraining. Stages 6–8 are branches, each naming what it depends on: testing and CI/CD (1–4), responsible ML and human oversight (1–4), and designing the whole system (1–5). "What's next" points to the ml path, for modeling depth, and the ai-engineering path, for applications on foundation models and LLMOps. No stage title or intent names a particular reference system, so a different one can take the current one's place.

## Considered Options

These are options A–D of the #205 findings (`docs/research/ml-systems-curricula.md`).

- **A. Lifecycle spine with cross-cutting branches**: chosen. It mirrors ADR 0003, keeps the order readers expect, and gives testing, responsible ML and whole-system design a home a course can pick up when it's ready.
- **B. Lifecycle all the way**: rejected. Testing and CI/CD would sit wherever one course happens to teach it, the problem ADR 0003 rejected.
- **C. Discipline-shaped** (Kästner: requirements, architecture and deployment, quality assurance, operations, process and responsibility): rejected. No other source orders the topics this way, and it separates deployment and monitoring from the data they act on.
- **D. Maturity-shaped** (Google's MLOps maturity levels): rejected. Every stage would revisit every topic, which conflicts with stages being topics.

## Where the cross-cutting topics live

- **Working environment:** a core lesson in stage 1 on running the reference system in Colab and a Codespace, not a stage of its own. Every later lesson carries a short launch box that links back to it.
- **Git and collaboration:** a core lesson in stage 1, using issues, branches and pull requests in the GitHub web interface. Command-line Git is its build extension. It isn't in the testing branch, because a course needs it before that branch's prerequisites are met.
- **Team roles:** a section of stage 1's "what an ML system is" lesson. A course's own project roles stay in its project brief.
- **Maturity levels:** introduced once in stage 1, against a reference system shown at several maturity levels. Later lessons refer back to them, not repeat them.
- **Feature stores:** a conceptual section in stage 2.
- **Containers:** in stage 4, taught as the concept, with Docker as the hands-on example. A Codespace is itself a container, so the lesson can start there.
- **Responsible AI:** model documentation and approval is a core lesson in stage 4, as a gate on the way to release. Human-in-the-loop review and fairness and trust form branch 7. Stakeholder alignment sits in stage 1's framing lesson, and every core lesson still closes with the Leader lens (ADR 0007).
- **Retraining:** closes stage 5, as the decision to retrain, investigate, or roll back. Automating it is a stage 8 concept.
- **Architecture and platform:** branch 8, with orchestration, continuous training, feature stores and Kubernetes as concepts (#204).

## Consequences

- Stage 1 holds four core lessons: what an ML system is, framing and requirements, running the reference system, and changing it through a pull request.
- Stage 7 starts with no deck of its own. A deck is now built around the lessons a course teaches in one class, not around one stage, so a course draws stage 7's lessons into other weeks' decks. This loosens ADR 0004's "stage deck", which stays on the path for readers outside a course; where decks are kept is left to #207.
- The path page no longer lines up with BANA 7075's weeks. The course page carries that mapping, as ADR 0003 says for ml.
- BANA 7075's fixed frame (Week 0 plus seven weeks) can sequence the stages without breaking a prerequisite:
  - Week 0 assigns stage 1's running-the-system lesson.
  - Weeks 1–4 assign stages 1–4. Week 3 adds ml lessons as needed, and week 4 adds stage 7's human-in-the-loop lesson.
  - Week 5 assigns stage 6, and week 6 assigns stage 5 with stage 7's fairness and trust lesson. Testing before monitoring keeps the course's existing order, and stage 6 needs only stages 1–4.
  - Week 7 assigns stage 8 alongside the course's own integration and defense.
- The spec is issue #216; the question-by-question reasoning is in the #209 grilling thread.
