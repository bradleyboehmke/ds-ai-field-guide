# Site structure adopted (start of Phase 1)

- **Promoted to the site:** the chosen layout moved from `layout-prototypes/` (profile `c`) to the repo root as the site. It is now one `_quarto.yml` with no profiles, plus `freeze: auto`. The prototype variants (A, B, C1, C2) were removed and remain in git history.
- **Resources page:** groups (wrangling and ML cheat sheets named by topic, setup, datasets, working with AI) shown as expandable rows of item cards. It was added after the layout was chosen and uses the same look as course pages.
- **Lesson template:** added `_templates/lesson.qmd`. Front matter fields: `tier`, `stage`, `order`, `prerequisites`, `extends`, `courses`, `notebook`.
- **Views ADR:** the front-matter views and why they don't use Quarto listings are recorded in [ADR 0002](/docs/adr/0002-front-matter-views-built-by-lua-filter.md).
- **Placeholder content:** lessons, course weeks, and resource items are still placeholders modeled on 4080 and 7025. They will be replaced in Phase 2.
- **Next:** Phase 0b audit (inventory, 7025 vs 4080 diff, style guides).
