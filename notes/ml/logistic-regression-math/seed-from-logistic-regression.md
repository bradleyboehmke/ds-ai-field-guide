# Seed for The Math Behind Logistic Regression

Cut from Logistic Regression in its Phase 2b rewrite (#13), kept here to seed the extension lesson. The rewrite keeps the logistic function, odds and log-odds, and odds multipliers; this note keeps the material the core lesson no longer covers: model convergence and solvers, and the assumptions section. Text as it stood on main before the rewrite.

### Model Convergence

Logistic regression uses iterative optimization algorithms that sometimes fail to converge, especially with complex data or numerical instability. When this happens, you'll typically see runtime warnings about "divide by zero," "overflow," or "invalid values" during the fitting process.

```{python}
# Example of setting convergence parameters
log_reg_robust = LogisticRegression(
    max_iter=1000,  # Increase iterations if needed
    solver='liblinear',  # Try different solvers for stability
    random_state=42
)

log_reg_robust.fit(X, y)
print("Robust logistic regression fitted successfully")
print(f"Coefficients: {log_reg_robust.coef_[0].round(6)}")
```

### Assumptions and Limitations

Logistic regression, like all statistical methods, relies on certain assumptions. Understanding these assumptions is important because when they are violated, your model's predictions and interpretations may become unreliable:

- **Independence**: Observations should be independent of each other. When errors are dependent, the model can give a false sense of confidence. *Example: In time-series customer data, yesterday's behavior often relates to today's behavior—ignoring this can lead to poor predictions.*

- **Linearity in log-odds**: The relationship between predictors and log-odds should be linear. If the true relationship is curved or more complex, a linear model will oversimplify and potentially mislead decisions. *Example: Assuming income has a linear effect on default risk might overlook that very high earners behave differently than expected.*

- **No multicollinearity**: Predictor variables shouldn't be highly correlated with each other. When predictors are highly correlated, coefficient interpretations become unreliable. *Example: Including both "total_debt" and "monthly_payment" might create interpretation issues since they're likely highly correlated.*

While these assumptions provide a useful framework, real-world data often violates them. That doesn't mean logistic regression is useless—it simply means you need to interpret results cautiously and sometimes consider alternative methods.

Importantly, later in this course you will learn about algorithms (such as decision trees, random forests, and boosting methods) that do not rely on these strict assumptions and can handle more complex patterns when logistic regression falls short.

