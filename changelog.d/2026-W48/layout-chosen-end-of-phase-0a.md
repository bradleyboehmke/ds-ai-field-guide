# Layout chosen (end of Phase 0a)

- **Lesson pages:** variant C. A meta strip under the title (path, stage, tier, prerequisites, courses), plus a per-path sidebar and prev/next links on lesson pages only.
- **Landing page:** three large cards (UC course, learning on my own, how the guide is organized). Clicking a card opens its content in a full-width panel below the row ("panels" look, from option C1).
- **Path index:** stages shown as numbered circles on a vertical timeline. Each stage expands to list its lessons; extension lessons carry a badge ("timeline" look, from option C2).
- **Course pages:** weeks in one compact table, each row showing the week's title, its intent, and quick Slides / Notebook / Lab links. Expanding a week shows objectives, then three columns: lessons with Colab notebooks, the Tuesday lecture slides and notebook, and the lab and cheat sheet. Project weeks are highlighted ("timeline" look, from option C2).
- **Data lives in front matter:** stage intents go in each path's `_metadata.yml`, the `weeks:` list on each course page, and a `notebook:` field on each lesson. A Lua filter builds the views, reading each lesson's title and Colab link from the lesson itself.
- **Next:** promote the chosen layout to the site (done; see above).
