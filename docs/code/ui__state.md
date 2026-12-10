# `ui/state.py` (109 lines)

Session-state helpers (Section 12.10).

| Name | Kind | What it does |
|---|---|---|
| `init_state` | function | Initialise every session key at app start. |
| `get_project` | function | Return the current project. |
| `clear_drafts` | function | Forget drafts and previews that belong to the previous project. |
| `set_project` | function | Replace the current project. |
| `reset_project` | function | Start a new, empty project. |
| `mark_visited` | function | Remember that a step was visited (for the sidebar checklist). |
| `was_visited` | function | Return True when the step was visited in this session. |
| `step_done` | function | Return True when workflow step ``number`` (1-5) really has a result in the project. |
| `checklist` | function | Return the sidebar checklist as (label, done) pairs. |

## Code

```python
"""Session-state helpers (Section 12.10)."""
from __future__ import annotations

from typing import Any

import streamlit as st

from core.models import Project
from core.project_io import new_project

PAGE_HOME = "ui/pages/home.py"
PAGE_REQUIREMENTS = "ui/pages/requirements.py"
PAGE_ANALYSIS = "ui/pages/analysis.py"
PAGE_TEST_CASES = "ui/pages/test_cases.py"
PAGE_GAP_CHECKER = "ui/pages/gap_checker.py"
PAGE_WEBSITE_CHECKER = "ui/pages/website_checker.py"
PAGE_EXPORT = "ui/pages/export.py"
PAGE_HELP = "ui/pages/help.py"

STEP_REQUIREMENTS = 1
STEP_ANALYSIS = 2
STEP_TEST_CASES = 3
STEP_GAP_CHECK = 4
STEP_EXPORT = 5
STEP_NAMES = ["Requirements", "Analysis", "Test Cases", "Gap Check", "Export"]

VISITED_ANALYSIS = "analysis"
VISITED_EXPORTED = "exported"

DEFAULTS: dict[str, Any] = {
    "parse_preview": None,
    "dt_draft": None,
    "gap_input": None,
    "website_view": 0,
    "test_server": None,
}


def init_state() -> None:
    """Initialise every session key at app start."""
    if "project" not in st.session_state:
        st.session_state["project"] = new_project()
    if "visited" not in st.session_state:
        st.session_state["visited"] = set()
    for key, value in DEFAULTS.items():
        if key not in st.session_state:
            st.session_state[key] = value


def get_project() -> Project:
    """Return the current project."""
    init_state()
    return st.session_state["project"]


def clear_drafts() -> None:
    """Forget drafts and previews that belong to the previous project."""
    for key, value in DEFAULTS.items():
        if key != "test_server":
            st.session_state[key] = value
    for key in list(st.session_state.keys()):
        if isinstance(key, str) and key.startswith(("draft_", "confirm_", "edit_")):
            del st.session_state[key]


def set_project(project: Project) -> None:
    """Replace the current project."""
    st.session_state["project"] = project
    st.session_state["visited"] = set()
    clear_drafts()


def reset_project() -> None:
    """Start a new, empty project."""
    set_project(new_project())


def mark_visited(step: str) -> None:
    """Remember that a step was visited (for the sidebar checklist)."""
    init_state()
    st.session_state["visited"].add(step)


def was_visited(step: str) -> bool:
    """Return True when the step was visited in this session."""
    return step in st.session_state.get("visited", set())


def step_done(number: int) -> bool:
    """Return True when workflow step ``number`` (1-5) really has a result in the project."""
    project = get_project()
    done = {1: bool(project.requirements), 2: bool(project.requirements),
            3: bool(project.test_cases), 4: project.gap_result is not None,
            5: was_visited(VISITED_EXPORTED)}
    return done.get(number, False)


def checklist() -> list[tuple[str, bool]]:
    """Return the sidebar checklist as (label, done) pairs."""
    project = get_project()
    return [
        ("Requirements added", bool(project.requirements)),
        ("Analysis viewed", was_visited(VISITED_ANALYSIS)),
        ("Test cases generated", bool(project.test_cases)),
        ("Gaps checked", project.gap_result is not None),
        ("Website checked", bool(project.website_checks)),
        ("Excel exported", was_visited(VISITED_EXPORTED)),
    ]
```
