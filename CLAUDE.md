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

### Pull requests and review tiers

Every PR gets a review tier, `tier:low`, `tier:mid` or `tier:high`, from fixed rules: the files it changes and its issue's tier label. Low merges once the required checks pass, mid merges after an AI review, and high waits for the owner. See `docs/adr/0012-review-tiers.md` and `docs/agents/triage-labels.md`.

- Open every PR as a draft, and mark it ready for review only when the work is finished and the checks pass locally.
- Once a PR is marked ready, stop pushing to it. The PR review job (`docs/agents/pr-review.md`) reviews it and pushes any fixes; two writers on one branch push competing fixes.
- Say which issue the PR is for in its body: `Closes #<n>`, `Part of #<n>`, or both. The tier and the review's spec come from those issues.
- Never set, change or remove a tier label, and never edit `.github/review-tiers.toml` to change your own PR's tier.
- When you write an issue, propose a tier in its body and leave the label to the owner.
