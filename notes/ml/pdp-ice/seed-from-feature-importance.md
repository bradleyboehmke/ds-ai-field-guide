# Seed for How Features Drive Predictions: PDP and ICE (from the Feature Importance rewrite, #74)

Issue #74 keeps Feature Importance to "which features" (impurity vs. permutation, and the pitfalls)
and gives "how a feature drives predictions" to a new wave 2 lesson. The Phase 2 version of Feature
Importance (see `git log -- paths/ml/feature-importance.qmd`) had, under "Exploring Prediction
Behavior Across Variables":

- what a partial dependence plot shows: the average prediction as one feature varies, holding the
  others at their observed values;
- `PartialDependenceDisplay.from_estimator(rf_model, X_train, features=['balance'], grid_resolution=50)`
  on the ISLP Default data, one plot and then all three features side by side;
- how to read them: threshold effects (default risk flat below a balance of about $1,200, then
  rising), the rug plot and data density, a counterintuitive income pattern, and a binary feature
  drawn as a line;
- the limitation: PDPs average over combinations that can't occur when features are correlated.

Starting points for the new lesson, on data already in `data/`:

- the Ames forest from Feature Importance (five features, `random_state=42` split), so the reader
  goes from "quality and living area matter most" to "here's how the price moves with each";
- ICE curves (`kind='individual'` or `'both'`) to show where the average hides homes that move
  differently;
- the correlated-features caveat with a concrete impossible home (a 4,000 sq ft home with a
  one-car garage);
- the Default data arrives with #83, if a classification example is wanted.
