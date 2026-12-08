# Dataset links and site scope

- **Datasets:** each dataset on the Resources page has a View link and a Download link. Complete Journey links to the `completejourney_py` documentation instead.
  - View opens a new Datasets page (`resources/datasets.qmd`). For each file it shows the size, the first five rows, and the line that loads it in Colab. GitHub can't show the larger CSVs as a table, so the preview lives on the site.
  - Download serves a copy of the file from the site (`project.resources` in `_quarto.yml`), so the browser saves it instead of opening it as text.
  - Resource cards accept a `links:` list. A link with `download: true` saves the file.
  - The Datasets page runs pandas, so `make datasets` renders it in the wrangling environment.
  - Card text corrected: the clean Ames file has 1,460 sales and the raw file has 2,930. NYC flights has airlines, airports and planes, but no flights file.
- **Scope:** the About page, the README and the home page subtitle now say the site holds broader learning material, such as AI engineering, as well as the UC course material.
