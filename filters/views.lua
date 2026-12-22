-- views.lua: interactive views built from front matter.
--
--   ::: {.fg-reveal}        landing cards; each child ::: {.fg-panel title="" teaser=""}
--                           is a big box that reveals its content when clicked
--   ::: {.path-stages}      path index: one expandable row per stage (stages come
--   :::                     from the folder's _metadata.yml), lessons read from the
--                           lesson files' front matter
--   ::: {.resource-groups}  resources page: one expandable row per entry in the
--   :::                     page's `groups:` front matter, items shown as cards
--   ::: {.course-weeks}     course page: one expandable row per entry in the page's
--   :::                     `weeks:` front matter; lesson titles/notebooks come from
--                           the lesson files themselves; lecture.notebook and
--                           lab.notebook are repo paths, linked in Colab (a lab
--                           with `homework: true` says Canvas grades it); a week's
--                           `analysis:` names what students write about, with an
--                           optional `reading:` (a .qmd page or a URL), and says
--                           Canvas takes it; a week with a `project:` block shows
--                           the project first, then its objectives, readings and
--                           lecture if it has any
--
-- `field-guide.views` picks the look, "panels" or "timeline": either one string
-- for every view, or a map {landing, paths, courses}.

local function str(x)
  if x == nil then return nil end
  return pandoc.utils.stringify(x)
end

local function esc(s)
  s = s or ""
  s = s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;")
  return s
end

local function to_html(h)
  return (h:gsub("%.qmd$", ".html"))
end

-- Course pages name lecture notebooks and labs by their path in the repo; students
-- open them in Colab straight from GitHub.
local COLAB = "https://colab.research.google.com/github/bradleyboehmke/ds-ai-field-guide/blob/main/"

local function colab(path)
  return COLAB .. path
end

local function read_front_matter(path)
  local f = io.open(path, "r")
  if not f then return nil end
  local txt = f:read("a")
  f:close()
  local yaml = txt:match("^%-%-%-\r?\n(.-)\r?\n%-%-%-")
  if not yaml then return nil end
  return pandoc.read("---\n" .. yaml .. "\n---\n", "markdown").meta
end

local CHEV = '<span class="fg-chev" aria-hidden="true"></span>'

local style = "panels"
local styles = {}
local docdir = "."
local doc_meta = nil
local needs_script = false

-- ---------- landing reveal cards ----------
local function reveal(div)
  local cards = {}
  local i = 0
  for _, child in ipairs(div.content) do
    if child.t == "Div" and child.classes:includes("fg-panel") then
      i = i + 1
      local id = "fg-panel-" .. i
      local head = pandoc.RawBlock("html",
        '<button class="fg-card-head" type="button" aria-expanded="false" aria-controls="' .. id .. '">' ..
        '<span class="fg-card-title">' .. esc(child.attributes.title) .. '</span>' ..
        '<span class="fg-card-teaser">' .. esc(child.attributes.teaser) .. '</span>' .. CHEV .. '</button>')
      local body = pandoc.Div(child.content, { id = id, class = "fg-card-body", hidden = "" })
      table.insert(cards, pandoc.Div({ head, body }, { class = "fg-card" }))
    end
  end
  needs_script = true
  return pandoc.Div(cards, { class = "fg-reveal fg-style-" .. (styles.landing or style) })
end

-- ---------- path stages ----------
local function path_stages()
  local groups = {}
  for _, file in ipairs(pandoc.system.list_directory(docdir)) do
    if file:match("%.qmd$") and file ~= "index.qmd" then
      local m = read_front_matter(pandoc.path.join({ docdir, file }))
      -- Drafts aren't rendered (project.render excludes them), so they'd be dead links.
      if m and m.tier and m.draft ~= true then
        local s = tonumber(str(m.stage))
        groups[s] = groups[s] or {}
        table.insert(groups[s], {
          title = str(m.title), desc = str(m.description) or "",
          tier = str(m.tier), order = tonumber(str(m.order)) or 99,
          href = to_html(file),
        })
      end
    end
  end

  local out = { '<div class="fg-rows fg-stages fg-style-' .. (styles.paths or style) .. '">' }
  for i, st in ipairs(doc_meta.stages or {}) do
    local lessons = groups[i] or {}
    table.sort(lessons, function(a, b) return a.order < b.order end)
    -- A stage can list other paths (such as a "What's next" stage) in place of lessons.
    for _, p in ipairs(st.paths or {}) do
      table.insert(lessons, { title = str(p.title), desc = str(p.description) or "", href = to_html(str(p.href)) })
    end
    local n = #lessons
    local noun = st.paths and "path" or "lesson"
    local count = n == 0 and "Coming soon" or (n .. " " .. noun .. (n == 1 and "" or "s"))
    table.insert(out, '<details class="fg-row' .. (n == 0 and " fg-empty" or "") .. '" id="stage-' .. i .. '">')
    table.insert(out, '<summary><span class="fg-num">' .. i .. '</span><span class="fg-head">' ..
      '<span class="fg-title">' .. esc(str(st.title)) .. '</span>' ..
      '<span class="fg-intent">' .. esc(str(st.intent) or "") .. '</span></span>' ..
      '<span class="fg-count">' .. count .. '</span>' .. CHEV .. '</summary>')
    if n == 0 then table.insert(out, '<p class="fg-soon">Lessons for this stage are on their way.</p>') end
    table.insert(out, '<ol class="fg-items">')
    for _, l in ipairs(lessons) do
      local badge = l.tier == "extension" and ' <span class="badge-tier badge-extension">extension</span>' or ""
      table.insert(out, '<li><a href="' .. l.href .. '">' .. esc(l.title) .. '</a>' .. badge ..
        '<span class="fg-desc">' .. esc(l.desc) .. '</span></li>')
    end
    table.insert(out, '</ol></details>')
  end
  table.insert(out, '</div>')
  return pandoc.RawBlock("html", table.concat(out, "\n"))
end

-- ---------- course weeks ----------
-- Render a metadata value's inline markdown (such as `code`) as HTML.
local function inline_html(x)
  if type(x) == "string" then return esc(x) end
  return (pandoc.write(pandoc.Pandoc({ pandoc.Plain(x) }), "html"):gsub("\n$", ""))
end

local function link(href, text, cls)
  return '<a href="' .. esc(href) .. '"' .. (cls and (' class="' .. cls .. '"') or "") .. '>' .. esc(text) .. '</a>'
end

-- A link's text for a page in the site: its front matter title. A URL, or a page whose
-- title can't be read, gets the fallback.
local function page_title(href, fallback)
  if not href:match("%.qmd$") then return fallback end
  local m = read_front_matter(pandoc.path.normalize(pandoc.path.join({ docdir, href }))) or {}
  return str(m.title) or fallback
end

-- A week's analysis (#218): its title, the reading it uses if any, and where it's
-- graded. Grades, points and prompts stay in Canvas, so nothing more shows here.
local function analysis_section(num, analysis, reading)
  local out = { '<section id="week-' .. esc(num) .. '-analysis"><p class="fg-label">Analysis</p><ul class="fg-links">' }
  table.insert(out, '<li><span class="fg-item-title">' .. esc(str(analysis.title)) .. '</span></li>')
  if reading then
    table.insert(out, '<li>' .. link(to_html(reading), page_title(reading, "Reading")) .. '</li>')
  end
  table.insert(out, '<li class="fg-note">Analyses are submitted and graded in Canvas.</li>')
  table.insert(out, '</ul></section>')
  return table.concat(out, "\n")
end

local function checkpoint_section(checkpoint, href)
  return '<section><p class="fg-label">Project checkpoint</p><ul class="fg-links">\n' ..
    '<li>' .. link(href, str(checkpoint.title)) .. ' <span class="fg-sub">optional</span> <span class="fg-sub">Colab</span></li>\n' ..
    '</ul></section>'
end

local function course_weeks()
  local out = { '<div class="fg-rows fg-weeks fg-style-' .. (styles.courses or style) .. '">' }
  for _, w in ipairs(doc_meta.weeks or {}) do
    local num = str(w.week)
    local lecture = w.lecture or {}
    local lab = w.lab
    local checkpoint = w.checkpoint
    local analysis = w.analysis
    local reading = analysis and analysis.reading and str(analysis.reading)
    local slides = lecture.slides and to_html(str(lecture.slides))
    local notebook = lecture.notebook and colab(str(lecture.notebook))
    local lab_href = lab and colab(str(lab.notebook))
    -- A checkpoint names its notebook by repo path, like a lab, and opens in Colab.
    local checkpoint_href = checkpoint and (checkpoint.notebook and colab(str(checkpoint.notebook)) or str(checkpoint.href))
    -- A project brief can be a page in the site (a .qmd path), like a cheat sheet.
    local project_href = w.project and w.project.href and to_html(str(w.project.href))
    local quick = {}
    if slides then table.insert(quick, link(slides, "Slides")) end
    if notebook then table.insert(quick, link(notebook, "Notebook")) end
    if lab then table.insert(quick, link(lab_href, "Lab")) end
    if checkpoint then table.insert(quick, link(checkpoint_href, "Checkpoint")) end
    -- The analysis quick link opens its section, reading or not: the title and the Canvas
    -- line say what to write and where, and the reading is one click on from there.
    if analysis then table.insert(quick, link("#week-" .. num .. "-analysis", "Analysis")) end
    if project_href then table.insert(quick, link(project_href, "Project brief")) end

    local empty = not (w.project or w.lessons or w.lecture or lab or checkpoint or analysis)
    local cls = (w.project and " fg-project" or "") .. (empty and " fg-empty" or "")
    table.insert(out, '<details class="fg-row' .. cls .. '" id="week-' .. esc(num) .. '">')
    table.insert(out, '<summary><span class="fg-num fg-week">Week ' .. esc(num) .. '</span><span class="fg-head">' ..
      '<span class="fg-title">' .. esc(str(w.title)) .. '</span>' ..
      '<span class="fg-intent">' .. esc(str(w.intent) or "") .. '</span></span>' ..
      '<span class="fg-quick">' .. (empty and '<span class="fg-count">Coming soon</span>' or table.concat(quick, "")) .. '</span>' .. CHEV .. '</summary>')
    table.insert(out, '<div class="fg-week-body">')

    -- A project week shows the project first. One with readings, objectives or a lecture
    -- (the final project week) then goes on like a normal week; one with none of them
    -- (the midterm week) stops there.
    if w.project then
      table.insert(out, '<p>' .. esc(str(w.project.text)) .. '</p>')
      if project_href then
        table.insert(out, '<p>' .. link(project_href, "Open the project brief", "fg-button") .. '</p>')
      end
    end

    if empty then
      table.insert(out, '<p class="fg-soon">Materials for this week are on their way.</p>')
    elseif w.project and not (w.lessons or w.objectives or w.lecture) then
      if analysis then table.insert(out, analysis_section(num, analysis, reading)) end
      if checkpoint then table.insert(out, checkpoint_section(checkpoint, checkpoint_href)) end
    else
      if w.objectives then
        table.insert(out, '<p class="fg-label">By the end of the week you will be able to</p><ul class="fg-objectives">')
        for _, o in ipairs(w.objectives) do table.insert(out, '<li>' .. inline_html(o) .. '</li>') end
        table.insert(out, '</ul>')
      end
      table.insert(out, '<div class="fg-cols">')
      -- Read (only once the week has lessons)
      if w.lessons then
        table.insert(out, '<section><p class="fg-label">Read</p><ul class="fg-links">')
        for _, href in ipairs(w.lessons) do
          local h = str(href)
          local m = read_front_matter(pandoc.path.normalize(pandoc.path.join({ docdir, h }))) or {}
          local nb = m.notebook and (' ' .. link(str(m.notebook), "Colab", "fg-sub")) or ""
          local opt = str(m.tier) == "extension" and ' <span class="fg-sub">optional</span>' or ""
          table.insert(out, '<li>' .. link(to_html(h), str(m.title) or h) .. opt .. nb .. '</li>')
        end
        table.insert(out, '</ul></section>')
      end
      -- Tuesday lecture (only once the week has slides or a notebook)
      if slides or notebook then
        table.insert(out, '<section><p class="fg-label">Tuesday lecture</p><ul class="fg-links">')
        if slides then table.insert(out, '<li>' .. link(slides, "Slides") .. '</li>') end
        if notebook then table.insert(out, '<li>' .. link(notebook, "Lecture notebook") .. ' <span class="fg-sub">Colab</span></li>') end
        table.insert(out, '</ul></section>')
      end
      -- Lab and the week's cheat sheet; labelled "Reference" until the week has a lab
      if lab or w.cheatsheet then
        table.insert(out, '<section><p class="fg-label">' .. (lab and "Lab" or "Reference") .. '</p><ul class="fg-links">')
        if lab then table.insert(out, '<li>' .. link(lab_href, str(lab.title)) .. ' <span class="fg-sub">Colab</span></li>') end
        -- A lab with homework questions (ADR 0005) says where they're graded.
        if lab and lab.homework then
          table.insert(out, '<li class="fg-note">Homework questions are graded in Canvas.</li>')
        end
        if w.cheatsheet then table.insert(out, '<li>' .. link(to_html(str(w.cheatsheet.href)), str(w.cheatsheet.title)) .. '</li>') end
        table.insert(out, '</ul></section>')
      end
      -- Analysis (submitted and graded in Canvas), after the lab
      if analysis then table.insert(out, analysis_section(num, analysis, reading)) end
      -- Project checkpoint (optional and ungraded, separate from the lab)
      if checkpoint then table.insert(out, checkpoint_section(checkpoint, checkpoint_href)) end
      table.insert(out, '</div>')
    end
    table.insert(out, '</div></details>')
  end
  table.insert(out, '</div>')
  return pandoc.RawBlock("html", table.concat(out, "\n"))
end

-- ---------- resource groups ----------
local function resource_groups()
  local out = { '<div class="fg-rows fg-resources">' }
  for _, g in ipairs(doc_meta.groups or {}) do
    local items = g.items or {}
    local unit = str(g.unit) or "items"
    table.insert(out, '<details class="fg-row">')
    table.insert(out, '<summary><span class="fg-head">' ..
      '<span class="fg-title">' .. esc(str(g.title)) .. '</span>' ..
      '<span class="fg-intent">' .. esc(str(g.intent)) .. '</span></span>' ..
      '<span class="fg-count">' .. #items .. ' ' .. esc(unit) .. '</span>' .. CHEV .. '</summary>')
    table.insert(out, '<ul class="fg-cards">')
    for _, it in ipairs(items) do
      local tag = it.tag and ('<span class="fg-tag">' .. esc(str(it.tag)) .. '</span>') or ""
      -- An item has one href, or a list of links (such as View and Download) shown under its description.
      -- Items with neither aren't published yet: show the name, not a dead link.
      local name
      if it.href then
        name = link(to_html(str(it.href)), str(it.title))
      elseif it.links then
        name = '<span class="fg-item-title">' .. esc(str(it.title)) .. '</span>'
      else
        name = '<span class="fg-soon-item">' .. esc(str(it.title)) .. '</span>'
      end
      local actions = ""
      if it.links then
        local parts = {}
        for _, l in ipairs(it.links) do
          local href = to_html(str(l.href))
          local dl = l.download and (' download="' .. esc(href:match("[^/]+$")) .. '"') or ""
          table.insert(parts, '<a href="' .. esc(href) .. '"' .. dl .. '>' .. esc(str(l.text)) .. '</a>')
        end
        actions = '<span class="fg-links">' .. table.concat(parts, "") .. '</span>'
      end
      table.insert(out, '<li>' .. name .. tag ..
        '<span class="fg-desc">' .. esc(str(it.desc)) .. '</span>' .. actions .. '</li>')
    end
    table.insert(out, '</ul></details>')
  end
  table.insert(out, '</div>')
  return pandoc.RawBlock("html", table.concat(out, "\n"))
end

local SCRIPT = [[
<script>
{
  document.querySelectorAll('.fg-reveal').forEach(function (r) {
    var cards = Array.prototype.slice.call(r.querySelectorAll('.fg-card'));
    cards.forEach(function (c) {
      c.querySelector('.fg-card-head').addEventListener('click', function () {
        var open = !c.classList.contains('is-open');
        cards.forEach(function (o) {
          o.classList.remove('is-open');
          o.querySelector('.fg-card-head').setAttribute('aria-expanded', 'false');
          o.querySelector('.fg-card-body').hidden = true;
        });
        if (open) {
          c.classList.add('is-open');
          c.querySelector('.fg-card-head').setAttribute('aria-expanded', 'true');
          c.querySelector('.fg-card-body').hidden = false;
        }
        r.classList.toggle('has-open', open);
      });
    });
  });
}
</script>
]]

function Pandoc(doc)
  doc_meta = doc.meta
  local cfg = doc.meta["field-guide"] or {}
  local v = cfg.views
  if type(v) == "table" and v.t == nil and (v.landing or v.paths or v.courses) then
    styles = { landing = str(v.landing), paths = str(v.paths), courses = str(v.courses) }
  else
    style = str(v) or "panels"
  end
  if quarto and quarto.doc and quarto.doc.input_file then
    docdir = pandoc.path.directory(quarto.doc.input_file)
  end

  doc.blocks = doc.blocks:walk({
    Div = function(el)
      if el.classes:includes("fg-reveal") then return reveal(el) end
      if el.classes:includes("path-stages") then return path_stages() end
      if el.classes:includes("course-weeks") then return course_weeks() end
      if el.classes:includes("resource-groups") then return resource_groups() end
    end,
  })
  if needs_script then doc.blocks:insert(pandoc.RawBlock("html", SCRIPT)) end
  return doc
end
