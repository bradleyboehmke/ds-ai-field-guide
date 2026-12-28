# Changelog

What changed in the Data Science & AI Field Guide, one weekly summary per week, newest first. Terms are defined in [GLOSSARY.md](GLOSSARY.md).

Each summary links the week's **change notes**: one per change, with the detail a future maintainer needs. Notes for weeks not yet summarized wait at the top of [`changelog.d/`](changelog.d/). A scheduled job writes each summary the Monday after the week ends ([`docs/agents/weekly-summary.md`](docs/agents/weekly-summary.md)), so PRs never edit this file: they add a change note instead ([`changelog.d/README.md`](changelog.d/README.md)).

## 2026-W52 (2026-12-21 to 2026-12-27)

The Machine Learning path now has two core lessons on deep learning. *How Neural Networks Learn* is new. It follows one digit through a network, then covers the loss, gradient descent, batches, the learning rate and when to stop, and a widget lets students draw a digit and watch the network read it. *Deep Learning for Images* replaces Deep Learning Basics, runs on Keras 3 with PyTorch, and has its own widget for pixels and filters. *Modern ML Algorithms* is retired: its old address leads to Gradient Boosting, which now points to the other algorithms it toured. BANA 4080 week 14 now assigns no reading. The deep learning cheat sheet is new, and the Modern ML one is retired. Cross-validation and Hyperparameter Tuning each gain a "My take" callout with a sign to look for in your own analysis.

The AI Engineering path adds two Stage 1 lessons. *Hallucination*, a core lesson after Model tiers, covers why a model answers when it doesn't know, with a calculator for what a wrong answer costs. [ADR 0010](docs/adr/0010-ai-engineering-stages-stay-themes.md) now lists it. *Non-determinism*, an extension of Sampling, shows why the same request can get two answers even at temperature 0, and how to test and build for that.

In Designing ML Systems, *What an ML System Is* and *Framing an ML Problem* now match the finished reference system and send students to its new documentation site. Across the site, the code boxes in widgets are now readable in dark mode.

Review tiers: 8 PRs merged (low 1, mid 1, high 6); 0 reverted; 0 fixed after merging.

- [Deep Learning for Images, ML stage 9 lesson 2 (#75)](changelog.d/2026-W52/deep-learning-for-images.md)
- [Deep Learning for Images: re-render on the author's Mac, a voice pass and three new illustrations (#75)](changelog.d/2026-W52/deep-learning-images-mac-render.md)
- [Widget code boxes readable in dark mode (#75)](changelog.d/2026-W52/widget-code-boxes-dark-mode.md)
- [Non-determinism: an extension lesson after Sampling, on why temperature 0 can still give two answers (#287)](changelog.d/2026-W52/nondeterminism-lesson.md)
- [How Neural Networks Learn, ML stage 9 lesson 1, and Modern ML Algorithms retired (#286)](changelog.d/2026-W52/how-neural-networks-learn.md)
- [Hallucination: a core Stage 1 lesson on why a model answers when it doesn't know, and when it shouldn't](changelog.d/2026-W52/hallucination-lesson.md)
- [Replace two story placeholders with "My take" tips (#284)](changelog.d/2026-W52/ml-my-take-callouts.md)
- [What an ML System Is and Framing an ML Problem: catch up with the finished reference system](changelog.d/2026-W52/stage-1-reference-system-catch-up.md)

## 2026-W51 (2026-12-14 to 2026-12-20)

Every BANA 4080 ML week, 8 to 13, now has its lab on the lab standard, and each course page links it. Week 8's lab is a workshop where everyone frames the Churn Project from one Regork Telecom memo and spots leaky columns themselves. It has no homework. Checkpoint 1 drops its framing and leakage steps, which move into the lab, and becomes "Meet the data". Weeks 9 to 13 (regression, classification, tree models, modeling workflow, unsupervised learning) each run Part A on the lessons' data with new Your turns, and keep all of the old challenges as homework questions with the same answers. Nothing installs ISLP any more: the labs read their data from GitHub, and the regression lab adds the Credit, Hitters and College files to the datasets page. Their answer keys are still to make.

Designing ML Systems has draft stage 1 lessons, from *What an ML System Is* to *Git on the Command Line*. They prototype a lesson anatomy for review and add interactive widgets, a lesson notebook that runs the reference system, and a sidebar section. An amendment to [ADR 0007](docs/adr/0007-ml-systems-core-lessons-stop-at-modify.md) lets the two concept lessons stop short of Modify. A few videos and screenshots are left for the author. The reference system's research note now says it trains on Open-Meteo's Previous Runs archive, so its training rows start 2024-02-01.

Review tiers: 9 PRs merged (mid 2, high 7); 0 reverted; 0 fixed after merging.

- [Correct the reference system's weather archive (#203)](changelog.d/2026-W51/reference-system-weather-archive.md)
- [Designing ML Systems: draft stage 1 lessons, the lesson-anatomy prototype (#276)](changelog.d/2026-W51/ml-systems-stage-1-lessons.md)
- [The regression lab, the first ML lab on the lab standard (#187)](changelog.d/2026-W51/regression-lab.md)
- [The classification lab on the lab standard (#188)](changelog.d/2026-W51/classification-lab.md)
- [The tree models lab on the lab standard (#189)](changelog.d/2026-W51/tree-models-lab.md)
- [The unsupervised learning lab on the lab standard (#191)](changelog.d/2026-W51/unsupervised-lab.md)
- [The ML framing lab, a workshop on the Churn Project (#186)](changelog.d/2026-W51/ml-framing-lab.md)
- [The modeling workflow lab on the lab standard (#190)](changelog.d/2026-W51/modeling-workflow-lab.md)

## 2026-W50 (2026-12-07 to 2026-12-13)

ML stages 1 to 6 now have shared decks with lecture notebooks, and BANA 4080 weeks 9 to 13 link them. Week 14 gets a course wrap-up deck for the Churn Project. The wrangling stage 4 and 5 decks were rebuilt on the template, and every stage deck has an Ask AI Try It. The Regork project gained a week 5 project deck and project labs for weeks 5 and 6. The stage 2 to 4 labs follow the lab standard, and the week 2 and 4 homework now live in them. Course pages can hold a BANA 7075 week ([ADR 0009](docs/adr/0009-labs-belong-to-courses.md)), and git now ignores grading guides on every branch.

The ML path gained PDP and ICE and SHAP lessons in stage 8, a first math extension on linear regression, and a residuals and assumptions extension. New Explainers draw squared error as squares (least squares, R², tree splits, k-means inertia, AUC, distance) and show bootstrap forests, lucky cuts, the lasso diamond, the student sign flip and the winner's curse. Hyperparameter Tuning's `best_score_` prose was corrected, and Modern ML Algorithms now speaks of the path, not a course.

The AI Engineering path got its layout ([ADR 0010](docs/adr/0010-ai-engineering-stages-stay-themes.md)) and all seven Stage 1 lessons, from Tokens to Reasoning models, ported from ai-engineering-notes, which is now learning-only. Designing ML Systems set its scope ([ADR 0007](docs/adr/0007-ml-systems-core-lessons-stop-at-modify.md)), topic stages ([ADR 0008](docs/adr/0008-ml-systems-stages-are-lifecycle-topics.md)) and the reference system's role ([ADR 0011](docs/adr/0011-reference-system-is-an-anchor.md)), backed by three research surveys. PRs now add change notes ([ADR 0006](docs/adr/0006-change-notes-and-weekly-summaries.md)) and get review tiers with required checks and an AI review ([ADR 0012](docs/adr/0012-review-tiers.md)), now in the README. The VS Code guide lost its em dashes.

Review tiers: 50 PRs merged (low 1, mid 1, high 2, untiered 46); 0 reverted; 0 fixed after merging.

- [boost-explorer renamed to boost-explainer (#157)](changelog.d/2026-W50/boost-explorer-renamed-to-boost-explainer.md)
- [Explaining Predictions with SHAP, ML stage 8 lesson 3 (#74)](changelog.d/2026-W50/explaining-predictions-with-shap-ml-stage-8-lesson-3.md)
- [How Features Drive Predictions: PDP and ICE, ML stage 8 lesson 2 (#74)](changelog.d/2026-W50/how-features-drive-predictions-pdp-and-ice-ml-stage-8.md)
- [Regork project deck and lecture notebook (#141)](changelog.d/2026-W50/regork-project-deck-and-lecture-notebook.md)
- [Regork project labs for the weeks of project group work (#146)](changelog.d/2026-W50/regork-project-labs-for-the-weeks-of-project-group-work.md)
- [Squares Explainer: least squares as squares (#158)](changelog.d/2026-W50/squares-explainer-least-squares-as-squares.md)
- [Squares Explainer: R² as two piles of squares (#159)](changelog.d/2026-W50/squares-explainer-r2-as-two-piles-of-squares.md)
- [Stage 4 deck rebuilt on the shared-deck template (#140)](changelog.d/2026-W50/stage-4-deck-rebuilt-on-the-shared-deck-template.md)
- [Stage 5 deck rebuilt on the shared-deck template (#103)](changelog.d/2026-W50/stage-5-deck-rebuilt-on-the-shared-deck-template.md)
- [The DataFrames and Importing lab rebuilt on the lab standard (#144)](changelog.d/2026-W50/the-dataframes-and-importing-lab-rebuilt-on-the-lab-standard.md)
- [The Manipulating Data lab becomes the week 4 homework (#145)](changelog.d/2026-W50/the-manipulating-data-lab-becomes-the-week-4-homework.md)
- [The Python Data Science Ecosystem lab takes the week 2 homework (#143)](changelog.d/2026-W50/the-python-data-science-ecosystem-lab-takes-the-week-2.md)
- [Threshold explorer roc mode: AUC as squares under the ROC staircase (#160)](changelog.d/2026-W50/threshold-explorer-roc-mode-auc-as-squares-under-the-roc.md)
- [Change notes and a weekly changelog](changelog.d/2026-W50/weekly-changelog.md)
- [Default curve student mode: the student sign flip (#161)](changelog.d/2026-W50/default-curve-student-mode-the-student-sign-flip.md)
- [Tree explorer split mode: a split's squared misses as squares (#162)](changelog.d/2026-W50/tree-explorer-split-mode-a-splits-squared-misses-as-squares.md)
- [Tree explorer forest mode: a pile of bootstrap trees (#163)](changelog.d/2026-W50/tree-explorer-forest-mode-a-pile-of-bootstrap-trees.md)
- [Tree explorer split-luck mode: lucky cuts, why many cut points earn split credit (#164)](changelog.d/2026-W50/tree-explorer-split-luck-mode-lucky-cuts.md)
- [Selection Explainer: the winner's curse across re-splits (#165)](changelog.d/2026-W50/selection-explainer-the-winners-curse-across-re-splits.md)
- [ai-engineering-notes becomes a learning-only repo](changelog.d/2026-W50/ai-engineering-notes-becomes-a-learning-repo.md)
- [Hyperparameter Tuning: what to expect from best_score_ (#166)](changelog.d/2026-W50/hyperparameter-tuning-best-score-prose.md)
- [Distance Explainer: distance with a square on each leg (#167)](changelog.d/2026-W50/distance-explainer-a-square-on-each-leg.md)
- [Glossary: Build extension (#204)](changelog.d/2026-W50/glossary-build-extension.md)
- [Designing ML Systems: readers and boundaries (#204)](changelog.d/2026-W50/ml-systems-readers-and-boundaries.md)
- [Research: how ML systems curricula divide and order the subject (#205)](changelog.d/2026-W50/research-ml-systems-curricula.md)
- [Research: does the reference system's stack run in free Colab and Codespaces today (#206)](changelog.d/2026-W50/research-reference-system-stack.md)
- [K-means explorer steps mode: inertia as squares (#168)](changelog.d/2026-W50/kmeans-explorer-steps-mode-inertia-as-squares.md)
- [Penalty explorer geometry mode: the lasso diamond meets the error contours (#169)](changelog.d/2026-W50/penalty-explorer-geometry-mode-the-lasso-diamond.md)
- [The Math Behind Linear Regression: the first math extension, with a Descent Explainer (#214)](changelog.d/2026-W50/math-behind-linear-regression.md)
- [Designing ML Systems: topic stages in place of week placeholders (#216)](changelog.d/2026-W50/ml-systems-topic-stages.md)
- [Glossary and ADR 0009: what a BANA 7075 week is made of (#207)](changelog.d/2026-W50/bana-7075-week-terms.md)
- [Course page and deck support for a BANA 7075 week (#218)](changelog.d/2026-W50/course-page-and-deck-support-for-a-bana-7075-week.md)
- [Every stage deck has an Ask AI Try It, and a test checks it (#136)](changelog.d/2026-W50/ask-ai-try-it-in-every-stage-deck.md)
- [AI Engineering path layout: stage intents, Alongside the path, and the port plan (#29)](changelog.d/2026-W50/ai-engineering-path-layout.md)
- [Tokens: the AI Engineering path's first lesson, with a BPE Explainer (#223)](changelog.d/2026-W50/tokens-lesson.md)
- [Next-token prediction: the AI Engineering path's second lesson, run on GPT-2 (#223)](changelog.d/2026-W50/next-token-prediction-lesson.md)
- [Sampling: the AI Engineering path's third lesson, with a sampler Explainer (#223)](changelog.d/2026-W50/sampling-lesson.md)
- [Residuals and Regression Assumptions: ml stage 2 extension (#227)](changelog.d/2026-W50/residuals-and-regression-assumptions.md)
- [Context window: the AI Engineering path's fourth lesson, with a budget checker (#223)](changelog.d/2026-W50/context-window-lesson.md)
- [Context window: Brad's review edits, context rot sources, stray screenshots removed (#223)](changelog.d/2026-W50/context-window-review-edits.md)
- [ADR 0011: the reference system is an anchor (#210)](changelog.d/2026-W50/reference-system-is-an-anchor.md)
- [Research: an open, growing data source for the reference system (#228)](changelog.d/2026-W50/reference-system-data-source.md)
- [Regression foundations deck and lecture notebook, the ML pilot (#180)](changelog.d/2026-W50/regression-deck-the-ml-pilot.md)
- [Model tiers: the AI Engineering path's fifth lesson, with a cost per correct answer calculator (#223)](changelog.d/2026-W50/model-tiers-lesson.md)
- [Base model and post-training: the AI Engineering path's first extension, run on SmolLM2 (#223)](changelog.d/2026-W50/base-model-lesson.md)
- [Tree-based models deck and lecture notebook, ML stage 4 (#183)](changelog.d/2026-W50/tree-models-deck.md)
- [Unsupervised learning deck and lecture notebook, ML stage 6 (#185)](changelog.d/2026-W50/unsupervised-deck.md)
- [Classification foundations deck and lecture notebook (#182)](changelog.d/2026-W50/classification-deck.md)
- [A mature modeling workflow deck and lecture notebook, ML stage 5 (#184)](changelog.d/2026-W50/modeling-workflow-deck.md)
- [Introduction to machine learning deck and lecture notebook, ML stage 1 (#181)](changelog.d/2026-W50/ml-framing-deck.md)
- [BANA 4080 week 14 deck: course wrap-up and the Churn Project (#192)](changelog.d/2026-W50/final-project-course-deck.md)
- [Grading guides are ignored on every branch](changelog.d/2026-W50/ignore-grading-guides.md)
- [Classification foundations deck: review fixes (#182)](changelog.d/2026-W50/classification-deck-review-fixes.md)
- [Reasoning models: the AI Engineering path's second extension, with a thinking-cost calculator (#223)](changelog.d/2026-W50/reasoning-models-lesson.md)
- [Review tiers: required checks, tier labels and a scheduled AI review (#248)](changelog.d/2026-W50/review-tiers.md)
- [Modern ML Algorithms: framed by path, not by course (#252)](changelog.d/2026-W50/modern-ml-path-framing.md)
- [The PR review job merges a PR whose checks have already passed (#248)](changelog.d/2026-W50/review-job-clean-merge.md)
- [README: the PR checks and review tiers (#251)](changelog.d/2026-W50/readme-checks-and-tiers.md)
- [VS Code setup guide: no em dashes (#250)](changelog.d/2026-W50/vscode-em-dashes.md)

## 2026-W49 (2026-11-30 to 2026-12-06)

The wrangling path was rewritten end to end. Stages 3 to 6 now follow the style guide, every lesson opens with an Objective, every stage 4 topic section has an illustration and a widget, and all six stages were passed through in the author's voice. Stage 6 was restructured and renamed Automating repeated work. Thirteen new extension lessons arrived, among them Reading Error Messages, Working with Dates and Times, Reshaping Data and Testing Your Functions, and the wrangling cheat sheets were brought up to date.

The ML path moved over from BANA 4080, was reorganized into nine topic stages ([ADR 0003](docs/adr/0003-ml-stages-are-topics.md)), and had stages 1 to 6 rewritten. Stage 7 gained Regularized Regression and Gradient Boosting, and Feature Importance was rewritten. A second pass brought these lessons up to the updated style guide: business-problem intros, math callouts, and one citation system with the `.bib` retired.

Explainers began, with two pilots, a style guide section, and a scale-out across the wrangling lessons (correlation, resampling, date, boundary, Venn, balance and funnel, plus the pivot and array explorers). For teaching, the wrangling decks, lecture notebooks and labs came over. Shared decks per stage began with the stage 6 pilot and continued through stages 1 to 3, the week 1 course intros were rebuilt, the lab standard landed with the Getting Started lab, and the Regork project became shared by both courses. CI gained frozen-result checks on every PR and LLM record-and-replay, and pandas stays on 2.x until Colab moves.

- [Style guide updated from the stage 3 review](changelog.d/2026-W49/style-guide-updated-from-the-stage-3-review.md)
- [Wrangling stage 3 rewritten](changelog.d/2026-W49/wrangling-stage-3-rewritten.md)
- [Wrangling stage 4 rewritten, with a new Method Chaining lesson](changelog.d/2026-W49/wrangling-stage-4-rewritten-with-a-new-method-chaining.md)
- [A visual and a widget for every stage 4 topic section](changelog.d/2026-W49/a-visual-and-a-widget-for-every-stage-4-topic-section.md)
- [Putting it together answers a business question](changelog.d/2026-W49/putting-it-together-answers-a-business-question.md)
- [Lessons open with an Objective](changelog.d/2026-W49/lessons-open-with-an-objective.md)
- [Stages 1–3 brought up to the stage 4 rules](changelog.d/2026-W49/stages-13-brought-up-to-the-stage-4-rules.md)
- [Frozen results are checked on every PR](changelog.d/2026-W49/frozen-results-are-checked-on-every-pr.md)
- [Lessons are written in the author's voice](changelog.d/2026-W49/lessons-are-written-in-the-author-s-voice.md)
- [Stage 1 in the author's voice](changelog.d/2026-W49/stage-1-in-the-author-s-voice.md)
- [Stage 2 in the author's voice](changelog.d/2026-W49/stage-2-in-the-author-s-voice.md)
- [Stage 3 in the author's voice](changelog.d/2026-W49/stage-3-in-the-author-s-voice.md)
- [Stage 4 in the author's voice](changelog.d/2026-W49/stage-4-in-the-author-s-voice.md)
- [Stage 5 rewrite: Intro to Data Visualization with Pandas](changelog.d/2026-W49/stage-5-rewrite-intro-to-data-visualization-with-pandas.md)
- [Stage 5 rewrite: Advanced Data Visualization](changelog.d/2026-W49/stage-5-rewrite-advanced-data-visualization.md)
- [Stage 5 rewrite: Exploratory Data Analysis](changelog.d/2026-W49/stage-5-rewrite-exploratory-data-analysis.md)
- [Stage 6 rewrite: Conditional Statements](changelog.d/2026-W49/stage-6-rewrite-conditional-statements.md)
- [Stage 6 rewrite: Writing Your Own Functions](changelog.d/2026-W49/stage-6-rewrite-writing-your-own-functions.md)
- [Stage 6 rewrite: Iteration Statements](changelog.d/2026-W49/stage-6-rewrite-iteration-statements.md)
- [Stage 6 renamed to Automating repeated work](changelog.d/2026-W49/stage-6-renamed-to-automating-repeated-work.md)
- [Stage 6 restructure: Repeating Work with Loops](changelog.d/2026-W49/stage-6-restructure-repeating-work-with-loops.md)
- [Stage 6 restructure: Conditional Statements](changelog.d/2026-W49/stage-6-restructure-conditional-statements.md)
- [Stage 6 restructure: Functions Other People Can Use (new extension)](changelog.d/2026-W49/stage-6-restructure-functions-other-people-can-use-new.md)
- [Stage 6 restructure: More Control Flow (new extension)](changelog.d/2026-W49/stage-6-restructure-more-control-flow-new-extension.md)
- [Stage 6 restructure: Writing Your Own Functions](changelog.d/2026-W49/stage-6-restructure-writing-your-own-functions.md)
- [Stage 6 restructure: review fixes](changelog.d/2026-W49/stage-6-restructure-review-fixes.md)
- [Wrangling cheat sheets brought up to date](changelog.d/2026-W49/wrangling-cheat-sheets-brought-up-to-date.md)
- [Shared slide setup](changelog.d/2026-W49/shared-slide-setup.md)
- [Reading Error Messages (new stage 1 extension)](changelog.d/2026-W49/reading-error-messages-new-stage-1-extension.md)
- [Working with Text (new stage 1 extension)](changelog.d/2026-W49/working-with-text-new-stage-1-extension.md)
- [Reading and Writing Messier Files (new stage 3 extension)](changelog.d/2026-W49/reading-and-writing-messier-files-new-stage-3-extension.md)
- [Working with Dates and Times (new stage 4 extension)](changelog.d/2026-W49/working-with-dates-and-times-new-stage-4-extension.md)
- [Reshaping Data: Wide and Long (new stage 4 extension)](changelog.d/2026-W49/reshaping-data-wide-and-long-new-stage-4-extension.md)
- [Testing Your Functions (new stage 6 extension)](changelog.d/2026-W49/testing-your-functions-new-stage-6-extension.md)
- [Wrangling decks, lecture notebooks and labs](changelog.d/2026-W49/wrangling-decks-lecture-notebooks-and-labs.md)
- [Sets: Unique Values and Comparing Lists (new stage 2 extension)](changelog.d/2026-W49/sets-unique-values-and-comparing-lists-new-stage-2-extension.md)
- [NumPy Arrays (new stage 2 extension)](changelog.d/2026-W49/numpy-arrays-new-stage-2-extension.md)
- [Exploring Change over Time (new stage 5 extension)](changelog.d/2026-W49/exploring-change-over-time-new-stage-5-extension.md)
- [Exploring Many Variables at Once (new stage 5 extension)](changelog.d/2026-W49/exploring-many-variables-at-once-new-stage-5-extension.md)
- [From Notebook to Script (new stage 6 extension)](changelog.d/2026-W49/from-notebook-to-script-new-stage-6-extension.md)
- [ML path migrated (Phase 2, stages 1–7)](changelog.d/2026-W49/ml-path-migrated-phase-2-stages-17.md)
- [Stage 6 deck rebuilt as the shared-deck pilot (#70)](changelog.d/2026-W49/stage-6-deck-rebuilt-as-the-shared-deck-pilot.md)
- [ML stage 1 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-1-rewritten-phase-2b.md)
- [ML stage 5 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-5-rewritten-phase-2b.md)
- [The Regork project, shared by BANA 7025 and BANA 4080 (#22)](changelog.d/2026-W49/the-regork-project-shared-by-bana-7025-and-bana-4080.md)
- [LLM record-and-replay for CI (#26)](changelog.d/2026-W49/llm-record-and-replay-for-ci.md)
- [pandas stays on 2.x until Colab moves (#25)](changelog.d/2026-W49/pandas-stays-on-2-x-until-colab-moves.md)
- [ML path restructured into nine topic stages (#2, wave 1 path tasks)](changelog.d/2026-W49/ml-path-restructured-into-nine-topic-stages-2-wave-1-path.md)
- [ML stage 2 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-2-rewritten-phase-2b.md)
- [ML stage 3 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-3-rewritten-phase-2b.md)
- [Regularized Regression, the first new lesson in ML stage 7 (#17, wave 2)](changelog.d/2026-W49/regularized-regression-the-first-new-lesson-in-ml-stage-7.md)
- [ML stage 4 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-4-rewritten-phase-2b.md)
- [ML stage 6 rewritten (Phase 2b)](changelog.d/2026-W49/ml-stage-6-rewritten-phase-2b.md)
- [Explainer pilot 1, the correlation Explainer (#88)](changelog.d/2026-W49/explainer-pilot-1-the-correlation-explainer.md)
- [Explainer pilot 2, the resampling Explainer's bootstrap mode (#89)](changelog.d/2026-W49/explainer-pilot-2-the-resampling-explainer-s-bootstrap-mode.md)
- [Explainers section of the style guide (#90)](changelog.d/2026-W49/explainers-section-of-the-style-guide.md)
- [Introduction to ML and AI drops the data-mining framing](changelog.d/2026-W49/introduction-to-ml-and-ai-drops-the-data-mining-framing.md)
- [Equations go in a math callout; Correlation and Linear Regression gets an intro and its equations](changelog.d/2026-W49/equations-go-in-a-math-callout-correlation-and-linear.md)
- [Stage 3 lessons get business-problem intros and math callouts](changelog.d/2026-W49/stage-3-lessons-get-business-problem-intros-and-math.md)
- [Stage 5 lessons brought up to the updated style guide](changelog.d/2026-W49/stage-5-lessons-brought-up-to-the-updated-style-guide.md)
- [The resampling Explainer in Exploratory Data Analysis (#92)](changelog.d/2026-W49/the-resampling-explainer-in-exploratory-data-analysis.md)
- [Date Explainer, a date is a point, not a day (#100)](changelog.d/2026-W49/date-explainer-a-date-is-a-point-not-a-day.md)
- [Boundary Explainer: what rounding before comparing does to a flag (#94)](changelog.d/2026-W49/boundary-explainer-what-rounding-before-comparing-does-to-a.md)
- [Stage 4 lessons get business-problem intros and math callouts](changelog.d/2026-W49/stage-4-lessons-get-business-problem-intros-and-math.md)
- [Feature Importance rewritten (ML stage 8, wave 1, #74)](changelog.d/2026-W49/feature-importance-rewritten-ml-stage-8-wave-1-74.md)
- [Feature Importance brought up to the updated style guide](changelog.d/2026-W49/feature-importance-brought-up-to-the-updated-style-guide.md)
- [Regularized Regression brought up to the updated style guide (#17)](changelog.d/2026-W49/regularized-regression-brought-up-to-the-updated-style-guide.md)
- [One citation system, the ML path's `.bib` retired (#28)](changelog.d/2026-W49/one-citation-system-the-ml-path-s-bib-retired.md)
- [Balance and funnel Explainers in Summarizing Data (#91)](changelog.d/2026-W49/balance-and-funnel-explainers-in-summarizing-data.md)
- [The resampling Explainer's subset mode, random 801 vs the actual 801 (#93)](changelog.d/2026-W49/the-resampling-explainer-s-subset-mode-random-801-vs-the.md)
- [Pivot explorer in Reshaping Data (#97)](changelog.d/2026-W49/pivot-explorer-in-reshaping-data.md)
- [Venn Explainer, who against how much (#99)](changelog.d/2026-W49/venn-explainer-who-against-how-much.md)
- [Array explorer, values pair by position (#98)](changelog.d/2026-W49/array-explorer-values-pair-by-position.md)
- [Boundary Explainer presets for Loops and More Control Flow (#119)](changelog.d/2026-W49/boundary-explainer-presets-for-loops-and-more-control-flow.md)
- [Week 1: course intros and the Stage 1 deck rebuilt (#70)](changelog.d/2026-W49/week-1-course-intros-and-the-stage-1-deck-rebuilt.md)
- [Gradient Boosting, ML stage 7 lesson 2 (#134)](changelog.d/2026-W49/gradient-boosting-ml-stage-7-lesson-2.md)
- [Stage 2 deck rebuilt on the shared-deck template (#135)](changelog.d/2026-W49/stage-2-deck-rebuilt-on-the-shared-deck-template.md)
- [Lab standard and the Getting Started lab (#142)](changelog.d/2026-W49/lab-standard-and-the-getting-started-lab.md)
- [Stage 3 deck rebuilt on the shared-deck template (#139)](changelog.d/2026-W49/stage-3-deck-rebuilt-on-the-shared-deck-template.md)

## 2026-W48 (2026-11-23 to 2026-11-29)

The guide went from a plan to a site. A planning session set the deadline (BANA 4080 and 7025 teach from the new site in Spring 2027), a layout was chosen, and the audit and plan were approved with changes ([MIGRATION_PLAN.md](MIGRATION_PLAN.md)). Phase 1 built the site's structure: paths, stages and the renamed paths, with an AI Engineering path added. Phase 2 then moved all six wrangling stages over from BANA 4080 unchanged, and the course pages began listing the wrangling weeks.

The tooling arrived alongside: companion notebooks built from each lesson, GitHub Actions that publish the site and test the notebooks, and path sidebars that collapse to stages. The first Phase 2b rewrites, wrangling stages 1 and 2, set the pattern, with a new Working with an AI Assistant lesson, and the style guide was updated from their reviews.

- [Planning session](changelog.d/2026-W48/planning-session.md)
- [Layout chosen (end of Phase 0a)](changelog.d/2026-W48/layout-chosen-end-of-phase-0a.md)
- [Site structure adopted (start of Phase 1)](changelog.d/2026-W48/site-structure-adopted-start-of-phase-1.md)
- [Paths renamed; AI Engineering path added](changelog.d/2026-W48/paths-renamed-ai-engineering-path-added.md)
- [Audit and plan (end of Phase 0b, awaiting approval)](changelog.d/2026-W48/audit-and-plan-end-of-phase-0b-awaiting-approval.md)
- [Plan decisions recorded (Phase 0b approved with changes)](changelog.d/2026-W48/plan-decisions-recorded-phase-0b-approved-with-changes.md)
- [Phase 1 finished](changelog.d/2026-W48/phase-1-finished.md)
- [Wrangling stage 1 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-1-migrated-phase-2.md)
- [Wrangling stage 2 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-2-migrated-phase-2.md)
- [Wrangling stage 3 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-3-migrated-phase-2.md)
- [Wrangling stage 4 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-4-migrated-phase-2.md)
- [Wrangling stage 5 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-5-migrated-phase-2.md)
- [Wrangling stage 6 migrated (Phase 2)](changelog.d/2026-W48/wrangling-stage-6-migrated-phase-2.md)
- [Dataset links and site scope](changelog.d/2026-W48/dataset-links-and-site-scope.md)
- [Course pages list the wrangling weeks](changelog.d/2026-W48/course-pages-list-the-wrangling-weeks.md)
- [Python Basics rewritten (Phase 2b sample)](changelog.d/2026-W48/python-basics-rewritten-phase-2b-sample.md)
- [Path sidebars collapse to stages](changelog.d/2026-W48/path-sidebars-collapse-to-stages.md)
- [Companion notebooks built from the lesson](changelog.d/2026-W48/companion-notebooks-built-from-the-lesson.md)
- [GitHub Actions publish the site and test the notebooks](changelog.d/2026-W48/github-actions-publish-the-site-and-test-the-notebooks.md)
- [Wrangling stage 1 rewritten, with a new AI lesson](changelog.d/2026-W48/wrangling-stage-1-rewritten-with-a-new-ai-lesson.md)
- [Wrangling stage 2 rewritten](changelog.d/2026-W48/wrangling-stage-2-rewritten.md)
- [Style guide updated from the stage 1 and 2 reviews](changelog.d/2026-W48/style-guide-updated-from-the-stage-1-and-2-reviews.md)
