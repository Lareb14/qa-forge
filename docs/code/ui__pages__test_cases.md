# `ui/pages/test_cases.py` (324 lines)

Test Cases page: generate, filter, edit, add manual test cases and delete.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun. |
| `generate` | function | Generate the test cases and show the toast and banner. |
| `render_toolbar` | function | Toolbar card: generation options and the Generate button. |
| `render_chips` | function | Summary chips: Total, Positive, Negative, High, Medium, Low. |
| `render_filters` | function | Filters (folded until one is used); returns the test cases that match. |
| `cases_frame` | function | Build the main table. |
| `render_table` | function | Main table; Scenario, Expected and Reason can be edited. |
| `render_detail` | function | Detail card of one test case, including the numbered steps. |
| `parse_test_data` | function | Read key=value lines into a dictionary. |
| `manual_type` | function | POSITIVE when the expected result is Valid or the first action of the table. |
| `render_manual_form` | function | Expander with the form for a manual test case. |
| `render_delete` | function | Delete selected test cases (multiselect + confirmation). |
| `render` | function | Render the Test Cases page. |

## Code

```python
"""Test Cases page: generate, filter, edit, add manual test cases and delete."""
from __future__ import annotations

import pandas as pd
import streamlit as st

from core import bva
from core.models import Expected, Priority, Project, Technique, TestCase, TestType
from core.test_import import parse_expected
from core.testcase_generator import (GenerationOptions, add_manual_test_case, apply_generation,
                                     count_summary, format_test_data)
from core.validators import validate_can_generate
from ui import components as ui
from ui import state

MODE_LABELS = {bva.MODE_ROBUST: "Robust (6 edge values)", bva.MODE_NORMAL: "Normal (4 edge values)"}
TABLE_COLUMNS = ["ID", "Req", "Field", "Technique", "Scenario", "Test Data", "Expected", "Reason",
                 "Priority", "Type"]
EDITABLE_COLUMNS = {"Scenario": "scenario", "Expected": "expected", "Reason": "reason"}
TABLE_HEIGHT = 480
KEY_BANNER = "draft_tc_banner"
KEY_EDITOR_VERSION = "draft_tc_editor_version"
MSG_REGENERATE = "Regenerating will clear the last gap check. Continue?"
MSG_EMPTY = "No test cases yet. Add requirements first, then click Generate."
MSG_EMPTY_READY = "No test cases yet. Click Generate Test Cases above."
MSG_SCENARIO = "Scenario is required."
CHIP_KINDS = {"Positive": "valid", "Negative": "invalid", "High": "invalid", "Medium": "warn",
              "Low": "muted"}


def flash(kind: str, message: str) -> None:
    """Queue a message that is shown after the next rerun."""
    st.session_state.setdefault("flash", []).append((kind, message))


def generate(project: Project, options: GenerationOptions) -> None:
    """Generate the test cases and show the toast and banner."""
    errors = validate_can_generate(len(project.requirements))
    if errors:
        ui.show_errors(errors)
        return
    first_time = not project.test_cases
    with st.spinner("Generating test cases..."):
        count = apply_generation(project, options)
    message = (f"Generated {count} test cases from {len(project.requirements)} "
               f"requirement{'s' if len(project.requirements) != 1 else ''}")
    st.session_state[KEY_BANNER] = message
    st.session_state[KEY_EDITOR_VERSION] = st.session_state.get(KEY_EDITOR_VERSION, 0) + 1
    st.toast(message, icon=ui.ICON_OK)
    if first_time and count:
        st.toast(f"{count} test cases ready", icon=ui.ICON_DONE)


def render_toolbar(project: Project) -> None:
    """Toolbar card: generation options and the Generate button."""
    current = GenerationOptions.from_settings(project.settings)
    modes = list(MODE_LABELS)
    with ui.card_container("Generate test cases"):
        first, fifth = st.columns([3, 2], vertical_alignment="bottom")
        mode = first.selectbox(
            "BVA mode", modes, index=modes.index(current.bva_mode) if current.bva_mode in modes
            else 0, format_func=lambda item: MODE_LABELS[item], key="tc_bva_mode",
            help="Robust also tests the values just outside the limits.")
        with st.container(horizontal=True):
            include_ep = st.checkbox("Include EP", value=current.include_ep, key="tc_include_ep",
                                     help="Also create one test case per equivalence class.")
            dedupe = st.checkbox("Remove duplicates", value=current.remove_duplicates,
                                 key="tc_remove_duplicates",
                                 help="Merge BVA and EP test cases that use the same value.")
            simplified = st.checkbox(
                "Simplified decision tables", value=current.dt_use_simplified,
                key="tc_dt_simplified",
                help="Generate test cases from the simplified decision tables.")
        options = GenerationOptions(bva_mode=mode, include_ep=include_ep,
                                    remove_duplicates=dedupe, dt_use_simplified=simplified)
        with fifth:
            if project.gap_result is not None and project.requirements:
                clicked = ui.confirm_button("Generate Test Cases", "tc_generate", MSG_REGENERATE,
                                            primary=True)
            else:
                clicked = st.button("Generate Test Cases", type="primary", key="tc_generate_plain",
                                    use_container_width=True,
                                    help="Create test cases for every requirement.")
        if clicked:
            try:
                generate(project, options)
            except (ValueError, TypeError, KeyError) as error:
                st.error(f"Could not generate test cases: {error}", icon=ui.ICON_ERROR)
    banner = st.session_state.get(KEY_BANNER)
    if banner and project.test_cases:
        st.success(f"{banner}.", icon=ui.ICON_OK)


FILTER_KEYS = ("tc_f_requirement", "tc_f_field", "tc_f_technique", "tc_f_type",
               "tc_f_priority", "tc_f_search")


def render_chips(cases: list[TestCase]) -> None:
    """Summary chips: Total, Positive, Negative, High, Medium, Low."""
    ui.chips([(f"{label}: {count}", CHIP_KINDS.get(label, ""))
              for label, count in count_summary(cases).items()])


def render_filters(cases: list[TestCase]) -> list[TestCase]:
    """Filters (folded until one is used); returns the test cases that match."""
    active = any(st.session_state.get(key) for key in FILTER_KEYS)
    with st.expander("Filters and search", expanded=active):
        columns = st.columns(3) + st.columns(3)
    requirements = columns[0].multiselect(
        "Requirement", sorted({case.requirement_id for case in cases}), key="tc_f_requirement",
        help="Show only test cases of these requirements.")
    fields = columns[1].multiselect("Field", sorted({case.field_name for case in cases}),
                                    key="tc_f_field", help="Show only these fields.")
    techniques = columns[2].multiselect("Technique", sorted({case.technique for case in cases}),
                                        key="tc_f_technique", help="Show only these techniques.")
    types = columns[3].multiselect("Type", [item.value for item in TestType], key="tc_f_type",
                                   help="Positive or negative test cases.")
    priorities = columns[4].multiselect("Priority", [item.value for item in Priority],
                                        key="tc_f_priority", help="Show only these priorities.")
    search = columns[5].text_input("Search", key="tc_f_search", placeholder="e.g. 61",
                                   help="Searches the id, scenario, test data and reason.")
    needle = search.strip().lower()

    def matches(case: TestCase) -> bool:
        """Return True when the test case passes every filter."""
        haystack = " ".join([case.id, case.scenario, format_test_data(case.test_data),
                             case.reason]).lower()
        checks = [(requirements, case.requirement_id), (fields, case.field_name),
                  (techniques, case.technique), (types, case.test_type.value),
                  (priorities, case.priority.value)]
        return all(not chosen or value in chosen for chosen, value in checks) \
            and (not needle or needle in haystack)

    return [case for case in cases if matches(case)]


def cases_frame(cases: list[TestCase]) -> pd.DataFrame:
    """Build the main table."""
    return pd.DataFrame([{
        "ID": case.id,
        "Req": case.requirement_id,
        "Field": case.field_name,
        "Technique": case.technique,
        "Scenario": case.scenario,
        "Test Data": format_test_data(case.test_data),
        "Expected": case.expected,
        "Reason": case.reason,
        "Priority": case.priority.value,
        "Type": case.test_type.value,
    } for case in cases], columns=TABLE_COLUMNS)


def render_table(project: Project, cases: list[TestCase]) -> None:
    """Main table; Scenario, Expected and Reason can be edited."""
    st.caption(f"Showing {len(cases)} of {len(project.test_cases)} test cases. "
               "Scenario, Expected and Reason can be edited.")
    if not cases:
        st.info("No test case matches the filters.", icon=ui.ICON_INFO)
        return
    version = st.session_state.get(KEY_EDITOR_VERSION, 0)
    signature = hash(tuple(case.id for case in cases))
    edited = st.data_editor(
        ui.style_status(cases_frame(cases), ("Priority", "Type")), hide_index=True, use_container_width=True, height=TABLE_HEIGHT,
        num_rows="fixed", key=f"draft_tc_editor_{version}_{signature}",
        disabled=[column for column in TABLE_COLUMNS if column not in EDITABLE_COLUMNS],
        column_config={
            "Scenario": st.column_config.TextColumn("Scenario", width="large"),
            "Reason": st.column_config.TextColumn("Reason", width="large"),
            "Test Data": st.column_config.TextColumn("Test Data", width="medium"),
        })
    changed = False
    for case, row in zip(cases, edited.to_dict("records")):
        for column, attribute in EDITABLE_COLUMNS.items():
            value = "" if row[column] is None or pd.isna(row[column]) else str(row[column])
            if value != getattr(case, attribute):
                setattr(case, attribute, value)
                changed = True
    if changed:
        project.touch()


def render_detail(cases: list[TestCase]) -> None:
    """Detail card of one test case, including the numbered steps."""
    if not cases:
        return
    ui.section_title("Test case details")
    by_id = {case.id: case for case in cases}
    chosen = st.selectbox("Test case", list(by_id), key="tc_detail",
                          format_func=lambda case_id: f"{case_id} · {by_id[case_id].scenario}",
                          help="Choose a test case to see all its details.")
    case = by_id[chosen]
    steps = "".join(f"<li>{ui.esc(step)}</li>" for step in case.steps) or "<li>(no steps)</li>"
    body = (
        f'<p>{ui.badge(case.id, "primary")} {ui.badge(case.requirement_id, "muted")} '
        f'{ui.badge(case.technique, "primary")} {ui.badge(case.priority.value + " priority", "warn")} '
        f'{ui.badge(case.test_type.value, "valid" if case.test_type == TestType.POSITIVE else "invalid")}'
        f'</p><p><b>Scenario:</b> {ui.esc(case.scenario)}</p>'
        f'<p><b>Field:</b> {ui.esc(case.field_name)} · <b>Source:</b> '
        f'{ui.esc(case.source_label or "–")}</p>'
        f'<p><b>Precondition:</b> {ui.esc(case.precondition or "–")}</p>'
        f'<p><b>Steps:</b></p><ol>{steps}</ol>'
        f'<p><b>Test data:</b> {ui.pill(format_test_data(case.test_data) or "–")}</p>'
        f'<p><b>Expected:</b> {ui.status_badge(case.expected)} {ui.esc(case.expected_text)}</p>'
        f'<p><b>Reason:</b> <span class="atg-caption">{ui.esc(case.reason or "–")}</span></p>')
    ui.card("", body, "valid" if case.test_type == TestType.POSITIVE else "invalid")


def parse_test_data(text: str) -> dict[str, str]:
    """Read key=value lines into a dictionary."""
    data: dict[str, str] = {}
    for line in text.splitlines():
        if "=" in line:
            name, value = line.split("=", 1)
            if name.strip():
                data[name.strip()] = value.strip()
    return data


def manual_type(project: Project, requirement_id: str, expected: str) -> TestType:
    """POSITIVE when the expected result is Valid or the first action of the table."""
    requirement = project.get_requirement(requirement_id)
    table = requirement.decision_table if requirement is not None else None
    if table is not None and table.actions:
        return TestType.POSITIVE if expected.strip().lower() == table.actions[0].lower() \
            else TestType.NEGATIVE
    return TestType.POSITIVE if parse_expected(expected) == Expected.VALID else TestType.NEGATIVE


def render_manual_form(project: Project) -> None:
    """Expander with the form for a manual test case."""
    with st.expander("Add Manual Test Case"):
        if not project.requirements:
            st.info("Add a requirement first, so the test case can be linked to it.", icon=ui.ICON_INFO)
            return
        titles = {req.id: req.title for req in project.requirements}
        with st.form("tc_manual_form", clear_on_submit=True):
            left, right = st.columns(2)
            requirement_id = left.selectbox(
                "Requirement", list(titles), format_func=lambda rid: f"{rid} · {titles[rid]}",
                help="The requirement this test case belongs to.")
            field_name = right.text_input("Field", help="The field or decision table under test.")
            scenario = st.text_input("Scenario", help="One line that says what is tested.")
            precondition = st.text_input("Precondition",
                                         help="What must be true before the test starts.")
            steps = st.text_area("Steps (one per line)", height=110,
                                 help="Write one step per line; they are numbered for you.")
            test_data = st.text_area("Test data (key=value, one per line)", height=80,
                                     placeholder="Age=25", help="For example: Age=25")
            left, right = st.columns(2)
            expected = left.text_input("Expected", value="Valid",
                                       help="Valid, Invalid or an action name.")
            priorities = list(Priority)
            priority = right.selectbox("Priority", priorities,
                                       index=priorities.index(Priority.MEDIUM),
                                       format_func=lambda item: item.value,
                                       help="How important this test case is.")
            reason = st.text_input("Reason", help="Why this value is worth testing.")
            submitted = st.form_submit_button("Add Test Case", type="primary")
        if not submitted:
            return
        if not scenario.strip():
            ui.show_errors([MSG_SCENARIO])
            return
        try:
            case = add_manual_test_case(project, TestCase(
                requirement_id=requirement_id, field_name=field_name.strip(),
                scenario=scenario.strip(), precondition=precondition.strip(),
                steps=[line.strip() for line in steps.splitlines() if line.strip()],
                test_data=parse_test_data(test_data), expected=expected.strip(),
                expected_text=expected.strip(), reason=reason.strip(), priority=priority,
                test_type=manual_type(project, requirement_id, expected),
                source_label=Technique.MANUAL.value.title()))
            flash("toast", f"Manual test case {case.id} added")
            st.rerun()
        except (ValueError, TypeError) as error:
            st.error(f"Could not add the test case: {error}", icon=ui.ICON_ERROR)


def render_delete(project: Project) -> None:
    """Delete selected test cases (multiselect + confirmation)."""
    with st.expander("Delete test cases"):
        chosen = st.multiselect("Test cases to delete", [case.id for case in project.test_cases],
                                key="tc_delete_ids", help="Choose one or more test cases.")
        if not chosen:
            st.caption("Choose the test cases you want to delete.")
            return
        count = len(chosen)
        warning = f"Delete {count} test case{'s' if count != 1 else ''}? This cannot be undone."
        if ui.confirm_button("Delete selected", "tc_delete", warning):
            project.test_cases = [case for case in project.test_cases if case.id not in chosen]
            project.touch()
            flash("toast", f"Deleted {count} test case{'s' if count != 1 else ''}")
            st.rerun()


def render() -> None:
    """Render the Test Cases page."""
    ui.page_header("", "Test Cases", "Generate ready-to-use test cases from your requirements, "
                                      "then filter, edit or add your own.")
    ui.stepper(state.STEP_TEST_CASES)
    project = state.get_project()
    render_toolbar(project)
    if not project.test_cases:
        if project.requirements:
            ui.empty_state("", "No test cases yet", MSG_EMPTY_READY)
        else:
            ui.empty_state("", "No test cases yet", MSG_EMPTY, "Go to Requirements",
                           state.PAGE_REQUIREMENTS, key="tc_empty")
        render_manual_form(project)
    else:
        try:
            render_chips(project.test_cases)
            filtered = render_filters(project.test_cases)
            render_table(project, filtered)
            render_detail(filtered)
        except (ValueError, TypeError, KeyError) as error:
            st.error(f"Could not show the test cases: {error}", icon=ui.ICON_ERROR)
        render_manual_form(project)
        render_delete(project)
    ui.next_step_button("Next: Gap Check", state.PAGE_GAP_CHECKER)


render()
```
