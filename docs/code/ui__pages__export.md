# `ui/pages/export.py` (114 lines)

Export page (Section 10): download everything as one formatted Excel workbook.

| Name | Kind | What it does |
|---|---|---|
| `_mark_exported` | function | Download callback: tick 'Excel exported' in the sidebar checklist. |
| `_nothing_to_export` | function | V23 with buttons to the pages that create data. |
| `_section_checklist` | function | Checklist of sections; a section without data is disabled with a caption. |
| `_website_choice` | function | Selectbox to choose which website check goes into the workbook (latest by default). |
| `render` | function | Draw the Export page. |

## Code

```python
"""Export page (Section 10): download everything as one formatted Excel workbook."""
from __future__ import annotations

import streamlit as st

from core import exporter_excel
from core.models import Project, WebsiteCheck
from core.validators import MSG_V23
from ui import components as ui
from ui import state

XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
SECTIONS = (
    (exporter_excel.SECTION_TEST_CASES, "Test cases",
     "Sheets: Requirements, BVA Analysis, EP Analysis, Decision Tables, Test Cases.",
     "Add requirements first"),
    (exporter_excel.SECTION_GAP, "Gap results", "Sheet: Gap Check.", "Run the gap check first"),
    (exporter_excel.SECTION_WEBSITE, "Website results",
     "Sheets: Website Links, Website Images, Website Issues.", "Check a website first"),
)


def _mark_exported() -> None:
    """Download callback: tick 'Excel exported' in the sidebar checklist."""
    if not state.was_visited(state.VISITED_EXPORTED):
        st.toast("Excel workbook ready", icon=ui.ICON_DONE)
    state.mark_visited(state.VISITED_EXPORTED)


def _nothing_to_export() -> None:
    """V23 with buttons to the pages that create data."""
    st.error(MSG_V23, icon=ui.ICON_ERROR)
    targets = (("Add requirements", state.PAGE_REQUIREMENTS),
               ("Generate test cases", state.PAGE_TEST_CASES),
               ("Run a gap check", state.PAGE_GAP_CHECKER),
               ("Check a website", state.PAGE_WEBSITE_CHECKER))
    for column, (label, page) in zip(st.columns(len(targets)), targets):
        if column.button(label, key=f"draft_export_go_{page}", use_container_width=True):
            st.switch_page(page)


def _section_checklist(available: dict[str, bool]) -> set[str]:
    """Checklist of sections; a section without data is disabled with a caption."""
    chosen: set[str] = set()
    for column, (section, label, sheets, missing) in zip(st.columns(len(SECTIONS), gap="large"),
                                                         SECTIONS):
        has_data = available.get(section, False)
        with column:
            ticked = st.checkbox(label, value=has_data, disabled=not has_data,
                                 key=f"draft_export_{section}_{has_data}",
                                 help="Include this section in the Excel workbook.")
            st.caption(sheets if has_data else f"{missing}")
            if ticked and has_data:
                chosen.add(section)
    return chosen


def _website_choice(project: Project) -> WebsiteCheck | None:
    """Selectbox to choose which website check goes into the workbook (latest by default)."""
    checks = project.website_checks
    if not checks:
        return None
    index = st.selectbox(
        "Website check to include", range(len(checks)), index=0, key="draft_export_website",
        format_func=lambda i: (f"{'Latest · ' if i == 0 else ''}{checks[i].url} · "
                               f"{checks[i].checked_at.replace('T', ' ')} · "
                               f"{checks[i].verdict.value}"),
        help="Only one website check is exported. The latest one is chosen by default.")
    return checks[index]


def render() -> None:
    """Draw the Export page."""
    ui.page_header("", "Export", "Download your test cases, gap results and website results.")
    ui.stepper(state.STEP_EXPORT)
    project = state.get_project()
    available = exporter_excel.available_sections(project)
    if not any(available.values()):
        _nothing_to_export()
        return
    with ui.card_container():
        ui.html('<p class="atg-section-title" style="margin-top:0">Excel workbook (.xlsx)</p>'
                '<p class="atg-caption">One formatted workbook with a Summary sheet and one sheet '
                "per result: styled headers, frozen header rows, filters and colored status "
                "cells. With everything selected it has 10 sheets.</p>")
        sections = _section_checklist(available)
        website_check = None
        if exporter_excel.SECTION_WEBSITE in sections:
            website_check = _website_choice(project)
        if not sections:
            st.warning("Tick at least one section to export.", icon=ui.ICON_WARNING)
            return
        try:
            with st.status("Building the Excel workbook…") as status:
                st.write(f"Writing {len(sections)} section{'s' if len(sections) != 1 else ''}…")
                data = exporter_excel.export_excel(project, sections, website_check)
                st.write("Formatting headers, filters and status colors…")
                status.update(label="Excel workbook is ready", state="complete")
            file_name = exporter_excel.export_file_name(project)
            st.download_button("Download Excel workbook", data=data, file_name=file_name,
                               mime=XLSX_MIME, type="primary", key="draft_export_download",
                               on_click=_mark_exported,
                               help="Download the selected sections as one .xlsx file.")
            st.caption(f"File name: {file_name} · {len(data) / 1024:.0f} KB")
        except ValueError as error:
            st.error(str(error), icon=ui.ICON_ERROR)
        except Exception as error:  # pylint: disable=broad-exception-caught
            st.error(f"Could not build the Excel file: {error}", icon=ui.ICON_ERROR)
    if state.was_visited(state.VISITED_EXPORTED):
        st.success("Your Excel file was downloaded. You have finished all five steps!", icon=ui.ICON_OK)


render()
```
