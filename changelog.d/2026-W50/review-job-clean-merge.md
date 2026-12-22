# The PR review job merges a PR whose checks have already passed (#248)

- **What changed:** GitHub won't turn on auto-merge for a PR whose required checks have all passed, so the first trial's low-tier PR stuck. [The review job](/docs/agents/pr-review.md) now merges a low-tier or clean mid-tier PR itself in that case, only while GitHub reports it clean at the commit it checked. It never merges a high-tier PR. [ADR 0012](/docs/adr/0012-review-tiers.md) records the exception.
- **Also:** the job and `scripts/tier.py` fetch full history first, since a shallow clone can't find a PR's merge base.
