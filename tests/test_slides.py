"""Check the rendered sample deck picks up the shared slide setup in slides/.

Render the site first (make site), then run: make test-slides
"""

import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
SAMPLE_DECK = "paths/wrangling/slides/sample"
DECK_SOURCE = ROOT / f"{SAMPLE_DECK}.qmd"
DECK = SITE / f"{SAMPLE_DECK}.html"
SHARED_METADATA = ROOT / "paths/wrangling/slides/_metadata.yml"


@pytest.fixture(scope="module")
def html():
    if not DECK.exists():
        pytest.fail(f"{DECK.relative_to(ROOT)} not found: render the site first (make site)")
    return DECK.read_text(encoding="utf-8")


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


def resolve(ref):
    """The file in _site that a relative src or href from the deck points at."""
    return (DECK.parent / urlparse(ref).path).resolve()


def test_deck_is_a_revealjs_page(html):
    assert 'class="reveal"' in html
    assert any(src.endswith("reveal.js") for src in script_srcs(html))


def test_deck_shares_one_revealjs_copy(html):
    reveal = [src for src in script_srcs(html) if src.endswith("reveal.js")]
    assert len(reveal) == 1
    target = resolve(reveal[0])
    assert target.exists(), f"{reveal[0]} does not resolve to a file in _site"
    assert (SITE / "site_libs") in target.parents, f"reveal.js is not the shared copy: {target}"
    assert "data:application/javascript" not in html  # self-contained decks inline their scripts


def test_every_script_resolves(html):
    missing = [src for src in script_srcs(html)
               if not urlparse(src).scheme and not resolve(src).exists()]
    assert missing == []


def test_appearance_plugin_loads(html):
    appearance_js = [src for src in script_srcs(html) if src.endswith("appearance/appearance.js")]
    assert len(appearance_js) == 1 and resolve(appearance_js[0]).exists()
    assert any(resolve(h).name == "appearance.css" and resolve(h).exists()
               for h in stylesheet_hrefs(html))
    # Quarto registers the plugin by its name in Reveal.initialize's plugin list.
    assert re.search(r"plugins:\s*\[[^\]]*\bAppearance\b", html)


def test_highlight_text_filter_runs(html):
    # The filter turns [text]{bg-colour="..."} into a styled span.
    assert re.search(r'<span[^>]*\sstyle="[^"]*background-color: #', html)


def test_timer_loads_once_from_the_extension(html):
    timer = [src for src in script_srcs(html) if src.endswith("timer.js")]
    assert len(timer) == 1, f"expected one timer.js script, found {timer}"
    assert resolve(timer[0]).exists()
    assert "initializeTimer(" in html


def test_deck_source_has_no_hand_written_timer_script():
    assert "<script" not in DECK_SOURCE.read_text(encoding="utf-8")


def test_deck_links_shared_styles(html):
    targets = [resolve(href) for href in stylesheet_hrefs(html)]
    assert (SITE / "slides/styles.css").resolve() in targets
    assert (SITE / "slides/styles.css").exists()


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
