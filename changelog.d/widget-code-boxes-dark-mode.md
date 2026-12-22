# Widget code boxes readable in dark mode (#75)

In dark mode, widgets' code boxes showed white text on a near-white box. The darkly theme sets Bootstrap's light background shades (`--bs-tertiary-bg` and `--bs-secondary-bg`) at `:root` and keeps its dark shades under `[data-bs-theme=dark]`, which Quarto never sets. Twelve widgets draw their code box with `--bs-tertiary-bg`, including the image explorer in Deep Learning for Images and the tuning explorer in Hyperparameter Tuning.

- **Fix.** `styles/field-guide.css` sets the four variables to darkly's own dark values under `body.quarto-dark`, so every widget picks them up without a change of its own.
- **Not changed.** `--bs-border-color` has the same mismatch (light gray borders in dark mode), but those borders are still readable, and changing it would restyle the whole site, so it's left as is.
