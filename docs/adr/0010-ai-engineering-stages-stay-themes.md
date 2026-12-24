# AI Engineering stages stay one theme each, and unstaged themes get a stage of their own

ADR 0001 made each staged theme of ai-engineering-notes a stage of the ai-engineering path, and made its unstaged themes (AI-assisted engineering, Leading AI engineering teams) extension lessons. Planning the port (#29) tested both halves. Each Stage 1 term page is already lesson-sized (1,300 to 4,600 words), and the theme's plan has 16 lessons, so one stage per theme gives stages far bigger than the other paths' two to four core lessons. And an extension lesson is "linked from the core lesson it extends", which a page on reviewing agent-written code or on build versus buy doesn't have.

We keep one stage per theme and size it with tiers: a stage's central lessons are core, and the rest are extensions of a core lesson. A stage grows by adding extensions, as the other paths' stages will. The unstaged themes become a final stage, **Alongside the path**, whose lessons are core and can be read at any point after stage 1. This keeps the first half of ADR 0001 and supersedes its second half.

## Considered Options

- **Split each theme's blocks into stages of three or four lessons**: rejected because the ai-engineering path would have many more stages than any other path, and a stage would no longer match a theme in ai-engineering-notes.
- **Stretch "extension lesson" to cover pages with no core lesson**: rejected because it gives one tier two meanings.
- **Attach each unstaged page to the nearest core lesson**: rejected because most of those pages cut across stages, so the links would mislead.

## Consequences

- Stages 1–3 are the spine; 4 (context and retrieval), 5 (agents, also needs 4) and 6 (production) are branches. Stage 7 is Alongside the path.
- In Stage 1, Tokens, Next-token prediction, Sampling, Context window, Model tiers and Hallucination (added 2026-12-24, because evals and retrieval both build on it) are core; Base model and post-training extends Next-token prediction, and Reasoning models extends Model tiers.
