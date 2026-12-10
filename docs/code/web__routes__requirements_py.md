# `web/routes/requirements.py` (249 lines)

Requirements page API: Form Builder, Plain English, Decision Table and the requirement list.

| Name | Kind | What it does |
|---|---|---|
| `_number` | function | Return a number from the form, or None when the box is empty. |
| `_whole` | function | Return a whole number from the form, or None when the box is empty. |
| `field_from_json` | function | Build a FieldSpec from the values the browser sent. |
| `drop_generated_cases` | function | Remove the generated test cases of a changed requirement and clear the gap result. |
| `_type_chip` | function | Return the short type text of a requirement. |
| `_requirement_json` | function | Return one requirement for the list on the right side of the page. |
| `list_requirements` | function | All requirements of the project plus the limits the forms need. |
| `describe` | function | Plain sentence that says what the form currently means (shown while typing). |
| `save_requirement` | function | Form Builder: add a requirement or save the changes of an existing one. |
| `delete_requirement` | function | Delete a requirement together with its test cases. |
| `parse_text` | function | Read the typed rules and return what was understood (one row per field). |
| `confirm_rows` | function | Add every (possibly corrected) row of the preview as its own requirement. |
| `_table_input` | function | Read name, conditions, actions, rule actions and edit id from the request. |
| `table_rules` | function | Create every yes/no combination of the conditions (the empty rule list). |
| `table_preview` | function | Simplified table shown once every rule has an action. |
| `save_table` | function | Validate the decision table and save it as a requirement. |

## Code

```python
"""Requirements page API: Form Builder, Plain English, Decision Table and the requirement list."""
from __future__ import annotations

from typing import Any

from flask import Blueprint, request

from core import decision_table as dt
from core.models import DataType, FieldSpec, Project, Requirement, Technique
from core.parser import EXAMPLE_TEXT, parse_requirements
from core.testcase_generator import (describe_field, field_type_chip, requirement_from_field,
                                     requirement_from_table)
from core.validators import (MAX_ACTIONS, MAX_CONDITIONS, MIN_ACTIONS, MIN_CONDITIONS,
                             validate_decision_table, validate_english_text, validate_field,
                             validate_requirement)
from web import store, view

bp = Blueprint("requirements", __name__, url_prefix="/api")

SOURCE_LABELS = {"form": "Form", "english": "English", "decision_table": "Decision Table"}
MSG_DT_NAME = "Please enter a decision table name."


def _number(value: Any) -> float | None:
    """Return a number from the form, or None when the box is empty."""
    if value is None or str(value).strip() == "":
        return None
    return float(value)


def _whole(value: Any) -> int | None:
    """Return a whole number from the form, or None when the box is empty."""
    number = _number(value)
    return None if number is None else int(number)


def field_from_json(data: dict[str, Any]) -> FieldSpec:
    """Build a FieldSpec from the values the browser sent."""
    data_type = DataType(str(data.get("data_type") or DataType.INTEGER.value))
    spec = FieldSpec(name=str(data.get("name", "")).strip(), data_type=data_type,
                     required=bool(data.get("required", True)),
                     description=str(data.get("description", "")).strip())
    if data.get("id"):
        spec.id = str(data["id"])
    if data_type in (DataType.INTEGER, DataType.DECIMAL):
        spec.min_value, spec.max_value = _number(data.get("min_value")), _number(data.get("max_value"))
        if data.get("decimal_places") not in (None, ""):
            spec.decimal_places = int(data["decimal_places"])
    elif data_type in (DataType.STRING, DataType.EMAIL):
        spec.min_length, spec.max_length = _whole(data.get("min_length")), _whole(data.get("max_length"))
    else:
        values = data.get("allowed_values") or []
        if isinstance(values, str):
            values = values.replace(",", "\n").splitlines()
        spec.allowed_values = [str(item).strip() for item in values if str(item).strip()]
    return spec


def drop_generated_cases(project: Project, requirement_id: str) -> None:
    """Remove the generated test cases of a changed requirement and clear the gap result."""
    project.test_cases = [case for case in project.test_cases
                          if case.requirement_id != requirement_id
                          or case.technique == Technique.MANUAL.value]
    project.gap_result = None
    project.touch()


def _type_chip(requirement: Requirement) -> str:
    """Return the short type text of a requirement."""
    table = requirement.decision_table
    if table is not None:
        return f"DECISION TABLE {len(table.conditions)} conditions · {len(table.rules)} rules"
    return " · ".join(field_type_chip(spec) for spec in requirement.fields)


def _requirement_json(project: Project, requirement: Requirement) -> dict[str, Any]:
    """Return one requirement for the list on the right side of the page."""
    table = requirement.decision_table
    data: dict[str, Any] = {
        "id": requirement.id, "title": requirement.title, "chip": _type_chip(requirement),
        "source": SOURCE_LABELS.get(requirement.source, requirement.source),
        "is_table": table is not None,
        "cases": sum(1 for case in project.test_cases if case.requirement_id == requirement.id),
    }
    if table is not None:
        data["table"] = {"name": table.name, "conditions": table.conditions,
                         "actions": table.actions,
                         "rule_actions": [rule.action for rule in table.rules]}
    elif requirement.fields:
        data["field"] = requirement.fields[0].to_dict()
    return data


@bp.get("/requirements")
def list_requirements():
    """All requirements of the project plus the limits the forms need."""
    project = store.get_project()
    return store.ok(
        requirements=[_requirement_json(project, item) for item in project.requirements],
        example=EXAMPLE_TEXT,
        limits={"min_conditions": MIN_CONDITIONS, "max_conditions": MAX_CONDITIONS,
                "min_actions": MIN_ACTIONS, "max_actions": MAX_ACTIONS})


@bp.post("/requirements/describe")
def describe():
    """Plain sentence that says what the form currently means (shown while typing)."""
    try:
        return store.ok(text=describe_field(field_from_json(request.get_json(silent=True) or {})))
    except (ValueError, TypeError):
        return store.ok(text="")


@bp.post("/requirements")
def save_requirement():
    """Form Builder: add a requirement or save the changes of an existing one."""
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    try:
        spec = field_from_json(data.get("field") or {})
    except (ValueError, TypeError) as error:
        return store.fail(f"Could not save the requirement: {error}")
    errors = validate_requirement(title, spec)
    if errors:
        return store.fail(errors)
    project = store.get_project()
    editing = project.get_requirement(str(data.get("edit_id") or ""))
    if editing is not None:
        editing.title, editing.fields = title, [spec]
        if editing.source != "english":
            editing.text = describe_field(spec)
        drop_generated_cases(project, editing.id)
        return store.ok(message=f"Requirement {editing.id} updated",
                        info=f"The generated test cases of {editing.id} were removed. "
                             "Generate test cases again to update them.")
    added = project.add_requirement(requirement_from_field(spec, title=title, source="form"))
    project.gap_result = None
    return store.ok(message=f"Requirement {added.id} added")


@bp.delete("/requirements/<requirement_id>")
def delete_requirement(requirement_id: str):
    """Delete a requirement together with its test cases."""
    project = store.get_project()
    if project.get_requirement(requirement_id) is None:
        return store.fail("This requirement does not exist any more.", 404)
    project.delete_requirement(requirement_id)
    return store.ok(message=f"Requirement {requirement_id} deleted")


# ---------------------------------------------------------------------------- Plain English
@bp.post("/requirements/parse")
def parse_text():
    """Read the typed rules and return what was understood (one row per field)."""
    text = str((request.get_json(silent=True) or {}).get("text", ""))
    errors = validate_english_text(text)
    if errors:
        return store.fail(errors)
    result = parse_requirements(text)
    rows = [{"name": spec.name, "data_type": spec.data_type.value,
             "min_value": spec.min_value, "max_value": spec.max_value,
             "min_length": spec.min_length, "max_length": spec.max_length,
             "allowed_values": ", ".join(spec.allowed_values), "required": spec.required,
             "decimal_places": spec.decimal_places, "sentence": sentence}
            for spec, sentence in zip(result.fields, result.sentences)]
    return store.ok(rows=rows, warnings=list(result.errors),
                    types=[item.value for item in DataType])


@bp.post("/requirements/confirm")
def confirm_rows():
    """Add every (possibly corrected) row of the preview as its own requirement."""
    rows = (request.get_json(silent=True) or {}).get("rows") or []
    specs: list[tuple[FieldSpec, str]] = []
    errors: list[str] = []
    for number, row in enumerate(rows, start=1):
        try:
            spec = field_from_json(row)
            problems = validate_field(spec)
        except (ValueError, TypeError) as error:
            spec, problems = FieldSpec(), [str(error)]
        errors += [f"Row {number} ({spec.name or 'no name'}): {message}" for message in problems]
        specs.append((spec, str(row.get("sentence", ""))))
    if errors or not specs:
        return store.fail(errors or ["There is nothing to add."])
    project = store.get_project()
    for spec, sentence in specs:
        project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
    project.gap_result = None
    return store.ok(message=f"{view.plural(len(specs), 'requirement')} added")


# --------------------------------------------------------------------------- Decision Table
def _table_input() -> tuple[str, list[str], list[str], list[str | None], str]:
    """Read name, conditions, actions, rule actions and edit id from the request."""
    data = request.get_json(silent=True) or {}
    conditions = [str(item).strip() for item in data.get("conditions") or []]
    actions = [str(item).strip() for item in data.get("actions") or [] if str(item).strip()]
    rule_actions = [item or None for item in data.get("rule_actions") or []]
    return (str(data.get("name", "")).strip(), conditions, actions, rule_actions,
            str(data.get("edit_id") or ""))


@bp.post("/decision-table/rules")
def table_rules():
    """Create every yes/no combination of the conditions (the empty rule list)."""
    _, conditions, actions, _, _ = _table_input()
    errors = validate_decision_table(conditions, actions)
    if errors:
        return store.fail(errors)
    rules = [{"id": rule.id, "marks": [dt.mark(value) for value in rule.values]}
             for rule in dt.generate_rules(conditions)]
    return store.ok(rules=rules, conditions=conditions, actions=actions, legend=dt.LEGEND)


@bp.post("/decision-table/preview")
def table_preview():
    """Simplified table shown once every rule has an action."""
    name, conditions, actions, rule_actions, _ = _table_input()
    if len(rule_actions) != 2 ** len(conditions) or not all(rule_actions):
        return store.ok(ready=False)
    table = dt.build_table(name or "Table", conditions, actions, rule_actions)
    header, rows = dt.classic_rows(table, table.simplified_rules)
    return store.ok(ready=True, banner=view.plain(dt.simplification_banner(table)),
                    table=view.table(header, rows))


@bp.post("/decision-table")
def save_table():
    """Validate the decision table and save it as a requirement."""
    name, conditions, actions, rule_actions, edit_id = _table_input()
    rules = dt.generate_rules(conditions)
    for rule, action in zip(rules, rule_actions):
        rule.action = action if action in actions else None
    errors = ([] if name else [MSG_DT_NAME]) + validate_decision_table(conditions, actions, rules)
    if errors:
        return store.fail(errors)
    table = dt.build_table(name, conditions, actions, [rule.action for rule in rules])
    project = store.get_project()
    editing = project.get_requirement(edit_id)
    if editing is not None:
        fresh = requirement_from_table(table)
        editing.title, editing.text, editing.decision_table = fresh.title, fresh.text, table
        drop_generated_cases(project, editing.id)
        return store.ok(message=f"Requirement {editing.id} updated")
    added = project.add_requirement(requirement_from_table(table))
    project.gap_result = None
    return store.ok(message=f"Requirement {added.id} added")
```
