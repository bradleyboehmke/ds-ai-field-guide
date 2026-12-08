# Style guide updated from the stage 1 and 2 reviews

- **AI in practice:** the check is now a fresh top-to-bottom run plus one plain sanity check a beginner can follow; a longer independent check only when the result is the point. Code inside a quoted prompt is shown as code blocks.
- **Practice:** each exercise names its imports, starting values and files, since students start from an empty cell.
- **Visuals:** expandable cards (`.expand-cards`) join type cards and tiles; visuals use the full text width; the notebook gets a link to cards and widgets, plus a `notebook-only` cell when they hold a rule. Category colours (orange, green, pink) are kept apart from type colours.
- **Widgets:** one widget can serve several sections; it says what it can't run instead of inventing an error; its logic is tested in `tests/widgets/` (`make test-widgets`, with `make widget-fixtures` to re-record real Python's output).
- **Voice and callouts:** don't predict the reader's future; "plotting" not "charting"; "third-party packages". Two more `callout-note` uses: "Try it: …" and "Not critical for this path". Videos are placed above the first topic when they cover the whole lesson.
- **README:** render a single lesson with `--execute-daemon-restart` while the preview runs, and delete files a lesson writes before rendering.
