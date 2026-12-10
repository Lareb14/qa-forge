# `ui/pages/gap_checker.py` (380 lines)

Gap Checker page (Section 8.7): compare the tester's own tests with the generated values.

| Name | Kind | What it does |
|---|---|---|
| `_use_sample` | function | Button callback: put the sample file into the paste box and read it. |
| `_input_changed` | function | Widget callback: the tester changed the input, so the sample is no longer the source. |
| `_read_input` | function | Read the tester's tests from the sample file, the upload or the paste box. |
| `_source_name` | function | Return the name of the input source (stored in the gap result). |
| `_input_card` | function | Card 1: paste or upload the tester's test cases. Returns True when Read was clicked. |
| `_compare_card` | function | Card 2: choose the requirements and the BVA mode. Returns (ids, mode). |
| `_preview` | function | Preview table of the parsed tests with the caption and the warnings. |
| `_donut` | function | Donut of covered vs missing items with the percentage in the middle. |
| `_coverage_cards` | function | Per-field coverage cards, three per row. |
| `_missing_list` | function | Missing-item sentences grouped by field (optionally only some techniques). |
| `_result_tabs` | function | The five result tabs. |
| `_results` | function | Everything below the Check button: banner, donut, chips, cards, tabs, download. |
| `_run_check` | function | Read the input again (so it matches the selection) and run the gap check. |
| `render` | function | Draw the Gap Checker page. |

## Code

```python
"""Gap Checker page (Section 8.7): compare the tester's own tests with the generated values."""
from __future__ import annotations

import plotly.graph_objects as go
import streamlit as st

from core import bva, exporter_excel, gap_checker, project_io, test_import
from core.models import CoverageStatus, GapResult, Project, Technique
from core.validators import MSG_V26
from ui import components as ui
from ui import state
from ui.styles import COLOR_DANGER, COLOR_MUTED, COLOR_PRIMARY, COLOR_SUCCESS

KEY_TEXT = "draft_gap_text"
KEY_FILE = "draft_gap_file"
KEY_SOURCE = "draft_gap_source"
KEY_READ = "draft_gap_read"
KEY_REQS = "draft_gap_reqs"
KEY_REQ_OPTIONS = "draft_gap_req_options"
KEY_MODE = "draft_gap_mode"
SOURCE_SAMPLE = "sample"
SOURCE_INPUT = "input"
CARDS_PER_ROW = 3
PASTE_HEIGHT = 260
DONUT_HEIGHT = 260
DONUT_HOLE = 0.7
DONUT_CENTER_SIZE = 28
PLACEHOLDER = ("Test ID,Field,Value,Expected\n"
               "T1,Age,17,Invalid\n"
               "T2,Age,18,Valid\n"
               "T3,Valid Username,Yes,Login Success\n"
               "T3,Valid Password,No,Login Success")
MODES = {"Robust (6 edge values)": bva.MODE_ROBUST, "Normal (4 edge values)": bva.MODE_NORMAL}
FORMATS_HELP = """
**Format A: table with Field / Value / Expected (long format).** One value per row.
Rows with the same Test ID form one test.

```
Test ID,Field,Value,Expected
T1,Age,17,Invalid
T2,Age,18,Valid
T3,Valid Username,Yes,Login Success
T3,Valid Password,No,Login Success
```

**Format B: one column per field (wide format).** Each row is one test.

```
Test ID,Valid Username,Valid Password,Expected
T1,Yes,Yes,Login Success
T2,Yes,No,Show Error
```

**Format C: lines (no header).** One test per line, `Field = value`, several pairs
separated by `;`, optional expected result after `->`, `=>` or `→`.

```
Age = 17 -> Invalid
Age = 18 -> Valid
Valid Username = Yes; Valid Password = No -> Show Error
```

**Special values**

| Text in the value cell | Means |
|---|---|
| `(empty)` or a blank cell | the empty string |
| `(spaces)` | a single space |
| `len=8`, `length: 8`, `8 chars`, `8 characters` | text fields only: a value of that length |
| any other text | the literal value |

**Expected results:** Valid = valid, pass, accept, success, ok, true, yes, positive ·
Invalid = invalid, fail, reject, error, false, no, negative. For decision tables write the
action name. A blank expected result is fine: coverage still counts.

Columns may be separated by commas, tabs (pasted from Excel) or semicolons.
"""


def _use_sample() -> None:
    """Button callback: put the sample file into the paste box and read it."""
    try:
        st.session_state[KEY_TEXT] = project_io.SAMPLE_TESTS_PATH.read_text(encoding="utf-8")
        st.session_state[KEY_SOURCE] = SOURCE_SAMPLE
        st.session_state[KEY_READ] = True
    except OSError as error:
        st.session_state.setdefault("flash", []).append(
            ("error", f"Could not open the sample file: {error}"))


def _input_changed() -> None:
    """Widget callback: the tester changed the input, so the sample is no longer the source."""
    st.session_state[KEY_SOURCE] = SOURCE_INPUT
    st.session_state["gap_input"] = None


def _read_input(project: Project, requirement_ids: list[str]) -> test_import.ImportResult:
    """Read the tester's tests from the sample file, the upload or the paste box."""
    names = gap_checker.known_names(project, requirement_ids)
    if st.session_state.get(KEY_SOURCE) == SOURCE_SAMPLE:
        path = project_io.SAMPLE_TESTS_PATH
        return test_import.read_tests(file_bytes=path.read_bytes(), file_name=path.name,
                                      known_names=names)
    uploaded = st.session_state.get(KEY_FILE)
    if uploaded is not None:
        return test_import.read_tests(file_bytes=uploaded.getvalue(), file_name=uploaded.name,
                                      known_names=names)
    return test_import.read_tests(text=st.session_state.get(KEY_TEXT, ""), known_names=names)


def _source_name() -> str:
    """Return the name of the input source (stored in the gap result)."""
    if st.session_state.get(KEY_SOURCE) == SOURCE_SAMPLE:
        return project_io.SAMPLE_TESTS_PATH.name
    uploaded = st.session_state.get(KEY_FILE)
    return uploaded.name if uploaded is not None else "pasted text"


def _input_card() -> bool:
    """Card 1: paste or upload the tester's test cases. Returns True when Read was clicked."""
    with ui.card_container("1 · Your test cases"):
        paste_tab, upload_tab = st.tabs(["Paste", "Upload"])
        with paste_tab:
            st.text_area("Paste your test cases", key=KEY_TEXT, height=PASTE_HEIGHT,
                         placeholder=PLACEHOLDER, on_change=_input_changed,
                         help="Paste a table copied from Excel or CSV, or lines such as "
                              "'Age = 17 -> Invalid'.")
        with upload_tab:
            st.file_uploader("Upload a .csv or .xlsx file (max 1 MB)", type=["csv", "xlsx"],
                             key=KEY_FILE, on_change=_input_changed,
                             help="The first sheet is read; the first non-empty row is the header.")
        read_col, sample_col, template_col = st.columns(3)
        clicked = read_col.button("Read test cases", key="draft_gap_read_btn",
                                  use_container_width=True,
                                  help="Read the pasted or uploaded test cases and show a preview.")
        sample_col.button("Try sample file", key="draft_gap_sample_btn", on_click=_use_sample,
                          use_container_width=True,
                          help="Load a sample file with deliberate gaps (for the demo project).")
        template_col.download_button("Download template", data=test_import.TEMPLATE_CSV,
                                     file_name="autotestgen_test_template.csv", mime="text/csv",
                                     key="draft_gap_template", use_container_width=True,
                                     help="A CSV file with the Field / Value / Expected header.")
        with st.expander("Accepted formats"):
            st.markdown(FORMATS_HELP)
    return clicked


def _compare_card(project: Project) -> tuple[list[str], str]:
    """Card 2: choose the requirements and the BVA mode. Returns (ids, mode)."""
    titles = {req.id: f"{req.id} · {req.title}" for req in project.requirements}
    options = list(titles)
    if KEY_REQS not in st.session_state or st.session_state.get(KEY_REQ_OPTIONS) != options:
        st.session_state[KEY_REQS] = list(options)  # default: all (also after the list changes)
        st.session_state[KEY_REQ_OPTIONS] = list(options)
    labels = list(MODES)
    default_mode = str(project.settings.get("bva_mode", bva.MODE_ROBUST))
    default_index = list(MODES.values()).index(default_mode) if default_mode in MODES.values() else 0
    with ui.card_container("2 · Compare with"):
        left, right = st.columns([3, 2], gap="large")
        ids = left.multiselect("Requirements", options, key=KEY_REQS,
                               format_func=lambda req_id: titles.get(req_id, req_id),
                               help="Only the rules of these requirements are compared.")
        label = right.radio("BVA mode", labels, index=default_index, key=KEY_MODE,
                            horizontal=True,
                            help="Robust also expects the invalid values just outside the range.")
    return ids, MODES[label]


def _preview(imported: test_import.ImportResult) -> None:
    """Preview table of the parsed tests with the caption and the warnings."""
    ui.section_title("Preview of your test cases")
    rows = [{
        "Test": test.test_id,
        "Rows": ", ".join(str(n) for n in test.row_numbers),
        "Values": "; ".join(f"{name} = {bva.display_value(value)}"
                            for name, value in test.values.items()),
        "Expected": test.expected_raw,
    } for test in imported.tests]
    st.dataframe(rows, use_container_width=True, hide_index=True, height=240)
    st.caption(imported.caption)
    if imported.warnings:
        st.warning("\n\n".join(imported.warnings), icon=ui.ICON_WARNING)


def _donut(result: GapResult) -> go.Figure:
    """Donut of covered vs missing items with the percentage in the middle."""
    figure = go.Figure(go.Pie(
        labels=["Covered", "Missing"], values=[result.items_covered, result.items_missing],
        hole=DONUT_HOLE, sort=False,
        marker={"colors": [COLOR_SUCCESS, COLOR_DANGER], "line": {"color": "rgba(128,128,128,.35)", "width": 1}},
        textinfo="label+value", hovertemplate="%{label}: %{value} items<extra></extra>"))
    figure.update_layout(
        template=ui.ATG_TEMPLATE, height=DONUT_HEIGHT,
        margin={"l": 10, "r": 10, "t": 20, "b": 20}, showlegend=False,
        annotations=[{"text": f"<b>{result.coverage_pct}%</b>", "showarrow": False,
                      "font": {"size": DONUT_CENTER_SIZE, "color": COLOR_PRIMARY,
                               "weight": 800}},
                     {"text": "covered", "showarrow": False, "yshift": -26,
                      "font": {"size": 12, "color": COLOR_MUTED}}])
    return figure


def _coverage_cards(result: GapResult) -> None:
    """Per-field coverage cards, three per row."""
    ui.section_title("Coverage per field", help="How many generated values of each field you tested.")
    fields = result.per_field
    for start in range(0, len(fields), CARDS_PER_ROW):
        columns = st.columns(CARDS_PER_ROW, gap="large")
        for column, coverage in zip(columns, fields[start:start + CARDS_PER_ROW]):
            if coverage.rules_total:
                detail = f"Rules {coverage.rules_covered}/{coverage.rules_total}"
            else:
                detail = (f"BVA {coverage.bva_covered}/{coverage.bva_total} · "
                          f"EP {coverage.ep_covered}/{coverage.ep_total}")
            body = (f'<div class="atg-caption">{ui.esc(coverage.requirement_id)}</div>'
                    f"{ui.progress_bar_html(coverage.percent)}"
                    f'<div><b>{coverage.percent}%</b> '
                    f'<span class="atg-caption">· {ui.esc(detail)}</span></div>')
            with column:
                ui.card(coverage.field_name, body)


def _missing_list(result: GapResult, techniques: tuple[str, ...] | None) -> None:
    """Missing-item sentences grouped by field (optionally only some techniques)."""
    shown = False
    for coverage in result.per_field:
        items = [item for item in result.items
                 if item.field_name == coverage.field_name
                 and item.requirement_id == coverage.requirement_id
                 and item.status == CoverageStatus.MISSING
                 and (techniques is None or item.technique in techniques)]
        if not items:
            continue
        lines = ""
        if coverage.note:
            lines += f'<div class="atg-list-item"><b>{ui.esc(coverage.note)}</b></div>'
        for item in items:
            kind = "warn" if item.technique == Technique.DECISION_TABLE.value else "primary"
            lines += (f'<div class="atg-list-item">{ui.badge(item.technique, kind)} '
                      f"{ui.esc(item.message)}</div>")
        label = (f"{coverage.field_name} ({coverage.requirement_id}) · "
                 f"{len(items)} missing")
        with st.expander(label, expanded=not shown):
            ui.html(lines)
        shown = True
    if not shown:
        st.success("Nothing is missing here. Well done!", icon=ui.ICON_OK)


def _result_tabs(result: GapResult) -> None:
    """The five result tabs."""
    missing, groups, wrong, unmatched, everything = st.tabs([
        "Missing values", "Untested groups", "Wrong expected results",
        "Not matched", "All items"])
    with missing:
        _missing_list(result, None)
    with groups:
        _missing_list(result, (Technique.EP.value, Technique.DECISION_TABLE.value))
    with wrong:
        if result.mismatches:
            st.dataframe(ui.style_status([{
                "Test": m.test_id, "Field": m.field_name, "Value": m.value,
                "You expected": m.your_expected, "Tool expects": m.tool_expected,
                "Reason": m.reason} for m in result.mismatches]),
                use_container_width=True, hide_index=True)
        else:
            st.success("All of your expected results agree with the rules.", icon=ui.ICON_OK)
    with unmatched:
        if result.unmatched:
            st.dataframe([{
                "Test": u.test_id, "Rows": ", ".join(str(n) for n in u.row_numbers),
                "Message": u.message} for u in result.unmatched],
                use_container_width=True, hide_index=True)
        else:
            st.success("Every test was matched to a rule.", icon=ui.ICON_OK)
        if result.warnings:
            st.warning("\n\n".join(result.warnings), icon=ui.ICON_WARNING)
    with everything:
        only_missing = st.toggle("Show only missing", key="draft_gap_only_missing",
                                 help="Hide the items that your tests already cover.")
        rows = [{
            "Req": item.requirement_id, "Field": item.field_name, "Technique": item.technique,
            "Item": item.item_label, "Value": item.value, "Expected": item.expected,
            "Status": ui.status_text(item.status), "Covered by": ", ".join(item.covered_by),
            "TC": item.tc_id, "Message": item.message,
        } for item in result.items
            if not only_missing or item.status == CoverageStatus.MISSING]
        st.dataframe(ui.style_status(rows), use_container_width=True, hide_index=True,
                     height=420)


def _results(project: Project, result: GapResult) -> None:
    """Everything below the Check button: banner, donut, chips, cards, tabs, download."""
    ui.section_title("Result")
    st.caption(f"Checked {result.checked_at.replace('T', ' ')} · source: "
               f"{result.source_name or 'unknown'}")
    ui.verdict_banner(result.verdict, result.banner)
    left, right = st.columns([2, 3], gap="large")
    with left:
        with ui.card_container("Coverage"):
            st.plotly_chart(_donut(result), use_container_width=True, theme=None,
                            config=ui.PLOT_CONFIG, key="draft_gap_donut")
    with right:
        ui.chips([
            f"Tests read: {result.tests_total}",
            f"Tests matched: {result.tests_matched}",
            (f"Items covered: {result.items_covered}", "valid"),
            (f"Items missing: {result.items_missing}", "invalid" if result.items_missing else "valid"),
            (f"Wrong expected: {len(result.mismatches)}",
             "warn" if result.mismatches else "valid"),
        ])
        try:
            data = exporter_excel.export_excel(project, {exporter_excel.SECTION_GAP})
            st.download_button(
                "Download gap results (Excel)", data=data,
                file_name=exporter_excel.export_file_name(project).replace(".xlsx", "_gaps.xlsx"),
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                key="draft_gap_download", help="An Excel file with the Summary and Gap Check sheets.")
        except Exception as error:  # pylint: disable=broad-exception-caught
            st.error(f"Could not build the Excel file: {error}", icon=ui.ICON_ERROR)
    _coverage_cards(result)
    _result_tabs(result)


def _run_check(project: Project, requirement_ids: list[str], mode: str) -> None:
    """Read the input again (so it matches the selection) and run the gap check."""
    imported = _read_input(project, requirement_ids)
    st.session_state["gap_input"] = imported
    if imported.errors:
        return
    with st.status("Checking for gaps…", expanded=True) as status:
        st.write(f"Read {len(imported.tests)} test cases…")
        st.write("Comparing with edge values, groups and rules…")
        result = gap_checker.check_gaps(project, imported.tests, requirement_ids, mode,
                                        source_name=_source_name())
        st.write(f"{result.items_covered} of {result.items_covered + result.items_missing} "
                 "items are covered.")
        status.update(label="Gap check finished", state="complete", expanded=False)
    project.gap_result = result
    project.touch()
    st.toast(f"Gap check finished: {result.coverage_pct}% covered", icon=ui.ICON_OK)


def render() -> None:
    """Draw the Gap Checker page."""
    ui.page_header("", "Gap Checker",
                   "Paste or upload your own test cases and see which values you missed.")
    ui.stepper(state.STEP_GAP_CHECK)
    project = state.get_project()
    if not project.requirements:
        ui.empty_state("", "Nothing to compare with yet", MSG_V26,
                       "Go to Requirements", state.PAGE_REQUIREMENTS, key="gap_empty_btn")
        return
    read_clicked = _input_card()
    requirement_ids, mode = _compare_card(project)
    try:
        if read_clicked or st.session_state.pop(KEY_READ, False):
            st.session_state["gap_input"] = _read_input(project, requirement_ids)
        check_clicked = st.button("Check for Gaps", type="primary", key="draft_gap_check_btn",
                                  help="Compare your test cases with the generated values.")
        if check_clicked:
            _run_check(project, requirement_ids, mode)
        imported = st.session_state.get("gap_input")
        if imported is not None:
            if imported.errors:
                ui.show_errors(imported.errors)
            else:
                _preview(imported)
    except Exception as error:  # pylint: disable=broad-exception-caught
        st.error(f"Something went wrong while checking your test cases: {error}", icon=ui.ICON_ERROR)
    if project.gap_result is not None:
        try:
            _results(project, project.gap_result)
        except Exception as error:  # pylint: disable=broad-exception-caught
            st.error(f"Could not show the gap result: {error}", icon=ui.ICON_ERROR)
    ui.next_step_button("Next: Export", state.PAGE_EXPORT)


render()
```
