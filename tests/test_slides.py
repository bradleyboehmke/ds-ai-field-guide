"""Check every rendered deck picks up the shared slide setup in slides/.

Render the site first (make site), then run: make test-slides
"""

import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

import pytest
import json

from bana_7075_weeks import ML_SYSTEMS_DECK_SECTIONS
from path_stages import (COURSE_DECK_SECTIONS, COURSE_DECKS, COURSE_INTROS, PATHS,
                         PROJECT_DECK_SECTIONS, stage_decks)

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
SHARED_METADATA = ROOT / "paths/wrangling/slides/_metadata.yml"
# Every deck source: <paths|courses>/<name>/slides/<deck>.qmd. Files starting with "_"
# hold slides that decks include (such as _getting-started-environment.qmd); Quarto doesn't render them.
DECK_SOURCES = sorted(p for top in ("paths", "courses")
                      for p in (ROOT / top).glob("*/slides/*.qmd") if not p.name.startswith("_"))
DECK_IDS = [str(p.relative_to(ROOT).with_suffix("")) for p in DECK_SOURCES]


def test_decks_found():
    # Every stage deck on the template, the six wrangling decks (#19) among them.
    assert {f"paths/{p}/slides/{PATHS[p].stages[n]}" for p, n in stage_decks()} <= set(DECK_IDS)
    # And each project deck (ADR 0004), kept with its project.
    assert {f"courses/{p}/slides/{p}" for p in PROJECT_DECK_SECTIONS} <= set(DECK_IDS)
    # And each course deck, kept with its course.
    assert {f"courses/{c}/slides/{s}" for (c, _), s in COURSE_DECKS.items()} <= set(DECK_IDS)


@dataclass(frozen=True)
class Deck:
    source: Path    # the deck's .qmd
    rendered: Path  # its .html in _site
    html: str       # the rendered page


@pytest.fixture(scope="module", params=DECK_SOURCES, ids=DECK_IDS)
def deck(request):
    source = request.param
    rendered = SITE / source.relative_to(ROOT).with_suffix(".html")
    if not rendered.exists():
        pytest.fail(f"{rendered.relative_to(ROOT)} not found: render the site first (make site)")
    return Deck(source, rendered, rendered.read_text(encoding="utf-8"))


def source_text(path):
    """A deck's source with its {{< include >}} files pulled in, as Quarto sees it."""
    text = path.read_text(encoding="utf-8")
    return re.sub(r"\{\{<\s*include\s+(\S+)\s*>\}\}",
                  lambda m: source_text((path.parent / m.group(1)).resolve()), text)


def script_srcs(html):
    return re.findall(r'<script[^>]*\ssrc="([^"]+)"', html)


def stylesheet_hrefs(html):
    """hrefs of <link rel="stylesheet"> tags, whichever order the attributes come in."""
    links = re.findall(r"<link\b[^>]*>", html)
    return [
        re.search(r'\shref="([^"]+)"', link).group(1)
        for link in links
        if re.search(r'\srel="stylesheet"', link) and re.search(r'\shref="', link)
    ]


def resolve(rendered, ref):
    """The file in _site that a relative src or href from the deck points at."""
    return (rendered.parent / urlparse(ref).path).resolve()


def test_deck_is_a_revealjs_page(deck):
    assert 'class="reveal"' in deck.html
    assert any(src.endswith("reveal.js") for src in script_srcs(deck.html))


def test_deck_shares_one_revealjs_copy(deck):
    reveal = [src for src in script_srcs(deck.html) if src.endswith("reveal.js")]
    assert len(reveal) == 1
    target = resolve(deck.rendered, reveal[0])
    assert target.exists(), f"{reveal[0]} does not resolve to a file in _site"
    assert (SITE / "site_libs") in target.parents, f"reveal.js is not the shared copy: {target}"
    assert "data:application/javascript" not in deck.html  # self-contained decks inline their scripts


def test_every_script_resolves(deck):
    missing = [src for src in script_srcs(deck.html)
               if not urlparse(src).scheme and not resolve(deck.rendered, src).exists()]
    assert missing == []


def test_appearance_plugin_loads(deck):
    appearance_js = [src for src in script_srcs(deck.html) if src.endswith("appearance/appearance.js")]
    assert len(appearance_js) == 1 and resolve(deck.rendered, appearance_js[0]).exists()
    assert any(resolve(deck.rendered, h).name == "appearance.css" and resolve(deck.rendered, h).exists()
               for h in stylesheet_hrefs(deck.html))
    # Quarto registers the plugin by its name in Reveal.initialize's plugin list.
    assert re.search(r"plugins:\s*\[[^\]]*\bAppearance\b", deck.html)


def test_highlight_text_filter_runs(deck):
    if "bg-colour" not in source_text(deck.source):
        pytest.skip("deck highlights no text")
    # The filter turns [text]{bg-colour="..."} into a styled span.
    assert re.search(r'<span[^>]*\sstyle="[^"]*background-color: #', deck.html)


def test_timer_loads_once_from_the_extension(deck):
    if ".timer" not in source_text(deck.source):
        pytest.skip("deck has no timer")
    timer = [src for src in script_srcs(deck.html) if src.endswith("timer.js")]
    assert len(timer) == 1, f"expected one timer.js script, found {timer}"
    assert resolve(deck.rendered, timer[0]).exists()
    assert "initializeTimer(" in deck.html


def test_deck_links_shared_styles(deck):
    targets = [resolve(deck.rendered, href) for href in stylesheet_hrefs(deck.html)]
    assert (SITE / "slides/styles.css").resolve() in targets
    assert (SITE / "slides/styles.css").exists()


@pytest.mark.parametrize("source", DECK_SOURCES, ids=DECK_IDS)
def test_deck_source_drops_the_old_course_setup(source):
    # Timers are .timer divs, title slides are plain, and nothing points at the old course repos.
    # Included slides count: a wrapper or stand-alone deck is mostly an include.
    text = source_text(source)
    found = [s for s in ("timer.js", "initializeTimer", "uc-bana-") if s in text]
    assert found == []
    # A title slide may set a background colour, but the old per-week photos stay behind.
    assert not re.search(r"title-slide-attributes:(\n[ \t]+.*)*data-background-image", text)


@pytest.mark.parametrize("source", DECK_SOURCES, ids=DECK_IDS)
def test_deck_images_exist(source):
    refs = re.findall(r'\.\./\.\./\.\./slides/images/[^)"\s]+', source_text(source))
    missing = [r for r in refs if not (source.parent / r).exists()]
    assert missing == []


# A link with no scheme and no leading "#" or "/" is relative to the page.
RELATIVE_LINK = re.compile(r'\]\((?![a-z][a-z0-9+.-]*:|#|/)([^)\s]+)\)|(?:src|href)="(?![a-z][a-z0-9+.-]*:|#|/)([^"]+)"')


def relative_links(text):
    return [a or b for a, b in RELATIVE_LINK.findall(text)]


def test_relative_links_skips_urls_and_anchors():
    text = '[a](x.qmd) [b](https://e.com) [c](#top) <img src="y.png"> <a href="mailto:m@e.com">'
    assert relative_links(text) == ["x.qmd", "y.png"]


@pytest.mark.parametrize("source", DECK_SOURCES, ids=DECK_IDS)
def test_deck_links_resolve(source):
    # Every relative link in a deck, its included files' links too, resolves from the
    # deck's own folder: that's where Quarto resolves included text from.
    missing = [ref for ref in relative_links(source_text(source))
               if not (source.parent / urlparse(ref).path).exists()]
    assert missing == []


INCLUDED_SOURCES = sorted(p for top in ("paths", "courses")
                          for p in (ROOT / top).glob("*/slides/_*.qmd"))


@pytest.mark.parametrize("source", INCLUDED_SOURCES, ids=[p.name for p in INCLUDED_SOURCES])
def test_included_slides_link_through_the_repo_root(source):
    # Included slides resolve their links from whichever deck includes them, on the path
    # or in a course, so a relative link must climb to the repo root first.
    local = relative_links(source.read_text(encoding="utf-8"))
    wrong = [ref for ref in local if not ref.startswith("../../../")]
    assert wrong == []
    missing = [ref for ref in local if not (source.parent / urlparse(ref).path).exists()]
    assert missing == []


def test_stylesheet_hrefs_reads_rel_before_or_after_href():
    page = ('<link rel="stylesheet" href="a.css">'
            '<link href="b.css" rel="stylesheet">'
            '<link href="c.png" rel="icon">')
    assert stylesheet_hrefs(page) == ["a.css", "b.css"]


def deck_metadata_files():
    return sorted(p for top in ("paths", "courses")
                  for p in (ROOT / top).glob("**/slides/_metadata.yml"))


def test_every_slides_folder_shares_one_metadata_file():
    files = deck_metadata_files()
    assert SHARED_METADATA in files
    expected = SHARED_METADATA.read_bytes()
    differ = [str(p.relative_to(ROOT)) for p in files if p.read_bytes() != expected]
    assert differ == [], f"copy {SHARED_METADATA.relative_to(ROOT)} over these: {differ}"


def test_every_slides_folder_can_reach_the_shared_styles():
    # _metadata.yml points css at ../../../slides/styles.css, so each copy must sit
    # three folders below the repo root: <paths|courses>/<name>/slides/.
    assert "../../../slides/styles.css" in SHARED_METADATA.read_text(encoding="utf-8")
    wrong = [str(p.relative_to(ROOT)) for p in deck_metadata_files()
             if not (p.parent / "../../../slides/styles.css").resolve().exists()]
    assert wrong == []



# ---------------------------------------------------------------------------
# The shared-deck template (#70). These check what the room sees in a rebuilt
# deck: SLIDE_STYLE_GUIDE.md describes the template they hold decks to.
# ---------------------------------------------------------------------------

ML_SYSTEMS = "paths/ml-systems"


def widget_names(path):
    """The lesson widgets a path ships, by name (paths/<path>/widgets/<name>.js)."""
    return sorted(p.stem for p in (ROOT / f"paths/{path}/widgets").glob("*.js"))


@dataclass(frozen=True)
class TemplateDeck:
    """A deck held to the shared-deck template: a rebuilt stage deck, or a project deck."""
    rendered: Path        # its .html in _site
    notebook: Path        # its lecture notebook
    sections: list[str]   # its section dividers' headings, in order
    widgets: str          # "required", "none" (no_widgets), or "optional" (a project deck)
    widget_path: str      # the path whose lesson widgets it embeds (paths/<path>/widgets/)


def template_decks():
    decks = {f"{p}-stage-{n}": TemplateDeck(SITE / f"paths/{p}/slides/{PATHS[p].stages[n]}.html",
                                            ROOT / f"paths/{p}/lectures/{PATHS[p].stages[n]}.ipynb",
                                            PATHS[p].deck_sections.get(n) or core_lessons(p, n),
                                            "none" if n in PATHS[p].no_widgets else "required", p)
             for p, n in stage_decks()}
    # A project deck (ADR 0004) lives with its project, its lecture notebook beside it. It
    # needs no lesson widget, but any it embeds must load as on a stage deck.
    for project in sorted(PROJECT_DECK_SECTIONS):
        decks[project] = TemplateDeck(SITE / f"courses/{project}/slides/{project}.html",
                                      ROOT / f"courses/{project}/lectures/{project}.ipynb",
                                      PROJECT_DECK_SECTIONS[project], "optional", "wrangling")
    # An ml-systems deck (#218) is course-neutral and lives on its path, its lecture notebook
    # beside it. Its sections are declared, since it may draw lessons from several stages.
    for slug in sorted(ML_SYSTEMS_DECK_SECTIONS):
        decks[f"ml-systems-{slug}"] = TemplateDeck(SITE / f"{ML_SYSTEMS}/slides/{slug}.html",
                                                   ROOT / f"{ML_SYSTEMS}/lectures/{slug}.ipynb",
                                                   ML_SYSTEMS_DECK_SECTIONS[slug], "optional",
                                                   "ml-systems")
    return decks


ML_SYSTEMS_DECKS = sorted((ROOT / ML_SYSTEMS).glob("slides/[!_]*.qmd"))
ML_SYSTEMS_IDS = [f"ml-systems-{slug}" for slug in sorted(ML_SYSTEMS_DECK_SECTIONS)]


def test_every_ml_systems_deck_is_held_to_the_template():
    # A deck on the ml-systems path that isn't in the table would escape the template tests.
    assert {p.stem for p in ML_SYSTEMS_DECKS} == set(ML_SYSTEMS_DECK_SECTIONS)


@pytest.fixture(scope="module", params=[f"{p}-stage-{n}" for p, n in stage_decks()]
                + sorted(PROJECT_DECK_SECTIONS)
                + ML_SYSTEMS_IDS)
def shared_deck(request):
    deck = template_decks()[request.param]
    if not deck.rendered.exists():
        pytest.fail(f"{deck.rendered.relative_to(ROOT)} not found: render the site first (make site)")
    return deck, deck.rendered, deck.rendered.read_text(encoding="utf-8")


def slides(html):
    """Each slide as (opening <section> tag, its HTML up to the next slide).

    Quarto wraps each level-1 section's slides in a bare <section> (a vertical stack),
    which isn't a slide itself, so only sections with an id count.
    """
    starts = [m.start() for m in re.finditer(r"<section\b[^>]*\sid=", html)]
    return [(re.match(r"<section\b[^>]*>", html[a:]).group(0), html[a:b])
            for a, b in zip(starts, starts[1:] + [html.find('<div class="footer')])]


def classes(tag):
    m = re.search(r'\sclass="([^"]*)"', tag)
    return m.group(1).split() if m else []


def slide_id(tag):
    return re.search(r'\sid="([^"]*)"', tag).group(1)


def text_of(fragment):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", fragment)).strip()


def front_matter(path):
    text = path.read_text(encoding="utf-8")
    block = text.split("---", 2)[1]
    return {k: v.strip().strip('"') for k, v in re.findall(r"^(\w+):[ \t]*(.*)$", block, re.M)}


def core_lessons(path_id, stage):
    """Titles of a stage's core lessons, in their order on the path."""
    lessons = []
    for path in (ROOT / "paths" / path_id).glob("*.qmd"):
        meta = front_matter(path)
        if meta.get("stage") == str(stage) and meta.get("tier") == "core":
            lessons.append((int(meta["order"]), meta["title"]))
    return [title for _, title in sorted(lessons)]


def test_slides_splits_a_deck_into_slides():
    page = ('<section id="a" class="slide level2"><h2>A</h2><aside class="notes">n</aside></section>'
            '<section><section id="b" class="slide level1 lesson-divider"><h1>B</h1></section>'
            '</section><div class="footer">f</div>')
    found = slides(page)
    assert [slide_id(tag) for tag, _ in found] == ["a", "b"]
    assert "lesson-divider" in classes(found[1][0])
    assert "notes" in found[0][1] and "footer" not in found[1][1]


# A course week or weekday. A term has at most 16 weeks, so a higher number is the data's
# calendar, like stage 6's week 48 to 54 (#136), not a course's.
COURSE_TIME = re.compile(r"\b(?:weeks?\s+(?:[1-9]|1[0-6])\b|(?:last|next) week"
                         r"|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b", re.I)


def test_course_time_ignores_the_data_calendar():
    text = "In week 3, last week, on Mondays: weeks 12 to week 16. Week 48 to 54, week 160."
    assert COURSE_TIME.findall(text) == ["week 3", "last week", "Mondays", "weeks 12", "week 16"]


def test_shared_deck_names_no_week_or_weekday(shared_deck):
    # A shared deck serves every course that teaches its stage, in whatever week or on
    # whatever day that course meets (ADR 0003). Speaker notes count too.
    _, _, html = shared_deck
    body = text_of(html[html.find('<div class="reveal">'):])
    assert COURSE_TIME.findall(body) == []


def divider_headings(html):
    """The section dividers' headings, in order, without their "Lesson 1 of 3" labels."""
    dividers = []
    for tag, body in slides(html):
        if "lesson-divider" in classes(tag):
            heading = re.search(r"<h1\b[^>]*>(.*?)</h1>", body, re.S).group(1)
            heading = re.sub(r'<span class="lesson-label">.*?</span>', "", heading, flags=re.S)
            dividers.append(text_of(heading))
    return dividers


def test_lesson_dividers_follow_the_stage_lessons(shared_deck):
    deck, _, html = shared_deck
    assert divider_headings(html) == deck.sections


def slides_without_notes(html):
    """Ids of the slides with no speaker notes. The title slide is built from the front
    matter, so it's skipped: the first slide after it carries the timing plan instead."""
    return [slide_id(tag) for tag, body in slides(html)
            if slide_id(tag) != "title-slide" and '<aside class="notes">' not in body]


def test_every_slide_has_speaker_notes(shared_deck):
    _, _, html = shared_deck
    assert slides_without_notes(html) == []


def lecture_notebook_try_its(notebook):
    cells = json.loads(notebook.read_text(encoding="utf-8"))["cells"]
    found = set()
    for cell in cells:
        m = re.match(r"## Try It (\d+):", "".join(cell["source"]))
        if cell["cell_type"] == "markdown" and m:
            found.add(int(m.group(1)))
    return found


def test_every_try_it_has_a_timer_and_a_notebook_cell(shared_deck):
    deck, _, html = shared_deck
    try_its = [(slide_id(tag), body) for tag, body in slides(html) if "try-it" in classes(tag)]
    assert try_its, "the deck has no Try It slides"
    numbers = []
    for sid, body in try_its:
        # The instructor starts each Try It's timer with its Start button.
        assert re.search(r'initializeTimer\("[^"]+", \d+, "interaction"\)', body), \
            f"{sid} has no timer that waits for Start"
        badge = re.findall(r"Lecture notebook · Try It (\d+)", text_of(body))
        assert len(badge) == 1, f"{sid} doesn't name its lecture notebook cell"
        numbers.append(int(badge[0]))
    assert numbers == list(range(1, len(numbers) + 1)), "Try Its aren't numbered 1, 2, 3, ..."
    assert set(numbers) <= lecture_notebook_try_its(deck.notebook)


# A Try It's kind is a class on its slide, beside .try-it; with neither, it's typed (#218).
# Its tag says the kind, so the room knows the task before the timer starts.
# KINDS maps each kind's class to the words its tag starts with; a typed tag starts "Try It".
KINDS = {"ask-ai": "Ask AI · ", "run-it": "Run It · "}


def try_it_kind(tag):
    """The kind of the Try It slide whose opening <section> tag this is."""
    found = [k for k in KINDS if k in classes(tag)]
    assert len(found) <= 1, f"{slide_id(tag)} has more than one Try It kind: {found}"
    return found[0] if found else "typed"


def try_it_tag(body):
    """The tag on a slide's title, as (its classes, its text)."""
    m = re.search(r'<h2\b[^>]*>\s*<span class="([^"]*\btag\b[^"]*)">(.*?)</span>', body, re.S)
    return (m.group(1).split(), text_of(m.group(2))) if m else ([], "")


def try_it_kind_problems(html):
    """Each Try It whose tag doesn't say the kind its slide's class gives, by slide."""
    problems = []
    for tag, body in slides(html):
        if "try-it" not in classes(tag):
            continue
        kind = try_it_kind(tag)
        tag_classes, text = try_it_tag(body)
        if not re.fullmatch(re.escape(KINDS.get(kind, "")) + r"Try It( \d+)?", text):
            problems.append(f"{slide_id(tag)}: a {kind} Try It's tag reads {text!r}")
        for other in KINDS:
            if (other in tag_classes) != (other == kind):
                problems.append(f"{slide_id(tag)}: a {kind} Try It's tag has the wrong colour")
    return problems


def test_try_it_kind_reads_the_slide_class():
    page = ('<section id="a" class="slide level2 try-it"><h2><span class="tag">Try It 1</span> A</h2></section>'
            '<section id="b" class="slide level2 try-it ask-ai"><h2><span class="tag ask-ai">Ask AI · Try It 2</span> B</h2></section>'
            '<section id="c" class="slide level2 try-it run-it"><h2><span class="tag run-it">Run It · Try It 3</span> C</h2></section>'
            '<div class="footer">f</div>')
    assert [try_it_kind(tag) for tag, _ in slides(page)] == ["typed", "ask-ai", "run-it"]
    assert try_it_kind_problems(page) == []


def test_try_it_kind_problems_name_the_slide():
    # An Ask AI tag on a slide with no kind (the old markup), and a Run It slide whose tag
    # says nothing, are both caught, by slide.
    page = ('<section id="old" class="slide level2 try-it"><h2><span class="tag ask-ai">Ask AI · Try It 2</span> B</h2></section>'
            '<section id="bare" class="slide level2 try-it run-it"><h2><span class="tag">Try It 3</span> C</h2></section>'
            '<div class="footer">f</div>')
    problems = try_it_kind_problems(page)
    assert any(p.startswith("old:") for p in problems)
    assert any(p.startswith("bare:") for p in problems)


def test_every_try_it_shows_its_kind(shared_deck):
    _, _, html = shared_deck
    assert try_it_kind_problems(html) == []


@pytest.mark.parametrize("slug", sorted(ML_SYSTEMS_DECK_SECTIONS), ids=ML_SYSTEMS_IDS)
def test_ml_systems_try_its_ask_for_no_code(slug):
    # Students who don't code take the ml-systems decks (BANA 7075), so every Try It is a
    # Run It or an Ask AI Try It, never a typed one.
    html = rendered_html(SITE / f"{ML_SYSTEMS}/slides/{slug}.html")
    typed = [slide_id(tag) for tag, _ in slides(html)
             if "try-it" in classes(tag) and try_it_kind(tag) == "typed"]
    assert typed == [], f"typed Try Its on an ml-systems deck: {typed}"


@pytest.mark.parametrize("source", ML_SYSTEMS_DECKS, ids=[p.stem for p in ML_SYSTEMS_DECKS])
def test_ml_systems_deck_names_no_course(source):
    # The path stands on its own (ADR 0003): a course's labs, analyses and grading stay on
    # its course page and in Canvas.
    text = source_text(source)
    found = re.findall(r"\b(?:BANA \d{4}|Canvas)\b", text)
    assert found == []


def test_every_try_it_is_followed_by_its_solution(shared_deck):
    _, _, html = shared_deck
    deck = slides(html)
    for i, (tag, _) in enumerate(deck):
        if "try-it" in classes(tag):
            assert i + 1 < len(deck) and "solution" in classes(deck[i + 1][0]), \
                f"{slide_id(tag)} isn't followed by a solution slide"


@pytest.mark.parametrize("path,stage", stage_decks(), ids=[f"{p}-stage-{n}" for p, n in stage_decks()])
def test_every_stage_deck_has_an_ask_ai_try_it(path, stage):
    # Students practice asking an AI, and checking it, in class: every stage deck on the
    # template has at least one Ask AI Try It (#136).
    html = rendered_html(SITE / f"paths/{path}/slides/{PATHS[path].stages[stage]}.html")
    # The slide's class gives its kind; test_every_try_it_shows_its_kind checks its tag agrees.
    assert any("try-it" in classes(tag) and try_it_kind(tag) == "ask-ai" for tag, _ in slides(html)), \
        "the deck has no Ask AI Try It: give one {.try-it .ask-ai} and an [Ask AI · Try It N]{.tag .ask-ai} tag"


def test_embedded_widgets_load(shared_deck):
    deck, rendered, html = shared_deck
    used = [w for w in widget_names(deck.widget_path) if re.search(rf'<div class="{w}"', html)]
    if deck.widgets == "none":
        assert used == [], "the deck embeds a widget: take its stage out of no_widgets"
        return
    if deck.widgets == "required":
        assert used, "the deck embeds no lesson widget"
    scripts = {resolve(rendered, src) for src in script_srcs(html)}
    styles = {resolve(rendered, href) for href in stylesheet_hrefs(html)}
    for widget in used:
        js = (SITE / f"paths/{deck.widget_path}/widgets/{widget}.js").resolve()
        css = (SITE / f"paths/{deck.widget_path}/widgets/{widget}.css").resolve()
        assert js in scripts and js.exists(), f"{widget}.js doesn't load"
        assert css in styles and css.exists(), f"{widget}.css doesn't load"
    if 'run-to-reveal' in html:
        reveal = (SITE / "slides/slide-widgets.js").resolve()
        assert reveal in scripts and reveal.exists(), "slide-widgets.js (Run to reveal) doesn't load"


# Fit limits, measured in Chrome on the stage 6 deck: a content title over about 34
# characters wraps to a second line, and a code card shows about 32 characters a line.
TITLE_CHARS = 34
CARD_CODE_CHARS = 32
SOLUTION_CODE_CHARS = 40


def long_titles(html):
    """Slide titles too long for one line."""
    titles = [re.search(r"<h2\b[^>]*>(.*?)</h2>", body, re.S) for _, body in slides(html)]
    return [text_of(m.group(1)) for m in titles if m and len(text_of(m.group(1))) > TITLE_CHARS]


def test_slide_titles_fit_on_one_line(shared_deck):
    _, _, html = shared_deck
    assert long_titles(html) == []


def long_card_lines(html):
    """Lines of Python in a code card too long to fit it."""
    long = []
    for card in re.findall(r'<div class="code-card[^"]*">(.*?)</div>\s*</div>', html, re.S):
        for code in re.findall(r'<code class="sourceCode python">(.*?)</code>', card, re.S):
            for line in re.sub(r"<[^>]+>", "", code).split("\n"):
                line = line.replace("&#39;", "'").replace("&gt;", ">").replace("&lt;", "<").replace("&amp;", "&")
                if len(line) > CARD_CODE_CHARS:
                    long.append(line)
    return long


def test_code_card_lines_fit_the_card(shared_deck):
    _, _, html = shared_deck
    assert long_card_lines(html) == []


def test_solution_code_lines_fit(shared_deck):
    _, _, html = shared_deck
    long = []
    for block in re.findall(r'<div class="solution-code">(.*?)</div>\s*</div>', html, re.S):
        for code in re.findall(r'<code class="sourceCode python">(.*?)</code>', block, re.S):
            for line in re.sub(r"<[^>]+>", "", code).split("\n"):
                line = line.replace("&#39;", "'").replace("&gt;", ">").replace("&lt;", "<").replace("&amp;", "&")
                if len(line) > SOLUTION_CODE_CHARS:
                    long.append(line)
    assert long == []


# ---------------------------------------------------------------------------
# Course intros (ADR 0003). A course's week 1 deck opens with its course intro,
# then shows every slide of the shared deck, which also stands alone on its path.
# ---------------------------------------------------------------------------

WRAPPER_CASES = sorted(COURSE_INTROS)
WRAPPER_IDS = [f"{course}-week-{week}" for course, week in WRAPPER_CASES]


def rendered_html(path):
    if not path.exists():
        pytest.fail(f"{path.relative_to(ROOT)} not found: render the site first (make site)")
    return path.read_text(encoding="utf-8")


def content_slides(html):
    """A deck's slides as (id, text), without its title, agenda and section dividers,
    which each deck writes for itself."""
    return [(slide_id(tag), text_of(body)) for tag, body in slides(html)
            if slide_id(tag) != "title-slide"
            and not {"agenda", "lesson-divider"} & set(classes(tag))]


@pytest.mark.parametrize("course,week", WRAPPER_CASES, ids=WRAPPER_IDS)
def test_wrapper_shows_its_course_intro_then_the_whole_shared_deck(course, week):
    # The wrapper writes its own agenda and dividers and may add its own slides between
    # the shared ones (the Canvas slide), but every shared slide appears, unchanged, in order.
    slug = COURSE_INTROS[(course, week)]
    shared = content_slides(rendered_html(SITE / f"paths/wrangling/slides/{slug}.html"))
    wrapper = content_slides(rendered_html(SITE / f"courses/{course}/slides/{slug}.html"))
    first = wrapper.index(shared[0]) if shared[0] in wrapper else len(wrapper)
    assert first > 0, "the wrapper has no course intro slides before the shared slides"
    rest = iter(wrapper[first:])
    missing = [s[0] for s in shared if s not in rest]
    assert missing == [], "shared slides missing or out of order in the wrapper"


@pytest.mark.parametrize("course,week", WRAPPER_CASES, ids=WRAPPER_IDS)
def test_wrapper_has_no_empty_slides(course, week):
    # Anything above a deck's first heading (an HTML comment, say) becomes a blank slide.
    slug = COURSE_INTROS[(course, week)]
    for path in (f"courses/{course}/slides/{slug}.html", f"paths/wrangling/slides/{slug}.html"):
        html = rendered_html(SITE / path)
        # A slide with no heading gets no id, so slides() wouldn't see it.
        assert not re.search(r'<section(?![^>]*\sid=)[^>]*\sclass="[^"]*\bslide\b', html), \
            f"{path} has a slide with no heading"
        empty = [slide_id(tag) for tag, body in slides(html) if not re.search(r"<h[12]\b", body)]
        assert empty == [], f"{path}: {empty}"


@pytest.mark.parametrize("course,week", WRAPPER_CASES, ids=WRAPPER_IDS)
def test_course_intro_names_its_course_and_has_notes(course, week):
    slug = COURSE_INTROS[(course, week)]
    deck = slides(rendered_html(SITE / f"courses/{course}/slides/{slug}.html"))
    title = text_of(deck[0][1])
    assert course.replace("bana-", "BANA ") in title
    first = deck[1]
    assert '<aside class="notes">' in first[1], f"{slide_id(first[0])} has no speaker notes"


@pytest.mark.parametrize("course,week", WRAPPER_CASES, ids=WRAPPER_IDS)
def test_wrapped_deck_also_stands_alone_on_its_path(course, week):
    slug = COURSE_INTROS[(course, week)]
    standalone = rendered_html(SITE / f"paths/wrangling/slides/{slug}.html")
    start = standalone.find('<div class="reveal">')
    assert start != -1, "no reveal container found: check the marker"
    assert "BANA" not in text_of(standalone[start:])


# ---------------------------------------------------------------------------
# Course decks (#192). A deck that belongs to one course, such as BANA 4080's week 14
# wrap-up and Churn Project walkthrough. It has the template's look and speaker notes but
# no Try Its, and it may name its course and week. Due dates and points stay in Canvas.
# ---------------------------------------------------------------------------

COURSE_DECK_CASES = sorted(COURSE_DECKS)
COURSE_DECK_IDS = [f"{c}-week-{w}" for c, w in COURSE_DECK_CASES]


@pytest.fixture(scope="module", params=COURSE_DECK_CASES, ids=COURSE_DECK_IDS)
def course_deck(request):
    course, week = request.param
    slug = COURSE_DECKS[course, week]
    return slug, rendered_html(SITE / f"courses/{course}/slides/{slug}.html")


def test_course_deck_sections_follow_its_declared_list(course_deck):
    slug, html = course_deck
    assert divider_headings(html) == COURSE_DECK_SECTIONS[slug]


def test_course_deck_has_speaker_notes_on_every_slide(course_deck):
    _, html = course_deck
    assert slides_without_notes(html) == []


def test_course_deck_opens_with_a_75_minute_timing_plan(course_deck):
    # The first slide after the title carries the timing plan, as a Welcome slide does.
    _, html = course_deck
    first = [body for tag, body in slides(html) if slide_id(tag) != "title-slide"][0]
    notes = text_of(first[first.find('<aside class="notes">'):])
    assert "Timing plan" in notes
    assert re.search(r"Total\s+75\b", notes), "the timing plan doesn't total 75 minutes"


def test_course_deck_has_no_empty_slides(course_deck):
    _, html = course_deck
    assert not re.search(r'<section(?![^>]*\sid=)[^>]*\sclass="[^"]*\bslide\b', html)
    empty = [slide_id(tag) for tag, body in slides(html) if not re.search(r"<h[12]\b", body)]
    assert empty == []


def test_course_deck_titles_and_code_cards_fit(course_deck):
    _, html = course_deck
    assert long_titles(html) == []
    assert long_card_lines(html) == []


# A due date, a weekday, or a grade in points. These change from term to term, so they
# stay in Canvas and the project write-up (#192), speaker notes included.
TERM_DETAILS = re.compile(
    r"\b(?:\d+\s*(?:points?|pts)\b|(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b"
    r"|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?"
    r"|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}\b"
    r"|due\s+(?:on|by)\b)", re.I)


def test_term_details_catches_dates_points_and_weekdays():
    text = ("Worth 35 points, or 30 pts. Due Tue Dec 8. Office hours Friday. Due by midnight. "
            "Fourteen weeks; the 1,000 test customers; an AUC of 0.83; part 2 of 3; "
            "decision 2; market 5; octave 4.")
    assert [m.lower() for m in TERM_DETAILS.findall(text)] == [
        "35 points", "30 pts", "dec 8", "friday", "due by"]


def test_course_deck_leaves_dates_and_points_to_canvas(course_deck):
    _, html = course_deck
    body = text_of(html[html.find('<div class="reveal">'):])
    assert TERM_DETAILS.findall(body) == []
