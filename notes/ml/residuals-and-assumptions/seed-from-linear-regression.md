<!-- The assumptions section of Correlation and Linear Regression before its Phase 2b rewrite (#12). It seeds the Residuals and Regression Assumptions extension, which gets its own issue when it is picked up. -->

## Assumptions of Linear Regression

Linear regression is a powerful and widely used technique, but it relies on certain assumptions. Understanding these assumptions is important because when they are violated, your model’s predictions and interpretations may become unreliable. Here’s what each assumption means and why it matters in a business context:

- **Linearity**: The relationship between predictors and the outcome is assumed to be linear. If the true relationship is curved or more complex, a linear model will oversimplify and potentially mislead decisions. *Example: Assuming sales increase linearly with ad spend might overlook diminishing returns at higher spending levels.*

- **Independence of errors**: The residuals (errors) should not be correlated with each other. When errors are dependent, the model can give a false sense of confidence. *Example: In time-series sales data, yesterday’s error often relates to today’s error—ignoring this can lead to poor forecasts.*

- **Constant variance (homoscedasticity)**: The spread of residuals should be roughly the same across all levels of the predictor(s). If variance grows with the predictor, your model’s predictions will be more uncertain for certain groups. *Example: Predicting customer spend may be reliable for average-income customers but wildly variable for high-income ones.*

- **Normality of errors**: Residuals should follow a roughly normal distribution. This assumption matters most for statistical inference (like confidence intervals and hypothesis tests). *Example: If errors are highly skewed, a business might underestimate the risk of extreme losses.*

While these assumptions provide a useful framework, real-world data often violates them. That doesn’t mean regression is useless—it simply means you need to interpret results cautiously and sometimes transform your data, add interaction terms, or explore alternative methods.

Importantly, later in this course you will learn about algorithms (such as decision trees, random forests, and boosting methods) that do not rely on these strict assumptions. These approaches can model nonlinear patterns, handle complex interactions, and provide more flexibility when linear regression falls short.

