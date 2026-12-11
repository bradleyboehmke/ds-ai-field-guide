# PRs are sorted into review tiers by risk and how easily they can be checked

Agents write nearly every PR here, and the owner reads each one before it merges, so review time is the bottleneck rather than writing time. Following Addy Osmani's "Your Ambition is your Agent's Bottleneck", each PR now gets a **review tier**. The tier depends on how much harm a mistake would do and how well automated checks can prove the change is right. Checks carry the routine changes, and the owner's review goes to the few that need judgment.

## The tiers

- **Low tier: auto-merge.** Every changed file is on a short allowlist: change notes in `changelog.d/`, `_freeze/` refreshes, and prose edits to an existing lesson of at most 20 changed lines that touch no code cell and no front matter. The PR merges by itself once the required checks pass. There is no AI review.
- **Mid tier: AI review, automatic fixes, then auto-merge.** Revisions to existing lessons, ports of existing lessons, new Explainers, and anything the low and high rules don't cover. An AI review compares the change with what it was meant to do: the issue's spec, `STYLE_GUIDE.md`, `SLIDE_STYLE_GUIDE.md`, the ADRs and `GLOSSARY.md`. Findings that are clearly about the spec or a style rule get fixed in a separate commit, and the review runs again. The PR merges by itself once a review pass comes back clean and the checks pass.
- **High tier: AI review, then the owner.** New lessons under `paths/`, ADRs, `GLOSSARY.md`, course pages with dates or grading, the files that guard the rules, and anything the owner labels `tier:high`. The same AI review runs. It posts its findings and puts its proposed fixes in a separate commit, so the owner can see both the original work and what the review changed. The owner merges by hand.

## How a PR gets its tier

1. **Changed paths set a minimum tier.** A path list in the repo maps paths to tiers, and the riskiest changed file sets the minimum.
2. **The issue's label can raise the tier, never lower it.** Paths can't tell a port of an existing lesson (mid) from a brand-new lesson (high), so the issue carries `tier:mid` or `tier:high` and its PR inherits it unless the paths already require a higher tier.
3. **Only the owner moves a PR down a tier.**
4. **The rules guard themselves.** Any change to `.github/`, the tier path list, `CLAUDE.md` or `docs/agents/` is high tier.
5. **A mid-tier PR moves up to high** when two review rounds still leave findings, when a finding is a judgment call rather than a rule ("this explanation may confuse students"), or when a fix would change what the lesson teaches.

## Widening the tiers

- **Revert rate decides.** The weekly summary reports the reverts and post-merge fixes in each tier. A kind of change moves down a tier after a few clean weeks and moves back up when reverts climb. The low tier starts narrow on purpose.
- **Repeat catches become checks.** When the owner's review catches something a script could have caught, it becomes a test, so that kind of change can move down a tier.

## Considered Options

- **CodeRabbit or a similar hosted reviewer:** rejected for now. A second reviewer adds comments to read but doesn't decide which PRs the owner can skip, and most of this repo is lessons, decks and generated `_freeze/` output rather than application code. A reviewer that reads this repo's own `CLAUDE.md`, style guides and ADRs fits better. It would bring a different model's view, which still makes it worth a trial later.
- **Let the AI reviewer pick the tier:** rejected. An agent shouldn't decide how closely its own work is checked, so tiers come from paths and labels.
- **Require an approving review for high tier:** not possible. GitHub doesn't let the owner approve PRs opened under their own account, so "owner review" means auto-merge is never turned on for that tier.

## Consequences

- The tier workflow, the path list and the review action still need building. Until they exist, every PR merges by hand as before.
- Which `/code-review` skill runs in CI is still open: `mattpocock-skills:code-review` checks standards and spec, and the built-in `code-review` looks for correctness bugs. Whether either can run inside the GitHub Action has not been checked.
- Mid-tier lessons reach `main` without the owner reading them. The weekly summary is where the owner sees them, and a revert is the fix.
- Explainers start in mid tier. They have come out well when properly specified, and the owner can raise any one to high.
