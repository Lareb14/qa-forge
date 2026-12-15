"""The whole project (name, clear everything, load the demo) and the Quick Try page."""
from __future__ import annotations

from flask import Blueprint, g, request

from core import bva, project_io
from core.models import Project
from core.parser import parse_requirements
from core.testcase_generator import (apply_generation, field_summary, field_type_chip,
                                     requirement_from_field)
from core.validators import validate_english_text, validate_field
from web import store, view

bp = Blueprint("project", __name__, url_prefix="/api")


@bp.get("/project/legacy")
def legacy_project():
    """First-run migration can recover the last session even without localStorage."""
    project = store.get_project()
    return store.ok(saved=store.snapshot(store.session_id()) if project.has_data()
                    or project.name != "Untitled Project" else None)


@bp.post("/project/prepare")
def prepare_project():
    """Validate a new workspace or a backup without replacing an open project."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return store.fail("Choose a QA Forge project backup.")
    try:
        if "project" in data:
            project = project_io.load(data["project"])
        elif data.get("demo"):
            project = project_io.load_demo()
        else:
            project = project_io.new_project()
    except (TypeError, ValueError, OSError):
        return store.fail("Choose a valid QA Forge project backup.")
    if "name" in data:
        name = data["name"]
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60:
            return store.fail("Use a project name of 1 to 60 characters.")
        project.name = name.strip()
    if project.gap_result and not project.gap_history:
        project.gap_history.append(project.gap_result)
    return store.ok(project=project_io.save(project))


@bp.post("/project/discard")
def discard_workspace():
    """Drop only a managed in-memory copy. IndexedDB owns the durable record."""
    from web.routes import website
    if not g.get("workspace_key"):
        return store.fail("Select a project first.")
    if not website.release_workspace(g.workspace_key):
        return store.fail("Wait for the website check to finish before deleting this project.")
    return store.ok()


@bp.get("/project")
def project_info():
    """Name of the project and whether it has any data."""
    project = store.get_project()
    return store.ok(name=project.name, has_data=project.has_data())


@bp.post("/project/sync")
def sync_project():
    """A server copy that fell behind gets the project back from the browser."""
    data = request.get_json(silent=True) or {}
    if g.get("workspace_key") and (not isinstance(data, dict)
                                   or data.get("rev") != request.headers.get("X-QA-Revision")):
        return store.fail("Project revision mismatch.")
    if not isinstance(data, dict) or not store.restore(store.session_id(), data):
        return store.fail("The saved project could not be read.")
    return store.ok()


@bp.post("/project/name")
def rename_project():
    """Change the project name."""
    name = str((request.get_json(silent=True) or {}).get("name", "")).strip()
    if not name:
        return store.fail("Please enter a project name.")
    project = store.get_project()
    project.name = name
    project.touch()
    return store.ok(name=name, message=f"Project saved as '{name}'")


@bp.post("/project/new")
def new_project():
    """Start a new, empty project."""
    store.set_project(project_io.new_project(store.get_project().name)
                      if g.get("workspace_key") else project_io.new_project())
    return store.ok(message="New project started")


@bp.post("/project/demo")
def load_demo():
    """Load the Student Registration System demo project."""
    store.set_project(project_io.load_demo())
    return store.ok(message="Demo project loaded")


# ------------------------------------------------------------------ Quick Try page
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
