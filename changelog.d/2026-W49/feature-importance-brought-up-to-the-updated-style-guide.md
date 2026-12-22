# Feature Importance brought up to the updated style guide

The Feature Importance rewrite (#74) was written before the style guide's business-problem, math-callout, callback and cutting-tells rules. This pass applies them, on the same branch before merge.

- **Opening:** the appraisal office from Decision Trees, now pricing with a forest, asks three questions (which features the forest credits, which it needs for unseen homes, whether the ranking can be trusted), answered by impurity-based importance, permutation importance, and where the two disagree. Putting it together answers the same office and drops its own setup.
- **Math callouts:** impurity-based importance (the sum of each split's error before minus after, tied to Decision Trees' split-error callout) and permutation importance (the score minus the average shuffled score).
- **Callbacks:** the split credit uses Decision Trees' own numbers (39,371 million to 13,580 million), so the printed cuts and the split-credit SVG move from billions to millions. AI in practice ties one-hot encoding to Correlation and Linear Regression and Preprocessing Pipelines, replacing a note that linked the unwritten Feature Engineering lesson, and sets `Neighborhood`'s 16th place against the \$128,000 Stone Brook coefficient from Correlation and Linear Regression.
- **Cutting tells:** year built's gap between the two rankings now gives its reasons (118 years to cut on, a 0.59 correlation with quality), with a Try it that refits without quality. "A ranking is only worth reading if the model predicts well" gets its because, and a fragment becomes a sentence.
- **Smaller fixes:** "bar chart" becomes "bar plot" or "horizontal bars"; the small tree's `feature_importances_` prints as a labelled Series. The Resources page no longer lists feature importance under the tree-models cheat sheet.
- **Length:** 3,092 to 3,786 words of prose, about 22%, most of it the opening and the two math callouts. Not split: PDP and ICE, and SHAP, are already their own wave 2 lessons.
- **Not done:** an Explainer for why noise columns with many values earn split credit is a follow-up, not part of this pass.
