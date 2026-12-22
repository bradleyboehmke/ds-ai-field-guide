# The resampling Explainer in Exploratory Data Analysis (#92)

A scale-out Explainer from #87, done by reuse: the bootstrap mode embedded a second time, with no new mode.

- **Exploratory Data Analysis, "Compare groups, and count them":** after the segment explorer and the under-30 rule of thumb, there's a pointer back to Advanced Data Visualization and a predict-first prompt that asks how much wider the flagged 5-household group's pile will be. Then comes the embed, a notebook-only line, and a short paragraph with the answer: the 5 households' middle 95% ($1,734 to $4,444) is nearly five times as wide as the 192 households' and covers all of it.
- **Checking the data first:** this lesson builds its households through one row per trip, so `profiles` can differ from Advanced Data Visualization's `households` in the last bits of a float. It has the same households in the same order. `resampling_reference.py` now builds `profiles` as this lesson does, and asserts that every number the Explainer shows (household ids, draws, rounded means, live-text dollars, both whiskers) comes out the same from it. The data line is unchanged.
- **`data-table`** (new) names the lesson's table in the code strip: `households` by default, `profiles` here. The fixture records each code-strip state for both tables, run against that table, and the tests check both.
