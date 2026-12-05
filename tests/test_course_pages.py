"""Check each course page links every wrangling week's deck, lecture notebook and lab.

Render the site first (make site), then run: make test-slides
"""

import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import urlparse

import pytest
from wrangling_stages import STAGES

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
COURSES = ["bana-4080", "bana-7025"]
COLAB = "https://colab.research.google.com/github/bradleyboehmke/ds-ai-field-guide/blob/main/"

# Stage 1 has no lecture notebook and only stages 1-4 have labs.
NO_LECTURE = {1}
LABS = {1, 2, 3, 4}

# The Regork project's checkpoints, by week. BANA 4080 (midterm) and BANA 7025 (semester
# project) share the project and its checkpoints, in courses/regork-project/.
REGORK = {
    2: "checkpoint-1-ideas",
    3: "checkpoint-2-inspect",
    4: "checkpoint-3-first-answer",
    5: "checkpoint-4-explore",
    6: "checkpoint-5-dig-deeper",
    7: "checkpoint-6-report",
}
CHECKPOINTS = {"bana-4080": REGORK, "bana-7025": REGORK}
PROJECT_WEEK = 7

# Homework notebooks, by week. Both courses set the same homework, in courses/homework/.
HOMEWORK = {
    2: "week-02-homework",
    4: "week-04-homework",
}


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


@pytest.mark.parametrize("course,week", [(c, w) for c in COURSES for w in CHECKPOINTS[c]])
def test_week_links_its_checkpoint(course, week):
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    checkpoints = [href for href, _ in section(body, "Project checkpoint")]
    expected = f"courses/regork-project/checkpoints/{CHECKPOINTS[course][week]}.ipynb"
    assert checkpoints == [COLAB + expected]
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course,week", [(c, w) for c in COURSES for w in STAGES])
def test_week_links_its_homework(course, week):
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    homework = [href for href, _ in section(body, "Homework")]
    if week not in HOMEWORK:
        assert homework == []
        return
    expected = f"courses/homework/{HOMEWORK[week]}.ipynb"
    assert homework == [COLAB + expected]
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course", COURSES)
def test_project_week_links_the_regork_brief(course):
    body = week_body(page(course).read_text(encoding="utf-8"), PROJECT_WEEK)
    assert 'href="../regork-project/index.html"' in body
    assert (SITE / "courses/regork-project/index.html").exists()


def test_regork_brief_links_every_checkpoint():
    html = (SITE / "courses/regork-project/index.html").read_text(encoding="utf-8")
    for name in REGORK.values():
        assert f"{COLAB}courses/regork-project/checkpoints/{name}.ipynb" in html


@pytest.mark.parametrize("course", COURSES)
def test_course_page_writes_decks_as_qmd(course):
    # views.lua turns a lecture.slides .qmd path into the rendered .html, as it does
    # for lessons and cheat sheets, so the course page can name the source file.
    source = (ROOT / f"courses/{course}/index.qmd").read_text(encoding="utf-8")
    assert re.search(r"slides: \.\./\.\./paths/wrangling/slides/[a-z-]+\.qmd", source)
    assert "slides/sample" not in source


@pytest.mark.parametrize("course", COURSES)
def test_course_page_names_notebooks_by_repo_path(course):
    # views.lua builds each Colab link, so the page gives the notebook's path in the repo.
    source = (ROOT / f"courses/{course}/index.qmd").read_text(encoding="utf-8")
    assert "colab.research.google.com" not in source
    notebooks = re.findall(r"^\s+notebook: (\S+)$", source, re.M)
    assert len(notebooks) == (len(STAGES) - len(NO_LECTURE) + len(LABS) + len(CHECKPOINTS[course])
                              + len(HOMEWORK))
    missing = [n for n in notebooks if not (ROOT / n).exists()]
    assert missing == []


def run_views_filter(markdown):
    """Run filters/views.lua on a markdown string with Quarto's pandoc, outside a site render."""
    quarto = shutil.which("quarto")
    if not quarto:
        pytest.skip("quarto not installed")
    result = subprocess.run(
        [quarto, "pandoc", "-f", "markdown", "-t", "html", "--lua-filter", str(ROOT / "filters/views.lua")],
        input=markdown, capture_output=True, text=True, check=True, cwd=ROOT)
    return result.stdout


WEEK_PAGE = ("---\nweeks:\n  - week: 1\n    title: T\n    lecture:\n"
             "      slides: ../../paths/wrangling/slides/getting-started.qmd\n"
             "      notebook: paths/wrangling/lectures/data-science-ecosystem.ipynb\n"
             "    lab:\n      title: The lab\n"
             "      notebook: paths/wrangling/labs/getting-started.ipynb\n"
             "---\n\n::: {.course-weeks}\n:::\n")


def test_views_filter_turns_deck_qmd_into_html():
    # Quarto rewrites .qmd links in a site render anyway, so check the filter on its own.
    slides = re.findall(r'<a href="([^"]+)"[^>]*>Slides</a>', run_views_filter(WEEK_PAGE))
    assert slides == ["../../paths/wrangling/slides/getting-started.html"] * 2


def test_views_filter_links_notebooks_in_colab():
    # The page names notebooks by repo path; the filter turns them into Colab links.
    html = run_views_filter(WEEK_PAGE)
    assert f'<a href="{COLAB}paths/wrangling/lectures/data-science-ecosystem.ipynb">Lecture notebook</a>' in html
    assert f'<a href="{COLAB}paths/wrangling/labs/getting-started.ipynb">The lab</a>' in html
    assert f'<a href="{COLAB}paths/wrangling/labs/getting-started.ipynb">Lab</a>' in html  # quick link


CHECKPOINT_PAGE = ("---\nweeks:\n  - week: 2\n    title: T\n"
                   "    lessons:\n      - ../../paths/wrangling/libraries.qmd\n"
                   "    checkpoint:\n      title: The checkpoint\n"
                   "      notebook: courses/regork-project/checkpoints/checkpoint-1-ideas.ipynb\n"
                   "  - week: 7\n    title: Project\n    project:\n      text: Wrap up.\n"
                   "      href: ../regork-project/index.qmd\n"
                   "    checkpoint:\n      title: The last checkpoint\n"
                   "      notebook: courses/regork-project/checkpoints/checkpoint-6-report.ipynb\n"
                   "---\n\n::: {.course-weeks}\n:::\n")


def test_views_filter_links_checkpoints_in_colab():
    # A checkpoint names its notebook by repo path, like a lab, including in a project week.
    html = run_views_filter(CHECKPOINT_PAGE)
    first = f"{COLAB}courses/regork-project/checkpoints/checkpoint-1-ideas.ipynb"
    last = f"{COLAB}courses/regork-project/checkpoints/checkpoint-6-report.ipynb"
    assert f'<a href="{first}">The checkpoint</a>' in html
    assert f'<a href="{first}">Checkpoint</a>' in html  # quick link
    assert f'<a href="{last}">The last checkpoint</a>' in html
    assert f'<a href="{last}">Checkpoint</a>' in html
    # Checkpoints are optional and ungraded, and the week says so
    assert f'<a href="{first}">The checkpoint</a> <span class="fg-sub">optional</span>' in html
    # A project brief named as a .qmd page links to its rendered .html
    assert '<a href="../regork-project/index.html">Project brief</a>' in html


HOMEWORK_PAGE = ("---\nweeks:\n  - week: 2\n    title: T\n"
                 "    lessons:\n      - ../../paths/wrangling/libraries.qmd\n"
                 "    homework:\n      title: The homework\n"
                 "      notebook: courses/homework/week-02-homework.ipynb\n"
                 "---\n\n::: {.course-weeks}\n:::\n")


def test_views_filter_links_homework_in_colab():
    # Homework names its notebook by repo path, like a lab, and gets its own column.
    html = run_views_filter(HOMEWORK_PAGE)
    href = f"{COLAB}courses/homework/week-02-homework.ipynb"
    assert '<p class="fg-label">Homework</p>' in html
    assert f'<a href="{href}">The homework</a> <span class="fg-sub">Colab</span>' in html
    assert f'<a href="{href}">Homework</a>' in html  # quick link
    # Homework alone is enough for a week not to read "Coming soon"
    assert "Coming soon" not in run_views_filter(HOMEWORK_PAGE.replace(
        "    lessons:\n      - ../../paths/wrangling/libraries.qmd\n", ""))


def test_extension_lessons_are_marked_optional():
    """An extension lesson in a week's readings is labelled optional; core lessons aren't."""
    body = week_body(page("bana-4080").read_text(encoding="utf-8"), 8)
    m = re.search(r'<p class="fg-label">Read</p><ul class="fg-links">(.*?)</ul>', body, re.S)
    items = re.findall(r"<li>(.*?)</li>", m.group(1), re.S)
    optional = {re.search(r">([^<]+)</a>", i).group(1): "optional" in i for i in items}
    assert optional == {"Introduction to ML and AI": False, "Before You Build": False, "Responsible ML": True}
