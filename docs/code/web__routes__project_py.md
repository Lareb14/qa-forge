# `web/routes/project.py` (132 lines)

Project menu (name, New, Load Demo, Save, Open) and the Home page 'See it in action' box.

| Name | Kind | What it does |
|---|---|---|
| `project_info` | function | Name of the project and whether it has any data. |
| `rename_project` | function | Change the project name. |
| `new_project` | function | Start a new, empty project. |
| `load_demo` | function | Load the Student Registration System demo project. |
| `save_project` | function | Download the whole project as a .json file. |
| `open_project` | function | Open a project that was saved earlier as a .json file. |
| `_read_rules` | function | Parse the typed rules. Returns (fields, sentences, errors). |
| `_quick_cases` | function | Generate the test cases of one rule in a temporary project (nothing is saved). |
| `try_rule` | function | Show the summary and the test cases of a typed rule (Home page). |
| `add_tried_rule` | function | Add the typed rule to the project as a requirement (duplicates are skipped). |

## Code

```python
"""Project menu (name, New, Load Demo, Save, Open) and the Home page 'See it in action' box."""
from __future__ import annotations

from flask import Blueprint, Response, request

from core import bva, project_io
from core.models import Project
from core.parser import parse_requirements
from core.testcase_generator import (apply_generation, field_summary, field_type_chip,
                                     requirement_from_field)
from core.validators import MSG_INVALID_PROJECT, validate_english_text, validate_field
from web import store, view

bp = Blueprint("project", __name__, url_prefix="/api")


@bp.get("/project")
def project_info():
    """Name of the project and whether it has any data."""
    project = store.get_project()
    return store.ok(name=project.name, has_data=project.has_data())


@bp.post("/project/name")
def rename_project():
    """Change the project name."""
    name = str((request.get_json(silent=True) or {}).get("name", "")).strip()
    if not name:
        return store.fail("Please enter a project name.")
    project = store.get_project()
    project.name = name
    project.touch()
    return store.ok(name=name)


@bp.post("/project/new")
def new_project():
    """Start a new, empty project."""
    store.set_project(project_io.new_project())
    return store.ok(message="New project started")


@bp.post("/project/demo")
def load_demo():
    """Load the Student Registration System demo project."""
    store.set_project(project_io.load_demo())
    return store.ok(message="Demo project loaded")


@bp.get("/project/save")
def save_project():
    """Download the whole project as a .json file."""
    project = store.get_project()
    file_name = "_".join(project.name.split()) or "project"
    return Response(project_io.save(project), mimetype="application/json", headers={
        "Content-Disposition": f'attachment; filename="{file_name}.json"'})


@bp.post("/project/open")
def open_project():
    """Open a project that was saved earlier as a .json file."""
    uploaded = request.files.get("file")
    if uploaded is None:
        return store.fail("Please choose a .json file.")
    try:
        project, info = project_io.load_with_info(uploaded.read().decode("utf-8-sig"))
    except (project_io.ProjectFileError, UnicodeDecodeError):
        return store.fail(MSG_INVALID_PROJECT)
    store.set_project(project)
    return store.ok(message=f"Opened project '{project.name}'", info=info)


# ------------------------------------------------------------------ Home: "See it in action"
def _read_rules(text: str):
    """Parse the typed rules. Returns (fields, sentences, errors)."""
    errors = validate_english_text(text)
    if errors:
        return [], [], errors
    result = parse_requirements(text)
    if not result.fields:
        return [], [], list(result.errors)
    problems = [message for spec in result.fields for message in validate_field(spec)]
    if problems:
        return [], [], list(result.errors) + problems
    return result.fields, result.sentences, list(result.errors)


def _quick_cases(spec, sentence: str) -> dict:
    """Generate the test cases of one rule in a temporary project (nothing is saved)."""
    temp = Project(name="Quick try")
    temp.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
    apply_generation(temp)
    rows = [[case.id, case.technique, bva.display_value(case.test_data.get(spec.name), spec),
             view.status_text(case.expected), case.reason] for case in temp.test_cases]
    return view.table(["ID", "Technique", "Value", "Expected", "Reason"], rows, ["Expected"])


@bp.post("/try")
def try_rule():
    """Show the summary and the test cases of a typed rule (Home page)."""
    text = str((request.get_json(silent=True) or {}).get("text", ""))
    fields, sentences, errors = _read_rules(text)
    if not fields:
        return store.fail(errors or ["Could not understand this rule."])
    results = []
    for spec, sentence in zip(fields, sentences):
        cases = _quick_cases(spec, sentence)
        results.append({"title": f"{spec.name} · {field_type_chip(spec)}",
                        "summary": [list(line) for line in field_summary(spec)],
                        "count": len(cases["rows"]), "table": cases})
    return store.ok(results=results, warnings=errors)


@bp.post("/try/add")
def add_tried_rule():
    """Add the typed rule to the project as a requirement (duplicates are skipped)."""
    text = str((request.get_json(silent=True) or {}).get("text", ""))
    fields, sentences, errors = _read_rules(text)
    if not fields:
        return store.fail(errors or ["Could not understand this rule."])
    project = store.get_project()
    existing = {requirement.text.strip().lower() for requirement in project.requirements}
    new = [(spec, sentence) for spec, sentence in zip(fields, sentences)
           if sentence.strip().lower() not in existing]
    if not new:
        return store.ok(message="This rule is already in your project", added=0)
    added = [project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
             for spec, sentence in new]
    project.gap_result = None
    return store.ok(message=f"Requirement {', '.join(req.id for req in added)} added",
                    added=len(added))
```
