# `ui/pages/website_checker.py` (407 lines)

Website Checker page (Section 9.6): links, images, load time and page quality.

| Name | Kind | What it does |
|---|---|---|
| `_use_test_page` | function | Button callback: start the built-in test site (once per session) and check it. |
| `_header_card` | function | Header card with the address and the two buttons. Returns True to start a check. |
| `_options` | function | Options expander: what to check and the limits. |
| `_short` | function | Shorten a long URL for the progress text. |
| `_run_check` | function | Validate the address, run the check with a progress bar and store the result. |
| `_counts` | function | Numbers of the metric row. |
| `_metric_row` | function | Problems · Warnings · Links checked · Avg load time. |
| `_problem_line` | function | One row of the Problems tab. |
| `_issue_lines` | function | Rows of the page-quality issues of one severity. |
| `_problems_tab` | function | One list of all problems, followed by the warnings and the suggestions. |
| `_links_tab` | function | Links table with category filter, search box and 'Show skipped' toggle. |
| `_images_tab` | function | Images table. |
| `_load_chart` | function | Horizontal bar per run, a dashed average line and Fast / OK / Slow zones. |
| `_load_tab` | function | Load-time numbers and a small bar chart of each run. |
| `_results` | function | Verdict banner, metric row, summary and the result tabs. |
| `_history` | function | History expander: the last five checks, each with a View button. |
| `render` | function | Draw the Website Checker page. |
| `_category_text` | function | Return the category description of the core without emoji. |

## Code

```python
"""Website Checker page (Section 9.6): links, images, load time and page quality."""
from __future__ import annotations

from typing import Any

import plotly.graph_objects as go
import streamlit as st

from core import exporter_excel, page_audit, test_site_server, website_checker
from core.models import AltStatus, LinkCategory, Project, WebsiteCheck
from core.validators import normalize_url
from ui import components as ui
from ui import state
from ui.styles import (COLOR_ACCENT, COLOR_DANGER, COLOR_DANGER_BG, COLOR_PRIMARY, COLOR_SUCCESS,
                       COLOR_SUCCESS_BG, COLOR_TEXT, COLOR_WARNING, COLOR_WARNING_BG)

KEY_URL = "draft_web_url"
KEY_RUN = "draft_web_run"
KEY_ERROR = "draft_web_error"
CAUTION = ("The checker sends a request to every link on the page. "
           "Only check sites you are allowed to test.")
LOAD_NOTE = ("This is the time to download the page's HTML. It does not include images, "
             "styles or scripts, so a browser may take longer.")
MAX_URL_SHOWN = 70
CHART_HEIGHT = 240
FAST_LIMIT_MS = 1000
OK_LIMIT_MS = 3000
AXIS_HEADROOM = 1.35
RATING_COLORS = {website_checker.RATING_FAST: COLOR_SUCCESS, website_checker.RATING_OK: COLOR_PRIMARY,
                 website_checker.RATING_SLOW: COLOR_WARNING}
RATING_KINDS = {website_checker.RATING_FAST: "valid", website_checker.RATING_OK: "primary",
                website_checker.RATING_SLOW: "warn"}
CATEGORY_LABELS = {category: ui.status_text(category) for category in LinkCategory}


def _use_test_page() -> None:
    """Button callback: start the built-in test site (once per session) and check it."""
    try:
        server = st.session_state.get("test_server")
        if server is None:
            server = test_site_server.start_test_server()
            st.session_state["test_server"] = server
        st.session_state[KEY_URL] = server.url
        st.session_state[KEY_RUN] = True
    except Exception as error:  # pylint: disable=broad-exception-caught
        st.session_state[KEY_ERROR] = f"Could not start the built-in test page: {error}"


def _header_card() -> bool:
    """Header card with the address and the two buttons. Returns True to start a check."""
    with ui.card_container("Website address"):
        st.text_input("Website address", key=KEY_URL, placeholder="https://example.com",
                      help="The address of the one page to check, e.g. https://example.com.")
        with st.container(horizontal=True):
            clicked = st.button("Check Website", type="primary", key="draft_web_check_btn",
                                help="Open the page and check its links, images and load time.")
            st.button("Try the built-in test page", key="draft_web_test_btn",
                      on_click=_use_test_page,
                      help="Check a small local page with deliberate problems. No internet needed.")
        st.caption(f"{CAUTION}")
    return clicked


def _options() -> dict[str, Any]:
    """Options expander: what to check and the limits."""
    defaults = website_checker.DEFAULT_OPTIONS
    ranges = website_checker.OPTION_RANGES
    with st.expander("Options"):
        first, second, third = st.columns(3)
        options: dict[str, Any] = {
            "check_links": first.checkbox(
                "Check links", value=defaults["check_links"], key="draft_web_opt_links",
                help="Request every link on the page and report the broken ones."),
            "check_images": second.checkbox(
                "Check images", value=defaults["check_images"], key="draft_web_opt_images",
                help="Request every image on the page and report the broken ones."),
            "include_external": third.checkbox(
                "Include external links", value=defaults["include_external"],
                key="draft_web_opt_external", help="Also check links that go to other websites."),
        }
        options["check_quality"] = st.checkbox(
            "Check page quality (accessibility, SEO, security, HTML mistakes)",
            value=defaults["check_quality"], key="draft_web_opt_quality",
            help="Also look for form fields without labels, duplicate ids, missing title, "
                 "broken CSS or JavaScript files, unsafe links and similar mistakes.")
        first, second, third = st.columns(3)
        options["max_links"] = first.slider(
            "Max links", ranges["max_links"][0], ranges["max_links"][1],
            int(defaults["max_links"]), step=10, key="draft_web_opt_max",
            help="Links after this number are skipped.")
        options["timeout_s"] = second.slider(
            "Timeout (s)", ranges["timeout_s"][0], ranges["timeout_s"][1],
            int(defaults["timeout_s"]), key="draft_web_opt_timeout",
            help="How long to wait for each request before giving up.")
        options["load_runs"] = third.slider(
            "Load-time runs", ranges["load_runs"][0], ranges["load_runs"][1],
            int(defaults["load_runs"]), key="draft_web_opt_runs",
            help="How many times the page is downloaded to measure the load time.")
    return options


def _short(url: str) -> str:
    """Shorten a long URL for the progress text."""
    return url if len(url) <= MAX_URL_SHOWN else url[:MAX_URL_SHOWN - 1] + "…"


def _run_check(project: Project, options: dict[str, Any]) -> None:
    """Validate the address, run the check with a progress bar and store the result."""
    address = normalize_url(st.session_state.get(KEY_URL, ""))
    if address.errors:
        ui.show_errors(address.errors)
        return
    if address.info:
        st.info(address.info, icon=ui.ICON_INFO)
    progress_bar = st.progress(0.0, text=f"Opening {_short(address.url)} …")

    def progress(done: int, total: int, current_url: str) -> None:
        progress_bar.progress(done / total if total else 1.0,
                     text=f"Checking link {done} of {total}: {_short(current_url)}")

    try:
        check = website_checker.check_website(address.url, options, progress=progress)
    except website_checker.WebsiteCheckError as error:
        progress_bar.empty()
        st.error(str(error), icon=ui.ICON_ERROR)
        return
    progress_bar.empty()
    project.add_website_check(check)
    st.session_state["website_view"] = 0
    st.toast(f"Website checked: {website_checker.BANNERS[check.verdict]}", icon=ui.ICON_OK)


def _counts(check: WebsiteCheck) -> dict[str, int]:
    """Numbers of the metric row."""
    problems = website_checker.PROBLEM_CATEGORIES
    return {
        "links": sum(1 for link in check.links if link.category != LinkCategory.SKIPPED),
        "broken": sum(1 for link in check.links if link.category in problems),
        "blocked": sum(1 for link in check.links if link.category == LinkCategory.BLOCKED),
        "images": len(check.images),
        "missing_alt": sum(1 for image in check.images if image.alt_status == AltStatus.MISSING),
    }


def _metric_row(check: WebsiteCheck) -> None:
    """Problems · Warnings · Links checked · Avg load time."""
    counts = _counts(check)
    problems = website_checker.total_problems(check)
    warnings = website_checker.total_warnings(check)
    ui.metric_row([
        ("", problems, "Problems", COLOR_DANGER if problems else COLOR_SUCCESS),
        ("", warnings, "Warnings", COLOR_WARNING if warnings else COLOR_SUCCESS),
        ("", counts["links"], "Links checked"),
        ("", f"{check.timing.average_ms / 1000:.2f} s", "Avg load",
         RATING_COLORS.get(check.timing.rating, COLOR_PRIMARY)),
    ])


def _problem_line(kind: str, target: str, line: int, message: str, badge_kind: str) -> str:
    """One row of the Problems tab."""
    return (f'<div class="atg-list-item">{ui.badge(kind, badge_kind)} {ui.pill(target)} '
            f'<span class="atg-caption">line {line}</span><br>{ui.esc(message)}</div>')


def _issue_lines(check: WebsiteCheck, severity: str, badge_kind: str) -> str:
    """Rows of the page-quality issues of one severity."""
    lines = ""
    for issue in check.issues:
        if issue.severity != severity:
            continue
        where = f"line {issue.line} · " if issue.line else ""
        lines += (f'<div class="atg-list-item">{ui.badge(issue.title, badge_kind)} '
                  f'<span class="atg-caption">{where}{ui.esc(issue.area)}</span><br>'
                  f"{ui.esc(issue.detail)}<br>"
                  f'<span class="atg-caption">Fix: {ui.esc(issue.fix)}</span></div>')
    return lines


def _problems_tab(check: WebsiteCheck) -> None:
    """One list of all problems, followed by the warnings and the suggestions."""
    problems = website_checker.PROBLEM_CATEGORIES
    lines = ""
    for link in check.links:
        if link.category in problems:
            lines += _problem_line("Broken link", link.url, link.line, _category_text(
                link.category, link.status_code, link.final_url, link.error), "invalid")
    for image in check.images:
        if image.category in problems:
            lines += _problem_line("Broken image", image.src, image.line,
                                   _category_text(
                                       image.category, image.status_code, image.src, image.error),
                                   "invalid")
        if image.alt_status == AltStatus.MISSING:
            lines += _problem_line("Missing alt text", image.src, image.line,
                                   website_checker.describe_alt(image.alt_status, image.line),
                                   "invalid")
    lines += _issue_lines(check, page_audit.SEVERITY_PROBLEM, "invalid")
    if lines:
        ui.card(f"Problems ({website_checker.total_problems(check)})", lines, "invalid")
    else:
        st.success("No problems were found on this page.", icon=ui.ICON_OK)
    warnings = ""
    for link in check.links:
        if link.category == LinkCategory.BLOCKED:
            warnings += _problem_line("Blocked link", link.url, link.line,
                                      _category_text(
                                          link.category, link.status_code, link.final_url,
                                          link.error), "warn")
    for image in check.images:
        if image.alt_status == AltStatus.EMPTY:
            warnings += _problem_line("Empty alt text", image.src, image.line,
                                      website_checker.describe_alt(image.alt_status,
                                                                         image.line), "warn")
    warnings += _issue_lines(check, page_audit.SEVERITY_WARNING, "warn")
    if warnings:
        ui.card(f"Warnings ({website_checker.total_warnings(check)})", warnings, "warn")
    tips = _issue_lines(check, page_audit.SEVERITY_TIP, "muted")
    if tips:
        count = website_checker.issue_count(check, page_audit.SEVERITY_TIP)
        ui.card(f"Suggestions ({count})", tips)
    other = [text for text in check.warnings
             if not text.startswith(("Blocked", "Empty alt"))] + list(check.notes)
    for text in other:
        st.warning(text, icon=ui.ICON_WARNING)


def _links_tab(check: WebsiteCheck) -> None:
    """Links table with category filter, search box and 'Show skipped' toggle."""
    present = [c for c in LinkCategory if any(link.category == c for link in check.links)]
    left, middle, right = st.columns([2, 2, 1])
    chosen = left.multiselect("Category", present, key="draft_web_filter",
                              format_func=lambda c: CATEGORY_LABELS[c],
                              help="Show only links of these categories (empty = all).")
    search = middle.text_input("Search", key="draft_web_search", placeholder="part of a URL or text",
                               help="Search in the URL and the link text.").strip().lower()
    show_skipped = right.toggle("Show skipped", key="draft_web_skipped",
                                help="Also list links that were not checked (mailto:, #top ...).")
    rows = []
    for link in check.links:
        if link.category == LinkCategory.SKIPPED and not show_skipped \
                and LinkCategory.SKIPPED not in chosen:
            continue
        if chosen and link.category not in chosen:
            continue
        if search and search not in link.url.lower() and search not in link.text.lower():
            continue
        rows.append({
            "URL": link.url, "Text": link.text, "Line": link.line,
            "External": "Yes" if link.is_external else "No",
            "Status": "" if link.status_code is None else str(link.status_code),
            "Category": _category_text(
                link.category, link.status_code, link.final_url, link.error),
            "Time ms": link.response_ms,
        })
    if rows:
        st.dataframe(ui.style_status(rows), use_container_width=True, hide_index=True,
                     column_config={"URL": st.column_config.TextColumn("URL", width="large")})
    else:
        st.info("No links match the filters.", icon=ui.ICON_INFO)
    st.caption(f"{len(rows)} of {len(check.links)} links shown.")


def _images_tab(check: WebsiteCheck) -> None:
    """Images table."""
    if not check.images:
        st.info("This page has no images.", icon=ui.ICON_INFO)
        return
    st.dataframe(ui.style_status([{
        "Src": image.src,
        "Alt": "(no alt attribute)" if image.alt is None else image.alt,
        "Alt status": ui.status_text(image.alt_status),
        "Line": image.line,
        "Status": _category_text(image.category, image.status_code,
                                                    image.src, image.error),
    } for image in check.images]), use_container_width=True, hide_index=True)
    for image in check.images:
        if image.alt_status != AltStatus.OK:
            icon = "Problem" if image.alt_status == AltStatus.MISSING else "Notice"
            st.caption(f"{icon}: {website_checker.describe_alt(image.alt_status, image.line)}")


def _load_chart(timing: Any) -> go.Figure:
    """Horizontal bar per run, a dashed average line and Fast / OK / Slow zones."""
    runs = list(timing.runs_ms)
    axis_end = max(max(runs, default=0), timing.average_ms, 1) * AXIS_HEADROOM
    figure = go.Figure(go.Bar(
        y=[f"Run {number}" for number in range(1, len(runs) + 1)], x=runs, orientation="h",
        marker={"color": COLOR_PRIMARY, "cornerradius": 6}, width=0.5,
        text=[f"{ms} ms" for ms in runs], textposition="outside",
        textfont={"color": COLOR_TEXT}, cliponaxis=False,
        hovertemplate="%{y}: %{x} ms<extra></extra>"))
    zones = ((0, FAST_LIMIT_MS, COLOR_SUCCESS_BG), (FAST_LIMIT_MS, OK_LIMIT_MS, COLOR_WARNING_BG),
             (OK_LIMIT_MS, max(axis_end, OK_LIMIT_MS), COLOR_DANGER_BG))
    for x0, x1, color in zones:
        if x0 < axis_end:
            figure.add_vrect(x0=x0, x1=min(x1, axis_end), fillcolor=color, opacity=0.6,
                             line_width=0, layer="below")
    figure.add_vline(x=timing.average_ms, line_dash="dash", line_color=COLOR_TEXT, line_width=2,
                     annotation_text=f"avg {timing.average_ms} ms",
                     annotation_position="top", annotation_font_color=COLOR_TEXT)
    figure.update_layout(template=ui.ATG_TEMPLATE, height=CHART_HEIGHT,
                         margin={"l": 60, "r": 30, "t": 30, "b": 40},
                         xaxis={"title": "ms", "range": [0, axis_end], "showgrid": False},
                         yaxis={"autorange": "reversed", "showgrid": False})
    return figure


def _load_tab(check: WebsiteCheck) -> None:
    """Load-time numbers and a small bar chart of each run."""
    timing = check.timing
    ui.chips([
        (f"Average: {timing.average_ms} ms ({timing.rating})", RATING_KINDS.get(timing.rating, "")),
        f"Fastest: {timing.min_ms} ms", f"Slowest: {timing.max_ms} ms",
        f"First byte: {timing.first_byte_ms} ms", f"Page size: {timing.page_size_kb} KB",
    ])
    with ui.card_container("Load time of each run"):
        st.plotly_chart(_load_chart(timing), use_container_width=True, theme=None, config=ui.PLOT_CONFIG,
                        key="draft_web_load_chart")
        st.caption("Fast up to 1 s · OK up to 3 s · Slow above 3 s · "
                   "dashed line = average.")
    st.caption(LOAD_NOTE)


def _results(project: Project, check: WebsiteCheck) -> None:
    """Verdict banner, metric row, summary and the result tabs."""
    ui.section_title("Result")
    st.caption(f"{check.url} · checked {check.checked_at.replace('T', ' ')}")
    ui.verdict_banner(check.verdict, website_checker.BANNERS[check.verdict])
    _metric_row(check)
    ui.card("Summary", f"<p>{ui.esc(check.summary)}</p>", "primary")
    problems, links, images, load = st.tabs(["All issues", "Links", "Images", "Load time"])
    with problems:
        _problems_tab(check)
    with links:
        _links_tab(check)
    with images:
        _images_tab(check)
    with load:
        _load_tab(check)
    try:
        data = exporter_excel.export_excel(project, {exporter_excel.SECTION_WEBSITE}, check)
        st.download_button(
            "Download website results (Excel)", data=data,
            file_name=exporter_excel.export_file_name(project).replace(".xlsx", "_website.xlsx"),
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            key="draft_web_download",
            help="An Excel file with the Summary, Website Links, Website Images and Website "
                 "Issues sheets.")
    except Exception as error:  # pylint: disable=broad-exception-caught
        st.error(f"Could not build the Excel file: {error}", icon=ui.ICON_ERROR)


def _history(project: Project, viewed: int) -> None:
    """History expander: the last five checks, each with a View button."""
    with st.expander(f"History (last {len(project.website_checks)} checks)"):
        for index, check in enumerate(project.website_checks):
            info, button = st.columns([5, 1])
            current = " · viewing" if index == viewed else ""
            info.markdown(
                f"{ui.status_badge(check.verdict)} **{ui.esc(_short(check.url))}**<br>"
                f'<span class="atg-caption">{ui.esc(check.checked_at.replace("T", " "))} · '
                f"{website_checker.total_problems(check)} problems · avg load "
                f"{check.timing.average_ms / 1000:.2f} s{current}</span>",
                unsafe_allow_html=True)
            if button.button("View", key=f"draft_web_view_{index}", use_container_width=True,
                             help="Show the results of this check."):
                st.session_state["website_view"] = index
                st.rerun()


def render() -> None:
    """Draw the Website Checker page."""
    ui.page_header("", "Website Checker",
                   "Check one web page for broken links, image, accessibility, security and HTML "
                   "mistakes, and load time.")
    project = state.get_project()
    clicked = _header_card()
    options = _options()
    error = st.session_state.pop(KEY_ERROR, None)
    if error:
        st.error(error, icon=ui.ICON_ERROR)
    if clicked or st.session_state.pop(KEY_RUN, False):
        try:
            _run_check(project, options)
        except Exception as problem:  # pylint: disable=broad-exception-caught
            st.error(f"The website check failed: {problem}", icon=ui.ICON_ERROR)
    checks = project.website_checks
    if not checks:
        ui.empty_state("", "No website checked yet",
                       "Enter an address above and click Check Website, or try the built-in "
                       "test page to see a result with deliberate problems.")
        return
    viewed = min(max(int(st.session_state.get("website_view") or 0), 0), len(checks) - 1)
    try:
        _results(project, checks[viewed])
        _history(project, viewed)
    except Exception as problem:  # pylint: disable=broad-exception-caught
        st.error(f"Could not show the website result: {problem}", icon=ui.ICON_ERROR)


def _category_text(*args, **kwargs) -> str:
    """Return the category description of the core without emoji."""
    return ui.plain(website_checker.describe_category(*args, **kwargs))


render()
```
