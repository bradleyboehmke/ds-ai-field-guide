# Tree explorer split-luck mode: lucky cuts, why many cut points earn split credit (#164)

Part of #153. In Feature Importance, "When the two disagree" now shows why a column of noise with many values earns split credit. Before, the lesson stated it ("`random_number`… had about 2,300 cut points to get lucky with, and `coin_flip` had one") without showing it.

- **Explainer.** A new `split-luck` mode on the tree explorer, following the author decisions and the [triage comment](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/164#issuecomment-7540220366) on #164. It is the explorer's first mode outside Decision Trees and Random Forests, and it uses the lesson's `ames` rather than the ten homes.
  - **Canvas.** One node of training homes, split on a column of pure noise. On top, one bar per cut point the noise offers. A bar's height is the share of the node's squared error that cut removes, which is its R² on the node. The tallest bar, the cut a tree keeps, is highlighted and labelled. Beside it, on the same scale, the same stump's R² on the lesson's 586 test homes. Below, two piles on one R² axis, one dot per draw: the best cut on the node, and the same stump on the test homes, each with its average marked.
  - **Controls.** Noise column: `coin_flip` (1 cut point), `digit` (0 to 9, up to 9) and `random_number` (n − 1). Node of 2,000, 200 or 20 training homes. **New draw** (k = 0 to 19) and **20 draws**. Changing the column or size keeps the number of draws, so piles can be compared at the same scale.
  - **Presets** (`data-preset`):
    - `coin-20`, the default: `coin_flip` on 20 homes, draw 0, at 0.028 on the node and -0.05 on the test homes.
    - `number-20`: `random_number` on 20 homes, draw 0. The best of 19 cuts gives 0.134 on the node and -0.079 on the test homes.
    - `number-2000`: `random_number` on 2,000 homes over 20 draws, where the averages are 0.003 and -0.004.
    - Plus **Start over**.
  - **Code strip.** The draw's `np.random.default_rng(k)`, the column on `ames`, the lesson's `train_test_split`, `node = train.sample(n, random_state=0)`, the stump, and `print(round(stump.score(node...), 3), round(stump.score(test...), 3))`.
- **Two changes to the audit's proposal,** both recorded in the triage:
  - The node's homes stay fixed (`random_state=0`) and only the noise is redrawn, so every difference between draws is luck.
  - The test score uses all 586 test homes, since a node of 2,000 can't have a matching test node.
- **Data and exactness.**
  - `tree_reference.py` has two new case kinds. `luck` (9 cases: 3 columns × 3 sizes × 20 draws) records every cut's share of the node's error from running sums over the values cast to float32, as scikit-learn sees them. It also records `DecisionTreeRegressor(max_depth=1)`'s cut and its R² on the node and on the test homes, and NumPy's mean over the draws. The script asserts that the scan's best cut and share agree with scikit-learn's. `luck-code` (180 cases) runs every draw's code strip.
  - `build_widget_data.py tree-explorer` writes the bars into `DATA` as one character per cut point, in 64 levels of the best cut's share, with full-precision scores. The data line grows by about 55,000 characters, mostly the 2,000-home bars.
  - The browser makes no random numbers and fits nothing. The tests check that `DATA` matches the fixture, and that each tallest bar is the stump's cut and equals its R². At 20 homes they check every decoded bar is within half a level of the recorded share. They also check the piles' averages against NumPy and each of the 180 code strips' printed line and live line. `round3()` matches Python's `round(v, 3)`, including `-0.0` and halves to even.
  - Re-recording reproduces the fixture and the `DATA` line byte for byte.
- **Lesson.**
  - A new illustration, `feature-importance-lucky-cuts.svg`, draws draw 0's bars at 20 homes: `coin_flip`'s one bar beside `random_number`'s 19, each with its test score.
  - Around the embed: a paragraph on how the canvas is built, the predict-first line, a notebook-only line, and a paragraph with the Explainer's numbers. At 20 homes the piles average 0.205, 0.133 and 0.056, and all 60 stumps score below 0 on the test homes.
  - The front matter loads `tree-explorer.js` and `.css`.
  - The Try it now names its third column `digit`.
  - The garage-pair paragraph links Regularized Regression, which meets the same two garage columns in a linear model.
  - The companion notebook is rebuilt.
