# `tests/test_exporter_excel.py` (239 lines)

Excel export (Section 10).

19 test functions.

## Code

```python
"""Excel export (Section 10)."""
from __future__ import annotations

import io
from datetime import datetime

import pytest
from openpyxl import load_workbook

from core import exporter_excel as ex
from core import validators as v
from core.models import Project

SHEETS = ["Summary", "Requirements", "BVA Analysis", "EP Analysis", "Decision Tables",
          "Test Cases", "Gap Check", "Website Links", "Website Images", "Website Issues"]


def open_book(data):
    return load_workbook(io.BytesIO(data))


def fill(cell):
    return cell.fill.start_color.rgb[-6:] if cell.fill.fill_type == "solid" else None


@pytest.fixture(scope="module")
def book(_full_demo_base):
    return open_book(ex.export_excel(_full_demo_base))


def test_ten_sheets_in_order(book):
    assert book.sheetnames == SHEETS
    assert list(ex.SHEET_ORDER) == SHEETS


def test_header_style(book):
    for name in SHEETS[1:4] + SHEETS[5:]:
        cell = book[name]["A1"]
        assert fill(cell) == "4F46E5", name
        assert cell.font.bold and cell.font.color.rgb[-6:] == "FFFFFF"
        assert cell.border.left.style == "thin"


def test_frozen_header_and_auto_filter(book):
    for name in SHEETS[1:4] + SHEETS[5:]:
        assert book[name].freeze_panes == "A2", name
        assert book[name].auto_filter.ref.startswith("A1:"), name
    assert book["Test Cases"].auto_filter.ref == "A1:N58"


def test_headers(book):
    def header(name):
        return [c.value for c in book[name][1]]

    assert header("Requirements") == ["ID", "Title", "Text", "Source", "Field", "Type", "Rule",
                                      "Required"]
    assert header("BVA Analysis") == ["Req", "Field", "Label", "Value", "Expected", "Reason"]
    assert header("EP Analysis") == ["Req", "Field", "Class ID", "Name", "Kind", "Range",
                                     "Representative", "Expected", "Reason"]
    assert header("Test Cases") == ["ID", "Req", "Field", "Technique", "Scenario", "Precondition",
                                    "Steps", "Test Data", "Expected", "Expected Text", "Reason",
                                    "Priority", "Type", "Source"]
    assert header("Gap Check") == ["Req", "Field", "Technique", "Item", "Value", "Expected",
                                   "Status", "Covered By", "TC", "Message"]
    assert header("Website Links") == ["URL", "Text", "Line", "External", "Status Code",
                                       "Category", "Final URL", "Response ms", "Error"]
    assert header("Website Images") == ["Src", "Alt", "Alt Status", "Line", "Status Code",
                                        "Category"]


def test_row_counts_match_the_data(book, _full_demo_base):
    project = _full_demo_base
    assert book["Requirements"].max_row == 1 + 7
    assert book["BVA Analysis"].max_row == 1 + 18
    assert book["EP Analysis"].max_row == 1 + 29
    assert book["Test Cases"].max_row == 1 + len(project.test_cases) == 58
    check = project.website_checks[0]
    assert book["Website Links"].max_row == 1 + len(check.links) == 9
    assert book["Website Issues"].max_row == 1 + len(check.issues) == 13
    assert book["Website Issues"]["A2"].value == "Problem"
    assert book["Website Images"].max_row == 1 + len(check.images) == 5
    gap = book["Gap Check"]
    statuses = [gap.cell(row=r, column=7).value for r in range(2, 61)]
    assert statuses.count("Covered") == 18 and statuses.count("Missing") == 41


def test_content_samples(book):
    cases = book["Test Cases"]
    assert cases["A2"].value == "TC-001" and cases["I2"].value == "Invalid"
    assert cases["G2"].value.startswith("1. Open the Age validation form.\n2. ")
    assert cases["H2"].value == "Age = 17"
    reqs = book["Requirements"]
    assert [reqs.cell(row=r, column=7).value for r in (2, 3, 6)] == [
        "18 to 60", "length 8 to 16", "BSCS, BSSE, BSIT"]
    assert book["BVA Analysis"]["C2"].value == "Min-1 (just below lower limit)"


def test_status_fills(book):
    bva = book["BVA Analysis"]
    assert bva["E2"].value == "Invalid" and fill(bva["E2"]) == "FEE2E2"
    assert bva["E3"].value == "Valid" and fill(bva["E3"]) == "DCFCE7"
    gap = book["Gap Check"]
    by_status = {gap.cell(row=r, column=7).value: fill(gap.cell(row=r, column=7))
                 for r in range(2, 61)}
    assert by_status == {"Covered": "DCFCE7", "Missing": "FEE2E2"}
    links = book["Website Links"]
    link_fills = {links.cell(row=r, column=6).value: fill(links.cell(row=r, column=6))
                  for r in range(2, links.max_row + 1)}
    assert link_fills == {"OK": "DCFCE7", "Redirect": "DCFCE7", "Broken (4xx)": "FEE2E2",
                          "Broken (5xx server error)": "FEE2E2", "Blocked": "FEF3C7",
                          "Skipped": "F1F5F9"}
    images = book["Website Images"]
    alt_fills = {images.cell(row=r, column=3).value: fill(images.cell(row=r, column=3))
                 for r in range(2, images.max_row + 1)}
    assert alt_fills == {"OK": "DCFCE7", "Missing": "FEE2E2", "Empty": "FEF3C7"}


def test_status_color_helper():
    assert ex.status_color("Valid") == "DCFCE7" and ex.status_color("Invalid") == "FEE2E2"
    assert ex.status_color("Unreachable") == "FEE2E2" and ex.status_color("Blocked") == "FEF3C7"
    assert ex.status_color("Skipped") == "F1F5F9"
    assert ex.status_color("Login Success") is None and ex.status_color("") is None


def test_summary_sheet(book):
    summary = book["Summary"]
    assert summary["A1"].value == "QA Forge Summary"
    assert summary["A1"].font.size == 18 and summary["A1"].font.bold
    values = {summary.cell(row=r, column=1).value: summary.cell(row=r, column=2).value
              for r in range(3, summary.max_row + 1)}
    assert values["Project"] == "Student Registration System"
    assert values["Requirements"] == 7 and values["Test cases"] == 57
    assert values["Decision-table test cases"] == 12
    assert values["Positive test cases"] + values["Negative test cases"] == 57
    assert values["Gap coverage %"] == 30.5 and values["Gap verdict"] == "BAD"
    assert values["Website verdict"] == "BAD" and values["Website problems"] == 9
    assert values["Website URL"].startswith("http://127.0.0.1:")


def test_gap_sheet_extra_tables(book):
    gap = book["Gap Check"]
    column_a = [gap.cell(row=r, column=1).value for r in range(1, gap.max_row + 1)]
    wrong = column_a.index("Wrong expected results") + 1
    assert wrong == 59 + 4  # main table, then two empty rows
    assert column_a[60] is None and column_a[61] is None
    assert [c.value for c in gap[wrong + 1]][:6] == ["Test", "Field", "Value", "You expected",
                                                     "Tool expects", "Reason"]
    assert fill(gap.cell(row=wrong + 1, column=1)) == "4F46E5"
    assert gap.cell(row=wrong + 2, column=1).value == "T3"
    not_matched = column_a.index("Not matched") + 1
    assert [c.value for c in gap[not_matched + 1]][:3] == ["Test", "Rows", "Message"]
    assert gap.cell(row=not_matched + 2, column=1).value == "T15"
    assert gap.cell(row=not_matched + 2, column=2).value == "16"


def test_decision_tables_sheet(book):
    sheet = book["Decision Tables"]
    column_a = [sheet.cell(row=r, column=1).value for r in range(1, sheet.max_row + 1)]
    assert column_a[0] == "REQ-006 Login (full table)"
    assert "REQ-006 Login (simplified: 4 rules → 3 rules)" in column_a
    assert "REQ-007 Scholarship (simplified: 8 rules → 5 rules)" in column_a
    assert "C1: Valid Username" in column_a and "A2: Show Error" in column_a
    assert [c.value for c in sheet[2]][:5] == [None, "R1", "R2", "R3", "R4"] or \
        [c.value for c in sheet[2]][:5] == ["", "R1", "R2", "R3", "R4"]
    assert fill(sheet["B2"]) == "4F46E5"


def test_column_widths_capped_and_wrapping(book):
    cases = book["Test Cases"]
    widths = [dimension.width for dimension in cases.column_dimensions.values()]
    assert widths and max(widths) <= 60
    assert cases["G2"].alignment.wrap_text is True
    assert cases["A2"].border.top.style == "thin"


def test_unselected_sections_left_out(full_demo):
    def names(sections):
        return open_book(ex.export_excel(full_demo, sections)).sheetnames

    assert names({ex.SECTION_GAP}) == ["Summary", "Gap Check"]
    assert names({ex.SECTION_WEBSITE}) == ["Summary", "Website Links", "Website Images",
                                           "Website Issues"]
    assert names({ex.SECTION_TEST_CASES}) == SHEETS[:6]
    assert names({ex.SECTION_GAP, ex.SECTION_WEBSITE}) == ["Summary"] + SHEETS[6:]
    assert names(None) == SHEETS


def test_sections_without_data_left_out(demo_project, generated_project):
    assert open_book(ex.export_excel(demo_project)).sheetnames == SHEETS[:7]
    assert open_book(ex.export_excel(generated_project)).sheetnames == SHEETS[:6]
    assert ex.available_sections(generated_project) == {
        ex.SECTION_TEST_CASES: True, ex.SECTION_GAP: False, ex.SECTION_WEBSITE: False}


def test_explicit_website_check_is_used(demo_project, full_demo):
    check = full_demo.website_checks[0]
    data = ex.export_excel(demo_project, {ex.SECTION_WEBSITE}, check)
    assert open_book(data).sheetnames == ["Summary", "Website Links", "Website Images",
                                          "Website Issues"]


def test_v23_nothing_to_export(generated_project):
    with pytest.raises(ValueError) as error:
        ex.export_excel(Project())
    assert str(error.value) == v.MSG_V23
    with pytest.raises(ValueError):
        ex.export_excel(generated_project, {ex.SECTION_GAP})
    with pytest.raises(ValueError):
        ex.export_excel(generated_project, set())


def test_project_without_decision_tables():
    from conftest import int_field
    from core.testcase_generator import apply_generation, requirement_from_field
    project = Project(name="Small")
    project.add_requirement(requirement_from_field(int_field()))
    apply_generation(project)
    book = open_book(ex.export_excel(project))
    assert book.sheetnames == SHEETS[:6]
    assert book["Decision Tables"]["A1"].value == "This project has no decision tables."
    assert book["Test Cases"].max_row == 13


def test_file_name():
    project = Project(name="Student Registration System")
    assert ex.export_file_name(project, datetime(2026, 12, 8, 23, 5)) == (
        "QAForge_Student_Registration_System_20261208_2305.xlsx")
    assert ex.export_file_name(Project(name=""), datetime(2026, 1, 2, 3, 4)) == (
        "QAForge_Project_20260102_0304.xlsx")
    assert ex.export_file_name(project).endswith(".xlsx")


def test_export_is_fast(_full_demo_base):
    import time
    start = time.perf_counter()
    data = ex.export_excel(_full_demo_base)
    assert time.perf_counter() - start < 5.0
    assert data[:2] == b"PK"
```
