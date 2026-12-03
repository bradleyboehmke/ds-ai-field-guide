"""Check the rendered sample deck picks up the shared slide setup in slides/.

Render the site first (make site), then run: make test-slides
"""

import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
DECK_SOURCE = ROOT / "paths/wrangling/slides/sample.qmd"
DECK = SITE / "paths/wrangling/slides/sample.html"


@pytest.fixture(scope="module")
def html():
    if not DECK.exists():
        pytest.fail(f"{DECK.relative_to(ROOT)} not found: render the site first (make site)")
    return DECK.read_text(encoding="utf-8")


def script_srcs(html):
    return re.findall(r'<script[^>]*\ssrc="([^"]+)"', html)


def stylesheet_hrefs(html):
    return [
        m.group(2)
        for m in re.finditer(r'<link([^>]*)\shref="([^"]+)"', html)
        if 'rel="stylesheet"' in m.group(1) or 'rel="stylesheet"' in m.group(0)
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
    assert any(src.endswith("appearance.js") for src in script_srcs(html))
    assert "RevealAppearance" in html or "Appearance" in html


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
