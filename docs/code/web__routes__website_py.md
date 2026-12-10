# `web/routes/website.py` (237 lines)

Website Checker page API.

| Name | Kind | What it does |
|---|---|---|
| `_short` | function | Shorten a long URL for the progress text. |
| `_category_text` | function | Category description of the core without emoji. |
| `_test_page_url` | function | Start the built-in test site once and return its address. |
| `_run_job` | function | Background thread: run the check and store the result in the project. |
| `start_check` | function | Validate the address and start a check in the background. |
| `progress` | function | How far the running check is. |
| `_problem` | function | One row of the 'All issues' tab that belongs to a link or an image. |
| `_issues` | function | Page-quality issues of one severity. |
| `_all_issues` | function | Problems, warnings and suggestions of the 'All issues' tab. |
| `_links` | function | Links table; the browser filters it by category, search text and 'skipped'. |
| `_images` | function | Images table and the notes about alt text. |
| `check_json` | function | Everything the page shows for one website check. |
| `website_page` | function | Option defaults, the history and the result of the chosen check. |
| `download` | function | Excel file with the Summary and the three Website sheets of one check. |

## Code

```python
"""Website Checker page API.

A check can take a while (every link is requested), so it runs in a background
thread.  The browser starts it with POST /api/website/check and then asks
GET /api/website/progress every half second until it is finished.
"""
from __future__ import annotations

import os
import threading
from typing import Any

from flask import Blueprint, Response, request

from core import exporter_excel, page_audit, test_site_server, website_checker
from core.models import AltStatus, LinkCategory, WebsiteCheck
from core.validators import normalize_url
from web import store, view

bp = Blueprint("website", __name__, url_prefix="/api")

XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
MAX_URL_SHOWN = 70
DEFAULT_LOAD_RUNS = 1
RATING_KINDS = {website_checker.RATING_FAST: "valid", website_checker.RATING_OK: "primary",
                website_checker.RATING_SLOW: "warn"}

_JOBS: dict[str, dict[str, Any]] = {}
_TEST_SERVER: dict[str, Any] = {}
_LOCK = threading.Lock()


def _short(url: str) -> str:
    """Shorten a long URL for the progress text."""
    return url if len(url) <= MAX_URL_SHOWN else url[:MAX_URL_SHOWN - 1] + "…"


def _category_text(category, status_code, final_url, error) -> str:
    """Category description of the core without emoji."""
    return view.plain(website_checker.describe_category(category, status_code, final_url, error))


def _test_page_url() -> str:
    """Start the built-in test site once and return its address."""
    with _LOCK:
        if "server" not in _TEST_SERVER:
            _TEST_SERVER["server"] = test_site_server.start_test_server()
        return _TEST_SERVER["server"].url


def _run_job(sid: str, url: str, options: dict[str, Any]) -> None:
    """Background thread: run the check and store the result in the project."""
    job = _JOBS[sid]

    def report(done: int, total: int, current_url: str) -> None:
        job.update(done=done, total=total, text=f"Checking link {done} of {total}: "
                                                f"{_short(current_url)}")
    try:
        check = website_checker.check_website(url, options, progress=report)
        project = store.project_of(sid)
        project.add_website_check(check)
        store.save_project(sid)
        job.update(state="done", message=f"Website checked: {website_checker.BANNERS[check.verdict]}")
    except website_checker.WebsiteCheckError as error:
        job.update(state="error", error=str(error))
    except Exception as error:  # pylint: disable=broad-exception-caught
        job.update(state="error", error=f"The website check failed: {error}")


@bp.post("/website/check")
def start_check():
    """Validate the address and start a check in the background."""
    data = request.get_json(silent=True) or {}
    sid = store.session_id()
    if _JOBS.get(sid, {}).get("state") == "running":
        return store.fail("A website check is already running. Please wait for it to finish.")
    info = ""
    if data.get("test_page"):
        try:
            url = _test_page_url()
        except Exception as error:  # pylint: disable=broad-exception-caught
            return store.fail(f"Could not start the built-in test page: {error}")
    else:
        address = normalize_url(str(data.get("url", "")))
        if address.errors:
            return store.fail(address.errors)
        url, info = address.url, address.info
    options = {**website_checker.DEFAULT_OPTIONS, "load_runs": DEFAULT_LOAD_RUNS,
               **(data.get("options") or {})}
    store.get_project()  # make sure the project of this browser is loaded
    _JOBS[sid] = {"state": "running", "done": 0, "total": 0, "text": f"Opening {_short(url)} …"}
    if os.environ.get("VERCEL"):
        _run_job(sid, url, options)   # Vercel stops background work, so finish it right here
    else:
        threading.Thread(target=_run_job, args=(sid, url, options), daemon=True).start()
    return store.ok(url=url, info=info)


@bp.get("/website/progress")
def progress():
    """How far the running check is."""
    job = _JOBS.get(store.session_id()) or {"state": "idle"}
    return store.ok(**job)


# ----------------------------------------------------------------------------------- result
def _problem(kind: str, target: str, line: int, message: str, badge: str) -> dict[str, Any]:
    """One row of the 'All issues' tab that belongs to a link or an image."""
    return {"badge": kind, "kind": badge, "target": target, "where": f"line {line}",
            "detail": message, "fix": ""}


def _issues(check: WebsiteCheck, severity: str, badge: str) -> list[dict[str, Any]]:
    """Page-quality issues of one severity."""
    return [{"badge": issue.title, "kind": badge, "target": "",
             "where": (f"line {issue.line} · " if issue.line else "") + issue.area,
             "detail": issue.detail, "fix": issue.fix}
            for issue in check.issues if issue.severity == severity]


def _all_issues(check: WebsiteCheck) -> dict[str, Any]:
    """Problems, warnings and suggestions of the 'All issues' tab."""
    bad = website_checker.PROBLEM_CATEGORIES
    problems, warnings = [], []
    for link in check.links:
        text = _category_text(link.category, link.status_code, link.final_url, link.error)
        if link.category in bad:
            problems.append(_problem("Broken link", link.url, link.line, text, "invalid"))
        elif link.category == LinkCategory.BLOCKED:
            warnings.append(_problem("Blocked link", link.url, link.line, text, "warn"))
    for image in check.images:
        alt_text = website_checker.describe_alt(image.alt_status, image.line)
        if image.category in bad:
            problems.append(_problem("Broken image", image.src, image.line, _category_text(
                image.category, image.status_code, image.src, image.error), "invalid"))
        if image.alt_status == AltStatus.MISSING:
            problems.append(_problem("Missing alt text", image.src, image.line, alt_text, "invalid"))
        elif image.alt_status == AltStatus.EMPTY:
            warnings.append(_problem("Empty alt text", image.src, image.line, alt_text, "warn"))
    problems += _issues(check, page_audit.SEVERITY_PROBLEM, "invalid")
    warnings += _issues(check, page_audit.SEVERITY_WARNING, "warn")
    other = [text for text in check.warnings
             if not text.startswith(("Blocked", "Empty alt"))] + list(check.notes)
    return {"problems": problems, "problems_total": website_checker.total_problems(check),
            "warnings": warnings, "warnings_total": website_checker.total_warnings(check),
            "tips": _issues(check, page_audit.SEVERITY_TIP, "muted"), "notes": other}


def _links(check: WebsiteCheck) -> dict[str, Any]:
    """Links table; the browser filters it by category, search text and 'skipped'."""
    rows = [{"url": link.url, "text": link.text, "line": link.line,
             "external": "Yes" if link.is_external else "No",
             "status": "" if link.status_code is None else str(link.status_code),
             "category": view.status_text(link.category),
             "detail": _category_text(link.category, link.status_code, link.final_url, link.error),
             "ms": link.response_ms} for link in check.links]
    present = [view.status_text(category) for category in LinkCategory
               if any(link.category == category for link in check.links)]
    return {"rows": rows, "categories": present, "skipped": view.status_text(LinkCategory.SKIPPED)}


def _images(check: WebsiteCheck) -> dict[str, Any]:
    """Images table and the notes about alt text."""
    rows = [[image.src, "(no alt attribute)" if image.alt is None else image.alt,
             view.status_text(image.alt_status), image.line,
             _category_text(image.category, image.status_code, image.src, image.error)]
            for image in check.images]
    notes = [("Problem: " if image.alt_status == AltStatus.MISSING else "Notice: ")
             + website_checker.describe_alt(image.alt_status, image.line)
             for image in check.images if image.alt_status != AltStatus.OK]
    return {"table": view.table(["Src", "Alt", "Alt status", "Line", "Status"], rows,
                                ["Alt status", "Status"]), "notes": notes}


def check_json(check: WebsiteCheck) -> dict[str, Any]:
    """Everything the page shows for one website check."""
    timing = check.timing
    problems = website_checker.total_problems(check)
    warnings = website_checker.total_warnings(check)
    checked = sum(1 for link in check.links if link.category != LinkCategory.SKIPPED)
    return {
        "caption": f"{check.url} · checked {check.checked_at.replace('T', ' ')}",
        "verdict": check.verdict.value, "banner": website_checker.BANNERS[check.verdict],
        "metrics": [
            {"label": "Problems", "value": problems, "icon": "error",
             "kind": "invalid" if problems else "valid"},
            {"label": "Warnings", "value": warnings, "icon": "warning",
             "kind": "warn" if warnings else "valid"},
            {"label": "Links checked", "value": checked, "icon": "link", "kind": ""},
            {"label": "Avg load", "value": f"{timing.average_ms / 1000:.2f} s", "icon": "speed",
             "kind": RATING_KINDS.get(timing.rating, "primary")}],
        "summary": check.summary, "issues": _all_issues(check), "links": _links(check),
        "images": _images(check),
        "load": {"runs": list(timing.runs_ms), "average": timing.average_ms,
                 "fast_ms": website_checker.FAST_MS, "ok_ms": website_checker.OK_MS,
                 "chips": [[f"Average: {timing.average_ms} ms ({timing.rating})",
                            RATING_KINDS.get(timing.rating, "")],
                           [f"Fastest: {timing.min_ms} ms", ""],
                           [f"Slowest: {timing.max_ms} ms", ""],
                           [f"First byte: {timing.first_byte_ms} ms", ""],
                           [f"Page size: {timing.page_size_kb} KB", ""]]},
    }


@bp.get("/website")
def website_page():
    """Option defaults, the history and the result of the chosen check."""
    project = store.get_project()
    checks = project.website_checks
    index = min(max(request.args.get("index", 0, type=int), 0), max(len(checks) - 1, 0))
    history = [{"index": number, "verdict": view.badge(check.verdict), "url": _short(check.url),
                "caption": f"{check.checked_at.replace('T', ' ')} · "
                           f"{website_checker.total_problems(check)} problems · avg load "
                           f"{check.timing.average_ms / 1000:.2f} s"}
               for number, check in enumerate(checks)]
    return store.ok(
        defaults={**website_checker.DEFAULT_OPTIONS, "load_runs": DEFAULT_LOAD_RUNS},
        ranges=website_checker.OPTION_RANGES, history=history, index=index,
        result=check_json(checks[index]) if checks else None)


@bp.get("/website/download")
def download():
    """Excel file with the Summary and the three Website sheets of one check."""
    project = store.get_project()
    checks = project.website_checks
    index = request.args.get("index", 0, type=int)
    if not 0 <= index < len(checks):
        return store.fail("Check a website first.")
    try:
        data = exporter_excel.export_excel(project, {exporter_excel.SECTION_WEBSITE}, checks[index])
    except Exception as error:  # pylint: disable=broad-exception-caught
        return store.fail(f"Could not build the Excel file: {error}")
    name = exporter_excel.export_file_name(project).replace(".xlsx", "_website.xlsx")
    return Response(data, mimetype=XLSX_MIME, headers={
        "Content-Disposition": f'attachment; filename="{name}"'})
```
