# ML path stages are topics, not course weeks

The ML path was migrated with one stage per BANA 4080 module (weeks 8–14), as MIGRATION_PLAN decision 6 set out. That tied the path's shape to one course and left no clean home for topics the course doesn't reach. Examples are regularization, gradient boosting libraries, interpretation beyond feature importance, and deep learning as a bridge to the ai-engineering path. We reorganized the ML path into nine topic stages. Stages 1–5 are a spine (introduction, regression, classification, trees, a mature modeling workflow). Stages 6–9 are branches off it (unsupervised, advanced tabular models, interpretation, deep learning). Courses assign lessons from anywhere on the path, by file path, week by week.

## Considered Options

- **Keep one stage per course week**: rejected. Every topic outside 4080 would become an extension of whichever week it happened to sit near, and a second course using the path would inherit 4080's pacing.
- **Strictly linear stages**: rejected. Unsupervised learning and deep learning don't need everything before them, and a course should be able to pick them without the advanced tabular stage.

## Consequences

- **Core** no longer means "assigned by a course". It means a reader needs the lesson to meet its stage's intent (see GLOSSARY.md). Courses assign core and extension lessons alike.
- The path page and the sidebar no longer line up with 4080's weeks. The course page carries that mapping, as it already does for lessons (ADR 0002).
- The spec and its rollout waves live in issue #2.
