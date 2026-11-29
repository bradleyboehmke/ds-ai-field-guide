# Data

Datasets shared by every path. Copied from uc-bana-4080 `data/` (commit c1169bb), leaving out
`masters_data/` (used only by a lab that wasn't migrated) and `completejourney/` (lessons load
Complete Journey through the `completejourney-py` package instead).

Lessons read these files with paths relative to the project root, such as `data/ames_raw.csv`.
Notebooks opened in Colab read them from the repository's raw GitHub URL.
