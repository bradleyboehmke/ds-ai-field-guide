# Change notes and weekly summaries, merged by a scheduled job

Every PR added an entry at the top of `CHANGELOG.md`, so two open PRs always edited the same lines, and with ten PRs merging a day the conflicts slowed every merge. Now each PR adds its own **change note** in `changelog.d/`, which no other PR touches, and `CHANGELOG.md` holds only **weekly summaries**, one per ISO week in US Eastern time by merge date to `main`. A scheduled Claude Code cloud session writes each summary the Monday after the week ends, moves that week's notes into `changelog.d/<week>/`, and opens a PR with auto-merge on. A required `changelog` check, which GitHub enforces through a ruleset on `main`, is what lets that PR merge with no one reading it first.

## Considered Options

- **Keep the per-PR detail only in PR descriptions** and have the job summarize from the GitHub API: rejected because the record would live outside git, where agents and `grep` can't find it, and would only be as good as each PR body.
- **Delete change notes once summarized**, as towncrier does: rejected because the detail serves future maintainers, who are one of the changelog's two readers.
- **Leave filed notes flat and work out each one's week from `git log`:** rejected because week folders make "not yet summarized" a plain fact (a note at the top of `changelog.d/`) and make the archive browsable by week. Merge dates still come from git, but only for notes that haven't been filed.
- **A GitHub Action with an API key writes the summary:** rejected for a scheduled cloud session that follows a repo doc, `docs/agents/weekly-summary.md`, so the job's instructions change through ordinary PRs.
- **The session waits for CI and then merges:** rejected for GitHub auto-merge behind a required check, so the gate doesn't depend on the agent following its prompt.

## Consequences

- Every PR to `main` needs the `changelog` check, the owner's included. The repository admin role is on the ruleset's bypass list, for a broken check or an urgent fix.
- The check can't judge a summary's prose, only that it exists and that no note is lost, linked twice or left behind. A weak summary reaches `main` unread; fix it with a normal PR.
- Change notes use root-relative links (`/docs/adr/...`), which GitHub resolves from the repo root, so a note's links survive the move into its week folder.
- A run stops while an earlier summary PR is open, so a failed week blocks later ones until someone fixes or merges it. `prepare` then files every finished week at once.
