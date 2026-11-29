-- page-meta.lua: adds a lesson header built from front matter.
--
-- Acts only on lessons (pages with a `tier` field). Reads path-level
-- `path-title` and `stages` from the path folder's _metadata.yml.
-- `field-guide.meta-style` picks the presentation:
--   strip: one line of badges under the title (ai-engineering-notes style)
--   box:   a "Before you start" callout (docs style)

local function str(x)
  if x == nil then return nil end
  return pandoc.utils.stringify(x)
end

local function to_html(h)
  return (h:gsub("%.qmd$", ".html"))
end

local function join(items, sep)
  local out = {}
  for i, item in ipairs(items) do
    if i > 1 then
      for _, s in ipairs(sep) do table.insert(out, s) end
    end
    if type(item) == "table" and item.t == nil and #item > 0 then
      for _, x in ipairs(item) do table.insert(out, x) end
    else
      table.insert(out, item)
    end
  end
  return out
end

local function link_list(list)
  local items = {}
  for _, p in ipairs(list or {}) do
    local text = str(p.text)
    if p.href then
      table.insert(items, pandoc.Link(text, to_html(str(p.href))))
    else
      table.insert(items, pandoc.Str(text))
    end
  end
  return items
end

local function course_links(list)
  local items = {}
  for _, c in ipairs(list or {}) do
    local slug = str(c)
    local label = (slug:upper():gsub("-", " "))
    table.insert(items, pandoc.Link(label, "../../courses/" .. slug .. "/index.html"))
  end
  return items
end

-- The companion-notebook banner, shown under the header of every lesson whose
-- front matter has `notebook:` (a Colab URL). Authors don't write it by hand.
function colab_banner(m)
  local url = str(m.notebook)
  if not url or url == "" then return nil end
  local html = string.format([[
<div class="colab-launch">
  <i class="bi bi-journal-code colab-icon" aria-hidden="true"></i>
  <div class="colab-text">
    <strong>Companion notebook</strong>
    <span>Run every example in this lesson yourself, in Google Colab. Nothing to install.</span>
  </div>
  <a class="colab-btn" href="%s" target="_blank" rel="noopener">Open in Colab <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a>
</div>]], url:gsub("&", "&amp;"):gsub('"', "&quot;"))
  return pandoc.RawBlock("html", html)
end

function Pandoc(doc)
  local m = doc.meta
  local tier = str(m.tier)
  if not tier then return doc end

  local cfg = m["field-guide"] or {}
  local style = str(cfg["meta-style"]) or "strip"

  local stage = tonumber(str(m.stage))
  local stage_title = nil
  if m.stages and stage and m.stages[stage] then
    stage_title = str(m.stages[stage].title)
  end
  local path_title = str(m["path-title"]) or ""

  local prereqs = link_list(m.prerequisites)
  local extends = m.extends and link_list({ m.extends }) or {}
  local courses = course_links(m.courses)
  local comma = { pandoc.Str(","), pandoc.Space() }

  if style == "box" then
    local blocks = {}
    if #extends > 0 then
      table.insert(blocks, pandoc.Para(join({ { pandoc.Strong("Extends:"), pandoc.Space() }, extends }, {})))
    end
    if #prereqs > 0 then
      table.insert(blocks, pandoc.Para(join({ { pandoc.Strong("Prerequisites:"), pandoc.Space() }, join(prereqs, comma) }, {})))
    end
    local used = { pandoc.Span(tier, { class = "badge-tier badge-" .. tier }) }
    if #courses > 0 then
      used = join({ used, { pandoc.Space(), pandoc.Str("Used in"), pandoc.Space() }, join(courses, comma) }, {})
    end
    table.insert(blocks, pandoc.Para(used))
    local box = pandoc.Div(blocks, { class = "callout-note", title = "Before you start" })
    table.insert(doc.blocks, 1, box)
    return doc
  end

  -- strip
  local spans = {}
  local where = { pandoc.Link(path_title, "index.html") }
  if stage_title then
    table.insert(where, pandoc.Str(" · Stage " .. stage .. ": " .. stage_title))
  end
  table.insert(spans, pandoc.Span(where, { class = "meta-where" }))
  table.insert(spans, pandoc.Span(tier, { class = "badge-tier badge-" .. tier }))
  if #extends > 0 then
    table.insert(spans, pandoc.Span(join({ { pandoc.Str("Extends") , pandoc.Space() }, extends }, {}), { class = "meta-item" }))
  end
  if #prereqs > 0 then
    table.insert(spans, pandoc.Span(join({ { pandoc.Str("Prereqs"), pandoc.Space() }, join(prereqs, comma) }, {}), { class = "meta-item" }))
  end
  if #courses > 0 then
    table.insert(spans, pandoc.Span(join({ { pandoc.Str("Used in"), pandoc.Space() }, join(courses, comma) }, {}), { class = "meta-item" }))
  end
  local strip = pandoc.Div({ pandoc.Plain(join(spans, { pandoc.Space() })) }, { class = "page-meta" })
  table.insert(doc.blocks, 1, strip)
  local launch = colab_banner(m)
  if launch then table.insert(doc.blocks, 2, launch) end
  return doc
end
