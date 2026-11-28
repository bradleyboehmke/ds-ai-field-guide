-- ai-callouts.lua: lets authors write ::: {.callout-ai} and ::: {.callout-ai-challenge}.
--
-- Quarto drops extra classes when it builds a callout, so this turns each one
-- into a standard callout (tip / important) wrapped in a div that keeps the
-- class, for styling and for finding all AI content later.

local KINDS = {
  ["callout-ai"] = "callout-tip",
  ["callout-ai-challenge"] = "callout-important",
}

function Div(el)
  for cls, base in pairs(KINDS) do
    if el.classes:includes(cls) then
      el.classes = el.classes:filter(function(c) return c ~= cls end)
      el.classes:insert(base)
      return pandoc.Div({ el }, { class = cls })
    end
  end
end
