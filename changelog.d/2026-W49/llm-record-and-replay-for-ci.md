# LLM record-and-replay for CI (#26)

AI Engineering experiments call Claude, so they couldn't run in CI. They now call it through a small wrapper that records each reply once and replays it after.

- **`paths/ai-engineering/`** gets its own uv environment (`pyproject.toml`, `uv.lock`) with `anthropic` 2.17.0, like the wrangling and ml paths. It installs `field_guide_llm` from `src/`.
- **`field_guide_llm.client()`** has the same `messages.create(...)` call as `anthropic.Anthropic()`, and returns the same `Message`. Each request is saved as one JSON file (the request and the reply), named by a hash of the request, in a `recordings/` folder beside the notebook. Three modes, set with `FIELD_GUIDE_LLM_MODE` or `client(mode=...)`:
  - **auto** (default): replay a recorded request, call the API for anything else and save nothing. A reader with no key still sees the recorded replies, and a reader who changes a prompt gets a live one.
  - **record**: call the API and save the reply, replacing an old recording. The author runs an experiment this way once, with an `ANTHROPIC_API_KEY`, and commits its `recordings/`.
  - **replay**: never call the API; a request with no recording fails and says how to record it.
- **CI:** the notebook workflow and `make test-notebooks` set `FIELD_GUIDE_LLM_MODE=replay` and have no API key, so an experiment notebook passes only if every call it makes is recorded. A new `llm-replay` job and `make test-llm-replay` run the wrapper's tests (`paths/ai-engineering/tests/`).
- **Not yet:** no experiment has migrated, so nothing is recorded yet, and the path has no `notebooks/` folder for the workflow to pick up. Running an experiment in Colab will need `field_guide_llm` installed there; that's settled when the first experiment moves.
