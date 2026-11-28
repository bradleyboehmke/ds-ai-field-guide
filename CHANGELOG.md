# Changelog

Structural decisions for the Data Science & AI Field Guide, newest first. Terms are defined in [GLOSSARY.md](GLOSSARY.md).

## 2026-11-28: Planning session

- **Deadline:** BANA 4080 and 7025 are taught from the new site in Spring 2027 (early January). The work through Phase 2 (migrating the wrangling and ml paths) must be done by then. The Phase 2b rewrite, the ml-systems path, and full CI continue during the semester.
- **Phases reordered:** a new **Phase 0a (layout prototypes)** runs before the audit. The original Phase 0 becomes **Phase 0b (audit and plan)** and still stops for approval before migration.
- **Phase 0a scope:**
  - **Variants:** three variants, each a minimal real Quarto project under `layout-prototypes/{a,b,c}/` on branch `prototype/layouts`.
    - **A, close copy of ai-engineering-notes:** no sidebar, a strip of badges under each title, and a listing-driven path index.
    - **B, docs style:** a per-path sidebar with stages as collapsible sections, plus prev/next links.
    - **C, hybrid:** A's badge strip and path index, plus B's sidebar and prev/next on lesson pages only.
  - **Shared across all three:** the navbar (Start Here | Paths | Courses | Resources | GitHub), a landing page with two routing cards (UC course, self-learner), a BANA 4080 course page as a single week table, and the `cosmo` theme with a `darkly` dark mode.
  - **Content:** placeholder lessons modeled on the real 4080 and 7025 pages, not copies of them.
    - wrangling path: 2 stages × 2 lessons, plus 1 extension lesson
    - ml path: 1 stage × 2 lessons, including one long lesson
    - mock `.callout-ai` and `.callout-ai-challenge` callouts
    - the 4080 course page covers 3 weeks
    - lessons use the kickoff sections (Concept / Hands-on / AI in practice / Going deeper) until `STYLE_GUIDE.md` exists
  - **Done when:** each variant is published as an Artifact with notes on what it does well and badly. The chosen variant, or a mix, becomes the Phase 1 scaffold.
- **Vocabulary:** path, stage, lesson (core or extension), course page, and week are defined in the glossary. Module and chapter refer only to the old books.
- **Stages hold lessons:** a stage holds one or more lessons in a fixed order, so lesson front matter needs both `stage:` and an order within the stage.
- **ai-engineering-notes themes become stages** of the future ai-engineering path. See [ADR 0001](docs/adr/0001-ai-engineering-themes-become-stages.md).
