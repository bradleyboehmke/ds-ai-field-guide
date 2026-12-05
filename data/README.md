# Data

Datasets shared by every path. Copied from uc-bana-4080 `data/` (commit c1169bb), leaving out
`masters_data/` (used only by a lab that wasn't migrated) and `completejourney/` (lessons load
Complete Journey through the `completejourney-py` package instead).

Lessons read these files with paths relative to the project root, such as `data/ames_raw.csv`.
Notebooks opened in Colab read them from the repository's raw GitHub URL.

## Added here

- `Default.csv`: the 10,000 credit card customers in ISLP's `Default` data (ISLP 0.4.0,
  `load_data('Default')`), saved with balance and income rounded to cents so lessons can read it
  without installing ISLP. The data is simulated for *An Introduction to Statistical Learning*.

## Built here

- `ames_sales_export.csv`: the 2,930 sales in `ames_raw.csv`, rewritten as a messy business export for
  the Reading and Writing Messier Files lesson. It has two title lines above the header, semicolons
  between values, `N/A` (Lot Frontage) and `-` (Garage Yr Blt, Mas Vnr Area) for missing values, a
  `Sale Month` such as `2010-05` built from `Yr Sold` and `Mo Sold`, and a UTF-8 column name,
  `Living Area (ft²)` (from `Gr Liv Area`). Rebuild it with `python3 scripts/build_messy_export.py`.
