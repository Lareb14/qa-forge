# `web/routes/test_cases.py` (198 lines)

Test Cases page API: generate, list, edit, add manual test cases and delete.

| Name | Kind | What it does |
|---|---|---|
| `_case_json` | function | Return one test case with everything the table and the detail card show. |
| `_manual_choices` | function | What the manual form offers for one requirement: fields, test data names, expected results. |
| `_ep_groups` | function | For every field: the group of values that is valid and the groups that are not. |
| `list_cases` | function | Generation options, summary chips and every test case. |
| `generate` | function | Create the test cases of every requirement with the chosen options. |
| `edit_case` | function | Change the scenario, expected result or reason of one test case. |
| `_manual_type` | function | POSITIVE when the expected result is Valid or the first action of the table. |
| `_key_values` | function | Read 'key=value' lines into a dictionary. |
| `add_manual` | function | Add a test case that the tester wrote by hand (after checking it is a real one). |
| `delete_cases` | function | Delete the chosen test cases. |

## Code

```python
"""Test Cases page API: generate, list, edit, add manual test cases and delete."""
from __future__ import annotations

from typing import Any

from flask import Blueprint, request

from core import bva, ep
from core.models import (Expected, Priority, Project, Requirement, Technique, TestCase,
                         TestType)
from core.test_import import parse_expected
from core.testcase_generator import (GenerationOptions, add_manual_test_case, all_cases,
                                     apply_generation, count_summary, field_type_chip,
                                     format_test_data)
from core.validators import (ManualCase, validate_can_generate, validate_case_limit,
                             validate_manual_test_case)
from web import store, view

bp = Blueprint("test_cases", __name__, url_prefix="/api")

MODE_LABELS = {bva.MODE_ROBUST: "Robust (6 edge values)", bva.MODE_NORMAL: "Normal (4 edge values)"}
EDITABLE = ("scenario", "expected", "reason")
CHIP_KINDS = {"Positive": "valid", "Negative": "invalid", "High": "invalid", "Medium": "warn",
              "Low": "muted"}
YES_NO = ("Yes", "No")


def _case_json(case: TestCase) -> dict[str, Any]:
    """Return one test case with everything the table and the detail card show."""
    return {
        "id": case.id, "requirement_id": case.requirement_id, "field": case.field_name,
        "technique": case.technique, "scenario": case.scenario,
        "test_data": format_test_data(case.test_data), "expected": case.expected,
        "expected_badge": view.badge(case.expected), "expected_text": case.expected_text,
        "reason": case.reason, "priority": case.priority.value, "type": case.test_type.value,
        "precondition": case.precondition, "steps": case.steps,
        "source": case.source_label,
    }


def _manual_choices(requirement: Requirement) -> dict[str, Any]:
    """What the manual form offers for one requirement: fields, test data names, expected results."""
    table = requirement.decision_table
    if table is not None:
        return {"fields": [table.name], "data_names": list(table.conditions),
                "expected": list(table.actions), "data_hint": f"{table.conditions[0]}=Yes"}
    names = [spec.name for spec in requirement.fields]
    return {"fields": names, "data_names": names,
            "expected": [Expected.VALID.value.title(), Expected.INVALID.value.title()],
            "data_hint": f"{names[0]}=25" if names else ""}


def _ep_groups(project: Project) -> list[dict[str, Any]]:
    """For every field: the group of values that is valid and the groups that are not."""
    groups = []
    for requirement in project.requirements:
        if requirement.decision_table is not None:
            continue
        for spec in requirement.fields:
            classes = ep.generate_ep(spec)
            pick = lambda kind, found=classes: [  # pylint: disable=unnecessary-lambda-assignment
                {"id": item.id, "name": item.name, "range": item.range_text}
                for item in found if (item.kind == ep.KIND_VALID) == kind]
            if classes:
                groups.append({"title": f"{requirement.id} · {spec.name}",
                               "chip": field_type_chip(spec),
                               "valid": pick(True), "invalid": pick(False)})
    return groups


@bp.get("/test-cases")
def list_cases():
    """Generation options, summary chips and every test case."""
    project = store.get_project()
    options = GenerationOptions.from_settings(project.settings)
    return store.ok(
        options=options.to_settings(),
        modes=[{"id": key, "label": label} for key, label in MODE_LABELS.items()],
        has_requirements=bool(project.requirements), has_gap=project.gap_result is not None,
        requirements=[{"id": item.id, "label": f"{item.id} · {item.title}",
                       **_manual_choices(item)} for item in project.requirements],
        chips=[[f"{label}: {count}", CHIP_KINDS.get(label, "")]
               for label, count in count_summary(project.test_cases).items()],
        types=[item.value for item in TestType], priorities=[item.value for item in Priority],
        groups=_ep_groups(project),
        cases=[_case_json(case) for case in project.test_cases])


@bp.post("/test-cases/generate")
def generate():
    """Create the test cases of every requirement with the chosen options."""
    project = store.get_project()
    errors = validate_can_generate(len(project.requirements))
    if errors:
        return store.fail(errors)
    data = request.get_json(silent=True) or {}
    mode = str(data.get("bva_mode", bva.MODE_ROBUST))
    options = GenerationOptions(
        bva_mode=mode if mode in MODE_LABELS else bva.MODE_ROBUST,
        include_ep=bool(data.get("include_ep", True)),
        remove_duplicates=bool(data.get("remove_duplicates", True)),
        dt_use_simplified=bool(data.get("dt_use_simplified", False)))
    wanted = str(data.get("max_cases") or "")
    try:
        possible = len(all_cases(project, options))
        errors = validate_case_limit(wanted, possible)
        if errors:
            return store.fail(errors)
        options.max_cases = int(wanted) if wanted.strip() else None
        count = apply_generation(project, options)
    except (ValueError, TypeError, KeyError) as error:
        return store.fail(f"Could not generate test cases: {error}")
    part = f"the {count} most important of {possible} possible" if count < possible else str(count)
    return store.ok(message=f"Generated {part} test cases from "
                            f"{view.plural(len(project.requirements), 'requirement')}")


@bp.patch("/test-cases/<case_id>")
def edit_case(case_id: str):
    """Change the scenario, expected result or reason of one test case."""
    project = store.get_project()
    case = next((item for item in project.test_cases if item.id == case_id), None)
    if case is None:
        return store.fail("This test case does not exist any more.", 404)
    data = request.get_json(silent=True) or {}
    for name in EDITABLE:
        if name in data:
            setattr(case, name, str(data[name]))
    project.touch()
    return store.ok(case=_case_json(case))


def _manual_type(project: Project, requirement_id: str, expected: str) -> TestType:
    """POSITIVE when the expected result is Valid or the first action of the table."""
    requirement = project.get_requirement(requirement_id)
    table = requirement.decision_table if requirement is not None else None
    if table is not None and table.actions:
        return TestType.POSITIVE if expected.strip().lower() == table.actions[0].lower() \
            else TestType.NEGATIVE
    return TestType.POSITIVE if parse_expected(expected) == Expected.VALID else TestType.NEGATIVE


def _key_values(text: str) -> dict[str, str]:
    """Read 'key=value' lines into a dictionary."""
    data: dict[str, str] = {}
    for line in text.splitlines():
        if "=" in line:
            name, value = line.split("=", 1)
            if name.strip():
                data[name.strip()] = value.strip()
    return data


@bp.post("/test-cases/manual")
def add_manual():
    """Add a test case that the tester wrote by hand (after checking it is a real one)."""
    project = store.get_project()
    data = {key: str(value).strip() for key, value in (request.get_json(silent=True) or {}).items()}
    requirement = project.get_requirement(data.get("requirement_id", ""))
    if requirement is None:
        return store.fail("Add a requirement first, so the test case can be linked to it.")
    lines = lambda name: [  # pylint: disable=unnecessary-lambda-assignment
        line.strip() for line in data.get(name, "").splitlines() if line.strip()]
    typed = ManualCase(field_name=data.get("field", ""), scenario=data.get("scenario", ""),
                       precondition=data.get("precondition", ""), steps=lines("steps"),
                       test_data=lines("test_data"), expected=data.get("expected", ""),
                       reason=data.get("reason", ""))
    choices = _manual_choices(requirement)
    errors = validate_manual_test_case(typed, choices["fields"], choices["data_names"],
                                       choices["expected"])
    if errors:
        return store.fail(errors)
    try:
        case = add_manual_test_case(project, TestCase(
            requirement_id=requirement.id, field_name=typed.field_name, scenario=typed.scenario,
            precondition=typed.precondition, steps=typed.steps,
            test_data=_key_values("\n".join(typed.test_data)), expected=typed.expected,
            expected_text=typed.expected, reason=typed.reason,
            priority=Priority(data.get("priority") or Priority.MEDIUM.value),
            test_type=_manual_type(project, requirement.id, typed.expected),
            source_label=Technique.MANUAL.value.title()))
    except (ValueError, TypeError) as error:
        return store.fail(f"Could not add the test case: {error}")
    return store.ok(message=f"Manual test case {case.id} added")


@bp.post("/test-cases/delete")
def delete_cases():
    """Delete the chosen test cases."""
    chosen = set((request.get_json(silent=True) or {}).get("ids") or [])
    if not chosen:
        return store.fail("Choose the test cases you want to delete.")
    project = store.get_project()
    before = len(project.test_cases)
    project.test_cases = [case for case in project.test_cases if case.id not in chosen]
    project.touch()
    return store.ok(message=f"Deleted {view.plural(before - len(project.test_cases), 'test case')}")
```
