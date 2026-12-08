# Change notes

Every PR that changes the guide adds a **change note** here: one Markdown file that records what changed and why, with the detail a future maintainer needs. PRs never edit [`CHANGELOG.md`](/CHANGELOG.md). A scheduled job files each week's notes into a week folder (`2026-W49/`) and writes that week's summary in the changelog ([`docs/agents/weekly-summary.md`](/docs/agents/weekly-summary.md)). Because each PR adds its own file, PRs don't conflict over the changelog.

## Writing one

- **Name:** `changelog.d/<slug>.md`, a short lowercase slug of the title, such as `squares-explainer-r2.md`. Put it at the top of `changelog.d/`, never in a week folder: the job decides the week from the date the PR merges.
- **First line:** `# Title (#issue)`, the title in the same style as the PR's. The job uses it as the link text in the weekly summary, and the check fails without it.
- **Body:** what changed and why, as specific as a maintainer needs: the files, the decisions, what was left out and why. Bullets that lead with a bold label work well. Link ADRs and other repo files with root-relative links (`/docs/adr/0005-....md`), which keep working when the note moves into its week folder.
- **More than one:** a PR can add several notes when it makes separate changes, and an issue can collect notes from several PRs.
- **Later fixes:** a PR can edit a note that hasn't been filed yet. Once it's filed, leave it: add a new note that says what changed.

A PR that only fixes a typo or changes nothing anyone would look for can skip the note: give it the `no-changelog` label.

## The check

The `changelog` check (`.github/workflows/changelog.yml`, running `scripts/changelog.py check`) runs on every PR. It fails when:

- the PR changes anything outside `CHANGELOG.md` and `changelog.d/` and adds no change note here, unless it has the `no-changelog` label;
- `CHANGELOG.md` has a heading that isn't a week, which is what an old-style changelog entry looks like;
- a week's summary is missing, unwritten, links a note twice or misses one, or a note sits here though its week is already summarized.

Run it locally with `python3 scripts/changelog.py check --base origin/main`.
