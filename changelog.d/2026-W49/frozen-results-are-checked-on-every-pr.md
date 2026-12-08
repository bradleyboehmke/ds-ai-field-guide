# Frozen results are checked on every PR

- **Publish site failed** on the merges of #35 and #36: a one-line edit to Data Visualization with pandas wasn't re-rendered, so its frozen results went stale and the publish build, which has no Python, tried to run it. #37 re-rendered it.
- **New check:** `.github/workflows/freeze.yml` runs `scripts/check_freeze.py` on any PR that touches a `.qmd` or `_freeze/`. It fails when a lesson with code has no frozen results, or when its text no longer matches the hash Quarto stored with them. `make check-freeze` runs it locally.
