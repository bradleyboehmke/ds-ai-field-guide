# Feature Importance rewritten (ML stage 8, wave 1, #74)

Phase 2b rewrite of Feature Importance, the one wave 1 lesson in stage 8, to `STYLE_GUIDE.md` (7,766 to 3,092 words of prose). Its companion notebook is rebuilt from the lesson with `make notebook`.

- **Topic sections:**
  - **Importance from the splits:** the depth 2 tree on the ten Ames homes, with each split's cut in squared error printed from `tree_` (25,790, 6,281 and 4,267 million), which adds up to `feature_importances_` (71% living area, 29% quality). Then the five-feature Ames forest from Random Forests.
  - **Importance from shuffling:** the same tree scored on ten new homes, one shuffle of living area by hand (RMSE \$33,945 to \$48,552), then `permutation_importance()` on the Ames forest's test homes. Year built earns 17% of the split credit but costs only 0.07 of R² when shuffled.
  - **When the two disagree:** two noise columns (`random_number` earns 4% of the split credit, six times `coin_flip`, and nothing when shuffled), and `Garage Cars` sharing its credit with `Garage Area` (0.091 alone, 0.071 and 0.031 together).
  - **Putting it together:** an appraisal office asks which features its price estimate leans on. Permutation importance on ten features, a hand check of one shuffle, and the two garage columns shuffled together (0.11, more than both alone).
  - **AI in practice:** an assistant's numeric-only forest runs and ranks sensibly, but 43 of the 82 columns never reached it, including `Neighborhood`. The recorded follow-up one-hot encodes them; `Neighborhood` then ranks 16th of 79, and dropping it costs 0.003 of test R², because quality, size and age carry most of what location adds.
- **Moved out:** partial dependence plots go to the wave 2 lesson How Features Drive Predictions: PDP and ICE (seed in `notes/ml/pdp-ice/`). The accuracy-interpretability trade-off, the business-meeting dialogue, the "why it matters" material and the SHAP, LIME, counterfactual and Anchors overview go to Explaining Predictions with SHAP (seed in `notes/ml/shap/`) and Going deeper. The ISLP Default data and the Hitters, Default and Weekly exercises are gone; Practice uses `ames_raw.csv` only.
- **Widget:** `shuffle-explorer` shuffles one column of the ten new homes, shows which predictions change, and keeps each shuffle's increase in RMSE and their average. Its code shows the shuffle as an explicit order, so it's what Python would run, and `tests/widgets/shuffle_reference.py` checks its predictions and printed lines against scikit-learn (`make widget-fixtures`).
- **Illustrations:** three SVGs (split credit, one shuffle, shared credit), checked in light and dark mode. The old frozen figures are removed.
- **Cheat sheet:** new `model-interpretation`, listed on the Resources page. `tree-models` still has a feature importance section on `main`; #86 removes it.
- **Course page:** BANA 4080 week 11's three feature importance objectives become two that match the lesson; the PDP objective goes with the PDP material.
- **Recorded exchanges:** `notes/ml/feature-importance/`.
- **Stage:** the lesson sits in stage 8, order 1, and the Stage 8 sidebar section, both from #77.
