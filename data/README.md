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

- `california_housing.csv`: the 20,640 California census block groups (1990) in scikit-learn's
  California housing data, saved with `fetch_california_housing(as_frame=True).frame.to_csv(...,
  index=False)` (scikit-learn 1.7.1), so lessons, notebooks and widget reference scripts don't depend
  on scikit-learn's download host. Eight numeric columns (`MedInc`, `HouseAge`, `AveRooms`,
  `AveBedrms`, `Population`, `AveOccup`, `Latitude`, `Longitude`) and the target `MedHouseVal`, the
  median home value in units of $100,000, capped at 5.00001 ($500,001) by the census. Used in
  Gradient Boosting.

## Built here

- `ames_sales_export.csv`: the 2,930 sales in `ames_raw.csv`, rewritten as a messy business export for
  the Reading and Writing Messier Files lesson. It has two title lines above the header, semicolons
  between values, `N/A` (Lot Frontage) and `-` (Garage Yr Blt, Mas Vnr Area) for missing values, a
  `Sale Month` such as `2010-05` built from `Yr Sold` and `Mo Sold`, and a UTF-8 column name,
  `Living Area (ft²)` (from `Gr Liv Area`). Rebuild it with `python3 scripts/build_messy_export.py`.
