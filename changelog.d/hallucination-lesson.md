# Hallucination: a core Stage 1 lesson on why a model answers when it doesn't know, and when it shouldn't

The sixth core lesson of the AI Engineering path's Stage 1. Its one idea: knowing more and knowing when to stop are separate, and you design for the second. Scope was settled with Brad on 2026-12-24.

- **Placement.** `tier: core`, stage 1, order 6, after Model tiers, because evals and retrieval both build on it. Base model moves to order 7 and Reasoning models to 8. [ADR 0010](/docs/adr/0010-ai-engineering-stages-stay-themes.md) lists it as core, and the stage intent now includes wrong answers.
- **Definition.** A hallucination is a plausible claim that nothing backs up: *unsupported*, not *false*. A lucky guess is one, and an outdated answer isn't. Next-token prediction's one-line definition was changed to match.
- **Results.** Brad's 150 replies from ai-engineering-notes Study 0009 (Haiku 5.5 with four instructions, Opus 5.5 with one), merged into `data/hallucination_runs.csv`. Labels are Brad's rules applied by Claude, and the lesson says so. `warned` is a new column: 26 of the 28 wrong answers said they were unsure. The lesson says what the runs can't show: six questions a group, `target` changes several things at once, and Opus was never run with a strict instruction.
- **Calculator.** `widgets/guess-cost.js`, asked for by Brad: set what a wrong answer costs and how many of 30 your system gets right, wrong and abstained, and see its score, its rank against four recorded runs, the scores across costs 0 to 10, and the break-even confidence. Tested against the lesson's own `score()` and `break_even()`.
- **Five illustrations,** `images/hallucination-*.svg`, tested in `hallucination-figures.test.js`. The two-birthdays bars are a sketch and say so.
- **AI in practice.** Five references on weather and ice cream sales, asked for with no search. All five DOIs were real and none was about ice cream; pushed for guesses, the assistant declined. Recorded from a Claude Code subagent on the `sonnet` setting with no tool calls, because `claude -p` wasn't signed in; see `notes/ai-engineering/hallucination/`.
- **Environment.** pandas 2.3.0 joins the path's environment, as in wrangling.
- **Hand-edited frozen results.** Next-token prediction, Base model and Reasoning models changed by one line each. Their frozen markdown and hashes were edited to match rather than re-rendered, as in earlier PRs.
- **Notebook.** It reads the CSV from `main`, so it runs in Colab only after this merges. It was run top to bottom against the local file.
