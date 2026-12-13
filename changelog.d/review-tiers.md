# Review tiers: required checks, tier labels and a scheduled AI review (#248)

- **What changed:** every PR now gets a **review tier**, set as a `tier:low`, `tier:mid` or `tier:high` label by a new workflow from the files it changes and its issue's label ([ADR 0012](/docs/adr/0012-review-tiers.md)). Low tier merges itself once the checks pass, mid tier merges after an AI review and its fixes, and high tier waits for the owner.
- **New checks on every PR:** the site renders from its frozen results and the deck, course-page, path-structure, widget and script tests run against it. The frozen-results check and the notebook runs now run on every PR, and the word count fails a lesson that ends above 4,500 words and got longer.
- **The review job:** [docs/agents/pr-review.md](/docs/agents/pr-review.md) is what the hourly review session follows. Agents open PRs as drafts and stop pushing once they mark them ready.
- **Weekly summary:** each week ends with a line counting PRs merged, reverted and fixed after merging, per tier.
- **Style guide:** lessons may run to 4,500 words when the content needs it. **Glossary:** adds *review tier* and *post-merge fix*.
- **Fixed on the way:** ML stage 3's classification deck had a solution-code line too wide for its slide, which the new check caught. It now wraps onto two lines.
