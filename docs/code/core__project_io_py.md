# `core/project_io.py` (181 lines)

Project save/load as JSON and the demo project builder (Sections 11 and 14).

| Name | Kind | What it does |
|---|---|---|
| `ProjectFileError` | class | Raised when a file is not a valid QA Forge project. |
| `new_project` | function | Return an empty project. |
| `save` | function | Return the project as JSON text (with the app name and version). |
| `_repair_counters` | function | Make sure the id counters are past every id that is already used. |
| `load_with_info` | function | Load a project from JSON text; return (project, info message). |
| `load` | function | Load a project from JSON text. Raises ``ProjectFileError`` on failure. |
| `add_demo_requirements` | function | Add the seven demo requirements (five field rules and two decision tables). |
| `build_demo_project` | function | Build the demo project: requirements, test cases, gap result and website check. |
| `write_demo_file` | function | Build the demo project and write it to ``samples/demo_project.json``. |
| `load_demo` | function | Load the demo project file (building it first when it is missing). |
| `main` | function | Command line entry point: ``--build-demo`` rebuilds the demo project. |

## Code

```python
"""Project save/load as JSON and the demo project builder (Sections 11 and 14).

Run ``python -m core.project_io --build-demo`` to rebuild
``samples/demo_project.json``.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

from core import decision_table as dt
from core import gap_checker, test_import, website_checker
from core.models import APP_NAME, APP_VERSION, Project, Technique
from core.parser import EXAMPLE_TEXT, parse_requirements
from core.test_site_server import DEFAULT_SITE_ROOT, build_test_site, start_test_server
from core.testcase_generator import (apply_generation, requirement_from_field,
                                     requirement_from_table)
from core.validators import MSG_INVALID_PROJECT, MSG_V1_PROJECT

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLES_DIR = PROJECT_ROOT / "samples"
DEMO_PATH = SAMPLES_DIR / "demo_project.json"
SAMPLE_TESTS_PATH = SAMPLES_DIR / "sample_tester_tests.csv"
DEMO_NAME = "Student Registration System"
DEMO_DESCRIPTION = ("Demo project: registration rules, two decision tables, a gap check "
                    "of a tester's own test cases and a website check.")
OLD_VERSION = "1.0"
V1_ONLY_KEYS = ("runs", "bugs")
LOGIN_CONDITIONS = ["Valid Username", "Valid Password"]
LOGIN_ACTIONS = ["Login Success", "Show Error"]
LOGIN_RULES = ["Login Success", "Show Error", "Show Error", "Show Error"]
SCHOLARSHIP_CONDITIONS = ["High CGPA", "Low Income", "Full Time"]
SCHOLARSHIP_ACTIONS = ["Full Scholarship", "Partial Scholarship", "Not Eligible"]
SCHOLARSHIP_RULES = ["Full Scholarship", "Not Eligible", "Partial Scholarship", "Not Eligible",
                     "Partial Scholarship", "Not Eligible", "Not Eligible", "Not Eligible"]


class ProjectFileError(ValueError):
    """Raised when a file is not a valid QA Forge project."""


def new_project(name: str = "Untitled Project") -> Project:
    """Return an empty project."""
    return Project(name=name)


def save(project: Project) -> str:
    """Return the project as JSON text (with the app name and version)."""
    data: dict[str, Any] = {"app": APP_NAME, "version": APP_VERSION}
    data.update(project.to_dict())
    return json.dumps(data, indent=2, ensure_ascii=False)


def _repair_counters(project: Project) -> None:
    """Make sure the id counters are past every id that is already used."""
    def highest(ids: list[str]) -> int:
        numbers = [int("".join(ch for ch in value if ch.isdigit()) or 0) for value in ids]
        return max(numbers, default=0)

    project.counters["req"] = max(int(project.counters.get("req", 1)),
                                  highest([r.id for r in project.requirements]) + 1)
    project.counters["tc"] = max(int(project.counters.get("tc", 1)),
                                 highest([t.id for t in project.test_cases]) + 1)


def load_with_info(text: str) -> tuple[Project, str]:
    """Load a project from JSON text; return (project, info message).

    Version 1.0 files are accepted: keys that 2.0 does not use are ignored
    and missing fields get defaults. Raises ``ProjectFileError`` on failure.
    """
    try:
        data = json.loads(text)
        if not isinstance(data, dict) or data.get("app") != APP_NAME:
            raise ValueError("not a QA Forge file")
        if not isinstance(data.get("requirements", []), list):
            raise ValueError("requirements must be a list")
        version = str(data.get("version", APP_VERSION))
        info = ""
        if version.startswith(OLD_VERSION):
            info = MSG_V1_PROJECT
            for key in V1_ONLY_KEYS:
                data.pop(key, None)
            valid = {technique.value for technique in Technique} | {"BVA, EP"}
            data["test_cases"] = [case for case in data.get("test_cases", [])
                                  if isinstance(case, dict)
                                  and case.get("technique", "BVA") in valid]
            data.pop("gap_result", None)
            data.pop("website_checks", None)
        project = Project.from_dict(data)
        if not isinstance(project.name, str):
            raise ValueError("project name must be text")
        for requirement in project.requirements:
            if requirement.decision_table is not None:
                dt.refresh_simplified(requirement.decision_table)
        _repair_counters(project)
        return project, info
    except ProjectFileError:
        raise
    except Exception as error:  # pylint: disable=broad-exception-caught
        raise ProjectFileError(MSG_INVALID_PROJECT) from error


def load(text: str) -> Project:
    """Load a project from JSON text. Raises ``ProjectFileError`` on failure."""
    return load_with_info(text)[0]


def add_demo_requirements(project: Project) -> None:
    """Add the seven demo requirements (five field rules and two decision tables)."""
    parsed = parse_requirements(EXAMPLE_TEXT)
    for spec, sentence in zip(parsed.fields, parsed.sentences):
        project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
    login = dt.build_table("Login", LOGIN_CONDITIONS, LOGIN_ACTIONS, LOGIN_RULES)
    scholarship = dt.build_table("Scholarship", SCHOLARSHIP_CONDITIONS, SCHOLARSHIP_ACTIONS,
                                 SCHOLARSHIP_RULES)
    project.add_requirement(requirement_from_table(login))
    project.add_requirement(requirement_from_table(scholarship))


def build_demo_project(with_website: bool = True) -> Project:
    """Build the demo project: requirements, test cases, gap result and website check."""
    project = Project(name=DEMO_NAME, description=DEMO_DESCRIPTION)
    add_demo_requirements(project)
    apply_generation(project)
    imported = test_import.read_tests(file_bytes=SAMPLE_TESTS_PATH.read_bytes(),
                                      file_name=SAMPLE_TESTS_PATH.name,
                                      known_names=gap_checker.known_names(project))
    project.gap_result = gap_checker.check_gaps(
        project, imported.tests, None, str(project.settings["bva_mode"]),
        source_name=SAMPLE_TESTS_PATH.name)
    if with_website:
        build_test_site(DEFAULT_SITE_ROOT)
        server = start_test_server(DEFAULT_SITE_ROOT)
        try:
            project.add_website_check(website_checker.check_website(server.url))
        finally:
            server.stop()
    project.touch()
    return project


def write_demo_file(path: Path = DEMO_PATH) -> Project:
    """Build the demo project and write it to ``samples/demo_project.json``."""
    project = build_demo_project()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(save(project), encoding="utf-8", newline="\n")
    return project


def load_demo() -> Project:
    """Load the demo project file (building it first when it is missing)."""
    if not DEMO_PATH.exists():
        return write_demo_file()
    return load(DEMO_PATH.read_text(encoding="utf-8"))


def main(argv: list[str] | None = None) -> int:
    """Command line entry point: ``--build-demo`` rebuilds the demo project."""
    args = sys.argv[1:] if argv is None else argv
    if "--build-demo" not in args:
        print("Usage: python -m core.project_io --build-demo")
        return 1
    project = write_demo_file()
    gap = project.gap_result
    check = project.website_checks[0]
    print(f"Wrote {DEMO_PATH}")
    print(f"  {len(project.requirements)} requirements, {len(project.test_cases)} test cases")
    if gap is not None:
        print(f"  gap check: {gap.coverage_pct}% ({gap.verdict.value}), "
              f"{len(gap.mismatches)} wrong expected result(s)")
    print(f"  website check: {check.verdict.value}, {len(check.problems)} problems, "
          f"{len(check.warnings)} warnings")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```
