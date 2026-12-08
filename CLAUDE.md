# CLAUDE.md

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `bradleyboehmke/ds-ai-field-guide` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` plus `docs/adr/`, created lazily. See `docs/agents/domain.md`.

### Change notes

Every PR adds a change note, `changelog.d/<slug>.md`, and never edits `CHANGELOG.md`: a scheduled job writes the weekly summaries there. See `changelog.d/README.md`. The weekly job itself follows `docs/agents/weekly-summary.md`.
