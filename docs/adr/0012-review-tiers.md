# PRs are sorted into review tiers by risk and how well they can be checked

Agents write nearly every PR here, and the owner used to read each one before it merged, so review time is the bottleneck, not writing time. Following Addy Osmani's "Your Ambition is your Agent's Bottleneck", each PR gets a **review tier**. The tier depends on how much harm a mistake would do and how well checks can prove the change right. Checks carry the routine changes, and the owner's review goes to the few that need judgement.

## The tiers

- **Low tier: merges itself.** A change note, a `_freeze/` refresh, or an edit to an existing lesson, deck, note, resource page or README that changes at most 20 lines in total and touches no code cell and no front matter. The PR review job turns on auto-merge, and GitHub merges it once the required checks pass. There is no AI review.
- **Mid tier: AI review, automatic fixes, then auto-merge.** Lesson revisions, ports of existing lessons and new Explainers, chosen on purpose with a `tier:mid` label on the issue, and changes the other rules don't cover. An AI review compares the change with its issue's spec, `STYLE_GUIDE.md`, `SLIDE_STYLE_GUIDE.md`, the ADRs, `GLOSSARY.md` and the word-count report. It fixes hard rule violations and small missing pieces the spec spells out in a separate commit, then reviews again, at most twice. A clean pass turns on auto-merge.
- **High tier: AI review, then the owner.** New lessons, ADRs, the glossary, the style guides, course pages, the files that set these rules or run the checks behind them, lesson content with no tier label, and anything the owner labels `tier:high`. The same review runs, posts its findings and pushes its proposed fixes as a separate commit, so the owner sees both the original work and what the review changed. The owner merges by hand.

## How a PR gets its tier

1. **Fixed rules, not the agent.** `scripts/tier.py` works out the tier from the files the PR changes and the path rules in `.github/review-tiers.toml`, and the **Review tier** workflow sets exactly one `tier:` label on every push. The highest tier any rule gives wins.
2. **The issue's label can raise the tier, never lower it.** Paths can't tell a port of an existing lesson (mid) from a brand-new lesson (high), so the issue carries `tier:mid` or `tier:high`. The label comes from the issue the PR closes, or failing that the issue it's part of, so the children of a large issue (a path port) inherit its label and one child can still be raised on its own. Agents that write issues propose a tier; the owner confirms it when moving the issue to `ready-for-agent`.
3. **A missing label means more review.** Lesson content with no tier label is high tier, unless the change is small enough for low tier, and so is a new lesson unless its issue says `tier:mid`.
4. **Never lowered automatically.** The tier is worked out again on every push and never drops below the PR's current label, so a PR that opens as a typo fix can't add a lesson later and still merge itself. Only the owner lowers a tier, by changing the label by hand.
5. **The rules guard themselves.** Any change to `.github/` (the workflows and the path rules), `scripts/tier.py`, the check scripts, `CLAUDE.md` or `docs/agents/` is high tier. The workflow runs the rules and script from `main`, not from the PR, so a PR that edits them is judged by the rules it would replace.
6. **A mid-tier PR moves up to high** when findings remain after two rounds, when there is scope creep or something looks wrong, when a finding is a judgement call about teaching content, when a missing piece is more than a small addition, or when a fix would change what a lesson teaches. The review comment says why.

## What makes it safe to merge without reading

- **Required checks on every PR.** The site renders from `_freeze/` as the publish build does, and the deck, course-page, notebook-text, path-structure, widget and script tests run against it (`checks.yml`). The frozen-results check and the notebook runs run on every PR and decide inside the job whether there's anything to check, because a required check that doesn't run blocks the PR. The word-count check fails a changed lesson that ends above 4,500 words and got longer.
- **Drafts until finished.** Agents open PRs as drafts, mark them ready when finished, and stop pushing once they're ready. The review job reviews only ready PRs, and is the only one that pushes to them after that.
- **One reviewer job, on a schedule.** A scheduled cloud session runs hourly from 7am to 11pm US Eastern under the owner's GitHub access and follows `docs/agents/pr-review.md`. It, not a GitHub Action, turns on auto-merge: GitHub says events from an Action's own token start no new workflow runs, so a merge done that way might not start the publish workflow. When a PR's checks have all passed before the job reaches it, GitHub won't turn auto-merge on, so the job merges a low-tier or clean mid-tier PR itself, only while GitHub reports it clean at the commit it checked. Each reviewed PR has one review comment recording the commit it reviewed, so a new push gets a new review and nothing is reviewed twice. The owner is notified only when a PR needs them; their queue is the open `tier:high` PRs with a review comment.

## Widening the tiers

- **Slips decide.** The weekly summary counts, per tier, the PRs merged and the reverts and post-merge fixes against them (`changelog.py slips`). The owner moves a kind of change between tiers when the counts justify it: "only add zeros as fast as your checks can keep up". The low tier starts narrow on purpose.
- **Repeat catches become checks.** When the owner's review catches something a script could have caught, it becomes a check, so that kind of change can move down a tier.

## Considered Options

- **CodeRabbit or a similar hosted reviewer:** rejected for now. A second reviewer adds comments to read but doesn't decide which PRs the owner can skip, and most of this repo is lessons, decks and generated `_freeze/` output, not application code. A reviewer that reads this repo's own style guides, ADRs and issue specs fits better. A different model's view could still be worth a trial later.
- **Let the AI reviewer pick the tier:** rejected. An agent shouldn't decide how closely its own work is checked.
- **Start the review from a GitHub event:** not now. It would need an Anthropic credential stored in GitHub; a schedule reuses the owner's cloud sessions, as the weekly summary job does. An hourly run that finds nothing costs very roughly 20 to 25 cents at API prices, against the owner's plan.
- **Require an approving review for high tier:** not possible. GitHub doesn't let the owner approve PRs opened under their own account, so "owner review" means auto-merge is never turned on for that tier.

## Consequences

- Every session acts under the owner's GitHub account, so tier labels prevent mistakes, not misuse: an agent could change a label by hand. `CLAUDE.md` forbids it, and the tier is worked out again on every push.
- Mid-tier lessons reach `main` without the owner reading them. The weekly summary's counts are where slips show up, and a revert or a post-merge fix is the remedy.
- Explainers start in mid tier: they have come out well when properly specified, and the owner can raise any one to high.
- The required checks take a few minutes per PR, most of it the site render.
- The two lessons already over 4,500 words aren't split by this; the word-count check only stops them from growing.
