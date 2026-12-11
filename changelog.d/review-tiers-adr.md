# ADR 0012: PRs sorted into review tiers

- **What changed:** [ADR 0012](/docs/adr/0012-review-tiers.md) sorts each PR into a low, mid or high **review tier** by risk and by how easily checks can prove it right. Low tier auto-merges. Mid tier gets an AI review and automatic fixes, then auto-merges. High tier gets an AI review, then the owner merges by hand.
- **Glossary:** adds *review tier*.
- **Not built yet:** the tier workflow, the path-to-tier list and the AI review action. Until they exist, PRs merge as before.
- **Rejected for now:** CodeRabbit, on the grounds that it adds comments to read without deciding which PRs can skip review.
