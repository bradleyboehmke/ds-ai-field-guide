# Deep Learning for Images, ML stage 9 lesson 2 (#75)

Wave 1 of #75. Deep Learning Basics, the MIT tutorial migrated from BANA 4080, is rewritten to the style guide as `paths/ml/deep-learning-images.qmd`, a core lesson in stage 9 (order 2) with an alias from `deep-learning-basics.html`. Its lesson notebook is built with `make notebook`.

- **Ported to Keras 3 on the PyTorch backend.** The lesson sets `KERAS_BACKEND` to `torch` before importing Keras. The ml `deep-learning` group becomes `keras==3.16.0` and `torch==2.9.1` (newer torch pulls CUDA 13 NCCL, which clashes with xgboost's `nvidia-nccl-cu12`); TensorFlow, OpenCV and six are dropped. The lesson stays `slow: true`, and `make test-slow-notebooks` runs its notebook with `--nbmake-timeout=1200`.
- **Sections.** An image is a grid of numbers (an 8 by 8 `seven`, then MNIST); A dense network on pixels (97.4%, and 97.5% on shuffled pixels); Filters that slide; Training a CNN (98.9% with 34,826 weights against 101,770, 94.7% shuffled). Putting it together scores Fashion-MNIST by category for a store's catalog team (85.5% overall, shirts 64%).
- **AI in practice.** Recordings are in `notes/ml/deep-learning-images/` (Claude Sonnet, 2026-12-04). The assistant's early-stopping model scores 88.1%, below the 91–93% it promised, then 13% on the same photos flipped to dark on white. Its `prep()` follow-up gets 86.0% on 500 store-style photos made from test images. The recording run (a cloud machine) got 91.8% and 23%, which the recorded follow-up prompt quotes; the lesson says so, and says training results differ by machine.
- **Widget.** `image-explorer` (pixels, flatten and filter modes), checked against numpy and scipy's `correlate2d` in `tests/widgets/` and added to `make widget-fixtures`.
- **Illustrations.** Four SVGs: pixels, flatten, filter and the CNN's layer shapes.
- **Cut.** The Boston housing regression and the MIT map of network kinds go to `notes/ml/how-neural-networks-learn/` to seed wave 2. The MNIST "dreams" video demo is dropped.
- **Elsewhere.** A Stage 9 sidebar section; the draft render exclusion is removed from `_quarto.yml`; a new `deep-learning` cheat sheet, listed on the Resources page. Modern ML Algorithms still links the old TensorFlow notebook, which stays until that lesson is re-rendered (#17).
- **Length.** 3,195 words of prose, over the 3,000 target.
