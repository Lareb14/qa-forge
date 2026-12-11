# `web/routes/export.py` (62 lines)

Export page API: download everything as one formatted Excel workbook.

| Name | Kind | What it does |
|---|---|---|
| `export_page` | function | Which sections have data, the website checks to choose from and the file name. |
| `download` | function | Build the workbook with the ticked sections and send it as a download. |

## Code

```python
"""Export page API: download everything as one formatted Excel workbook."""
from __future__ import annotations

from flask import Blueprint, Response, request

from core import exporter_excel
from core.validators import MSG_V23
from web import store
from web.routes import website

bp = Blueprint("export", __name__, url_prefix="/api")

XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
SECTIONS = (
    (exporter_excel.SECTION_TEST_CASES, "Test cases",
     "Sheets: Requirements, BVA Analysis, EP Analysis, Decision Tables, Test Cases.",
     "Add requirements first"),
    (exporter_excel.SECTION_GAP, "Gap results", "Sheet: Gap Check.", "Run the gap check first"),
    (exporter_excel.SECTION_WEBSITE, "Website results",
     "Sheets: Website Links, Website Images, Website Issues.", "Check a website first"),
)


@bp.get("/export")
def export_page():
    """Which sections have data, the website checks to choose from and the file name."""
    project = store.get_project()
    available = exporter_excel.available_sections(project)
    sections = [{"id": section, "label": label, "available": bool(available.get(section)),
                 "caption": sheets if available.get(section) else missing}
                for section, label, sheets, missing in SECTIONS]
    checks = [{"index": index,
               # result and time first: a long address is what gets cut off in a narrow box
               "label": f"{'Latest · ' if index == 0 else ''}{check.verdict.value} · "
                        f"{check.checked_at.replace('T', ' ')} · {website.shown_address(check)}"}
              for index, check in enumerate(project.website_checks)]
    return store.ok(sections=sections, checks=checks, any=any(available.values()),
                    empty_message=MSG_V23, project_name=project.name,
                    file_name=exporter_excel.export_file_name(project),
                    exported=bool(store.extra().get("exported")))


@bp.get("/export/download")
def download():
    """Build the workbook with the ticked sections and send it as a download."""
    project = store.get_project()
    available = exporter_excel.available_sections(project)
    sections = {name for name in request.args.get("sections", "").split(",")
                if available.get(name)}
    if not sections:
        return store.fail("Tick at least one section to export.")
    checks = project.website_checks
    index = request.args.get("website", 0, type=int)
    check = checks[index] if 0 <= index < len(checks) else None
    try:
        data = exporter_excel.export_excel(project, sections, check)
    except Exception as error:  # pylint: disable=broad-exception-caught
        return store.fail(f"Could not build the Excel file: {error}")
    store.extra()["exported"] = True
    return Response(data, mimetype=XLSX_MIME, headers={
        "Content-Disposition": f'attachment; filename="{exporter_excel.export_file_name(project)}"'})
```
