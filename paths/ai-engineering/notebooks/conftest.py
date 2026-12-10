"""Skip notebooks marked slow unless RUN_SLOW=1.

A notebook is slow when its metadata has "field_guide": {"slow": true}, which
scripts/build_notebook.py writes for a lesson marked slow: true, such as Next-token
prediction. Those load GPT-2 and need the local-models dependency group (torch and
transformers); `make test-slow-notebooks` runs them.
"""
import json
import os

import pytest


def _is_slow(path):
    try:
        meta = json.loads(path.read_text()).get("metadata", {})
    except (OSError, ValueError):
        return False
    return bool(meta.get("field_guide", {}).get("slow"))


def pytest_collection_modifyitems(config, items):
    if os.environ.get("RUN_SLOW") == "1":
        return
    skip = pytest.mark.skip(reason="slow notebook: run with RUN_SLOW=1 (make test-slow-notebooks)")
    for item in items:
        if item.path.suffix == ".ipynb" and _is_slow(item.path):
            item.add_marker(skip)
