# Each path's code runs in that path's own uv environment. Render a path with its
# environment first (this executes its code and updates _freeze/), then render the
# whole site, which reuses the frozen results instead of re-running code.

PATHS_WITH_CODE := wrangling ml ai-engineering

# The folders of notebooks that run under test, in each path (paths/<path>/<folder>/).
# .github/workflows/notebooks.yml lists the same folders.
NOTEBOOK_DIRS := notebooks lectures labs

.PHONY: all site preview datasets course-decks notebook test-notebooks test-slow-notebooks test-widgets test-llm-replay test-slides check-freeze word-count widget-fixtures $(PATHS_WITH_CODE)

all: $(PATHS_WITH_CODE) datasets course-decks site

$(PATHS_WITH_CODE):
	uv run --project paths/$@ quarto render paths/$@

# The Resources datasets page previews the data with pandas, so it uses the wrangling environment.
datasets:
	uv run --project paths/wrangling quarto render resources/datasets.qmd

# A course's week 1 deck wraps a wrangling deck (ADR 0003), so it runs that deck's
# Python in the wrangling environment. Re-render them after editing the shared slides
# they include (make check-freeze tells you when).
course-decks:
	for deck in courses/*/slides/[!_]*.qmd; do uv run --project paths/wrangling quarto render $$deck || exit 1; done

site:
	quarto render

# Rebuild a lesson's companion notebook from the lesson file:
#   make notebook LESSON=paths/wrangling/python-basics.qmd
notebook:
	python3 scripts/build_notebook.py $(LESSON)

# Run every companion notebook, lecture notebook, lab and course project checkpoint,
# project lab and project lecture notebook top to bottom, as the weekly GitHub Actions
# check does. Checkpoints, project labs and project lecture notebooks use the wrangling data, so they run in the wrangling environment. Experiments that call Claude replay their
# recordings, with no API key (see paths/ai-engineering/src/field_guide_llm).
test-notebooks:
	@export FIELD_GUIDE_LLM_MODE=replay; for p in $$(ls -d $(addprefix paths/*/,$(NOTEBOOK_DIRS)) 2>/dev/null | cut -d/ -f2 | sort -u); do \
	  uv run --locked --project paths/$$p --group test pytest --nbmake \
	    $$(ls -d $(addprefix paths/$$p/,$(NOTEBOOK_DIRS)) 2>/dev/null) || exit 1; \
	done
	uv run --locked --project paths/wrangling --group test pytest --nbmake courses/*/checkpoints courses/*/labs courses/*/lectures
	# The Churn Project's checkpoints need scikit-learn, so they run in the ml environment.
	uv run --locked --project paths/ml --group test pytest --nbmake courses/bana-4080/churn-project/checkpoints

# Run the notebooks marked slow (notebook metadata "field_guide": {"slow": true}), which
# test-notebooks skips: the ml How Neural Networks Learn and Deep Learning for Images
# notebooks, which need Keras and PyTorch from the deep-learning group (its early-stopping cell trains for about six minutes
# on a CPU, past nbmake's default 300-second cell timeout), and the AI Engineering notebooks
# that run GPT-2 or SmolLM2, which need torch and transformers from the local-models group.
test-slow-notebooks:
	RUN_SLOW=1 uv run --locked --project paths/ml --group test --group deep-learning pytest --nbmake --nbmake-timeout=1200 paths/ml/notebooks/how-neural-networks-learn.ipynb paths/ml/notebooks/deep-learning-images.ipynb
	RUN_SLOW=1 uv run --locked --project paths/ai-engineering --group test --group local-models pytest --nbmake paths/ai-engineering/notebooks/next-token-prediction.ipynb paths/ai-engineering/notebooks/sampling.ipynb paths/ai-engineering/notebooks/context-window.ipynb paths/ai-engineering/notebooks/base-model.ipynb paths/ai-engineering/notebooks/nondeterminism.ipynb

# Check that every lesson's frozen results match its text, as the PR check does.
check-freeze:
	python3 scripts/check_freeze.py

# List each lesson's prose words, against the 2,000-3,000 target, and flag em dashes
# and banned words. Compare one lesson with main:
#   python3 scripts/word_count.py --base main paths/wrangling/joining-data.qmd
word-count:
	python3 scripts/word_count.py

# Test the record-and-replay wrapper the AI Engineering experiments call Claude through.
# To record an experiment's replies (needs ANTHROPIC_API_KEY), run its notebook with
# FIELD_GUIDE_LLM_MODE=record and commit the new files in its recordings/ folder.
test-llm-replay:
	uv run --locked --project paths/ai-engineering --group test pytest paths/ai-engineering/tests

# Test the widgets' logic with Node's built-in test runner (no npm install needed).
test-widgets:
	node --test tests/widgets/*.test.js

# Check every deck picks up the shared slide setup in slides/, the course pages link
# each week's deck, lecture notebook and lab, and lecture notebooks and labs have no
# em dashes (render the site first), and each path's sidebar matches its stages and
# lessons (no render needed).
test-slides:
	uv run --locked --project paths/wrangling --group test pytest tests/test_slides.py tests/test_course_pages.py tests/test_notebook_text.py tests/test_path_structure.py tests/test_changelog.py tests/test_tier.py tests/test_word_count.py

# Re-record what real Python prints for the Python playground's test cases,
# and what pandas gives for the DataFrame and subsetting explorers and the Explainers.
widget-fixtures:
	uv run --project paths/wrangling python -I tests/widgets/python_reference.py tests/widgets/python-playground.cases.json > tests/widgets/python-playground.expected.json
	uv run --project paths/wrangling python -I tests/widgets/goal_reference.py tests/widgets/goal-checker.cases.json > tests/widgets/goal-checker.expected.json
	uv run --project paths/wrangling python -I tests/widgets/dataframe_reference.py tests/widgets/dataframe-explorer.cases.json > tests/widgets/dataframe-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/subset_reference.py tests/widgets/subset-explorer.cases.json > tests/widgets/subset-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/subset_assign_reference.py tests/widgets/subset-assign.cases.json > tests/widgets/subset-assign.expected.json
	uv run --project paths/wrangling python -I tests/widgets/import_paths_reference.py tests/widgets/import-paths.cases.json > tests/widgets/import-paths.expected.json
	uv run --project paths/wrangling python -I tests/widgets/import_dtypes_reference.py tests/widgets/import-dtypes.cases.json > tests/widgets/import-dtypes.expected.json
	uv run --project paths/wrangling python -I tests/widgets/import_sheets_reference.py tests/widgets/import-sheets.cases.json > tests/widgets/import-sheets.expected.json
	uv run --project paths/ml python -I tests/widgets/regression_reference.py tests/widgets/regression.cases.json > tests/widgets/regression.expected.json
	uv run --project paths/ml python -I tests/widgets/penalty_reference.py tests/widgets/penalty-explorer.cases.json > tests/widgets/penalty-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/groupby_reference.py tests/widgets/groupby-explorer.cases.json > tests/widgets/groupby-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/summary_reference.py tests/widgets/summary-explorer.cases.json > tests/widgets/summary-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/chain_reference.py tests/widgets/chain-stepper.cases.json > tests/widgets/chain-stepper.expected.json
	uv run --project paths/wrangling python -I tests/widgets/missing_reference.py tests/widgets/missing-explorer.cases.json > tests/widgets/missing-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/array_reference.py tests/widgets/array-explorer.cases.json > tests/widgets/array-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/plot_reference.py tests/widgets/plot-explorer.cases.json > tests/widgets/plot-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/tree_reference.py tests/widgets/tree-explorer.cases.json > tests/widgets/tree-explorer.expected.json
	python3 scripts/build_widget_data.py tree-explorer
	uv run --project paths/ml python -I tests/widgets/classification_reference.py tests/widgets/classification.cases.json > tests/widgets/classification.expected.json
	uv run --project paths/ml python -I tests/widgets/image_reference.py tests/widgets/image-explorer.cases.json > tests/widgets/image-explorer.expected.json
	uv run --project paths/ml --group deep-learning python -I tests/widgets/network_reference.py tests/widgets/network-explorer.cases.json paths/ml/widgets/network-explorer-weights.json > tests/widgets/network-explorer.expected.json
	python3 scripts/build_widget_data.py threshold-explorer
	python3 scripts/build_widget_data.py plot-explorer
	uv run --project paths/wrangling python -I tests/widgets/figure_reference.py tests/widgets/figure-explorer.cases.json > tests/widgets/figure-explorer.expected.json
	python3 scripts/build_widget_data.py figure-explorer
	uv run --project paths/wrangling python -I tests/widgets/segment_reference.py tests/widgets/segment-explorer.cases.json > tests/widgets/segment-explorer.expected.json
	python3 scripts/build_widget_data.py segment-explorer
	uv run --project paths/wrangling python -I tests/widgets/column_reference.py tests/widgets/column-explorer.cases.json > tests/widgets/column-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/join_reference.py tests/widgets/join-explorer.cases.json > tests/widgets/join-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/pivot_reference.py tests/widgets/pivot-explorer.cases.json > tests/widgets/pivot-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/run_order_reference.py tests/widgets/run-order.cases.json > tests/widgets/run-order.expected.json
	uv run --project paths/wrangling python -I tests/widgets/loop_reference.py tests/widgets/loop-stepper.cases.json > tests/widgets/loop-stepper.expected.json
	uv run --project paths/wrangling python -I tests/widgets/call_reference.py tests/widgets/call-binder.cases.json > tests/widgets/call-binder.expected.json
	python3 scripts/build_widget_data.py call-binder
	uv run --project paths/wrangling python -I tests/widgets/branch_reference.py tests/widgets/branch-tracer.cases.json > tests/widgets/branch-tracer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/if_reference.py tests/widgets/if-runner.cases.json > tests/widgets/if-runner.expected.json
	uv run --project paths/wrangling python -I tests/widgets/rolling_reference.py tests/widgets/rolling-explorer.cases.json > tests/widgets/rolling-explorer.expected.json
	python3 scripts/build_widget_data.py rolling-explorer
	uv run --project paths/ml python -I tests/widgets/fold_reference.py tests/widgets/fold-explorer.cases.json > tests/widgets/fold-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/pipeline_reference.py tests/widgets/pipeline-explorer.cases.json > tests/widgets/pipeline-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/tuning_reference.py tests/widgets/tuning-explorer.cases.json > tests/widgets/tuning-explorer.expected.json
	uv run --project paths/wrangling python -I tests/widgets/correlation_reference.py tests/widgets/correlation-explainer.cases.json > tests/widgets/correlation-explainer.expected.json
	python3 scripts/build_widget_data.py correlation-explainer
	uv run --project paths/wrangling python -I tests/widgets/resampling_reference.py tests/widgets/resampling-explainer.cases.json > tests/widgets/resampling-explainer.expected.json
	python3 scripts/build_widget_data.py resampling-explainer
	uv run --project paths/wrangling python -I tests/widgets/date_reference.py tests/widgets/date-explainer.cases.json > tests/widgets/date-explainer.expected.json
	python3 scripts/build_widget_data.py date-explainer
	uv run --project paths/wrangling python -I tests/widgets/boundary_reference.py tests/widgets/boundary-explainer.cases.json > tests/widgets/boundary-explainer.expected.json
	python3 scripts/build_widget_data.py boundary-explainer
	uv run --project paths/wrangling python -I tests/widgets/venn_reference.py tests/widgets/venn-explainer.cases.json > tests/widgets/venn-explainer.expected.json
	python3 scripts/build_widget_data.py venn-explainer
	uv run --project paths/ml python -I tests/widgets/kmeans_reference.py tests/widgets/kmeans-explorer.cases.json > tests/widgets/kmeans-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/pca_reference.py tests/widgets/pca-explorer.cases.json > tests/widgets/pca-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/shuffle_reference.py tests/widgets/shuffle-explorer.cases.json > tests/widgets/shuffle-explorer.expected.json
	uv run --project paths/ml python -I tests/widgets/boost_reference.py tests/widgets/boost-explainer.cases.json > tests/widgets/boost-explainer.expected.json
	python3 scripts/build_widget_data.py boost-explainer
	uv run --project paths/ml python -I tests/widgets/bin_reference.py tests/widgets/bin-explorer.cases.json > tests/widgets/bin-explorer.expected.json
	python3 scripts/build_widget_data.py bin-explorer
	uv run --project paths/ml python -I tests/widgets/ice_reference.py tests/widgets/ice-explainer.cases.json > tests/widgets/ice-explainer.expected.json
	python3 scripts/build_widget_data.py ice-explainer
	uv run --project paths/ml python -I tests/widgets/shap_reference.py tests/widgets/shap-explainer.cases.json > tests/widgets/shap-explainer.expected.json
	python3 scripts/build_widget_data.py shap-explainer
	uv run --project paths/ml python -I tests/widgets/squares_reference.py tests/widgets/squares-explainer.cases.json > tests/widgets/squares-explainer.expected.json
	python3 scripts/build_widget_data.py squares-explainer
	uv run --project paths/ml python -I tests/widgets/descent_reference.py tests/widgets/descent-explainer.cases.json > tests/widgets/descent-explainer.expected.json
	python3 scripts/build_widget_data.py descent-explainer
	uv run --project paths/ml python -I tests/widgets/selection_reference.py tests/widgets/selection-explainer.cases.json > tests/widgets/selection-explainer.expected.json
	python3 scripts/build_widget_data.py selection-explainer
	uv run --project paths/ml python -I tests/widgets/distance_reference.py tests/widgets/distance-explainer.cases.json > tests/widgets/distance-explainer.expected.json
	python3 scripts/build_widget_data.py distance-explainer
	uv run --project paths/ai-engineering python -I tests/widgets/bpe_reference.py tests/widgets/bpe-explainer.cases.json > tests/widgets/bpe-explainer.expected.json
	uv run --project paths/ai-engineering python -I tests/widgets/token_reference.py tests/widgets/token-figures.cases.json > tests/widgets/token-figures.expected.json
	uv run --project paths/ai-engineering --group local-models python -I tests/widgets/ntp_reference.py tests/widgets/ntp-figures.cases.json > tests/widgets/ntp-figures.expected.json
	uv run --project paths/ai-engineering --group local-models python -I tests/widgets/sampling_reference.py tests/widgets/sampler-explainer.cases.json > tests/widgets/sampler-explainer.expected.json
	python3 scripts/build_widget_data.py sampler-explainer
	python3 -I tests/widgets/budget_reference.py tests/widgets/budget-checker.cases.json > tests/widgets/budget-checker.expected.json
	python3 -I tests/widgets/tier_reference.py tests/widgets/tier-cost.cases.json > tests/widgets/tier-cost.expected.json
	python3 scripts/build_widget_data.py tier-cost
	uv run --project paths/ai-engineering --group local-models python -I tests/widgets/base_model_reference.py tests/widgets/base-model-figures.cases.json > tests/widgets/base-model-figures.expected.json
	python3 -I tests/widgets/thinking_reference.py tests/widgets/thinking-cost.cases.json > tests/widgets/thinking-cost.expected.json
	python3 scripts/build_widget_data.py thinking-cost
	python3 -I tests/widgets/guess_reference.py tests/widgets/guess-cost.cases.json > tests/widgets/guess-cost.expected.json
	python3 scripts/build_widget_data.py guess-cost

preview:
	quarto preview
