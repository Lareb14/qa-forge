# `web/routes/analysis.py` (168 lines)

Analysis page API: Boundary Value Analysis, Equivalence Partitioning and Decision Table.

| Name | Kind | What it does |
|---|---|---|
| `_number_line` | function | Numbers the browser needs to draw the BVA number line. |
| `_bva` | function | Boundary Value Analysis tab. |
| `_ep` | function | Equivalence Partitioning tab. |
| `_both_layouts` | function | A rule list in the classic layout (rules as columns) and transposed (rules as rows). |
| `_table` | function | Decision Table tab. |
| `_summary` | function | Plain summary card of the selected field or decision table. |
| `analysis` | function | Everything the Analysis page shows for the chosen requirement, field and BVA mode. |

## Code

```python
"""Analysis page API: Boundary Value Analysis, Equivalence Partitioning and Decision Table."""
from __future__ import annotations

from typing import Any

from flask import Blueprint, request

from core import bva, ep
from core import decision_table as dt
from core.models import DataType, Expected, FieldSpec, Requirement
from core.testcase_generator import field_summary, field_type_chip
from web import store, view

bp = Blueprint("analysis", __name__, url_prefix="/api")

MODE_LABELS = {bva.MODE_ROBUST: "Robust (6 edge values, includes invalid)",
               bva.MODE_NORMAL: "Normal (4 edge values, valid only)"}
PAD_STEPS = 3
ONE_SIDED_SPAN_STEPS = 10
READABLE_STEPS = 15
MSG_BVA_ENUM = "BVA is not applicable to Enum fields."
MSG_BVA_EMAIL = "BVA is not applicable to Email fields without length limits."
MSG_BVA_TABLE = "BVA is not applicable to decision tables."
MSG_EP_TABLE = "Equivalence Partitioning is not applicable to decision tables."
MSG_NO_TABLE = "This requirement is a field rule, so it has no decision table."
MSG_NO_RULES = "This decision table has no complete rules yet."


def _number_line(spec: FieldSpec, points: list) -> dict[str, Any]:
    """Numbers the browser needs to draw the BVA number line."""
    low, high = bva.limits_of(spec)
    step = float(bva.step_of(spec))
    span = float(high - low) if low is not None and high is not None \
        else ONE_SIDED_SPAN_STEPS * step
    factor = max(1.0, round(span / step / READABLE_STEPS))
    pad = PAD_STEPS * step * factor
    start = (float(low) if low is not None else float(high) - span) - pad
    end = (float(high) if high is not None else float(low) + span) + pad
    by_length = bva.is_length_type(spec)
    return {
        "start": start, "end": end,
        "valid_from": float(low) if low is not None else start,
        "valid_to": float(high) if high is not None else end,
        "axis": f"{spec.name} length" if by_length else spec.name,
        "points": [{
            "x": float(bva.point_length_or_value(spec, point)),
            "text": str(len(str(point.value))) if by_length else bva.format_number(spec, point.value),
            "valid": point.expected == Expected.VALID,
            "title": f"{point.label} ({point.description})", "reason": point.reason,
        } for point in points],
    }


def _bva(requirement: Requirement, spec: FieldSpec | None, mode: str) -> dict[str, Any]:
    """Boundary Value Analysis tab."""
    if spec is None:
        return {"message": MSG_BVA_TABLE if requirement.decision_table else MSG_NO_TABLE}
    if spec.data_type == DataType.ENUM:
        return {"message": MSG_BVA_ENUM}
    points = bva.generate_bva(spec, mode)
    if not points:
        return {"message": MSG_BVA_EMAIL if spec.data_type == DataType.EMAIL
                else "BVA is not applicable to this field."}
    valid = sum(1 for point in points if point.expected == Expected.VALID)
    rows = []
    for point in points:
        shown = bva.display_value(point.value, spec)
        if bva.is_length_type(spec):
            shown = f"{shown} ({len(str(point.value))} chars)"
        rows.append([bva.source_label(point), shown, view.status_text(point.expected),
                     point.reason])
    return {"chips": [[f"{len(points)} edge values", ""], [f"{valid} valid", "valid"],
                      [f"{len(points) - valid} invalid", "invalid"]],
            "table": view.table(["Label", "Value", "Expected", "Reason"], rows, ["Expected"]),
            "line": _number_line(spec, points)}


def _ep(requirement: Requirement, spec: FieldSpec | None) -> dict[str, Any]:
    """Equivalence Partitioning tab."""
    if spec is None:
        return {"message": MSG_EP_TABLE if requirement.decision_table else MSG_NO_TABLE}
    classes = ep.generate_ep(spec)
    if not classes:
        return {"message": "Equivalence Partitioning is not applicable to this field."}
    valid = sum(1 for item in classes if item.kind == ep.KIND_VALID)
    cards = [{"title": f"{item.id} · {item.name}", "kind": item.kind,
              "expected": view.badge(item.expected), "range": item.range_text,
              "value": bva.display_value(item.representative, spec), "reason": item.reason}
             for item in classes]
    rows = [[item.id, item.name, item.kind, item.range_text,
             bva.display_value(item.representative, spec), view.status_text(item.expected),
             item.reason] for item in classes]
    return {"chips": [[f"{len(classes)} groups", ""], [f"{valid} valid", "valid"],
                      [f"{len(classes) - valid} invalid", "invalid"]],
            "cards": cards, "valid": valid, "invalid": len(classes) - valid,
            "table": view.table(["Class ID", "Name", "Kind", "Range", "Representative",
                                 "Expected", "Reason"], rows, ["Kind", "Expected"])}


def _both_layouts(table, rules) -> dict[str, Any]:
    """A rule list in the classic layout (rules as columns) and transposed (rules as rows)."""
    return {"classic": view.table(*dt.classic_rows(table, rules)),
            "transposed": view.table(*dt.transposed_rows(table, rules))}


def _table(requirement: Requirement) -> dict[str, Any]:
    """Decision Table tab."""
    table = requirement.decision_table
    if table is None:
        return {"message": MSG_NO_TABLE}
    if not table.rules:
        return {"message": MSG_NO_RULES}
    data: dict[str, Any] = {
        "full_title": f"Full table ({len(table.rules)} rules)",
        "full": _both_layouts(table, table.rules), "legend": view.plain(dt.LEGEND),
        "reasons": [{"id": rule.id, "text": dt.rule_reason(table, rule)} for rule in table.rules],
    }
    if table.simplified_rules:
        data["banner"] = view.plain(dt.simplification_banner(table))
        data["simplified_title"] = f"Simplified table ({len(table.simplified_rules)} rules)"
        data["simplified"] = _both_layouts(table, table.simplified_rules)
    return data


def _summary(requirement: Requirement, spec: FieldSpec | None, mode: str) -> dict[str, Any]:
    """Plain summary card of the selected field or decision table."""
    table = requirement.decision_table
    if spec is not None:
        return {"title": f"{spec.name} · {field_type_chip(spec)}",
                "lines": [list(line) for line in field_summary(spec, mode)]}
    if table is None:
        return {"title": requirement.title, "lines": []}
    return {"title": f"{table.name} · decision table", "lines": [
        ["Conditions", ", ".join(table.conditions)], ["Actions", ", ".join(table.actions)],
        ["Rules", f"{len(table.rules)} (simplified: {len(table.simplified_rules)})"]]}


@bp.get("/analysis")
def analysis():
    """Everything the Analysis page shows for the chosen requirement, field and BVA mode."""
    project = store.get_project()
    if not project.requirements:
        return store.ok(empty=True)
    mode = request.args.get("mode") or str(project.settings.get("bva_mode", bva.MODE_ROBUST))
    if mode not in MODE_LABELS:
        mode = bva.MODE_ROBUST
    if mode != project.settings.get("bva_mode"):
        project.settings["bva_mode"] = mode
        project.touch()
        store.save_project()
    requirement = project.get_requirement(request.args.get("requirement", "")) \
        or project.requirements[0]
    spec = None
    if requirement.decision_table is None and requirement.fields:
        by_id = {item.id: item for item in requirement.fields}
        spec = by_id.get(request.args.get("field", ""), requirement.fields[0])
    options = [{"id": item.id, "label": f"{item.id} · {item.title}",
                "table": item.decision_table.name if item.decision_table else "",
                "fields": [{"id": field.id, "label": f"{field.name} · {field_type_chip(field)}"}
                           for field in item.fields]}
               for item in project.requirements]
    return store.ok(
        empty=False, requirements=options, requirement=requirement.id,
        field=spec.id if spec else "", mode=mode,
        modes=[{"id": key, "label": label} for key, label in MODE_LABELS.items()],
        summary=_summary(requirement, spec, mode), bva=_bva(requirement, spec, mode),
        ep=_ep(requirement, spec), table=_table(requirement))
```
