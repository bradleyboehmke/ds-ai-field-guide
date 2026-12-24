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

- `Credit.csv`, `Hitters.csv` and `College.csv`: ISLP's `Credit` (400 card customers), `Hitters` (322
  baseball players, 59 with no `Salary`) and `College` (777 US colleges) data, saved with
  `load_data(name).to_csv(..., index=False)` (ISLP 0.6.0; the same values as the 0.4.0 the ml
  environment locks), so the ML stage 2 lab (`paths/ml/labs/regression.ipynb`) can read them without
  installing ISLP. The old BANA 4080 week 9 lab loaded them with `load_data()`, and its homework
  questions keep the same answers from these files. Credit is simulated; Hitters and College are real.
  Don't change these files: Canvas quiz answers depend on them.

- `california_housing.csv`: the 20,640 California census block groups (1990) in scikit-learn's
  California housing data, saved with `fetch_california_housing(as_frame=True).frame.to_csv(...,
  index=False)` (scikit-learn 1.7.1), so lessons, notebooks and widget reference scripts don't depend
  on scikit-learn's download host. Eight numeric columns (`MedInc`, `HouseAge`, `AveRooms`,
  `AveBedrms`, `Population`, `AveOccup`, `Latitude`, `Longitude`) and the target `MedHouseVal`, the
  median home value in units of $100,000, capped at 5.00001 ($500,001) by the census. Used in
  Gradient Boosting.

- `regork-telecom/customer_retention_training.csv` and `regork-telecom/test_features.csv`: the data for
  BANA 4080's final project, the Churn Project (`courses/bana-4080/churn-project/`), copied byte for byte
  from uc-bana-4080 `planning/projects/final/data/` (commit c1169bb). The training file has 6,000
  Regork Telecom customers, 34 feature columns and the target `Status` (`Left` or `Current`). The test
  file has 1,000 more customers and the same 34 features, with no `Status` column on purpose: Part 3 of
  the project is scored on their hidden labels, which stay out of the repo. The project write-up names
  the five internal-flag columns (`RandomIDHash`, `InternalCodeFlag`, `SurveyVersion`,
  `LegacySystemScore`, `PromoCategory`) as possible noise. Don't change either file: the Canvas
  quiz's answer key depends on them.

- `token-samples/`: three small made-up documents for the Tokens lesson's token-counting example,
  copied byte for byte from ai-engineering-notes `learning/llm-mechanics/experiments/samples/` (commit
  1512b9d): `quarterly-update.md` (a Markdown report full of numbers and a table), `moving_average.py`
  (a Python script) and `supplier-invoice.pdf` (a one-page invoice with a text layer). With tiktoken's
  `o200k_base` and pypdf's text extraction they are 245, 296 and 325 tokens. Changing a file changes
  the lesson's numbers.

- `hallucination_runs.csv`: 150 recorded replies for the Hallucination lesson, five runs of the same 30
  questions (Haiku 5.5 with four instructions, Opus 5.5 with one, 2026-12-24). Merged from
  ai-engineering-notes `learning/llm-mechanics/experiments/hallucination_runs.csv` and
  `hallucination_runs_opus.csv` (commit b42681c), keeping the model, instruction, group, question, true
  answer, reply and label (`abstain` there is `abstained` here). `warned` was added here: for a wrong
  answer, whether the reply said it was unsure. Two didn't. Some people and papers in the questions are
  invented on purpose. Changing a row changes the lesson's numbers.

## Built here

- `ames_sales_export.csv`: the 2,930 sales in `ames_raw.csv`, rewritten as a messy business export for
  the Reading and Writing Messier Files lesson. It has two title lines above the header, semicolons
  between values, `N/A` (Lot Frontage) and `-` (Garage Yr Blt, Mas Vnr Area) for missing values, a
  `Sale Month` such as `2010-05` built from `Yr Sold` and `Mo Sold`, and a UTF-8 column name,
  `Living Area (ft²)` (from `Gr Liv Area`). Rebuild it with `python3 scripts/build_messy_export.py`.
