# `web/routes/gap.py` (186 lines)

Gap Checker page API: read the tester's own tests and compare them with the generated values.

| Name | Kind | What it does |
|---|---|---|
| `_missing_groups` | function | Missing-item sentences grouped by field (optionally only some techniques). |
| `_coverage_cards` | function | One coverage card per field. |
| `result_json` | function | Everything the page shows below the Check button. |
| `gap_page` | function | Requirements to compare with, the BVA modes and the last result (if any). |
| `sample` | function | Text of the sample file with deliberate gaps (for the demo project). |
| `template` | function | A CSV file with the Field / Value / Expected header. |
| `_read_input` | function | Read the pasted text or the uploaded file. Returns (tests, requirement ids, mode, source). |
| `_preview` | function | Preview table of the tests that were read. |
| `read_tests` | function | Read the tester's test cases and show a preview. |
| `check` | function | Compare the tester's test cases with the edge values, groups and rules. |
| `download` | function | Excel file with the Summary and Gap Check sheets. |

## Code

```python
"""Gap Checker page API: read the tester's own tests and compare them with the generated values."""
from __future__ import annotations

import json
from typing import Any

from flask import Blueprint, Response, request

from core import bva, exporter_excel, gap_checker, project_io, test_import
from core.models import CoverageStatus, GapResult, Project, Technique
from core.validators import MSG_V26
from web import store, view

bp = Blueprint("gap", __name__, url_prefix="/api")

XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
MODES = {bva.MODE_ROBUST: "Robust (6 edge values)", bva.MODE_NORMAL: "Normal (4 edge values)"}
GROUP_TECHNIQUES = (Technique.EP.value, Technique.DECISION_TABLE.value)


def _missing_groups(result: GapResult, techniques: tuple[str, ...] | None) -> list[dict[str, Any]]:
    """Missing-item sentences grouped by field (optionally only some techniques)."""
    groups = []
    for coverage in result.per_field:
        items = [item for item in result.items
                 if item.field_name == coverage.field_name
                 and item.requirement_id == coverage.requirement_id
                 and item.status == CoverageStatus.MISSING
                 and (techniques is None or item.technique in techniques)]
        if items:
            groups.append({
                "label": f"{coverage.field_name} ({coverage.requirement_id}) · "
                         f"{len(items)} missing",
                "note": coverage.note,
                "items": [{"technique": item.technique, "message": item.message,
                           "kind": "warn" if item.technique == Technique.DECISION_TABLE.value
                           else "primary"} for item in items]})
    return groups


def _coverage_cards(result: GapResult) -> list[dict[str, Any]]:
    """One coverage card per field."""
    cards = []
    for coverage in result.per_field:
        if coverage.rules_total:
            detail = f"Rules {coverage.rules_covered}/{coverage.rules_total}"
        else:
            detail = (f"BVA {coverage.bva_covered}/{coverage.bva_total} · "
                      f"EP {coverage.ep_covered}/{coverage.ep_total}")
        cards.append({"title": coverage.field_name, "requirement": coverage.requirement_id,
                      "percent": coverage.percent, "detail": detail})
    return cards


def result_json(result: GapResult) -> dict[str, Any]:
    """Everything the page shows below the Check button."""
    missing = result.items_missing
    return {
        "caption": f"Checked {result.checked_at.replace('T', ' ')} · source: "
                   f"{result.source_name or 'unknown'}",
        "verdict": result.verdict.value, "banner": result.banner,
        "coverage_pct": result.coverage_pct,
        "covered": result.items_covered, "missing": missing,
        "chips": [[f"Tests read: {result.tests_total}", ""],
                  [f"Tests matched: {result.tests_matched}", ""],
                  [f"Items covered: {result.items_covered}", "valid"],
                  [f"Items missing: {missing}", "invalid" if missing else "valid"],
                  [f"Wrong expected: {len(result.mismatches)}",
                   "warn" if result.mismatches else "valid"]],
        "cards": _coverage_cards(result),
        "missing_all": _missing_groups(result, None),
        "missing_groups": _missing_groups(result, GROUP_TECHNIQUES),
        "wrong": view.table(
            ["Test", "Field", "Value", "You expected", "Tool expects", "Reason"],
            [[m.test_id, m.field_name, m.value, m.your_expected, m.tool_expected, m.reason]
             for m in result.mismatches], ["Tool expects"]),
        "unmatched": view.table(
            ["Test", "Rows", "Message"],
            [[u.test_id, ", ".join(str(n) for n in u.row_numbers), u.message]
             for u in result.unmatched]),
        "warnings": list(result.warnings),
        "items": view.table(
            ["Req", "Field", "Technique", "Item", "Value", "Expected", "Status", "Covered by",
             "TC", "Message"],
            [[item.requirement_id, item.field_name, item.technique, item.item_label, item.value,
              item.expected, view.status_text(item.status), ", ".join(item.covered_by),
              item.tc_id, item.message] for item in result.items], ["Expected", "Status"]),
    }


@bp.get("/gap")
def gap_page():
    """Requirements to compare with, the BVA modes and the last result (if any)."""
    project = store.get_project()
    return store.ok(
        requirements=[{"id": item.id, "label": f"{item.id} · {item.title}"}
                      for item in project.requirements],
        empty_message=MSG_V26,
        modes=[{"id": key, "label": label} for key, label in MODES.items()],
        mode=str(project.settings.get("bva_mode", bva.MODE_ROBUST)),
        result=result_json(project.gap_result) if project.gap_result is not None else None)


@bp.get("/gap/sample")
def sample():
    """Text of the sample file with deliberate gaps (for the demo project)."""
    try:
        path = project_io.SAMPLE_TESTS_PATH
        return store.ok(text=path.read_text(encoding="utf-8"), name=path.name)
    except OSError as error:
        return store.fail(f"Could not open the sample file: {error}")


@bp.get("/gap/template")
def template():
    """A CSV file with the Field / Value / Expected header."""
    return Response(test_import.TEMPLATE_CSV, mimetype="text/csv", headers={
        "Content-Disposition": 'attachment; filename="qa_forge_test_template.csv"'})


def _read_input(project: Project) -> tuple[test_import.ImportResult, list[str], str, str]:
    """Read the pasted text or the uploaded file. Returns (tests, requirement ids, mode, source)."""
    try:
        requirement_ids = [str(item) for item in json.loads(request.form.get("requirements", "[]"))]
    except ValueError:
        requirement_ids = []
    mode = request.form.get("mode", bva.MODE_ROBUST)
    names = gap_checker.known_names(project, requirement_ids)
    uploaded = request.files.get("file")
    if uploaded is not None and uploaded.filename:
        imported = test_import.read_tests(file_bytes=uploaded.read(), file_name=uploaded.filename,
                                          known_names=names)
        return imported, requirement_ids, mode, uploaded.filename
    imported = test_import.read_tests(text=request.form.get("text", ""), known_names=names)
    return imported, requirement_ids, mode, request.form.get("source") or "pasted text"


def _preview(imported: test_import.ImportResult) -> dict[str, Any]:
    """Preview table of the tests that were read."""
    rows = [[test.test_id, ", ".join(str(n) for n in test.row_numbers),
             "; ".join(f"{name} = {bva.display_value(value)}" for name, value in test.values.items()),
             test.expected_raw] for test in imported.tests]
    return {"table": view.table(["Test", "Rows", "Values", "Expected"], rows),
            "caption": imported.caption, "warnings": list(imported.warnings)}


@bp.post("/gap/read")
def read_tests():
    """Read the tester's test cases and show a preview."""
    imported, _, _, _ = _read_input(store.get_project())
    if imported.errors:
        return store.fail(imported.errors)
    return store.ok(preview=_preview(imported))


@bp.post("/gap/check")
def check():
    """Compare the tester's test cases with the edge values, groups and rules."""
    project = store.get_project()
    try:
        imported, requirement_ids, mode, source = _read_input(project)
        if imported.errors:
            return store.fail(imported.errors)
        result = gap_checker.check_gaps(project, imported.tests, requirement_ids,
                                        mode if mode in MODES else bva.MODE_ROBUST,
                                        source_name=source)
    except Exception as error:  # pylint: disable=broad-exception-caught
        return store.fail(f"Something went wrong while checking your test cases: {error}")
    project.gap_result = result
    project.touch()
    return store.ok(preview=_preview(imported), result=result_json(result),
                    message=f"Gap check finished: {result.coverage_pct}% covered")


@bp.get("/gap/download")
def download():
    """Excel file with the Summary and Gap Check sheets."""
    project = store.get_project()
    try:
        data = exporter_excel.export_excel(project, {exporter_excel.SECTION_GAP})
    except Exception as error:  # pylint: disable=broad-exception-caught
        return store.fail(f"Could not build the Excel file: {error}")
    name = exporter_excel.export_file_name(project).replace(".xlsx", "_gaps.xlsx")
    return Response(data, mimetype=XLSX_MIME, headers={
        "Content-Disposition": f'attachment; filename="{name}"'})
```
