# Phase 1 finished

- **Stages:** wrangling has 6 stages and ml has 7, one per old module, with titles and intents in each `_metadata.yml`. The placeholder lessons moved into their real stages (wrangling 3–4, ml 4), and the sidebars list only stages that have lessons.
- **Designing ML Systems:** seven placeholder stages from the BANA 7075 redesign's curriculum, and a 7075 course page with seven placeholder weeks.
- **Course pages:**
  - every week row has a stable `#week-N` anchor, and every stage row a `#stage-N` anchor, for redirects and links
  - a `checkpoint:` slot for project checkpoints, separate from the lab, shown as a fourth section and a "Checkpoint" quick link
  - empty stages and weeks say "Coming soon"
- **Environments:** `paths/wrangling/pyproject.toml` and `paths/ml/pyproject.toml`, pinned to BANA 4080's versions (pandas 2.3.0, Python 3.12). torch is in an optional `deep-learning` group. Both are locked (`uv.lock`) and install cleanly with uv.
- **Data:** `data/` holds 4080's datasets (52 MB), minus `masters_data/` and `completejourney/`. Code runs from the project root (`execute-dir: project`).
- **Private files:** `instructor/` (gitignored) holds the 4080 and 7025 quizzes and the 7025 discussion prompts.
- **About page:** linked from the footer, so the navbar stays as the kickoff set it.
- **License:** MIT, matching 4080 and 7025.
- **Next:** Phase 2, migrating the wrangling path, then ml.
