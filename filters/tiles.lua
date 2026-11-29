-- tiles.lua: visual cards for small reference sets, written as plain lists.
--
-- Operator tiles: each item is an expression, its result, then a short label.
-- A result of True or False is colored green or red.
--
--   ::: {.op-tiles}
--   - `10 + 3.5` `13.5` add
--   - `5 > 3` `True` greater than
--   :::
--
-- Type cards: each item is a type name, a short description, then example values.
--
--   ::: {.type-cards}
--   - `int` Whole numbers `5` `42` `-100`
--   :::

local function esc(s)
  return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

-- Split an item's inlines into its code spans (in order) and its plain text.
local function parts(item)
  local codes, words = {}, {}
  pandoc.walk_block(pandoc.Div(item), {
    Code = function(c) table.insert(codes, c.text) end,
    Str = function(s) table.insert(words, s.text) end,
  })
  return codes, table.concat(words, " ")
end

local function op_tile(item)
  local codes, label = parts(item)
  local expr, result = codes[1] or "", codes[2] or ""
  local cls = result == "True" and " is-true" or (result == "False" and " is-false" or "")
  return string.format(
    '<div class="op-tile"><code class="op-expr">%s</code><span class="op-arrow" aria-hidden="true">→</span>' ..
    '<code class="op-result%s">%s</code><span class="op-label">%s</span></div>',
    esc(expr), cls, esc(result), esc(label))
end

local function type_card(item)
  local codes, desc = parts(item)
  local name = codes[1] or ""
  local chips = {}
  for i = 2, #codes do
    table.insert(chips, '<code class="type-chip">' .. esc(codes[i]) .. "</code>")
  end
  return string.format(
    '<div class="type-card type-%s"><code class="type-name">%s</code><span class="type-desc">%s</span>' ..
    '<span class="type-chips">%s</span></div>',
    esc(name), esc(name), esc(desc), table.concat(chips, " "))
end

local KINDS = { ["op-tiles"] = op_tile, ["type-cards"] = type_card }

function Div(el)
  for cls, render in pairs(KINDS) do
    if el.classes:includes(cls) and quarto.doc.is_format("html") then
      local out = { '<div class="' .. cls .. '">' }
      for _, blk in ipairs(el.content) do
        if blk.t == "BulletList" then
          for _, item in ipairs(blk.content) do table.insert(out, render(item)) end
        end
      end
      table.insert(out, "</div>")
      return pandoc.RawBlock("html", table.concat(out, "\n"))
    end
  end
end
