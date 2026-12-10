"""Each path's sidebar in _quarto.yml agrees with its _metadata.yml and its lessons.

The path index builds its stage list from _metadata.yml and the lessons' front
matter (filters/views.lua), but the sidebar is written by hand. These tests keep
the two in step: same stage titles, every lesson under its own stage, none missing.
No render needed.
"""

import re
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parent.parent
SECTION = re.compile(r"^Stage (\d+): (.+)$")


def front_matter(file):
    text = file.read_text(encoding="utf-8")
    return yaml.safe_load(text.split("---")[1]) if text.startswith("---") else {}


def sidebars():
    quarto = yaml.safe_load((ROOT / "_quarto.yml").read_text(encoding="utf-8"))
    return {s["id"]: s for s in quarto["website"]["sidebar"]}


def stages(path_id):
    meta = yaml.safe_load((ROOT / "paths" / path_id / "_metadata.yml").read_text(encoding="utf-8"))
    return [s["title"] for s in meta["stages"]]


def sections(path_id):
    """(stage number, title, [lesson paths]) for each sidebar section."""
    out = []
    for sec in sidebars()[path_id]["contents"]:
        m = SECTION.match(sec["section"])
        assert m, f"sidebar section {sec['section']!r} isn't 'Stage N: Title'"
        out.append((int(m[1]), m[2], sec["contents"]))
    return out


PATHS = sorted(p for p in sidebars() if (ROOT / "paths" / p / "_metadata.yml").exists())
# Paths with stage metadata, sidebar or not: a path gets its sidebar only once it has lessons.
STAGED_PATHS = sorted(p.parent.name for p in (ROOT / "paths").glob("*/_metadata.yml"))


@pytest.mark.parametrize("path_id", PATHS)
def test_sidebar_sections_use_the_stage_titles(path_id):
    titles = stages(path_id)
    for num, title, _ in sections(path_id):
        assert 1 <= num <= len(titles), f"{path_id}: sidebar has Stage {num}, metadata has {len(titles)} stages"
        assert title == titles[num - 1], f"{path_id} stage {num}: sidebar says {title!r}, metadata says {titles[num - 1]!r}"


@pytest.mark.parametrize("path_id", PATHS)
def test_each_sidebar_lesson_sits_under_its_own_stage(path_id):
    for num, _, lessons in sections(path_id):
        for lesson in lessons:
            file = ROOT / lesson
            assert file.exists(), f"sidebar lists {lesson}, which doesn't exist"
            assert front_matter(file).get("stage") == num, f"{lesson} is listed under Stage {num}"


def lessons(path_id, draft):
    """Lesson files (front matter has a tier) in a path, drafts or published ones."""
    return {f"paths/{path_id}/{f.name}" for f in (ROOT / "paths" / path_id).glob("*.qmd")
            if front_matter(f).get("tier") and bool(front_matter(f).get("draft")) == draft}


@pytest.mark.parametrize("path_id", PATHS)
def test_every_lesson_is_in_the_sidebar(path_id):
    listed = {lesson for _, _, lessons in sections(path_id) for lesson in lessons}
    assert lessons(path_id, draft=False) - listed == set(), f"{path_id}: lessons missing from the sidebar"


@pytest.mark.parametrize("path_id", PATHS)
def test_draft_lessons_are_not_rendered(path_id):
    # Quarto still renders (and runs) a draft unless project.render excludes it.
    render = yaml.safe_load((ROOT / "_quarto.yml").read_text(encoding="utf-8"))["project"]["render"]
    missing = {d for d in lessons(path_id, draft=True) if f"!{d}" not in render}
    assert missing == set(), f"{path_id}: add these drafts to project.render as '!<path>'"


def test_render_exclusions_are_drafts():
    # A '!' entry hides a page; once a lesson stops being a draft, its entry must go too.
    render = yaml.safe_load((ROOT / "_quarto.yml").read_text(encoding="utf-8"))["project"]["render"]
    drafts = {d for p in PATHS for d in lessons(p, draft=True)}
    stale = {r[1:] for r in render if r.startswith("!")} - drafts
    assert stale == set(), f"project.render excludes pages that aren't drafts: {stale}"


@pytest.mark.parametrize("path_id", PATHS)
def test_draft_lessons_stay_out_of_the_sidebar(path_id):
    # A draft isn't rendered, so a sidebar entry would be a dead link.
    listed = {lesson for _, _, lessons in sections(path_id) for lesson in lessons}
    assert lessons(path_id, draft=True) & listed == set(), f"{path_id}: draft lessons in the sidebar"


def test_freeze_check_skips_drafts():
    # Drafts don't publish, so their frozen results may be out of date.
    import importlib.util
    spec = importlib.util.spec_from_file_location("check_freeze", ROOT / "scripts/check_freeze.py")
    check_freeze = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(check_freeze)
    assert check_freeze.is_draft('---\ntitle: "A"\ndraft: true\n---\n\nText\n')
    assert not check_freeze.is_draft('---\ntitle: "A"\n---\n\nText\n')
    # Only the front matter counts, not a line in the lesson body.
    assert not check_freeze.is_draft('---\ntitle: "A"\n---\n\ndraft: true\n')


@pytest.mark.parametrize("path_id", STAGED_PATHS)
def test_stage_path_links_exist(path_id):
    # A stage can list other paths in place of lessons (the ML path's "What's next").
    meta = yaml.safe_load((ROOT / "paths" / path_id / "_metadata.yml").read_text(encoding="utf-8"))
    for stage in meta["stages"]:
        for p in stage.get("paths", []):
            target = (ROOT / "paths" / path_id / p["href"]).resolve()
            assert target.exists(), f"{path_id} stage {stage['title']!r} links {p['href']}, which doesn't exist"


LESSONS = sorted((ROOT / "paths").glob("*/*.qmd"))
VIDEO = re.compile(r"^\{\{< video \S+ >\}\}$")


@pytest.mark.parametrize("lesson", LESSONS, ids=lambda p: str(p.relative_to(ROOT)))
def test_prefer_video_is_followed_by_an_embed(lesson):
    """A "Prefer video?" line is followed by the video itself, not left as a link."""
    lines = lesson.read_text(encoding="utf-8").splitlines()
    for i, line in enumerate(lines):
        if line.startswith("Prefer video?"):
            after = next((l.strip() for l in lines[i + 1:] if l.strip()), "")
            assert VIDEO.match(after), f"line {i + 1}: 'Prefer video?' isn't followed by a {{{{< video >}}}} embed"


# The title of every published lesson on every path.
PUBLISHED_TITLES = {meta["title"] for meta in map(front_matter, LESSONS)
                    if meta.get("tier") and not meta.get("draft")}


def going_deeper_section(lesson):
    """The text of a lesson's Going deeper section, or "" if it has none."""
    text = lesson.read_text(encoding="utf-8")
    m = re.search(r"^## Going deeper\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m[1] if m else ""


@pytest.mark.parametrize("lesson", LESSONS, ids=lambda p: str(p.relative_to(ROOT)))
def test_going_deeper_links_lessons_that_exist(lesson):
    """A Going deeper item may name a lesson not written yet in plain bold. Once it's
    published, the bold name has to become a link."""
    unlinked = re.findall(r"^- \*\*([^\[*][^*]*)\*\*", going_deeper_section(lesson), re.M)
    stale = [t for t in unlinked if t in PUBLISHED_TITLES]
    assert stale == [], f"Going deeper names published lessons without linking them: {stale}"


@pytest.mark.parametrize("lesson", LESSONS, ids=lambda p: str(p.relative_to(ROOT)))
def test_extends_and_prerequisites_exist(lesson):
    meta = front_matter(lesson)
    refs = [p["href"] for p in meta.get("prerequisites") or []]
    if meta.get("extends"):
        refs.append(meta["extends"]["href"])
    missing = [r for r in refs if not (lesson.parent / r).exists()]
    assert missing == [], f"{lesson.name} points at lessons that don't exist: {missing}"
