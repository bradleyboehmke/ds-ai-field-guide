# Seed for The Math Behind Decision Trees (from the Decision Trees rewrite, #14)

The Phase 2 version of Decision Trees (before commit for #14; see `git log -- paths/ml/decision-trees.qmd`)
taught more of the split mechanics than the rewrite keeps. Material to draw on for the extension:

- **Gini impurity, worked by hand:** node-by-node Gini values read off `plot_tree` boxes, and the
  weighted average of the two children's impurity that the split minimizes.
- **SSE for regression trees:** the "Regression Trees: SSE Instead of Gini" callout, comparing the two
  criteria.
- **How CART handles multiple variables:** the walk-through of the two-variable loan approval tree.
- **Reading `plot_tree` boxes:** `samples`, `value`, `gini` / `squared_error` and class fields.

The rewrite keeps one function, `squared_error(group)`, and the split explorer widget (`tree-explorer`,
split mode), which scans every cut point on one feature. The extension could add: the weighted impurity
decrease scikit-learn actually compares, the running-sum trick that scores every cut point in one pass,
and why a greedy search can miss a better pair of splits (XOR-shaped data).
