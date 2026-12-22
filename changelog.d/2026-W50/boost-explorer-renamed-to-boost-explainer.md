# boost-explorer renamed to boost-explainer (#157)

Part of #153. The Gradient Boosting lesson's boost explorer was already an Explainer, so it now follows the naming rule in `STYLE_GUIDE.md` § Explainers. Its behaviour doesn't change.

- **Renamed:** `paths/ml/widgets/boost-explorer.{js,css}` and the `.boost-explorer` class become `boost-explainer`, and so do `tests/widgets/boost-explorer.{test.js,cases.json,expected.json}`. The reference script keeps its name, `tests/widgets/boost_reference.py`.
- **Updated references:** the lesson's `resources:` and three embeds, the `widget-fixtures` target, `scripts/build_widget_data.py`, `scripts/build_notebook.py` and the ML addendum in `STYLE_GUIDE.md`. The fixture re-records byte for byte.
