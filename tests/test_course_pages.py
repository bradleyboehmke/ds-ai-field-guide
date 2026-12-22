"""Check each course page links every week's deck, lecture notebook, lab and checkpoint:
the wrangling weeks of BANA 4080 and BANA 7025, BANA 4080's ML weeks, and the BANA 7075 weeks.

Render the site first (make site), then run: make test-slides
"""

import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import urlparse

import pytest
from bana_7075_weeks import WEEKS as WEEKS_7075, Week as Week7075
from path_stages import (COURSE_DECKS, COURSE_INTROS, HOMEWORK_MARKER, PATHS, PROJECT_DECK_WEEKS,
                         PROJECT_LABS, course_weeks)

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "_site"
COURSES = ["bana-4080", "bana-7025"]
COLAB = "https://colab.research.google.com/github/bradleyboehmke/ds-ai-field-guide/blob/main/"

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
# BANA 4080's final project, the Churn Project, has its own checkpoints in weeks 8-13, in
# its folder next to the brief. Each map names the folder its checkpoints live in.
CHURN = {
    8: "checkpoint-1-first-look",
    9: "checkpoint-2-signal-noise",
    10: "checkpoint-3-first-model",
    11: "checkpoint-4-trees",
    12: "checkpoint-5-workflow",
    13: "checkpoint-6-competition",
}
REGORK_DIR = "courses/regork-project/checkpoints"
CHURN_DIR = "courses/bana-4080/churn-project/checkpoints"
CHECKPOINTS = {
    "bana-4080": {**{w: (REGORK_DIR, n) for w, n in REGORK.items()},
                  **{w: (CHURN_DIR, n) for w, n in CHURN.items()}},
    "bana-7025": {w: (REGORK_DIR, n) for w, n in REGORK.items()},
}
REGORK_WEEK = 7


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


# Every stage week a course lists from tests/path_stages.py: (course, week, path, stage).
STAGE_WEEKS = [(c, w, p, n) for c in COURSES for w, p, n in course_weeks(c)]
STAGE_IDS = [f"{c}-week-{w}" for c, w, _, _ in STAGE_WEEKS]
CASES = [(c, w) for c, w, _, _ in STAGE_WEEKS]


@pytest.mark.parametrize("course,week,path,stage", STAGE_WEEKS, ids=STAGE_IDS)
def test_week_links_its_stage_deck(course, week, path, stage):
    links = section(week_body(page(course).read_text(encoding="utf-8"), week), "Tuesday lecture")
    slides = [href for href, text in links if text == "Slides"]
    # A stage's week links its deck once the deck is on the template, and not before.
    if stage not in PATHS[path].redesigned:
        assert slides == [], f"week {week} links a deck before its stage joins redesigned"
        return
    assert len(slides) == 1, f"no Slides link in week {week}: {links}"
    target = resolve(course, slides[0])
    # A week with a course intro links the course's wrapper deck (ADR 0003).
    if (course, week) in COURSE_INTROS:
        assert target == (SITE / f"courses/{course}/slides/{COURSE_INTROS[course, week]}.html").resolve()
    # The week a project is introduced links the project deck instead (ADR 0004).
    elif (course, week) in PROJECT_DECK_WEEKS:
        project = PROJECT_DECK_WEEKS[course, week]
        assert target == (SITE / f"courses/{project}/slides/{project}.html").resolve()
    else:
        assert target == (SITE / f"paths/{path}/slides/{PATHS[path].stages[stage]}.html").resolve()
    assert target.exists(), f"{slides[0]} does not resolve to a file in _site"


@pytest.mark.parametrize("course,week,path,stage", STAGE_WEEKS, ids=STAGE_IDS)
def test_week_links_its_lecture_notebook(course, week, path, stage):
    links = section(week_body(page(course).read_text(encoding="utf-8"), week), "Tuesday lecture")
    notebooks = [href for href, text in links if text == "Lecture notebook"]
    if stage not in PATHS[path].redesigned:
        assert notebooks == []
        return
    expected = f"paths/{path}/lectures/{PATHS[path].stages[stage]}.ipynb"
    if (course, week) in PROJECT_DECK_WEEKS:
        project = PROJECT_DECK_WEEKS[course, week]
        expected = f"courses/{project}/lectures/{project}.ipynb"
    assert notebooks == [COLAB + expected]
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course,week,path,stage", STAGE_WEEKS, ids=STAGE_IDS)
def test_week_links_its_lab(course, week, path, stage):
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    labs = [href for href, _ in section(body, "Lab")]
    # In the project weeks, the lab is a project lab, shared by both courses (ADR 0005).
    if (course, week) in PROJECT_LABS:
        expected = f"courses/regork-project/labs/{PROJECT_LABS[course, week]}.ipynb"
    elif stage in PATHS[path].labs:
        expected = f"paths/{path}/labs/{PATHS[path].stages[stage]}.ipynb"
    else:
        assert labs == []
        return
    assert labs[0] == COLAB + expected
    assert (ROOT / expected).exists()


CANVAS_LINE = "Homework questions are graded in Canvas"
CASES_7075 = [("bana-7075", w) for w in WEEKS_7075]


@pytest.mark.parametrize("course,week", CASES + CASES_7075)
def test_lab_with_homework_questions_says_canvas_grades_them(course, week):
    # A lab entry says its homework questions are graded in Canvas (ADR 0005) exactly when
    # the lab has some, so the page and the lab agree.
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    labs = [href for href, _ in section(body, "Lab") if href.startswith(COLAB)]
    if not labs:
        assert CANVAS_LINE not in body
        return
    lab = (ROOT / labs[0][len(COLAB):]).read_text(encoding="utf-8")
    assert (CANVAS_LINE in body) == (HOMEWORK_MARKER in lab)


@pytest.mark.parametrize("course,week", [(c, w) for c in COURSES for w in CHECKPOINTS[c]])
def test_week_links_its_checkpoint(course, week):
    body = week_body(page(course).read_text(encoding="utf-8"), week)
    checkpoints = [href for href, _ in section(body, "Project checkpoint")]
    folder, name = CHECKPOINTS[course][week]
    expected = f"{folder}/{name}.ipynb"
    assert checkpoints == [COLAB + expected]
    assert (ROOT / expected).exists()


@pytest.mark.parametrize("course", COURSES)
def test_project_week_links_the_regork_brief(course):
    body = week_body(page(course).read_text(encoding="utf-8"), REGORK_WEEK)
    assert 'href="../regork-project/index.html"' in body
    assert (SITE / "courses/regork-project/index.html").exists()


def test_regork_brief_links_every_checkpoint():
    html = (SITE / "courses/regork-project/index.html").read_text(encoding="utf-8")
    for name in REGORK.values():
        assert f"{COLAB}courses/regork-project/checkpoints/{name}.ipynb" in html


# BANA 4080's final project, the Churn Project: its brief is linked from week 14, which
# still lists that week's reading.
CHURN_WEEK = 14
RAW = "https://raw.githubusercontent.com/bradleyboehmke/ds-ai-field-guide/main/"


def churn_brief():
    path = SITE / "courses/bana-4080/churn-project/index.html"
    if not path.exists():
        pytest.fail(f"{path.relative_to(ROOT)} not found: render the site first (make site)")
    return path


def test_final_project_week_links_the_churn_brief():
    body = week_body(page("bana-4080").read_text(encoding="utf-8"), CHURN_WEEK)
    assert 'href="churn-project/index.html"' in body
    assert "Open the project brief" in body
    churn_brief()


@pytest.mark.parametrize("course,week", sorted(COURSE_DECKS),
                         ids=[f"{c}-week-{w}" for c, w in sorted(COURSE_DECKS)])
def test_week_links_its_course_deck(course, week):
    # A course deck (BANA 4080's week 14, #192) is the week's slides, with no lecture notebook.
    links = section(week_body(page(course).read_text(encoding="utf-8"), week), "Tuesday lecture")
    slides = [resolve(course, href) for href, text in links if text == "Slides"]
    target = (SITE / f"courses/{course}/slides/{COURSE_DECKS[course, week]}.html").resolve()
    assert slides == [target]
    assert target.exists(), f"{target.relative_to(SITE)} is linked but not rendered"
    assert [text for _, text in links if text == "Lecture notebook"] == []


def test_final_project_week_assigns_no_reading():
    # Week 14's lecture tours advanced algorithms with no expected reading (#286): the week
    # lists its objectives after the project, and no Read list.
    body = week_body(page("bana-4080").read_text(encoding="utf-8"), CHURN_WEEK)
    assert '<p class="fg-label">Read</p>' not in body
    brief, objectives = body.find("Open the project brief"), body.find("By the end of the week")
    assert -1 < brief < objectives, "the project should come before the week's objectives"


def test_churn_brief_links_every_checkpoint():
    html = churn_brief().read_text(encoding="utf-8")
    for name in CHURN.values():
        assert f"{COLAB}{CHURN_DIR}/{name}.ipynb" in html


def test_churn_brief_data_links_point_to_files_in_the_repo():
    html = churn_brief().read_text(encoding="utf-8")
    files = sorted(set(re.findall(re.escape(RAW) + r"(data/[\w./-]+\.csv)", html)))
    assert files == ["data/regork-telecom/customer_retention_training.csv",
                     "data/regork-telecom/test_features.csv"]
    missing = [f for f in files if not (ROOT / f).exists()]
    assert missing == []


def test_churn_test_features_have_no_labels():
    # The competition is scored on hidden labels, which never enter the repo.
    header = (ROOT / "data/regork-telecom/test_features.csv").open(encoding="utf-8").readline()
    assert "Status" not in header.strip().split(",")
    assert not list((ROOT / "data").rglob("*labels*"))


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
    project_labs = [w for c, w in PROJECT_LABS if c == course]
    lectures = [w for w, p, n in course_weeks(course) if n in PATHS[p].redesigned]
    labs = [w for w, p, n in course_weeks(course)
            if n in PATHS[p].labs and (course, w) not in PROJECT_LABS]
    assert len(notebooks) == (len(lectures) + len(labs) + len(project_labs)
                              + len(CHECKPOINTS[course]))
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


@pytest.mark.parametrize("course", COURSES + ["bana-7075"])
def test_every_extension_lesson_is_marked_optional(course):
    # On every course page, a lesson in a week's readings is labelled optional exactly
    # when it's an extension lesson (build extensions included).
    html = page(course).read_text(encoding="utf-8")
    for week in re.findall(r'<details[^>]*id="week-(\d+)"', html):
        m = re.search(r'<p class="fg-label">Read</p><ul class="fg-links">(.*?)</ul>',
                      week_body(html, week), re.S)
        for item in re.findall(r"<li>(.*?)</li>", m.group(1), re.S) if m else []:
            href = re.search(r'<a href="([^"]+)"', item).group(1)
            source = resolve(course, href).relative_to(SITE.resolve()).with_suffix(".qmd")
            tier = re.search(r"^tier:\s*(\S+)", (ROOT / source).read_text(encoding="utf-8"), re.M)
            extension = bool(tier) and tier.group(1).strip('"') == "extension"
            assert ("optional" in item) == extension, f"week {week}: {href}"


def test_extension_lessons_are_marked_optional():
    """An extension lesson in a week's readings is labelled optional; core lessons aren't."""
    body = week_body(page("bana-4080").read_text(encoding="utf-8"), 8)
    m = re.search(r'<p class="fg-label">Read</p><ul class="fg-links">(.*?)</ul>', body, re.S)
    items = re.findall(r"<li>(.*?)</li>", m.group(1), re.S)
    optional = {re.search(r">([^<]+)</a>", i).group(1): "optional" in i for i in items}
    assert optional == {"Introduction to ML and AI": False, "Before You Build": False, "Responsible ML": True}


PROJECT_WITH_LESSONS_PAGE = ("---\nweeks:\n  - week: 14\n    title: Final project\n"
                             "    project:\n      text: Finish the project.\n"
                             "      href: bana-4080/churn-project/index.qmd\n"
                             "    objectives:\n      - Explain gradient boosting\n"
                             "    lessons:\n      - ../../paths/ml/gradient-boosting.qmd\n"
                             "    cheatsheet:\n      title: The cheat sheet\n"
                             "      href: ../../resources/cheatsheets/advanced-tabular.qmd\n"
                             "---\n\n::: {.course-weeks}\n:::\n")


def test_views_filter_shows_a_project_weeks_lessons_after_the_brief():
    # A project week that also has readings shows the project first, then a normal week.
    body = week_body(run_views_filter(PROJECT_WITH_LESSONS_PAGE), 14)
    assert 'class="fg-row fg-project"' in body
    order = [body.find(s) for s in ("Finish the project.", "Open the project brief",
                                    "By the end of the week", "Explain gradient boosting",
                                    '<p class="fg-label">Read</p>', "The cheat sheet")]
    assert -1 not in order, order
    assert order == sorted(order)


PROJECT_WITHOUT_LESSONS_PAGE = ("---\nweeks:\n  - week: 14\n    title: Final project\n"
                                "    project:\n      text: Finish the project.\n"
                                "      href: bana-4080/churn-project/index.qmd\n"
                                "    objectives:\n      - Name an algorithm to learn next\n"
                                "    lecture:\n      slides: slides/final-project.qmd\n"
                                "---\n\n::: {.course-weeks}\n:::\n")


def test_views_filter_shows_a_project_weeks_objectives_and_lecture_without_lessons():
    # BANA 4080's week 14 (#286) assigns no lessons, but its lecture still has objectives
    # and slides: the week shows them after the brief, with no Read list.
    body = week_body(run_views_filter(PROJECT_WITHOUT_LESSONS_PAGE), 14)
    order = [body.find(s) for s in ("Finish the project.", "Open the project brief",
                                    "By the end of the week", "Name an algorithm to learn next",
                                    '<p class="fg-label">Tuesday lecture</p>')]
    assert -1 not in order, order
    assert order == sorted(order)
    assert '<p class="fg-label">Read</p>' not in body


def test_views_filter_keeps_a_project_week_without_lessons_as_it_was():
    # Week 7 has a project and a checkpoint but no readings: no objectives or Read list.
    body = week_body(run_views_filter(CHECKPOINT_PAGE), 7)
    assert "<p>Wrap up.</p>" in body
    assert "Open the project brief" in body
    assert "The last checkpoint" in body
    assert '<p class="fg-label">Read</p>' not in body
    assert "fg-cols" not in body


ANALYSIS_PAGE = ("---\nweeks:\n  - week: 2\n    title: T\n"
                 "    lessons:\n      - ../../paths/wrangling/libraries.qmd\n"
                 "    lab:\n      title: The lab\n"
                 "      notebook: paths/wrangling/labs/getting-started.ipynb\n"
                 "    analysis:\n      title: The case of the stale model\n"
                 "      reading: paths/wrangling/libraries.qmd\n"
                 "  - week: 3\n    title: No reading\n"
                 "    analysis:\n      title: A question to write about\n"
                 "  - week: 4\n    title: External reading\n"
                 "    analysis:\n      title: Outside case\n"
                 "      reading: https://example.com/case\n"
                 "  - week: 5\n    title: Only a title\n    intent: Coming later.\n"
                 "---\n\n::: {.course-weeks}\n:::\n")
ANALYSIS_LINE = "Analyses are submitted and graded in Canvas"


def test_views_filter_shows_an_analysis_after_the_lab():
    body = week_body(run_views_filter(ANALYSIS_PAGE), 2)
    assert '<p class="fg-label">Analysis</p>' in body
    assert "The case of the stale model" in body
    assert ANALYSIS_LINE in body
    # Its reading is a page named by its .qmd path: linked as the rendered page, by its
    # title. (Outside a site render, the filter reads paths from the repo root.)
    assert section(body, "Analysis") == [("paths/wrangling/libraries.html", "Packages, Libraries, and Modules")]
    order = [body.find(s) for s in ('<p class="fg-label">Lab</p>', '<p class="fg-label">Analysis</p>')]
    assert -1 < order[0] < order[1], "the analysis should come after the lab"
    # The week's quick link opens the analysis section, not the reading, so students see
    # what to write and that Canvas takes it before they go to the reading.
    summary = body[:body.find("</summary>")]
    assert '<a href="#week-2-analysis">Analysis</a>' in summary
    assert 'id="week-2-analysis"' in body


def test_views_filter_shows_an_analysis_without_a_reading_or_a_lab():
    body = week_body(run_views_filter(ANALYSIS_PAGE), 3)
    assert "A question to write about" in body and ANALYSIS_LINE in body
    assert section(body, "Analysis") == []  # no reading, so nothing to link
    assert '<p class="fg-label">Lab</p>' not in body
    assert '<p class="fg-label">Read</p>' not in body  # no lessons, so no empty Read list
    assert "Coming soon" not in body
    summary = body[:body.find("</summary>")]
    assert '<a href="#week-3-analysis">Analysis</a>' in summary
    assert 'id="week-3-analysis"' in body


def test_views_filter_links_an_external_analysis_reading():
    body = week_body(run_views_filter(ANALYSIS_PAGE), 4)
    assert section(body, "Analysis") == [("https://example.com/case", "Reading")]


def test_views_filter_keeps_a_week_with_only_a_title_and_intent_as_it_was():
    body = week_body(run_views_filter(ANALYSIS_PAGE), 5)
    assert "Coming soon" in body and "Materials for this week are on their way." in body
    assert "fg-label" not in body


# ---------------------------------------------------------------------------
# BANA 7075 (#218). Each week's items come from the table in bana_7075_weeks.py:
# a listed item must be linked and exist, and an item the week doesn't have shows
# no section, so a week with only its title and intent renders as "Coming soon".
# ---------------------------------------------------------------------------

WEEKS_7075_IDS = [f"week-{w}" for w in WEEKS_7075]


def body_7075(week):
    return week_body(page("bana-7075").read_text(encoding="utf-8"), week)


def labels(body):
    return re.findall(r'<p class="fg-label">([^<]+)</p>', body)


def test_7075_page_lists_every_week_in_the_table():
    html = page("bana-7075").read_text(encoding="utf-8")
    weeks = [int(w) for w in re.findall(r'<details[^>]*id="week-(\d+)"', html)]
    assert weeks == sorted(WEEKS_7075)


@pytest.mark.parametrize("week", WEEKS_7075, ids=WEEKS_7075_IDS)
def test_7075_week_links_its_deck_and_lecture_notebook(week):
    expected = WEEKS_7075[week]
    links = section(body_7075(week), "Tuesday lecture")
    slides = [resolve("bana-7075", href) for href, text in links if text == "Slides"]
    notebooks = [href for href, text in links if text == "Lecture notebook"]
    if expected.deck:
        target = (SITE / expected.deck).with_suffix(".html").resolve()
        assert slides == [target]
        assert target.exists(), f"{expected.deck} is linked but not rendered"
    else:
        assert slides == []
    assert notebooks == ([COLAB + expected.notebook] if expected.notebook else [])
    if expected.notebook:
        assert (ROOT / expected.notebook).exists()
    if not (expected.deck or expected.notebook):
        assert "Tuesday lecture" not in labels(body_7075(week))


@pytest.mark.parametrize("week", WEEKS_7075, ids=WEEKS_7075_IDS)
def test_7075_week_links_its_lab(week):
    expected = WEEKS_7075[week].lab
    labs = [href for href, _ in section(body_7075(week), "Lab") if href.startswith(COLAB)]
    if not expected:
        assert labs == []
        return
    # Labs belong to courses (ADR 0009), so none lives on the ml-systems path.
    assert not expected.startswith("paths/ml-systems/"), f"{expected} is on the ml-systems path"
    assert labs == [COLAB + expected]
    assert (ROOT / expected).exists()


def test_ml_systems_path_keeps_no_labs():
    # ADR 0009: a path reader runs each lesson's code in its lesson notebook; labs are a
    # course's sessions, kept with the course.
    assert not (ROOT / "paths/ml-systems/labs").exists()


@pytest.mark.parametrize("week", WEEKS_7075, ids=WEEKS_7075_IDS)
def test_7075_week_lists_its_analysis(week):
    body = body_7075(week)
    expected = WEEKS_7075[week].analysis
    if not expected:
        assert "Analysis" not in labels(body)
        assert ANALYSIS_LINE not in body
        return
    title, reading = expected.title, expected.reading
    assert "Analysis" in labels(body)
    assert title in body
    assert ANALYSIS_LINE in body
    links = [href for href, _ in section(body, "Analysis")]
    if not reading:
        assert links == []
    elif urlparse(reading).scheme:
        assert links == [reading]
    else:
        assert links == [reading.replace(".qmd", ".html")]
        assert resolve("bana-7075", links[0]).exists()


@pytest.mark.parametrize("week", WEEKS_7075, ids=WEEKS_7075_IDS)
def test_7075_week_links_its_checkpoint(week):
    expected = WEEKS_7075[week].checkpoint
    checkpoints = [href for href, _ in section(body_7075(week), "Project checkpoint")]
    assert checkpoints == ([COLAB + expected] if expected else [])
    if expected:
        assert (ROOT / expected).exists()


@pytest.mark.parametrize("week", WEEKS_7075, ids=WEEKS_7075_IDS)
def test_7075_week_with_nothing_yet_says_coming_soon(week):
    body = body_7075(week)
    has_lessons = bool(section(body, "Read"))
    if WEEKS_7075[week] == Week7075() and not has_lessons:
        assert "Coming soon" in body
        assert labels(body) == []
    else:
        assert "Coming soon" not in body


def test_7075_page_names_notebooks_by_repo_path():
    # views.lua builds each Colab link, so the page gives each notebook's repo path, and
    # names exactly the table's notebooks.
    source = (ROOT / "courses/bana-7075/index.qmd").read_text(encoding="utf-8")
    assert "colab.research.google.com" not in source
    notebooks = sorted(re.findall(r"^\s+notebook: (\S+)$", source, re.M))
    expected = sorted(n for w in WEEKS_7075.values() for n in (w.notebook, w.lab, w.checkpoint) if n)
    assert notebooks == expected
