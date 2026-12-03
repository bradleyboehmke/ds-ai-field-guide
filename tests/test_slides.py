"""Check every rendered deck picks up the shared slide setup in slides/.

Render the site first (make site), then run: make test-slides
"""

import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
SHARED_METADATA = ROOT / "paths/wrangling/slides/_metadata.yml"
# Every deck source: <paths|courses>/<name>/slides/<deck>.qmd
DECK_SOURCES = sorted(p for top in ("paths", "courses")
                      for p in (ROOT / top).glob("*/slides/*.qmd"))
DECK_IDS = [str(p.relative_to(ROOT).with_suffix("")) for p in DECK_SOURCES]


def test_decks_found():
    # The six wrangling stage decks (#19), at least.
    assert {f"paths/wrangling/slides/{slug}" for slug in (
        "getting-started", "data-science-ecosystem", "dataframes-and-importing",
        "manipulating-data", "visualization-and-eda", "automating-work")} <= set(DECK_IDS)


@pytest.fixture(scope="module", params=DECK_SOURCES, ids=DECK_IDS)
def deck(request):
    """(source path, rendered html path, rendered html) for one deck."""
    source = request.param
    rendered = SITE / source.relative_to(ROOT).with_suffix(".html")
    if not rendered.exists():
        pytest.fail(f"{rendered.relative_to(ROOT)} not found: render the site first (make site)")
    return source, rendered, rendered.read_text(encoding="utf-8")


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
    _, _, html = deck
    assert 'class="reveal"' in html
    assert any(src.endswith("reveal.js") for src in script_srcs(html))


def test_deck_shares_one_revealjs_copy(deck):
    _, rendered, html = deck
    reveal = [src for src in script_srcs(html) if src.endswith("reveal.js")]
    assert len(reveal) == 1
    target = resolve(rendered, reveal[0])
    assert target.exists(), f"{reveal[0]} does not resolve to a file in _site"
    assert (SITE / "site_libs") in target.parents, f"reveal.js is not the shared copy: {target}"
    assert "data:application/javascript" not in html  # self-contained decks inline their scripts


def test_every_script_resolves(deck):
    _, rendered, html = deck
    missing = [src for src in script_srcs(html)
               if not urlparse(src).scheme and not resolve(rendered, src).exists()]
    assert missing == []


def test_appearance_plugin_loads(deck):
    _, rendered, html = deck
    appearance_js = [src for src in script_srcs(html) if src.endswith("appearance/appearance.js")]
    assert len(appearance_js) == 1 and resolve(rendered, appearance_js[0]).exists()
    assert any(resolve(rendered, h).name == "appearance.css" and resolve(rendered, h).exists()
               for h in stylesheet_hrefs(html))
    # Quarto registers the plugin by its name in Reveal.initialize's plugin list.
    assert re.search(r"plugins:\s*\[[^\]]*\bAppearance\b", html)


def test_highlight_text_filter_runs(deck):
    source, _, html = deck
    if "bg-colour" not in source.read_text(encoding="utf-8"):
        pytest.skip("deck highlights no text")
    # The filter turns [text]{bg-colour="..."} into a styled span.
    assert re.search(r'<span[^>]*\sstyle="[^"]*background-color: #', html)


def test_timer_loads_once_from_the_extension(deck):
    source, rendered, html = deck
    if ".timer" not in source.read_text(encoding="utf-8"):
        pytest.skip("deck has no timer")
    timer = [src for src in script_srcs(html) if src.endswith("timer.js")]
    assert len(timer) == 1, f"expected one timer.js script, found {timer}"
    assert resolve(rendered, timer[0]).exists()
    assert "initializeTimer(" in html


def test_deck_links_shared_styles(deck):
    _, rendered, html = deck
    targets = [resolve(rendered, href) for href in stylesheet_hrefs(html)]
    assert (SITE / "slides/styles.css").resolve() in targets
    assert (SITE / "slides/styles.css").exists()


@pytest.mark.parametrize("source", DECK_SOURCES, ids=DECK_IDS)
def test_deck_source_drops_the_old_course_setup(source):
    # Timers are .timer divs, title slides are plain, and nothing points at the old course repos.
    text = source.read_text(encoding="utf-8")
    found = [s for s in ("<script", "initializeTimer", "title-slide-attributes", "uc-bana-")
             if s in text]
    assert found == []


@pytest.mark.parametrize("source", DECK_SOURCES, ids=DECK_IDS)
def test_deck_images_exist(source):
    refs = re.findall(r'\.\./\.\./\.\./slides/images/[^)"\s]+', source.read_text(encoding="utf-8"))
    missing = [r for r in refs if not (source.parent / r).exists()]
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
