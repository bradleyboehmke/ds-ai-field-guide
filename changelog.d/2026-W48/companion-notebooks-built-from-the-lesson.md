# Companion notebooks built from the lesson

- **`scripts/build_notebook.py`** (`make notebook LESSON=...`) builds a lesson's Colab notebook from the lesson file. It adds:
  - a header with how to use the notebook and links to each section
  - section headings linking back to the lesson
  - each code cell's intro sentence and illustration
  - "Try it" notes and "Your turn" tasks
  - the Practice exercises and AI challenge
  - links to the lesson's widgets and quiz
- **Answers are hidden by default** under "Show answer". All answers were checked by running them.
- **Notebook-only content lives in the lesson** in `::: {.notebook-only}` blocks, which `filters/notebook-only.lua` drops from the site.
- **The Python Basics notebook** is rebuilt this way (92 cells), with five Your turn tasks, seven Try it notes, and answers for the four exercises and the AI challenge.
- The style guide and template describe the format.
