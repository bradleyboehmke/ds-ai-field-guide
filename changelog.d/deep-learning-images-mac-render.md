# Deep Learning for Images: re-render on the author's Mac and match its numbers (#75)

Deep Learning for Images' frozen results came from a cloud session, and the same code trains to different numbers on the author's Mac. Three Mac renders matched each other exactly, so the lesson is now rendered there, where its published numbers can be reproduced.

- **Numbers.** Every number the lesson, its notebook and the `deep-learning` cheat sheet quote now matches the Mac render. The dense network and CNN still round to 97.4% and 98.9%. The CNN on shuffled pixels is 94.7% (was 95.8%), Fashion-MNIST 85.5% with shirts at 0.642 (was 88.7% and 0.734), and the store photos after `prep()` 86.0% (was 90.8%).
- **AI in practice.** The assistant's early-stopping model now scores 88.1%, below the 91–93% it promised, and the check says so; flipped photos score 13% (was 23%). The recordings in `notes/ml/deep-learning-images/` are unchanged. Their follow-up prompt quotes the recording run's 0.9176 and 0.2299, so the lesson says those came from a run on another machine, and that training results differ by machine, including in a reader's Colab run.
- **Change note.** The numbers in [Deep Learning for Images' note](/changelog.d/deep-learning-for-images.md), not yet filed into a week, are updated to match.
