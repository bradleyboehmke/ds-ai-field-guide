# Explainers section of the style guide (#90)

The gate between the two Explainer pilots and the scale-out in #87. It's written from what the merged pilots (#88, #89) actually do.

- **STYLE_GUIDE.md, new "Explainers" subsection** under Visuals and interactives, after Widgets. It covers when to build an Explainer rather than a widget or an illustration, the canvas and the code strip, placement (illustration, how-it's-built paragraph, predict-first prompt, embed, notebook-only line), presets, exactness, randomness, look and motion, colour, the accessibility baseline, naming and modules, and testing.
- **Where the pilots changed the #87 plan:**
  - The code strip names the table the canvas really draws (`homes[...]` for a 60-home sample, not `ames[...]`).
  - A bare number is wrapped in `print(round(..., n))`, since NumPy 2 echoes `np.float64(...)` at full precision. Numbers round half to even everywhere.
  - A chart-matching palette uses the colours one step in from its ends, which survive low opacity in dark mode.
  - Draggable points are `role="img"` with a "movable point" description, not buttons. Points are added on release within 8 px, so scrolling by touch adds nothing.
  - Random steps record only what the canvas needs (rows for the first 20 resamples, means for 1,000), so "Resample once" stops at 20.
  - Testing adds a headless-browser check on a static page before review, since the repo still has no browser-test seam.
- **Elsewhere in the guide,** the topic-section order, the companion notebook's links, the length budget and the notebook note now name Explainers where they list widgets. Decision 22 records the section.
