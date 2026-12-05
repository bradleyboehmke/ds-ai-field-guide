# Seed for Explaining Predictions with SHAP (from the Feature Importance rewrite, #74)

Issue #74 says the business-meeting and explainable-AI overview material in Feature Importance is
cut or moves to the new lessons. The Phase 2 version (see `git log -- paths/ml/feature-importance.qmd`)
had:

- "From Transparency to Black Boxes": the accuracy-interpretability trade-off, from logistic
  regression to a decision tree path to a forest's "87 of 100 trees said so", with a mermaid diagram;
- "The Business Dilemma": a dialogue with a VP of Marketing who asks *why* 500 customers are high
  risk, and "Why Feature Importance Matters" (trust, action plans, feature selection, debugging
  leaks and proxies, regulation: FCRA adverse action notices, GDPR);
- "Beyond the Basics: Toward Explainable AI": short cards for SHAP, LIME, counterfactual
  explanations (DiCE) and Anchors (alibi), each with a link and "when to use";
- global versus local importance: "income is the #1 driver" versus "for this customer, high
  credit utilization was the main reason".

The rewrite keeps a three-bullet "why measure importance" (trust, debugging, what to collect) and
lists SHAP, LIME and counterfactuals in Going deeper. The SHAP lesson can open with the local
question Feature Importance can't answer: why did the model price *this* home the way it did? The
regulation points (adverse action notices need per-person reasons) motivate local explanations
well, and should be dated and sourced if they're used.
