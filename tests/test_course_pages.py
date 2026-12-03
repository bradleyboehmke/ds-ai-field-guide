"""Check each course page links every wrangling week's deck, lecture notebook and lab.

Render the site first (make site), then run: make test-slides
"""

import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import urlparse

import pytest

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
COURSES = ["bana-4080", "bana-7025"]
COLAB = "https://colab.research.google.com/github/bradleyboehmke/ds-ai-field-guide/blob/main/"

# Week -> stage slug; stage 1 has no lecture notebook and only stages 1-4 have labs.
STAGES = {1: "getting-started", 2: "data-science-ecosystem", 3: "dataframes-and-importing",
          4: "manipulating-data", 5: "visualization-and-eda", 6: "automating-work"}
NO_LECTURE = {1}
LABS = {1, 2, 3, 4}


def page(course):
    path = SITE / f"courses/{course}/index.html"
    if not path.exists():
        pytest.fail(f"{path.relative_to(ROOT)} not found: render the site first (make site)")
    return path


def week_body(html, week):
    m = re.search(rf'<details[^>]*id="week-{week}".*?</details>', html, re.S)
    assert m, f"week {week} not found"
    return m.group(0)


def section(body, label):
    """The links listed under one column label, as (href, text) pairs."""
    m = re.search(rf'<p class="fg-label">{label}</p><ul class="fg-links">(.*?)</ul>', body, re.S)
    return re.findall(r'<a href="([^"]+)"[^>]*>([^<]*)</a>', m.group(1)) if m else []


def resolve(course, href):
    return (page(course).parent / urlparse(href).path).resolve()


CASES = [(c, w) for c in COURSES for w in STAGES]


@pytest.mark.parametrize("course,week", CASES)
def test_week_links_its_stage_deck(course, week):
    links = section(week_body(page(course).read_text(encoding="utf-8"), week), "Tuesday lecture")
    slides = [href for href, text in links if text == "Slides"]
    assert len(slides) == 1, f"no Slides link in week {week}: {links}"
    target = resolve(course, slides[0])
    assert target == (SITE / f"paths/wrangling/slides/{STAGES[week]}.html").resolve()
    assert target.exists(), f"{slides[0]} does not resolve to a file in _site"


@pytest.mark.parametrize("course,week", CASES)
def test_week_links_its_lecture_notebook(course, week):
    links = section(week_body(page(course).read_text(encoding="utf-8"), week), "Tuesday lecture")
    notebooks = [href for href, text in links if text == "Lecture notebook"]
    if week in NO_LECTURE:
        assert notebooks == []
        return
    expected = f"paths/wrangling/lectures/{STAGES[week]}.ipynb"
    assert notebooks == [COLAB + expected]
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course,week", CASES)
def test_week_links_its_lab(course, week):
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    labs = [href for href, _ in section(body, "Lab")]
    if week not in LABS:
        assert labs == []
        return
    expected = f"paths/wrangling/labs/{STAGES[week]}.ipynb"
    assert labs[0] == COLAB + expected
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course", COURSES)
def test_course_page_writes_decks_as_qmd(course):
    # views.lua turns a lecture.slides .qmd path into the rendered .html, as it does
    # for lessons and cheat sheets, so the course page can name the source file.
    source = (ROOT / f"courses/{course}/index.qmd").read_text(encoding="utf-8")
    assert re.search(r"slides: \.\./\.\./paths/wrangling/slides/[a-z-]+\.qmd", source)
    assert "slides/sample" not in source


def run_views_filter(markdown):
    """Run filters/views.lua on a markdown string with Quarto's pandoc, outside a site render."""
    quarto = shutil.which("quarto")
    if not quarto:
        pytest.skip("quarto not installed")
    result = subprocess.run(
        [quarto, "pandoc", "-f", "markdown", "-t", "html", "--lua-filter", str(ROOT / "filters/views.lua")],
        input=markdown, capture_output=True, text=True, check=True, cwd=ROOT)
    return result.stdout


def test_views_filter_turns_deck_qmd_into_html():
    # Quarto rewrites .qmd links in a site render anyway, so check the filter on its own.
    html = run_views_filter(
        "---\nweeks:\n  - week: 1\n    title: T\n    lecture:\n"
        "      slides: ../../paths/wrangling/slides/getting-started.qmd\n"
        "      notebook: https://example.com/lecture.ipynb\n---\n\n::: {.course-weeks}\n:::\n")
    slides = re.findall(r'<a href="([^"]+)"[^>]*>Slides</a>', html)
    assert slides == ["../../paths/wrangling/slides/getting-started.html"] * 2
    assert '<a href="https://example.com/lecture.ipynb">Lecture notebook</a>' in html
