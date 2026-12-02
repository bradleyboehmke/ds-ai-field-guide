"""Write the plot explorer's data line from the recorded pandas fixtures.

Usage (from the repo root, after `make widget-fixtures`):
    python3 scripts/build_plot_explorer.py

paths/wrangling/widgets/plot-explorer.js holds its data on one line that starts
`const DATA =`. This replaces that line with the summaries real pandas recorded
in tests/widgets/plot-explorer.expected.json, so the widget draws the lesson's
own data. Standard library only.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WIDGET = ROOT / "paths/wrangling/widgets/plot-explorer.js"
x = json.loads((ROOT / "tests/widgets/plot-explorer.expected.json").read_text())
data = {
    "histValues": x["hist_values"], "histCounts": x["hist_counts"],
    "departments": x["departments"], "departmentCounts": x["department_counts"],
    "departmentBlank": x["department_blank"],
    "dailyStart": x["daily_start"], "dailyCents": x["daily_cents"],
}
line = "  const DATA = " + json.dumps(data, separators=(",", ":")) + ";"
lines = WIDGET.read_text().split("\n")
i = next(n for n, l in enumerate(lines) if l.startswith("  const DATA ="))
lines[i] = line
WIDGET.write_text("\n".join(lines))
print(f"wrote {len(line):,} characters of data to {WIDGET.relative_to(ROOT)}")
