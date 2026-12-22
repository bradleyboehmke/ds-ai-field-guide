# ML stage 5 rewritten (Phase 2b)

Cross-validation, Preprocessing with Pipelines and Hyperparameter Tuning are rewritten to the style guide (#15). Their companion notebooks are rebuilt with `make notebook`.

- **Order and names:** pipelines now come before tuning, so tuning is a grid search over a whole pipeline. Feature Engineering is renamed **Preprocessing with Pipelines** (`preprocessing-pipelines`, stage 5 order 2), with an alias from `feature-engineering.html`. Hyperparameter Tuning is order 3. Links to Feature Engineering in Clustering with k-means, PCA, the regression and logistic regression lessons and the path page now point to the renamed lesson. The `model-tuning` cheat sheet becomes `modeling-workflow`, with an alias, and is rewritten to match the three lessons.
- **Cross-validation** (4,726 → 2,995 words of prose):
  - **Topic sections:** The test set can only answer once (40 trees picked by test score: 77.6% on the test set, 69.7% on new patients); k-fold cross-validation, on the ten Ames homes; Comparing models by their CV scores, then one refit and one test score.
  - **Putting it together:** a mortgage lender compares four models on raw Ames, scored by RMSE and MAPE.
  - **AI in practice:** the assistant's workflow is correct, but the number it hands the manager is a lucky 78.7% from 61 test patients, against a CV score of 69.4%.
  - **What changed:** synthetic data and ISLP Default are replaced by `heart.csv` and Ames. `GridSearchCV` and pipelines are left to the next two lessons.
- **Preprocessing with Pipelines** (7,321 → 2,990 words):
  - **Topic sections:** filling gaps from training rows only; one-hot and ordinal encoding, including an unseen category; scaling, with KNN introduced in two sentences; pipelines inside cross-validation, where the leak is small (\$343) but a strict encoder fails on a neighborhood with one home.
  - **Putting it together:** a listing site adds neighborhood and garage type to its estimate.
  - **AI in practice:** the recorded code preprocesses before cross-validation, and its follow-up pipeline is correct but passes `None` for a missing value, which shifts a prediction by \$8,800.
  - **What moved out:** "Creating new features" and "Beyond the basics" move to the planned **Creating New Features** extension; `notes/ml/creating-new-features/` lists what was cut.
- **Hyperparameter Tuning** (3,792 → 2,994 words):
  - **Topic sections:** underfitting and overfitting through KNN's *k* in a scaled pipeline; grid search over a whole pipeline with `step__param` names (the same grid without the scaler does far worse); forests and random search.
  - **What moved in:** the tree and forest hyperparameters, from the stage 4 seed note.
  - **What moved out:** Bayesian search and Optuna move to the planned **Smarter Search with Optuna** extension; `notes/ml/smarter-search-optuna/` lists what was cut. The lesson no longer cites `references.bib`; Bergstra and Bengio (2012) is linked in Sources.
  - **Putting it together:** a city assessor's office picks a model and asks how far off it is.
  - **AI in practice:** methodologically right code, but the reply calls one small test split "the number to trust". The recorded follow-up reports nested CV instead.
- **Widgets:** `fold-explorer` (folds and compare modes, 58 tests against `KFold` and scikit-learn scores), `pipeline-explorer` (raw → impute → one-hot → scale, fit on training rows or on all rows, 17 tests), and `tuning-explorer` (a *k* slider with scaled and unscaled curves, and a 4×4 forest grid with random search, 34 tests). Their fixtures are in `make widget-fixtures`. The tuning explorer's data has to be refreshed in its script by hand after re-recording, since `scripts/build_widget_data.py` only handles wrangling widgets.
- **Illustrations:** ten SVGs, checked in light and dark mode. Stale frozen PNGs are removed.
- **Recorded exchanges:** in `notes/ml/cross-validation/`, `notes/ml/preprocessing-pipelines/` and `notes/ml/hyperparameter-tuning/`, all from Claude Sonnet 5.5 on 2026-12-04. Sonnet 5.5 wrote correct cross-validation and tuning code for every prompt tried, so two of the three examples are "correct but misleading" rather than broken code.
- **Course page:** week 12 lists the lessons in their new order, with objectives rewritten to match the lessons and the stage intent from #15.
