-- ai-callouts.lua: lets authors write ::: {.callout-ai}, ::: {.callout-ai-challenge}
-- and ::: {.callout-math} (an equation walked through a piece at a time).
--
-- Quarto only builds callouts from its own five class names, and it does that
-- before user filters run. So this filter builds each one itself with
-- quarto.Callout (a tip or an important callout), wrapped in a div that keeps
-- the original class, for styling and for finding all AI content later.

local KINDS = {
  ["callout-ai"] = "tip",
  ["callout-ai-challenge"] = "important",
  ["callout-math"] = "note",
}

function Div(el)
  for cls, kind in pairs(KINDS) do
    if el.classes:includes(cls) then
      local attr = el.attributes
      local collapse = attr["collapse"]
      local callout = quarto.Callout({
        type = kind,
        title = attr["title"] and pandoc.Inlines(pandoc.read(attr["title"], "markdown").blocks[1].content) or nil,
        content = el.content,
        collapse = collapse == "true" or nil,
        appearance = attr["appearance"],
      })
      return pandoc.Div({ callout }, { class = cls })
    end
  end
end
