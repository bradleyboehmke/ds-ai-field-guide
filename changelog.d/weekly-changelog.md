# Change notes and a weekly changelog

Every PR used to add an entry at the top of `CHANGELOG.md`, so any two open PRs edited the same lines and conflicted at merge. The changelog is now two layers ([ADR 0006](/docs/adr/0006-change-notes-and-weekly-summaries.md); terms in [GLOSSARY.md](/GLOSSARY.md), Records).

- **Change notes.** Each PR adds `changelog.d/<slug>.md`, with the detail the old entries had and a `# Title` first line. How to write one: [`changelog.d/README.md`](/changelog.d/README.md).
- **Weekly summaries.** `CHANGELOG.md` holds one section per ISO week (Monday to Sunday, US Eastern, by merge date to `main`): a short overview for someone keeping up with the guide, then one link per change note filed in `changelog.d/<week>/`.
- **Backfill.** The 111 old entries are now change notes, their dates dropped from the titles and their repo links made root-relative so they work from any folder. Weeks 2026-W48 (22 notes) and 2026-W49 (79) are filed and summarized. This week's 10 notes, and this one, stay at the top of `changelog.d/` for the first scheduled run.
- **`scripts/changelog.py`.** `check` checks the invariants above on every PR, and `prepare` moves a finished week's notes into its folder and adds the week's section with a placeholder for the summary. Standard library only. Tests: `tests/test_changelog.py`, run by `make test-slides`.
- **The `changelog` check** (`.github/workflows/changelog.yml`) runs on every PR, with no path filter, so a ruleset can require it on `main`. A PR that changes anything outside the changelog must add a change note unless it has the `no-changelog` label.
- **The weekly job.** A scheduled cloud session runs Mondays at about 05:45 Eastern and follows [`docs/agents/weekly-summary.md`](/docs/agents/weekly-summary.md): it files last week's notes, writes the summary, opens a PR and turns on auto-merge, so the PR merges once `changelog` passes. It stops without doing anything while an earlier summary PR is open.
- **Pointers.** `CLAUDE.md` tells agents to add a change note and never edit `CHANGELOG.md`, and the README lists the change notes with the other decision records.
