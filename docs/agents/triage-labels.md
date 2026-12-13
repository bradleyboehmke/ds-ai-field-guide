# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Edit the "Label in our tracker" column to match whatever vocabulary you actually use.

## Review tier labels

How much review a PR gets before it merges ([ADR 0012](../adr/0012-review-tiers.md)). The **Review tier** workflow sets exactly one of these on every PR, from the files it changes and its issue's label; the PR review job (`docs/agents/pr-review.md`) acts on it.

| Label | On an issue | On a PR |
| --- | --- | --- |
| `tier:low` | Not used: low tier comes only from what a PR changes. | Merges by itself once the required checks pass. |
| `tier:mid` | Its PRs get an AI review, automatic fixes, then auto-merge. Lesson revisions, ports of existing lessons, new Explainers. | The same. |
| `tier:high` | Its PRs wait for the owner after an AI review. New lessons, and anything the owner wants to read. | The same. |
| `post-merge-fix` | Not used. | Fixes a slip a merged PR let through. Its body says `Post-merge fix for #<that PR>`. |

When you write an issue that will become `ready-for-agent`, propose a tier in its body (`Proposed tier: tier:mid`, with one line of why), and don't apply the label: the owner confirms it when they move the issue to `ready-for-agent`. Lesson content with no tier label is high tier (beyond a low-tier edit), so a missing label means more review, not less. A PR's tier is never lowered automatically; only the owner lowers it, by changing the label by hand.
