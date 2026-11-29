-- notebook-only.lua: drops ::: {.notebook-only} blocks from the website.
--
-- Lessons hold notebook content in these blocks ("Try it" prompts, "Your turn"
-- tasks and their answers). scripts/build_notebook.py copies them into the
-- companion notebook; the site never shows them.

function Div(el)
  if el.classes:includes("notebook-only") then
    return {}
  end
end
