-- check-yourself.lua: turns a ::: {.check-yourself} div into an interactive quiz.
--
-- Write each question as an item of a numbered list: the question, then a task
-- list of options with the correct one ticked, then the explanation shown after
-- answering.
--
--   ::: {.check-yourself}
--   1. What does `x = 5` do?
--
--      - [x] Stores 5 under the name x
--      - [ ] Checks whether x equals 5
--
--      `=` assigns. `==` compares.
--   :::
--
-- Options are shuffled in the browser, so their order in the source gives no clue.
-- The quiz script (quiz.js, next to this filter) is inlined once per page that
-- has a quiz.

local script_added = false

local function to_html(blocks)
  return pandoc.write(pandoc.Pandoc(blocks), "html")
end

local function inlines_html(inlines)
  return to_html({ pandoc.Plain(inlines) })
end

local function read_script()
  local f = io.open(quarto.utils.resolve_path("quiz.js"), "r")
  if not f then return "" end
  local s = f:read("a")
  f:close()
  return s
end

local function option(item)
  local inlines = item[1].content
  local correct = false
  local first = inlines[1]
  if first and first.t == "Str" and (first.text == "☒" or first.text == "☐") then
    correct = first.text == "☒"
    local rest = pandoc.Inlines({})
    for i = 3, #inlines do rest:insert(inlines[i]) end
    inlines = rest
  end
  return '<button type="button" class="opt"' .. (correct and " data-correct" or "") .. ">" ..
    inlines_html(inlines) .. "</button>"
end

local function question(blocks)
  local stem, opts, why = {}, nil, {}
  for _, b in ipairs(blocks) do
    if b.t == "BulletList" and not opts then
      opts = b
    elseif not opts then
      table.insert(stem, b)
    else
      table.insert(why, b)
    end
  end
  local out = { '<div class="quiz-q"><div class="stem">' .. to_html(stem) .. "</div>" }
  for _, item in ipairs(opts and opts.content or {}) do
    table.insert(out, option(item))
  end
  table.insert(out, '<div class="why">' .. to_html(why) .. "</div></div>")
  return table.concat(out, "\n")
end

function Div(el)
  if not el.classes:includes("check-yourself") or not quarto.doc.is_format("html") then
    return nil
  end
  local blocks = {}
  local quiz = { '<div class="quiz">' }
  for _, blk in ipairs(el.content) do
    if blk.t == "OrderedList" then
      for _, item in ipairs(blk.content) do
        table.insert(quiz, question(item))
      end
    else
      table.insert(blocks, blk)
    end
  end
  table.insert(quiz, '<p class="quiz-score" aria-live="polite"></p></div>')
  table.insert(blocks, pandoc.RawBlock("html", table.concat(quiz, "\n")))
  if not script_added then
    script_added = true
    table.insert(blocks, pandoc.RawBlock("html", "<script>\n" .. read_script() .. "\n</script>"))
  end
  return blocks
end
