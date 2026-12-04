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


def front_matter(path):
    text = path.read_text(encoding="utf-8")
    return yaml.safe_load(text.split("---")[1]) if text.startswith("---") else {}


def sidebars():
    quarto = yaml.safe_load((ROOT / "_quarto.yml").read_text(encoding="utf-8"))
    return {s["id"]: s for s in quarto["website"]["sidebar"]}


def stages(path):
    meta = yaml.safe_load((ROOT / "paths" / path / "_metadata.yml").read_text(encoding="utf-8"))
    return [s["title"] for s in meta["stages"]]


def sections(path):
    """(stage number, title, [lesson paths]) for each sidebar section."""
    out = []
    for sec in sidebars()[path]["contents"]:
        m = SECTION.match(sec["section"])
        assert m, f"sidebar section {sec['section']!r} isn't 'Stage N: Title'"
        out.append((int(m[1]), m[2], sec["contents"]))
    return out


PATHS = sorted(p for p in sidebars() if (ROOT / "paths" / p / "_metadata.yml").exists())


@pytest.mark.parametrize("path", PATHS)
def test_sidebar_sections_use_the_stage_titles(path):
    titles = stages(path)
    for num, title, _ in sections(path):
        assert 1 <= num <= len(titles), f"{path}: sidebar has Stage {num}, metadata has {len(titles)} stages"
        assert title == titles[num - 1], f"{path} stage {num}: sidebar says {title!r}, metadata says {titles[num - 1]!r}"


@pytest.mark.parametrize("path", PATHS)
def test_each_sidebar_lesson_sits_under_its_own_stage(path):
    for num, _, lessons in sections(path):
        for lesson in lessons:
            file = ROOT / lesson
            assert file.exists(), f"sidebar lists {lesson}, which doesn't exist"
            assert front_matter(file).get("stage") == num, f"{lesson} is listed under Stage {num}"


@pytest.mark.parametrize("path", PATHS)
def test_every_lesson_is_in_the_sidebar(path):
    listed = {lesson for _, _, lessons in sections(path) for lesson in lessons}
    lessons = {f"paths/{path}/{f.name}" for f in (ROOT / "paths" / path).glob("*.qmd")
               if front_matter(f).get("tier")}
    assert lessons - listed == set(), f"{path}: lessons missing from the sidebar"
