# One citation system, the ML path's `.bib` retired (#28)

The field guide now cites only with the hand-written `## Sources` section the style guide specifies. This undoes the 2026-11 migration note that moved 4080's `references.bib` to the repo root.

- **Lessons:** nothing left to convert. Random Forests already cited through `## Sources`, and the stage 5 rewrite (#101) replaced Hyperparameter Tuning's two `[@key]` citations with a `## Sources` section.
- **Removed:** `references.bib` and the `bibliography:` line (and its comment) in `paths/ml/_metadata.yml`. No page sets `bibliography:` or uses `[@key]` citations any more.
