# Seed for Hyperparameter Tuning (from the Random Forests rewrite, #14)

Issue #14 moves the random forest hyperparameter deep dive to Hyperparameter Tuning (stage 5, #15).
The Phase 2 version of Random Forests (see `git log -- paths/ml/random-forests.qmd`) had, under
"Key Hyperparameters" and "Default vs. Tuned Random Forests":

- one plot each of test error against `n_estimators`, `max_depth`, `max_features` and
  `min_samples_split`, with a paragraph on what each controls;
- "Practical Guidelines for Hyperparameter Selection";
- a default random forest against one with tuned settings on the Ames numeric features.

The rewrite keeps only what the core lesson needs: `n_estimators` (gains stop after about 25 trees on
the five Ames features) and `max_features` (the regressor's default of 1.0 is bagging; `'sqrt'` spreads
the root splits). Hyperparameter Tuning can pick up the rest as a grid search over a forest, scored with
cross-validation rather than the test set.
