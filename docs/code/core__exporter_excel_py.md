# `core/exporter_excel.py` (362 lines)

Excel export with openpyxl (Section 10).

| Name | Kind | What it does |
|---|---|---|
| `status_color` | function | Return the fill color of a status text (None when it is not a status). |
| `export_file_name` | function | Return QAForge_<ProjectName>_<YYYYMMDD_HHMM>.xlsx. |
| `available_sections` | function | Return which sections have data to export. |
| `_write_header` | function | Write a styled header row (bold white on indigo). |
| `_write_rows` | function | Write data rows with borders, wrapping and status fills; return the next row. |
| `_fit_columns` | function | Fit the column widths to their content (at most 60). |
| `_table_sheet` | function | Create a sheet with one main table: frozen header, auto-filter, fitted columns. |
| `_summary_sheet` | function | Write the Summary sheet. |
| `_requirement_rows` | function | Rows of the Requirements sheet (one per field or decision table). |
| `_analysis_rows` | function | Rows of the BVA Analysis and EP Analysis sheets. |
| `_decision_table_sheet` | function | Write every decision table in classic format, followed by its simplified table. |
| `_test_case_rows` | function | Rows of the Test Cases sheet. |
| `_gap_sheet` | function | Write the Gap Check sheet: main table, wrong expected results, not matched. |
| `_website_sheets` | function | Write the Website Links, Website Images and Website Issues sheets. |
| `export_excel` | function | Return the project as a formatted .xlsx workbook. |

## Code

```python
"""Excel export with openpyxl (Section 10)."""
from __future__ import annotations

import io
from datetime import datetime
from typing import Any, Iterable, Sequence

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.worksheet import Worksheet

from core import bva, decision_table as dt, ep
from core.models import (AltStatus, LinkCategory, Project, Technique, TestType, WebsiteCheck)
from core.testcase_generator import field_rule_text, format_test_data
from core.validators import MSG_V23

SECTION_TEST_CASES = "test_cases"
SECTION_GAP = "gap"
SECTION_WEBSITE = "website"
ALL_SECTIONS = frozenset({SECTION_TEST_CASES, SECTION_GAP, SECTION_WEBSITE})

SHEET_SUMMARY = "Summary"
SHEET_REQUIREMENTS = "Requirements"
SHEET_BVA = "BVA Analysis"
SHEET_EP = "EP Analysis"
SHEET_DT = "Decision Tables"
SHEET_TEST_CASES = "Test Cases"
SHEET_GAP = "Gap Check"
SHEET_LINKS = "Website Links"
SHEET_IMAGES = "Website Images"
SHEET_ISSUES = "Website Issues"
SHEET_ORDER = (SHEET_SUMMARY, SHEET_REQUIREMENTS, SHEET_BVA, SHEET_EP, SHEET_DT,
               SHEET_TEST_CASES, SHEET_GAP, SHEET_LINKS, SHEET_IMAGES, SHEET_ISSUES)

COLOR_HEADER = "4F46E5"
COLOR_GREEN = "DCFCE7"
COLOR_RED = "FEE2E2"
COLOR_AMBER = "FEF3C7"
COLOR_GREY = "F1F5F9"
TITLE_SIZE = 18
MAX_COLUMN_WIDTH = 60
MIN_COLUMN_WIDTH = 8
WRAP_FROM_LENGTH = 40

GREEN_WORDS = ("valid", "covered", "ok", "redirect")
RED_WORDS = ("invalid", "missing", "broken", "unreachable", "server error")
AMBER_WORDS = ("blocked", "empty")
GREY_WORDS = ("skipped",)

CATEGORY_TEXT = {
    LinkCategory.OK: "OK",
    LinkCategory.REDIRECT: "Redirect",
    LinkCategory.BROKEN_4XX: "Broken (4xx)",
    LinkCategory.BROKEN_5XX: "Broken (5xx server error)",
    LinkCategory.BLOCKED: "Blocked",
    LinkCategory.UNREACHABLE: "Unreachable",
    LinkCategory.SKIPPED: "Skipped",
}
ALT_TEXT = {AltStatus.OK: "OK", AltStatus.EMPTY: "Empty", AltStatus.MISSING: "Missing"}

_HEADER_FONT = Font(bold=True, color="FFFFFF")
_HEADER_FILL = PatternFill("solid", start_color=COLOR_HEADER, end_color=COLOR_HEADER)
_THIN = Side(style="thin", color="CBD5E1")
_BORDER = Border(left=_THIN, right=_THIN, top=_THIN, bottom=_THIN)


def status_color(text: Any) -> str | None:
    """Return the fill color of a status text (None when it is not a status)."""
    word = str(text or "").strip().lower()
    if not word:
        return None
    for words, color in ((RED_WORDS, COLOR_RED), (AMBER_WORDS, COLOR_AMBER),
                         (GREY_WORDS, COLOR_GREY), (GREEN_WORDS, COLOR_GREEN)):
        if any(word.startswith(candidate) for candidate in words):
            return color
    return None


def export_file_name(project: Project, when: datetime | None = None) -> str:
    """Return QAForge_<ProjectName>_<YYYYMMDD_HHMM>.xlsx."""
    stamp = (when or datetime.now()).strftime("%Y%m%d_%H%M")
    name = "_".join((project.name or "Project").split()) or "Project"
    return f"QAForge_{name}_{stamp}.xlsx"


def available_sections(project: Project) -> dict[str, bool]:
    """Return which sections have data to export."""
    return {
        SECTION_TEST_CASES: bool(project.requirements or project.test_cases),
        SECTION_GAP: project.gap_result is not None,
        SECTION_WEBSITE: bool(project.website_checks),
    }


def _write_header(sheet: Worksheet, row: int, headers: Sequence[str]) -> None:
    """Write a styled header row (bold white on indigo)."""
    for column, text in enumerate(headers, start=1):
        cell = sheet.cell(row=row, column=column, value=text)
        cell.font = _HEADER_FONT
        cell.fill = _HEADER_FILL
        cell.border = _BORDER
        cell.alignment = Alignment(vertical="center", wrap_text=True)


def _write_rows(sheet: Worksheet, start_row: int, rows: Iterable[Sequence[Any]],
                status_columns: Sequence[int] = ()) -> int:
    """Write data rows with borders, wrapping and status fills; return the next row."""
    row_number = start_row
    for values in rows:
        for column, value in enumerate(values, start=1):
            cell = sheet.cell(row=row_number, column=column, value=value)
            cell.border = _BORDER
            long_text = isinstance(value, str) and (len(value) > WRAP_FROM_LENGTH or "\n" in value)
            cell.alignment = Alignment(vertical="top", wrap_text=long_text)
            if column in status_columns:
                color = status_color(value)
                if color:
                    cell.fill = PatternFill("solid", start_color=color, end_color=color)
        row_number += 1
    return row_number


def _fit_columns(sheet: Worksheet) -> None:
    """Fit the column widths to their content (at most 60)."""
    widths: dict[int, int] = {}
    for row in sheet.iter_rows():
        for cell in row:
            if cell.value is None:
                continue
            longest = max(len(line) for line in str(cell.value).split("\n"))
            if cell.font is not None and cell.font.size and cell.font.size >= TITLE_SIZE:
                continue
            widths[cell.column] = max(widths.get(cell.column, 0), longest)
    for column, width in widths.items():
        sheet.column_dimensions[get_column_letter(column)].width = max(
            MIN_COLUMN_WIDTH, min(MAX_COLUMN_WIDTH, width + 2))


def _table_sheet(workbook: Workbook, title: str, headers: Sequence[str],
                 rows: list[Sequence[Any]], status_columns: Sequence[int] = ()) -> Worksheet:
    """Create a sheet with one main table: frozen header, auto-filter, fitted columns."""
    sheet = workbook.create_sheet(title)
    _write_header(sheet, 1, headers)
    last_row = _write_rows(sheet, 2, rows, status_columns) - 1
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{max(last_row, 1)}"
    _fit_columns(sheet)
    return sheet


def _summary_sheet(workbook: Workbook, project: Project, sections: set[str],
                   website_check: WebsiteCheck | None) -> None:
    """Write the Summary sheet."""
    sheet = workbook.create_sheet(SHEET_SUMMARY)
    title = sheet.cell(row=1, column=1, value="QA Forge Summary")
    title.font = Font(bold=True, size=TITLE_SIZE, color=COLOR_HEADER)
    rows: list[tuple[str, Any]] = [
        ("Project", project.name),
        ("Description", project.description),
        ("Exported on", datetime.now().strftime("%Y-%m-%d %H:%M")),
    ]
    if SECTION_TEST_CASES in sections:
        cases = project.test_cases
        rows += [
            ("Requirements", len(project.requirements)),
            ("Test cases", len(cases)),
            ("BVA test cases", sum(1 for c in cases if "BVA" in c.technique)),
            ("EP test cases", sum(1 for c in cases if "EP" in c.technique)),
            ("Decision-table test cases",
             sum(1 for c in cases if c.technique == Technique.DECISION_TABLE.value)),
            ("Manual test cases", sum(1 for c in cases if c.technique == Technique.MANUAL.value)),
            ("Positive test cases", sum(1 for c in cases if c.test_type == TestType.POSITIVE)),
            ("Negative test cases", sum(1 for c in cases if c.test_type == TestType.NEGATIVE)),
        ]
    gap = project.gap_result
    if SECTION_GAP in sections and gap is not None:
        rows += [
            ("Gap coverage %", gap.coverage_pct),
            ("Gap verdict", gap.verdict.value),
            ("Gap summary", gap.banner),
            ("Tester tests read / matched", f"{gap.tests_total} / {gap.tests_matched}"),
            ("Items covered / total", f"{gap.items_covered} / {len(gap.items)}"),
            ("Wrong expected results", len(gap.mismatches)),
        ]
    if SECTION_WEBSITE in sections and website_check is not None:
        rows += [
            ("Website URL", "Built-in test page" if website_check.is_test_page else website_check.url),
            ("Website verdict", website_check.verdict.value),
            ("Website problems", len(website_check.problems) + sum(
                1 for issue in website_check.issues if issue.severity == "problem")),
            ("Average load time (s)", round(website_check.timing.average_ms / 1000, 2)),
            ("Website summary", website_check.summary),
        ]
    for offset, (label, value) in enumerate(rows, start=3):
        label_cell = sheet.cell(row=offset, column=1, value=label)
        label_cell.font = Font(bold=True)
        label_cell.border = _BORDER
        value_cell = sheet.cell(row=offset, column=2, value=value)
        value_cell.border = _BORDER
        value_cell.alignment = Alignment(vertical="top", wrap_text=True, horizontal="left")
    sheet.column_dimensions["A"].width = 30
    sheet.column_dimensions["B"].width = MAX_COLUMN_WIDTH


def _requirement_rows(project: Project) -> list[Sequence[Any]]:
    """Rows of the Requirements sheet (one per field or decision table)."""
    rows: list[Sequence[Any]] = []
    for req in project.requirements:
        for spec in req.fields:
            rows.append((req.id, req.title, req.text, req.source, spec.name,
                         spec.data_type.value, field_rule_text(spec),
                         "Yes" if spec.required else "No"))
        table = req.decision_table
        if table is not None:
            rule = (f"Conditions: {', '.join(table.conditions)}. "
                    f"Actions: {', '.join(table.actions)}")
            rows.append((req.id, req.title, req.text, req.source, table.name,
                         "DECISION TABLE", rule, ""))
    return rows


def _analysis_rows(project: Project) -> tuple[list[Sequence[Any]], list[Sequence[Any]]]:
    """Rows of the BVA Analysis and EP Analysis sheets."""
    mode = str(project.settings.get("bva_mode", bva.MODE_ROBUST))
    bva_rows: list[Sequence[Any]] = []
    ep_rows: list[Sequence[Any]] = []
    for req in project.requirements:
        for spec in req.fields:
            for point in bva.generate_bva(spec, mode):
                bva_rows.append((req.id, spec.name, bva.source_label(point),
                                 bva.display_value(point.value, spec), point.expected.value,
                                 point.reason))
            for ep_class in ep.generate_ep(spec):
                ep_rows.append((req.id, spec.name, ep_class.id, ep_class.name, ep_class.kind,
                                ep_class.range_text,
                                bva.display_value(ep_class.representative, spec),
                                ep_class.expected.value, ep_class.reason))
    return bva_rows, ep_rows


def _decision_table_sheet(workbook: Workbook, project: Project) -> None:
    """Write every decision table in classic format, followed by its simplified table."""
    sheet = workbook.create_sheet(SHEET_DT)
    row = 1
    tables = [(req, req.decision_table) for req in project.requirements if req.decision_table]
    if not tables:
        sheet.cell(row=1, column=1, value="This project has no decision tables.")
    for req, table in tables:
        blocks = [(f"{req.id} {table.name} (full table)", table.rules)]
        if table.simplified_rules:
            blocks.append((f"{req.id} {table.name} (simplified: {len(table.rules)} rules → "
                           f"{len(table.simplified_rules)} rules)", table.simplified_rules))
        for title, rules in blocks:
            sheet.cell(row=row, column=1, value=title).font = Font(bold=True, size=12)
            header, rows = dt.classic_rows(table, rules)
            _write_header(sheet, row + 1, header)
            row = _write_rows(sheet, row + 2, rows) + 1
        sheet.cell(row=row, column=1, value=dt.LEGEND).font = Font(italic=True, color="64748B")
        row += 2
    _fit_columns(sheet)


def _test_case_rows(project: Project) -> list[Sequence[Any]]:
    """Rows of the Test Cases sheet."""
    return [
        (case.id, case.requirement_id, case.field_name, case.technique, case.scenario,
         case.precondition,
         "\n".join(f"{number}. {step}" for number, step in enumerate(case.steps, start=1)),
         format_test_data(case.test_data), case.expected, case.expected_text, case.reason,
         case.priority.value, case.test_type.value, case.source_label)
        for case in project.test_cases
    ]


def _gap_sheet(workbook: Workbook, project: Project) -> None:
    """Write the Gap Check sheet: main table, wrong expected results, not matched."""
    gap = project.gap_result
    assert gap is not None
    headers = ("Req", "Field", "Technique", "Item", "Value", "Expected", "Status",
               "Covered By", "TC", "Message")
    rows = [(item.requirement_id, item.field_name, item.technique, item.item_label, item.value,
             item.expected, item.status.value, ", ".join(item.covered_by), item.tc_id,
             item.message) for item in gap.items]
    sheet = _table_sheet(workbook, SHEET_GAP, headers, rows, status_columns=(6, 7))
    row = len(rows) + 4
    sheet.cell(row=row, column=1, value="Wrong expected results").font = Font(bold=True, size=12)
    _write_header(sheet, row + 1, ("Test", "Field", "Value", "You expected", "Tool expects",
                                   "Reason"))
    row = _write_rows(sheet, row + 2, [
        (m.test_id, m.field_name, m.value, m.your_expected, m.tool_expected, m.reason)
        for m in gap.mismatches], status_columns=(4, 5)) + 2
    sheet.cell(row=row, column=1, value="Not matched").font = Font(bold=True, size=12)
    _write_header(sheet, row + 1, ("Test", "Rows", "Message"))
    _write_rows(sheet, row + 2, [
        (u.test_id, ", ".join(str(n) for n in u.row_numbers), u.message) for u in gap.unmatched])
    _fit_columns(sheet)


def _website_sheets(workbook: Workbook, check: WebsiteCheck) -> None:
    """Write the Website Links, Website Images and Website Issues sheets."""
    link_rows = [(link.url, link.text, link.line, "Yes" if link.is_external else "No",
                  link.status_code, CATEGORY_TEXT[link.category], link.final_url,
                  link.response_ms, link.error) for link in check.links]
    _table_sheet(workbook, SHEET_LINKS,
                 ("URL", "Text", "Line", "External", "Status Code", "Category", "Final URL",
                  "Response ms", "Error"), link_rows, status_columns=(6,))
    image_rows = [(image.src, "(no alt attribute)" if image.alt is None else image.alt,
                   ALT_TEXT[image.alt_status], image.line, image.status_code,
                   CATEGORY_TEXT[image.category]) for image in check.images]
    _table_sheet(workbook, SHEET_IMAGES,
                 ("Src", "Alt", "Alt Status", "Line", "Status Code", "Category"),
                 image_rows, status_columns=(3, 6))
    issue_rows = [(issue.severity.capitalize(), issue.area, issue.title, issue.detail, issue.fix,
                   issue.line or "") for issue in check.issues]
    _table_sheet(workbook, SHEET_ISSUES,
                 ("Severity", "Area", "Issue", "Details", "How to fix", "Line"), issue_rows)


def export_excel(project: Project, sections: set[str] | None = None,
                 website_check: WebsiteCheck | None = None) -> bytes:
    """Return the project as a formatted .xlsx workbook.

    ``sections`` chooses what is included (test cases, gap results, website
    results). Sheets of sections that are not selected or have no data are
    left out. Raises ``ValueError`` (V23) when nothing can be exported.
    """
    wanted = set(ALL_SECTIONS if sections is None else sections)
    available = available_sections(project)
    if website_check is None and project.website_checks:
        website_check = project.website_checks[0]
    if website_check is not None:
        available[SECTION_WEBSITE] = True
    active = {section for section in wanted if available.get(section)}
    if not active:
        raise ValueError(MSG_V23)
    workbook = Workbook()
    workbook.remove(workbook.active)
    _summary_sheet(workbook, project, active, website_check)
    if SECTION_TEST_CASES in active:
        _table_sheet(workbook, SHEET_REQUIREMENTS,
                     ("ID", "Title", "Text", "Source", "Field", "Type", "Rule", "Required"),
                     _requirement_rows(project))
        bva_rows, ep_rows = _analysis_rows(project)
        _table_sheet(workbook, SHEET_BVA, ("Req", "Field", "Label", "Value", "Expected", "Reason"),
                     bva_rows, status_columns=(5,))
        _table_sheet(workbook, SHEET_EP,
                     ("Req", "Field", "Class ID", "Name", "Kind", "Range", "Representative",
                      "Expected", "Reason"), ep_rows, status_columns=(5, 8))
        _decision_table_sheet(workbook, project)
        _table_sheet(workbook, SHEET_TEST_CASES,
                     ("ID", "Req", "Field", "Technique", "Scenario", "Precondition", "Steps",
                      "Test Data", "Expected", "Expected Text", "Reason", "Priority", "Type",
                      "Source"), _test_case_rows(project), status_columns=(9,))
    if SECTION_GAP in active:
        _gap_sheet(workbook, project)
    if SECTION_WEBSITE in active and website_check is not None:
        _website_sheets(workbook, website_check)
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()
```
