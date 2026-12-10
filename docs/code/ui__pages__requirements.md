# `ui/pages/requirements.py` (629 lines)

Requirements page: Form Builder, Plain English, Decision Table and the requirement list.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun. |
| `bump` | function | Increase a version counter (new widget keys = cleared widgets). |
| `drop_generated_cases` | function | Remove the generated test cases of a changed requirement and clear the gap result. |
| `_number` | function | Number input that may stay empty. |
| `_whole` | function | Return a stored limit as an int for the widgets (None stays None). |
| `form_inputs` | function | Draw the Form Builder inputs and return (title, field). |
| `save_form` | function | Validate the form and add or update the requirement. |
| `render_form_tab` | function | Form Builder tab. |
| `fill_example` | function | Callback of the Try example button: fill the text area. |
| `preview_frame` | function | Build the editable preview table of the parsed fields. |
| `understand` | function | Parse the typed requirements and store the preview. |
| `_optional` | function | Return a table cell as a float, or None when it is empty. |
| `_places_of` | function | Return the decimal places needed to write the given numbers (1 to 4). |
| `row_to_spec` | function | Turn one row of the preview table into a FieldSpec. |
| `confirm_preview` | function | Validate the edited preview rows and add each as its own requirement. |
| `render_english_tab` | function | Plain English tab. |
| `new_draft` | function | Return an empty decision-table draft (2 conditions, 2 actions). |
| `get_draft` | function | Return the decision table being built. |
| `draft_from_table` | function | Build a draft from an existing decision table (for editing). |
| `edit_list` | function | Draw the text inputs of the conditions or actions with a remove button each. |
| `rules_frame` | function | Build the rule table: one row per rule, T/F per condition and the action. |
| `save_table` | function | Validate the draft and save it as a requirement. |
| `render_rules` | function | Show the generated rules in an editor and the simplification preview. |
| `render_table_tab` | function | Decision Table builder tab. |
| `type_chip` | function | Return the type chip text of a requirement. |
| `start_edit` | function | Open a requirement in the Form Builder or the Decision Table tab. |
| `render_requirement_card` | function | One compact requirement row with icon buttons for Edit and Delete. |
| `render_list` | function | Right column: the requirement cards or the empty state. |
| `render` | function | Render the Requirements page. |

## Code

```python
"""Requirements page: Form Builder, Plain English, Decision Table and the requirement list."""
from __future__ import annotations

from typing import Any

import pandas as pd
import streamlit as st

from core import decision_table as dt
from core.models import DataType, FieldSpec, Requirement, Technique
from core.parser import EXAMPLE_TEXT, parse_requirements
from core.testcase_generator import (describe_field, field_type_chip, requirement_from_field,
                                     requirement_from_table)
from core.validators import (MAX_ACTIONS, MAX_CONDITIONS, MIN_ACTIONS, MIN_CONDITIONS, MSG_V17,
                             validate_decision_table, validate_english_text, validate_field,
                             validate_requirement)
from ui import components as ui
from ui import state

TYPE_LABELS = {
    DataType.INTEGER: "Integer",
    DataType.DECIMAL: "Decimal",
    DataType.STRING: "String",
    DataType.EMAIL: "Email",
    DataType.ENUM: "Enum (list of options)",
}
SOURCE_LABELS = {"form": "Form", "english": "English", "decision_table": "Decision Table"}
PREVIEW_COLUMNS = ["Field", "Type", "Min", "Max", "Min Len", "Max Len", "Options", "Required"]
KEY_FORM_VERSION = "draft_form_version"
KEY_EDIT_REQ = "edit_req_id"
KEY_EDIT_DT_REQ = "edit_dt_req_id"
KEY_ENGLISH_TEXT = "draft_english_text"
KEY_PARSE_ERRORS = "draft_parse_errors"
KEY_PARSE_META = "draft_parse_meta"
KEY_PARSE_VERSION = "draft_parse_version"
KEY_DT_VERSION = "draft_dt_version"
MSG_DT_NAME = "Please enter a decision table name."
MSG_EMPTY = "No requirements yet. Add one using the form on the left."
MSG_DELETE = "This will also delete {n} test cases and clear the last gap check."
SHORT_FORM_HELP = """
| # | Pattern | Example | Result |
|---|---|---|---|
| S1 | `<F>: A to B` / `<F>: A-B` | `Age: 18 to 60` | Integer 18–60 (Decimal if A or B contains ".") |
| S2 | `<F>: A to B characters / chars` | `Password: 8 to 16 characters` | String length 8–16 |
| S3 | `<F>: at least A` / `min A` | `Quantity: at least 1` | min = 1, no max |
| S4 | `<F>: at most B` / `max B` | `Discount: max 50` | max = 50, no min |
| S5 | `<F>: email` | `Email: email` | Email |
| S6 | `<F>: one of X, Y, Z` / `<F>: X \\| Y \\| Z` | `Program: BSCS \\| BSSE \\| BSIT` | Enum |
| S7 | add `optional` at the end | `Middle Name: 0 to 30 characters optional` | not required |
"""
SENTENCE_HELP = """
| # | Pattern | Example | Result |
|---|---|---|---|
| 1 | `<F> must be between A and B` | Age must be between 18 and 60 | Integer 18–60 |
| 2 | `<F> must be from A to B` / `A-B` | Marks must be from 0 to 100 | Integer 0–100 |
| 3 | `<F> must be A to B characters [long]` | Password must be 8 to 16 characters | String 8–16 |
| 4 | `<F> must be at least A` | Quantity must be at least 1 | min = 1 |
| 5 | `<F> must be at least A characters` | Username must be at least 5 characters | min length 5 |
| 6 | `<F> must be at most B` / `no more than B` / `cannot exceed B` | Discount cannot exceed 50 | max = 50 |
| 7 | `<F> must be greater than A` | Salary must be greater than 0 | min = A + step |
| 8 | `<F> must be less than B` | Temperature must be less than 100 | max = B − step |
| 9 | `<F> must be a valid email [address]` | Email must be a valid email | Email |
| 10 | `<F> must be one of X, Y and/or Z` | Program must be one of BSCS, BSSE, BSIT | Enum |
| 11 | `<F> is required / mandatory` | Phone is required | required |
| 12 | `<F> is optional` | Middle name is optional | not required |

Verbs: must / should / shall / has to / needs to / is / cannot. Negative numbers and decimals
are supported. "minimum / maximum" mean "at least / at most".
"""


def flash(kind: str, message: str) -> None:
    """Queue a message that is shown after the next rerun."""
    st.session_state.setdefault("flash", []).append((kind, message))


def bump(key: str) -> int:
    """Increase a version counter (new widget keys = cleared widgets)."""
    st.session_state[key] = int(st.session_state.get(key, 0)) + 1
    return st.session_state[key]


def drop_generated_cases(requirement_id: str) -> None:
    """Remove the generated test cases of a changed requirement and clear the gap result."""
    project = state.get_project()
    project.test_cases = [case for case in project.test_cases
                          if case.requirement_id != requirement_id
                          or case.technique == Technique.MANUAL.value]
    project.gap_result = None
    project.touch()


# ----------------------------------------------------------------------------- Form Builder
def _number(label: str, key: str, value: float | None, help_text: str, *,
            step: float | int = 1, fmt: str | None = None) -> float | int | None:
    """Number input that may stay empty."""
    return st.number_input(label, value=value, step=step, format=fmt, key=key, help=help_text,
                           placeholder="(none)")


def _whole(value: float | None) -> int | None:
    """Return a stored limit as an int for the widgets (None stays None)."""
    return None if value is None else int(value)


def form_inputs(prefix: str, editing: Requirement | None) -> tuple[str, FieldSpec]:
    """Draw the Form Builder inputs and return (title, field)."""
    old = editing.fields[0] if editing is not None and editing.fields else FieldSpec()
    title = st.text_input("Requirement title", value=editing.title if editing else "",
                          key=f"{prefix}title", help="A short name, e.g. Age validation.")
    left, right = st.columns(2)
    name = left.text_input("Field name", value=old.name, key=f"{prefix}name",
                           help="The input field under test, e.g. Age.")
    types = list(TYPE_LABELS)
    data_type = right.selectbox("Data type", types, index=types.index(old.data_type),
                                format_func=lambda item: TYPE_LABELS[item], key=f"{prefix}type",
                                help="The kind of value this field accepts.")
    spec = FieldSpec(name=name.strip(), data_type=data_type, id=old.id)
    left, middle, right = st.columns(3)
    if data_type == DataType.INTEGER:
        with left:
            spec.min_value = _number("Minimum value", f"{prefix}imin", _whole(old.min_value),
                                     "The lowest allowed whole number. Leave empty for no minimum.")
        with middle:
            spec.max_value = _number("Maximum value", f"{prefix}imax", _whole(old.max_value),
                                     "The highest allowed whole number. Leave empty for no maximum.")
    elif data_type == DataType.DECIMAL:
        places = int(right.number_input("Decimal places", value=int(old.decimal_places), step=1,
                                        key=f"{prefix}places",
                                        help="How many digits are allowed after the point (1–4)."))
        spec.decimal_places = places
        shown = max(1, min(4, places))
        with left:
            spec.min_value = _number("Minimum", f"{prefix}dmin", old.min_value,
                                     "The lowest allowed value. Leave empty for no minimum.",
                                     step=10 ** -shown, fmt=f"%.{shown}f")
        with middle:
            spec.max_value = _number("Maximum", f"{prefix}dmax", old.max_value,
                                     "The highest allowed value. Leave empty for no maximum.",
                                     step=10 ** -shown, fmt=f"%.{shown}f")
    elif data_type == DataType.ENUM:
        text = st.text_area("Allowed values", value="\n".join(old.allowed_values),
                            key=f"{prefix}options", height=120,
                            help="One allowed value per line (2 to 20 values).")
        spec.allowed_values = [line.strip() for line in text.splitlines() if line.strip()]
    else:
        show_limits = True
        if data_type == DataType.EMAIL:
            had = old.min_length is not None or old.max_length is not None
            show_limits = st.checkbox("Add length limits", value=had, key=f"{prefix}limits",
                                      help="Tick to also limit how long the email may be.")
        if show_limits:
            with left:
                low = _number("Minimum length", f"{prefix}lmin", old.min_length,
                              "The smallest number of characters. Leave empty for no minimum.")
            with middle:
                high = _number("Maximum length", f"{prefix}lmax", old.max_length,
                               "The largest number of characters. Leave empty for no maximum.")
            spec.min_length = None if low is None else int(low)
            spec.max_length = None if high is None else int(high)
    spec.required = st.checkbox("Required field", value=old.required, key=f"{prefix}required",
                                help="A required field must reject an empty value.")
    spec.description = st.text_input("Description (optional)", value=old.description,
                                     key=f"{prefix}description",
                                     help="Any extra note about this field.")
    return title.strip(), spec


def save_form(title: str, spec: FieldSpec, editing: Requirement | None) -> None:
    """Validate the form and add or update the requirement."""
    errors = validate_requirement(title, spec)
    if errors:
        ui.show_errors(errors)
        return
    project = state.get_project()
    if editing is not None:
        editing.title, editing.fields = title, [spec]
        if editing.source != "english":
            editing.text = describe_field(spec)
        drop_generated_cases(editing.id)
        flash("toast", f"Requirement {editing.id} updated")
        flash("info", f"The generated test cases of {editing.id} were removed. "
                      "Generate test cases again to update them.")
        st.session_state[KEY_EDIT_REQ] = None
    else:
        added = project.add_requirement(requirement_from_field(spec, title=title, source="form"))
        project.gap_result = None
        flash("toast", f"Requirement {added.id} added")
    bump(KEY_FORM_VERSION)
    st.rerun()


def render_form_tab() -> None:
    """Form Builder tab."""
    project = state.get_project()
    editing = project.get_requirement(st.session_state.get(KEY_EDIT_REQ) or "")
    if editing is not None and editing.decision_table is not None:
        editing = None
    prefix = f"draft_f{st.session_state.get(KEY_FORM_VERSION, 0)}_"
    with ui.card_container(f"Edit {editing.id}" if editing else "New requirement"):
        title, spec = form_inputs(prefix, editing)
        st.info(describe_field(spec), icon=ui.ICON_INFO)
        left, right = st.columns([2, 1])
        label = "Save Changes" if editing else "Add Requirement"
        clicked = left.button(label, type="primary", use_container_width=True,
                              key=f"{prefix}submit", help="Check the rule and add it to the list.")
        if editing and right.button("Cancel", use_container_width=True, key=f"{prefix}cancel",
                                    help="Stop editing without saving."):
            st.session_state[KEY_EDIT_REQ] = None
            bump(KEY_FORM_VERSION)
            st.rerun()
        if clicked:
            try:
                save_form(title, spec, editing)
            except (ValueError, TypeError) as error:
                st.error(f"Could not save the requirement: {error}", icon=ui.ICON_ERROR)


# ---------------------------------------------------------------------------- Plain English
def fill_example() -> None:
    """Callback of the Try example button: fill the text area."""
    st.session_state[KEY_ENGLISH_TEXT] = EXAMPLE_TEXT


def preview_frame(specs: list[FieldSpec]) -> pd.DataFrame:
    """Build the editable preview table of the parsed fields."""
    rows = [{
        "Field": spec.name,
        "Type": spec.data_type.value,
        "Min": spec.min_value,
        "Max": spec.max_value,
        "Min Len": spec.min_length,
        "Max Len": spec.max_length,
        "Options": ", ".join(spec.allowed_values),
        "Required": spec.required,
    } for spec in specs]
    frame = pd.DataFrame(rows, columns=PREVIEW_COLUMNS)
    for column in ("Min", "Max", "Min Len", "Max Len"):
        frame[column] = pd.to_numeric(frame[column], errors="coerce").astype("float64")
    frame["Options"] = frame["Options"].astype(object)
    return frame


def understand(text: str) -> None:
    """Parse the typed requirements and store the preview."""
    errors = validate_english_text(text)
    if errors:
        st.session_state[KEY_PARSE_ERRORS] = errors
        st.session_state["parse_preview"] = None
        return
    result = parse_requirements(text)
    st.session_state[KEY_PARSE_ERRORS] = result.errors
    st.session_state[KEY_PARSE_META] = [
        {"sentence": sentence, "places": spec.decimal_places}
        for spec, sentence in zip(result.fields, result.sentences)]
    st.session_state["parse_preview"] = preview_frame(result.fields) if result.fields else None
    bump(KEY_PARSE_VERSION)


def _optional(value: Any) -> float | None:
    """Return a table cell as a float, or None when it is empty."""
    return None if value is None or pd.isna(value) else float(value)


def _places_of(*numbers: float | None) -> int:
    """Return the decimal places needed to write the given numbers (1 to 4)."""
    longest = 0
    for number in numbers:
        if number is not None:
            text = f"{number:.4f}".rstrip("0")
            longest = max(longest, len(text.split(".")[1]))
    return max(1, min(4, longest))


def row_to_spec(row: dict[str, Any], places: int | None) -> FieldSpec:
    """Turn one row of the preview table into a FieldSpec."""
    data_type = DataType(str(row["Type"]))
    low, high = _optional(row["Min"]), _optional(row["Max"])
    min_len, max_len = _optional(row["Min Len"]), _optional(row["Max Len"])
    options = "" if row["Options"] is None or pd.isna(row["Options"]) else str(row["Options"])
    spec = FieldSpec(name=str(row["Field"] or "").strip(), data_type=data_type,
                     required=bool(row["Required"]))
    if data_type in (DataType.INTEGER, DataType.DECIMAL):
        spec.min_value, spec.max_value = low, high
        spec.decimal_places = places if places is not None else _places_of(low, high)
    elif data_type in (DataType.STRING, DataType.EMAIL):
        spec.min_length = None if min_len is None else int(min_len)
        spec.max_length = None if max_len is None else int(max_len)
    else:
        spec.allowed_values = [part.strip() for part in options.split(",") if part.strip()]
    return spec


def confirm_preview(edited: pd.DataFrame) -> None:
    """Validate the edited preview rows and add each as its own requirement."""
    meta = st.session_state.get(KEY_PARSE_META) or []
    specs: list[tuple[FieldSpec, str]] = []
    all_valid = True
    for index, row in enumerate(edited.to_dict("records")):
        known = meta[index] if index < len(meta) else {}
        spec = row_to_spec(row, known.get("places"))
        errors = validate_field(spec)
        if errors:
            all_valid = False
            st.markdown(f"**Row {index + 1} ({spec.name or 'no name'}):**")
            ui.show_errors(errors)
        specs.append((spec, known.get("sentence", "")))
    if not all_valid or not specs:
        return
    project = state.get_project()
    for spec, sentence in specs:
        project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
    project.gap_result = None
    count = len(specs)
    flash("toast", f"{count} requirement{'s' if count != 1 else ''} added")
    st.session_state["parse_preview"] = None
    st.session_state[KEY_PARSE_ERRORS] = []
    st.session_state["draft_clear_english"] = True
    st.rerun()


def render_english_tab() -> None:
    """Plain English tab."""
    if st.session_state.pop("draft_clear_english", False):
        st.session_state[KEY_ENGLISH_TEXT] = ""
    with ui.card_container("Type your rules"):
        text = st.text_area("Requirements (one per line or sentence)", key=KEY_ENGLISH_TEXT,
                            height=170, placeholder="Age: 18 to 60",
                            help="Type rules in short form or plain sentences, one per line.")
        with st.container(horizontal=True):
            clicked = st.button("Understand Requirements", type="primary",
                                key="english_understand",
                                help="Read the rules and show what was understood.")
            st.button("Try example", key="english_example", on_click=fill_example,
                      help="Fill the box with five example rules.")
        if clicked:
            try:
                understand(text)
            except (ValueError, TypeError) as error:
                st.error(f"Could not read the requirements: {error}", icon=ui.ICON_ERROR)
        with st.expander("Supported formats"):
            st.markdown("**Short form**")
            st.markdown(SHORT_FORM_HELP)
            st.markdown("**Sentence form**")
            st.markdown(SENTENCE_HELP)
    ui.show_errors(st.session_state.get(KEY_PARSE_ERRORS) or [])
    preview = st.session_state.get("parse_preview")
    if preview is None:
        return
    ui.section_title("What was understood", help="Fix any value, then confirm.")
    edited = st.data_editor(
        preview, hide_index=True, use_container_width=True, num_rows="fixed",
        key=f"draft_parse_editor_{st.session_state.get(KEY_PARSE_VERSION, 0)}",
        column_config={
            "Field": st.column_config.TextColumn("Field", help="Field name", required=True),
            "Type": st.column_config.SelectboxColumn(
                "Type", options=[item.value for item in DataType], required=True),
            "Min": st.column_config.NumberColumn("Min", help="Minimum value"),
            "Max": st.column_config.NumberColumn("Max", help="Maximum value"),
            "Min Len": st.column_config.NumberColumn("Min Len", step=1, help="Minimum length"),
            "Max Len": st.column_config.NumberColumn("Max Len", step=1, help="Maximum length"),
            "Options": st.column_config.TextColumn("Options", help="Allowed values, comma separated"),
            "Required": st.column_config.CheckboxColumn("Required"),
        })
    if st.button("Confirm & Add", type="primary", key="english_confirm",
                 help="Add every row as its own requirement."):
        try:
            confirm_preview(edited)
        except (ValueError, TypeError, KeyError) as error:
            st.error(f"Could not add the requirements: {error}", icon=ui.ICON_ERROR)


# --------------------------------------------------------------------------- Decision Table
def new_draft() -> dict[str, Any]:
    """Return an empty decision-table draft (2 conditions, 2 actions)."""
    return {"name": "", "conditions": ["", ""], "actions": ["", ""], "rules": None,
            "rule_conditions": [], "editor": 0}


def get_draft() -> dict[str, Any]:
    """Return the decision table being built."""
    if not isinstance(st.session_state.get("dt_draft"), dict):
        st.session_state["dt_draft"] = new_draft()
    return st.session_state["dt_draft"]


def draft_from_table(table: Any) -> dict[str, Any]:
    """Build a draft from an existing decision table (for editing)."""
    return {"name": table.name, "conditions": list(table.conditions),
            "actions": list(table.actions), "rules": [rule.action for rule in table.rules],
            "rule_conditions": list(table.conditions), "editor": 0}


def edit_list(draft: dict[str, Any], kind: str, label: str, minimum: int, help_text: str) -> None:
    """Draw the text inputs of the conditions or actions with a remove button each."""
    version = st.session_state.get(KEY_DT_VERSION, 0)
    items: list[str] = draft[kind]
    remove: int | None = None
    for index, value in enumerate(list(items)):
        left, right = st.columns([6, 1], vertical_alignment="bottom")
        items[index] = left.text_input(f"{label} {index + 1}", value=value,
                                       key=f"draft_dt{version}_{kind}{index}",
                                       help=help_text).strip()
        if right.button(":material/delete:", key=f"draft_dt{version}_{kind}{index}_del",
                        disabled=len(items) <= minimum, help=f"Remove this {label.lower()}."):
            remove = index
    if remove is not None:
        items.pop(remove)
        bump(KEY_DT_VERSION)
        st.rerun()


def rules_frame(draft: dict[str, Any]) -> pd.DataFrame:
    """Build the rule table: one row per rule, T/F per condition and the action."""
    conditions = draft["rule_conditions"]
    rows = []
    for rule, action in zip(dt.generate_rules(conditions), draft["rules"]):
        row: dict[str, Any] = {"Rule": rule.id}
        row.update({name: dt.mark(value) for name, value in zip(conditions, rule.values)})
        row["Action"] = action if action in draft["actions"] else None
        rows.append(row)
    frame = pd.DataFrame(rows)
    frame["Action"] = frame["Action"].astype(object)
    return frame


def save_table(draft: dict[str, Any]) -> None:
    """Validate the draft and save it as a requirement."""
    conditions, actions = draft["conditions"], [a for a in draft["actions"] if a]
    rules = dt.generate_rules(conditions)
    stale = draft["rules"] is None or draft["rule_conditions"] != conditions
    for rule, action in zip(rules, [] if stale else draft["rules"]):
        rule.action = action if action in actions else None
    errors = [] if draft["name"] else [MSG_DT_NAME]
    errors += validate_decision_table(conditions, actions, rules)
    if errors:
        ui.show_errors(errors)
        return
    table = dt.build_table(draft["name"], conditions, actions, [rule.action for rule in rules])
    project = state.get_project()
    editing = project.get_requirement(st.session_state.get(KEY_EDIT_DT_REQ) or "")
    if editing is not None:
        fresh = requirement_from_table(table)
        editing.title, editing.text, editing.decision_table = fresh.title, fresh.text, table
        drop_generated_cases(editing.id)
        flash("toast", f"Requirement {editing.id} updated")
    else:
        added = project.add_requirement(requirement_from_table(table))
        project.gap_result = None
        flash("toast", f"Requirement {added.id} added")
    st.session_state["dt_draft"] = None
    st.session_state[KEY_EDIT_DT_REQ] = None
    bump(KEY_DT_VERSION)
    st.rerun()


def render_rules(draft: dict[str, Any]) -> None:
    """Show the generated rules in an editor and the simplification preview."""
    if draft["rules"] is None:
        return
    if draft["rule_conditions"] != draft["conditions"]:
        st.info("The conditions changed. Click Generate Rules again.", icon=ui.ICON_INFO)
        return
    actions = [action for action in draft["actions"] if action]
    conditions = draft["rule_conditions"]
    edited = st.data_editor(
        rules_frame(draft), hide_index=True, use_container_width=True, num_rows="fixed",
        disabled=["Rule", *conditions],
        key=f"draft_dt_rules_{st.session_state.get(KEY_DT_VERSION, 0)}_{draft['editor']}",
        column_config={"Action": st.column_config.SelectboxColumn(
            "Action", options=actions, help="What the system should do for this rule.")})
    draft["rules"] = [None if value is None or pd.isna(value) else str(value)
                      for value in edited["Action"].tolist()]
    st.caption(ui.plain(dt.LEGEND))
    if all(draft["rules"]):
        table = dt.build_table(draft["name"] or "Table", conditions, actions, draft["rules"])
        st.success(ui.plain(dt.simplification_banner(table)))
        ui.html(ui.table_html(*dt.classic_rows(table, table.simplified_rules)))


def render_table_tab() -> None:
    """Decision Table builder tab."""
    draft = get_draft()
    version = st.session_state.get(KEY_DT_VERSION, 0)
    editing_id = st.session_state.get(KEY_EDIT_DT_REQ)
    with ui.card_container(f"Edit {editing_id}" if editing_id else "New decision table"):
        draft["name"] = st.text_input("Decision table name", value=draft["name"],
                                      key=f"draft_dt{version}_name",
                                      help="A short name, e.g. Login.").strip()
        st.markdown("**Conditions (yes/no questions)**")
        edit_list(draft, "conditions", "Condition", MIN_CONDITIONS,
                  "A yes/no question, e.g. Valid Username.")
        full = len(draft["conditions"]) >= MAX_CONDITIONS
        if st.button("Add condition", key="dt_add_condition", disabled=full,
                     help="Add another condition (at most 4)."):
            draft["conditions"].append("")
            bump(KEY_DT_VERSION)
            st.rerun()
        if full:
            st.caption(MSG_V17)
        st.markdown("**Actions**")
        edit_list(draft, "actions", "Action", MIN_ACTIONS, "A result, e.g. Login Success.")
        if st.button("Add action", key="dt_add_action",
                     disabled=len(draft["actions"]) >= MAX_ACTIONS,
                     help="Add another action (at most 6)."):
            draft["actions"].append("")
            bump(KEY_DT_VERSION)
            st.rerun()
        if st.button("Generate Rules", key="dt_generate", use_container_width=True,
                     help="Create every yes/no combination of the conditions."):
            errors = validate_decision_table(draft["conditions"],
                                             [a for a in draft["actions"] if a])
            if errors:
                ui.show_errors(errors)
            else:
                same = draft["rule_conditions"] == draft["conditions"] and draft["rules"]
                if not same:
                    draft["rules"] = [None] * (2 ** len(draft["conditions"]))
                draft["rule_conditions"] = list(draft["conditions"])
                draft["editor"] += 1
        try:
            render_rules(draft)
        except (ValueError, TypeError, KeyError) as error:
            st.error(f"Could not show the rules: {error}", icon=ui.ICON_ERROR)
        left, right = st.columns([2, 1])
        if left.button("Save Decision Table", type="primary", use_container_width=True,
                       key="dt_save", help="Save the table as a requirement."):
            try:
                save_table(draft)
            except (ValueError, TypeError) as error:
                st.error(f"Could not save the decision table: {error}", icon=ui.ICON_ERROR)
        if right.button("Clear", use_container_width=True, key="dt_clear",
                        help="Start the decision table again."):
            st.session_state["dt_draft"] = None
            st.session_state[KEY_EDIT_DT_REQ] = None
            bump(KEY_DT_VERSION)
            st.rerun()


# ------------------------------------------------------------------------- Requirement list
def type_chip(requirement: Requirement) -> str:
    """Return the type chip text of a requirement."""
    table = requirement.decision_table
    if table is not None:
        return f"DECISION TABLE {len(table.conditions)} conditions · {len(table.rules)} rules"
    return " · ".join(field_type_chip(spec) for spec in requirement.fields)


def start_edit(requirement: Requirement) -> None:
    """Open a requirement in the Form Builder or the Decision Table tab."""
    if requirement.decision_table is not None:
        st.session_state["dt_draft"] = draft_from_table(requirement.decision_table)
        st.session_state[KEY_EDIT_DT_REQ] = requirement.id
        bump(KEY_DT_VERSION)
        flash("info", f"{requirement.id} is open in the Decision Table tab.")
    else:
        st.session_state[KEY_EDIT_REQ] = requirement.id
        bump(KEY_FORM_VERSION)
        flash("info", f"{requirement.id} is open in the Form Builder tab.")
    st.rerun()


def render_requirement_card(requirement: Requirement) -> None:
    """One compact requirement row with icon buttons for Edit and Delete."""
    project = state.get_project()
    delete_key = f"req_del_{requirement.id}"
    confirming = bool(st.session_state.get(f"confirm_{delete_key}"))
    count = sum(1 for case in project.test_cases if case.requirement_id == requirement.id)
    delete = False
    with ui.card_container():
        source = SOURCE_LABELS.get(requirement.source, requirement.source)
        with st.container(key=f"reqrow_{requirement.id}"):
            info, edit_slot, delete_slot = st.columns([6, 1, 1], vertical_alignment="center")
        with info:
            ui.html(f'<div class="atg-req"><div>{ui.badge(requirement.id, "primary")} '
                    f'<span class="atg-card-title">{ui.esc(requirement.title)}</span></div>'
                    f'<div class="chips">{ui.badge(type_chip(requirement), "valid")} '
                    f'{ui.badge(source, "muted")}</div></div>')
        if edit_slot.button(":material/edit:", key=f"req_edit_{requirement.id}", use_container_width=True,
                            help=f"Edit {requirement.id}."):
            start_edit(requirement)
        if confirming:
            delete = ui.confirm_button(":material/delete:", delete_key, MSG_DELETE.format(n=count))
        else:
            with delete_slot:
                ui.confirm_button(":material/delete:", delete_key, MSG_DELETE.format(n=count),
                                  help_text=f"Delete {requirement.id}.")
    if delete:
        project.delete_requirement(requirement.id)
        flash("toast", f"Requirement {requirement.id} deleted")
        st.rerun()


def render_list() -> None:
    """Right column: the requirement cards or the empty state."""
    project = state.get_project()
    ui.section_title(f"Requirements ({len(project.requirements)})")
    if not project.requirements:
        ui.empty_state("", "No requirements yet", MSG_EMPTY)
        return
    for requirement in project.requirements:
        try:
            render_requirement_card(requirement)
        except (ValueError, TypeError) as error:
            st.error(f"Could not show {requirement.id}: {error}", icon=ui.ICON_ERROR)


def render() -> None:
    """Render the Requirements page."""
    ui.page_header("", "Requirements", "Add the rules you want to test: with a form, in plain "
                                         "English or as a decision table.")
    ui.stepper(state.STEP_REQUIREMENTS)
    left, right = st.columns([1, 1], gap="medium")
    with left:
        form_tab, english_tab, table_tab = st.tabs(
            ["Form Builder", "Plain English", "Decision Table"])
        with form_tab:
            render_form_tab()
        with english_tab:
            render_english_tab()
        with table_tab:
            render_table_tab()
    with right:
        render_list()
    ui.next_step_button("Next: Analysis", state.PAGE_ANALYSIS)


render()
```
