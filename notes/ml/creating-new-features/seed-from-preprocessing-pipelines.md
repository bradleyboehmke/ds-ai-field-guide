# Seed for Creating New Features (from the Preprocessing with Pipelines rewrite, #15)

Issue #15 moves "Creating new features" and "Beyond the basics" out of the stage 5 lesson
(`feature-engineering`, now `preprocessing-pipelines`) into a future Creating New Features extension.
The Phase 2 version (see `git log --follow -- paths/ml/preprocessing-pipelines.qmd`, or
`git show main:paths/ml/feature-engineering.qmd`) had:

- **The opening example:** RMSE on Ames dropping from 20,247 to 17,138 after adding house age to
  square footage and year built. It was quoted, not computed in the lesson, so re-check it before reuse.
- **"Why Feature Engineering Matters":** the data representation problem (dates, text, BMI from height
  and weight), the Ames motivating example (house age, total bathrooms, square feet per room), and when
  to invest in feature engineering (domain expertise, small data, interpretability) and when not to.
  Also an "80/20 rule" tip, which had no source.
- **Polynomial features:** a matplotlib figure of linear vs degree 2 and 3 fits on synthetic
  diminishing-returns data (`fig-polynomial-degrees`, frozen PNG now deleted), `PolynomialFeatures(degree=2)`
  on a two-column table, and warnings about feature explosion (10 features at degree 3 gives 220) and
  overfitting. A note on why this is hard with dozens of features.
- **Interaction terms:** `Size_Sqft * Neighborhood_Quality` on four rows, common patterns, and a note
  that the number of pairwise interactions grows fast (45 for 10 features, 4,950 for 100) and that
  trees, forests, boosting and neural networks find interactions on their own.
- **Domain-specific features:** age, renovated flag, years since renovation, living-to-lot ratio, total
  interior and total property square feet on three typed-in homes, and a "talk to domain experts" tip.
- **Missingness indicators:** creating `Age_Was_Missing` before imputing, why missingness can be
  informative (income surveys, medical records), and when to add indicators. The rewrite keeps imputation
  but cuts indicators; `SimpleImputer(add_indicator=True)` does this inside a pipeline.
- **Drop vs impute:** `dropna()` on rows and on columns with a threshold, MCAR/MAR/MNAR in passing, and
  "try both and compare on validation".
- **Label encoding:** `LabelEncoder` on Neighborhood, and when not to use it with linear models.
  (The rewrite keeps one-hot and ordinal encoding; label encoding is better taught as "for targets".)
- **MinMaxScaler** in detail (the rewrite keeps one sentence) and a "when scaling matters" list
  (regularized regression, SVM, PCA, k-means, neural networks).
- **"Beyond the Basics":** collapsible cards for target encoding, binning, time-series features (lags,
  rolling statistics), text features (TF-IDF, embeddings), feature crosses, dimensionality reduction,
  feature selection (Lasso, mutual information, RFE) and automated tools (Featuretools, tsfresh, AutoFeat),
  each with a business example. Then "Where to learn more": Zheng and Casari, Kuhn and Johnson
  (feat.engineering), Geron, Kaggle's Feature Engineering course, fast.ai, Coursera.
- **Exercises 3 and 5:** TotalBathrooms, HouseAge, YearsSinceRemodel, TotalSF, PorchArea; polynomial
  `GrLivArea`; a `GrLivArea * OverallQual` interaction; a "desirability score"; and a
  `FunctionTransformer` that adds engineered features as the first pipeline step.

Suggested shape for the extension: start from the `with_categories` pipeline in Preprocessing with
Pipelines' Putting it together (linear regression, CV RMSE about $33,100), add features with a
`FunctionTransformer` step so they're built inside each fold, and score each addition with
cross-validation. Target encoding is the natural place to show a leak that's large, unlike the
$343 one the core lesson measures for a median and a scaler.
