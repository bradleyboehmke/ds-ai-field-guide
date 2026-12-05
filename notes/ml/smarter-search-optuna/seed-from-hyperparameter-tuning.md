# Seed for Smarter Search with Optuna (from the Hyperparameter Tuning rewrite, #15)

Issue #15 moves Bayesian search and Optuna out of Hyperparameter Tuning (stage 5) into a future
extension, Smarter Search with Optuna. The Phase 2 version of Hyperparameter Tuning (see
`git log -- paths/ml/hyperparameter-tuning.qmd`) had, under "Beyond grid search":

- a collapsed "Bayesian optimization approaches" callout: the loop (try a few random combinations,
  model score against settings, pick the next promising combination, update, repeat until the
  budget runs out), three libraries (Optuna, Hyperopt with Tree-structured Parzen Estimators,
  scikit-optimize), and when to use it (expensive fits, many interacting settings);
- an Optuna example: an `objective(trial)` that suggests `n_estimators` (50 to 300), `max_depth`
  (3 to 20) and `min_samples_split` (2 to 50) with `trial.suggest_int`, scores a
  `RandomForestClassifier` with 5-fold `cross_val_score` on ROC AUC, then
  `optuna.create_study(direction='maximize')` and `study.optimize(objective, n_trials=20)`, printing
  `study.best_params` and `study.best_value`. It ran on the ISLP `Default` data, which the rewrite
  no longer uses;
- a "Grid Search vs. Random Search vs. Bayesian Optimization" tip on when to use each;
- a citation for the Bayesian methods: Bergstra, Bardenet, Bengio and Kégl, "Algorithms for
  Hyper-Parameter Optimization" (NeurIPS 2011). The `.bib` it came from is gone (#28), so cite it
  in a `## Sources` section.

Also cut, and a fit for the extension: random search over continuous distributions. Phase 2 sampled
`n_estimators`, `min_samples_split` and `min_samples_leaf` from `scipy.stats.randint`. The rewrite's
`RandomizedSearchCV` uses lists only, so a beginner doesn't meet scipy distributions there.

The core lesson now covers grid search and random search over a pipeline, scored with
cross-validation, plus nested cross-validation in one sentence (from its AI in practice). The
extension could start from the core lesson's 96-combination forest space on four Ames columns: the
full grid's best is a CV RMSE of about $29,650 in 480 fits (measured with the earlier column order
'Gr Liv Area', 'Year Built', 'Overall Qual', 'Lot Area'; re-run before quoting), against random
search's ten draws, and an Optuna study with the same budget would make a fair three-way comparison.
`optuna==4.5.0` is still in paths/ml/pyproject.toml.
