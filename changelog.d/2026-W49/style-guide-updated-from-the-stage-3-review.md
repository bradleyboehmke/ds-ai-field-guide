# Style guide updated from the stage 3 review

- **Topic sections:** teach a lesson's few core ideas and trim the rest to a sentence or a "to learn more" video; start with a small example the reader can see whole, then run the same steps on the full file; compare new ideas with tools readers already use; link each dataset where it first appears; label printed values.
- **AI in practice:** good examples run without an error and are still wrong; send readers to open the data file in a spreadsheet; quote the data's documentation when the question is what a column means; explain syntax the path hasn't taught yet (f-strings) in a short note.
- **Practice** follows the topic sections and practices each way the lesson teaches. **Voice:** say it plainly, without stock phrases, and say what a term isn't when it's easy to misread.
- **Callouts:** a tip for a rule of thumb, and notes for a comparison with a familiar tool, unfamiliar syntax, and following along in the notebook.
- **Visuals and widgets:** draw confusable pairs side by side and processes one step per column; widgets show the data, mark what the code touches, then the code and its output, and are counted by script, not by embed. Their marks are tested against pandas too.
- **Notebooks:** callouts don't reach the notebook, so add a notebook-only copy when its text depends on one; `site-only` chunks and the `data/` to GitHub rewrite are documented.
- **Jupyter Notebooks:** the last-line example shows two calculations, and a new cell prints both with `print()`.
