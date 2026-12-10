# `ui/pages/analysis.py` (277 lines)

Analysis page: Boundary Value Analysis, Equivalence Partitioning and Decision Table.

| Name | Kind | What it does |
|---|---|---|
| `select_target` | function | Selector card: requirement, then field. |
| `select_mode` | function | Settings expander with the BVA mode radio; the choice is stored in the project. |
| `render_summary` | function | Plain summary card of the selected field or decision table. |
| `point_text` | function | Return the value of a point for the table ('Test1234T (9 chars)' for strings). |
| `number_line` | function | Build the BVA number line: green valid zone, red outside, a marker per point. |
| `render_bva` | function | Boundary Value Analysis tab. |
| `render_ep` | function | Equivalence Partitioning tab. |
| `show_rules` | function | Show rules in the classic layout (rules as columns) or transposed. |
| `render_table` | function | Decision Table tab. |
| `render` | function | Render the Analysis page. |

## Code

```python
"""Analysis page: Boundary Value Analysis, Equivalence Partitioning and Decision Table."""
from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from core import bva, ep
from core import decision_table as dt
from core.models import BVAPoint, DataType, DecisionTable, Expected, FieldSpec, Requirement
from core.testcase_generator import field_summary, field_type_chip
from ui import components as ui
from ui import state
from ui.styles import (COLOR_DANGER, COLOR_DANGER_BG, COLOR_NEUTRAL, COLOR_SUCCESS,
                       COLOR_SUCCESS_BG, COLOR_TEXT)

MODE_LABELS = {bva.MODE_ROBUST: "Robust (6 edge values, includes invalid)",
               bva.MODE_NORMAL: "Normal (4 edge values, valid only)"}
CHART_HEIGHT = 220
BAR_HEIGHT = 200
PAD_STEPS = 3
MARKER_SIZE = 18
ZONE_HALF = 0.5
ZONE_LABELS = (("Invalid", COLOR_DANGER), ("Valid", COLOR_SUCCESS), ("Invalid", COLOR_DANGER))
ONE_SIDED_SPAN_STEPS = 10
READABLE_STEPS = 15
EP_PER_ROW = 3
MSG_BVA_ENUM = "BVA is not applicable to Enum fields."
MSG_BVA_EMAIL = "BVA is not applicable to Email fields without length limits."
MSG_BVA_TABLE = "BVA is not applicable to decision tables."
MSG_EP_TABLE = "Equivalence Partitioning is not applicable to decision tables."
MSG_NO_TABLE = "This requirement is a field rule, so it has no decision table."
MSG_NO_RULES = "This decision table has no complete rules yet."


def select_target() -> tuple[Requirement, FieldSpec | None]:
    """Selector card: requirement, then field."""
    project = state.get_project()
    with ui.card_container("What do you want to analyse?"):
        left, right = st.columns(2, gap="large")
        by_id = {req.id: req for req in project.requirements}
        chosen = left.selectbox(
            "Requirement", list(by_id), key="analysis_requirement",
            format_func=lambda req_id: f"{req_id} · {by_id[req_id].title}",
            help="Choose the requirement to analyse.")
        requirement = by_id[chosen]
        if requirement.decision_table is not None:
            right.text_input("Decision table", value=requirement.decision_table.name,
                             disabled=True, key=f"analysis_table_{requirement.id}",
                             help="This requirement is a decision table.")
            return requirement, None
        fields = {spec.id: spec for spec in requirement.fields}
        field_id = right.selectbox(
            "Field", list(fields), key=f"analysis_field_{requirement.id}",
            format_func=lambda item: f"{fields[item].name} · {field_type_chip(fields[item])}",
            help="Choose the field of this requirement.")
        return requirement, fields[field_id]


def select_mode() -> str:
    """Settings expander with the BVA mode radio; the choice is stored in the project."""
    project = state.get_project()
    modes = list(MODE_LABELS)
    current = str(project.settings.get("bva_mode", bva.MODE_ROBUST))
    with st.expander("Settings"):
        mode = st.radio("BVA mode", modes, index=modes.index(current) if current in modes else 0,
                        format_func=lambda item: MODE_LABELS[item], key="analysis_bva_mode",
                        help="Robust also tests the values just outside the limits.")
    if mode != current:
        project.settings["bva_mode"] = mode
        project.touch()
    return mode


def render_summary(requirement: Requirement, spec: FieldSpec | None, mode: str) -> None:
    """Plain summary card of the selected field or decision table."""
    table = requirement.decision_table
    if spec is not None:
        ui.summary_card(f"{spec.name} · {field_type_chip(spec)}", field_summary(spec, mode))
    elif table is not None:
        lines = [("Conditions", ", ".join(table.conditions)),
                 ("Actions", ", ".join(table.actions)),
                 ("Rules", f"{len(table.rules)} (simplified: {len(table.simplified_rules)})")]
        ui.summary_card(f"{table.name} · decision table", lines)


def point_text(spec: FieldSpec, point: BVAPoint) -> str:
    """Return the value of a point for the table ('Test1234T (9 chars)' for strings)."""
    shown = bva.display_value(point.value, spec)
    if bva.is_length_type(spec):
        return f"{shown} ({len(str(point.value))} chars)"
    return shown


def number_line(spec: FieldSpec, points: list[BVAPoint]) -> go.Figure:
    """Build the BVA number line: green valid zone, red outside, a marker per point."""
    low, high = bva.limits_of(spec)
    step = float(bva.step_of(spec))
    xs = [float(bva.point_length_or_value(spec, point)) for point in points]
    span = float(high - low) if low is not None and high is not None \
        else ONE_SIDED_SPAN_STEPS * step
    factor = max(1.0, round(span / step / READABLE_STEPS))
    pad = PAD_STEPS * step * factor
    start = (float(low) if low is not None else float(high) - span) - pad
    end = (float(high) if high is not None else float(low) + span) + pad
    valid_from = float(low) if low is not None else start
    valid_to = float(high) if high is not None else end
    figure = go.Figure()
    zones = [(start, valid_from, COLOR_DANGER_BG), (valid_from, valid_to, COLOR_SUCCESS_BG),
             (valid_to, end, COLOR_DANGER_BG)]
    for (x0, x1, color), (label, text_color) in zip(zones, ZONE_LABELS):
        if x1 > x0:
            figure.add_shape(type="rect", x0=x0, x1=x1, y0=-ZONE_HALF, y1=ZONE_HALF,
                             fillcolor=color, line_width=0, layer="below")
            figure.add_annotation(x=(x0 + x1) / 2, y=ZONE_HALF, yshift=10, text=label,
                                  showarrow=False, font={"size": 12, "color": text_color})
    figure.add_shape(type="line", x0=start, x1=end, y0=0, y1=0, layer="below",
                     line={"color": COLOR_NEUTRAL, "width": 2})
    for expected, color, symbol, name in ((Expected.VALID, COLOR_SUCCESS, "circle", "Valid"),
                                          (Expected.INVALID, COLOR_DANGER, "x", "Invalid")):
        chosen = [(x, p, i) for i, (x, p) in enumerate(zip(xs, points)) if p.expected == expected]
        if not chosen:
            continue
        figure.add_trace(go.Scatter(
            x=[x for x, _, _ in chosen], y=[0] * len(chosen), mode="markers+text", name=name,
            marker={"color": color, "size": MARKER_SIZE, "symbol": symbol,
                    "line": {"color": "rgba(0,0,0,0)", "width": 0}},
            textfont={"size": 13, "color": COLOR_TEXT},
            text=[str(len(str(p.value))) if bva.is_length_type(spec)
                  else bva.format_number(spec, p.value) for _, p, _ in chosen],
            textposition=["top center" if i % 2 == 0 else "bottom center" for _, _, i in chosen],
            customdata=[[f"{p.label} ({p.description})", p.reason] for _, p, _ in chosen],
            hovertemplate="<b>%{customdata[0]}</b><br>%{customdata[1]}<extra></extra>"))
    axis_title = f"{spec.name} length" if bva.is_length_type(spec) else spec.name
    figure.update_layout(
        template=ui.ATG_TEMPLATE, height=CHART_HEIGHT,
        margin={"l": 10, "r": 10, "t": 10, "b": 40}, showlegend=False,
        xaxis={"range": [start, end], "showgrid": False, "zeroline": False, "title": axis_title},
        yaxis={"range": [-1, 1], "visible": False, "showgrid": False, "fixedrange": True})
    return figure


def render_bva(requirement: Requirement, spec: FieldSpec | None, mode: str) -> None:
    """Boundary Value Analysis tab."""
    if spec is None:
        st.info(MSG_BVA_TABLE if requirement.decision_table else MSG_NO_TABLE, icon=ui.ICON_INFO)
        return
    if spec.data_type == DataType.ENUM:
        st.info(MSG_BVA_ENUM, icon=ui.ICON_INFO)
        return
    points = bva.generate_bva(spec, mode)
    if not points:
        st.info(MSG_BVA_EMAIL if spec.data_type == DataType.EMAIL
                else "BVA is not applicable to this field.", icon=ui.ICON_INFO)
        return
    valid = sum(1 for point in points if point.expected == Expected.VALID)
    ui.chips([f"{len(points)} edge values", (f"{valid} valid", "valid"),
              (f"{len(points) - valid} invalid", "invalid")])
    st.dataframe(ui.style_status(pd.DataFrame([{
        "Label": bva.source_label(point),
        "Value": point_text(spec, point),
        "Expected": ui.status_text(point.expected),
        "Reason": point.reason,
    } for point in points])), hide_index=True, use_container_width=True,
        column_config={"Reason": st.column_config.TextColumn("Reason", width="large")})
    with ui.card_container("Number line"):
        st.plotly_chart(number_line(spec, points), use_container_width=True, theme=None,
                        config=ui.PLOT_CONFIG, key=f"bva_chart_{spec.id}_{mode}")
    st.caption("green zone and circles = valid · red zone and crosses = invalid. "
               "Hover over a marker to see why it is tested.")


def render_ep(requirement: Requirement, spec: FieldSpec | None) -> None:
    """Equivalence Partitioning tab."""
    if spec is None:
        st.info(MSG_EP_TABLE if requirement.decision_table else MSG_NO_TABLE, icon=ui.ICON_INFO)
        return
    classes = ep.generate_ep(spec)
    if not classes:
        st.info("Equivalence Partitioning is not applicable to this field.", icon=ui.ICON_INFO)
        return
    valid = sum(1 for item in classes if item.kind == ep.KIND_VALID)
    ui.chips([f"{len(classes)} groups", (f"{valid} valid", "valid"),
              (f"{len(classes) - valid} invalid", "invalid")])
    for start in range(0, len(classes), EP_PER_ROW):
        for column, item in zip(st.columns(EP_PER_ROW), classes[start:start + EP_PER_ROW]):
            body = (f'<p>{ui.status_badge(item.expected)} '
                    f'<span class="atg-caption">{ui.esc(item.range_text)}</span></p>'
                    f'<p>Try: {ui.pill(bva.display_value(item.representative, spec))}</p>'
                    f'<p class="atg-caption">{ui.esc(item.reason)}</p>')
            with column:
                ui.card(f"{item.id} · {item.name}", body, item.kind)
    st.dataframe(ui.style_status(pd.DataFrame([{
        "Class ID": item.id,
        "Name": item.name,
        "Kind": item.kind,
        "Range": item.range_text,
        "Representative": bva.display_value(item.representative, spec),
        "Expected": ui.status_text(item.expected),
        "Reason": item.reason,
    } for item in classes])), hide_index=True, use_container_width=True)
    figure = go.Figure(go.Bar(
        x=[valid, len(classes) - valid], y=["Valid", "Invalid"], orientation="h",
        marker_color=[COLOR_SUCCESS, COLOR_DANGER], text=[valid, len(classes) - valid],
        textposition="auto", hovertemplate="%{y}: %{x} groups<extra></extra>"))
    figure.update_traces(marker_cornerradius=8, width=0.55)
    figure.update_layout(template=ui.ATG_TEMPLATE, height=BAR_HEIGHT,
                         margin={"l": 70, "r": 10, "t": 10, "b": 40},
                         xaxis={"title": "Number of groups", "dtick": 1},
                         yaxis={"showgrid": False})
    with ui.card_container("Valid vs invalid groups"):
        st.plotly_chart(figure, use_container_width=True, theme=None, config=ui.PLOT_CONFIG,
                        key=f"ep_chart_{spec.id}")


def show_rules(table: DecisionTable, rules: list, transposed: bool) -> None:
    """Show rules in the classic layout (rules as columns) or transposed."""
    header, rows = dt.transposed_rows(table, rules) if transposed else dt.classic_rows(table, rules)
    ui.html(ui.table_html(header, rows))


def render_table(requirement: Requirement) -> None:
    """Decision Table tab."""
    table = requirement.decision_table
    if table is None:
        st.info(MSG_NO_TABLE, icon=ui.ICON_INFO)
        return
    if not table.rules:
        st.info(MSG_NO_RULES, icon=ui.ICON_INFO)
        return
    transposed = st.toggle("Show transposed view", key=f"analysis_transposed_{requirement.id}",
                           help="Show rules as rows instead of columns.")
    ui.section_title(f"Full table ({len(table.rules)} rules)")
    show_rules(table, table.rules, transposed)
    st.caption(ui.plain(dt.LEGEND))
    if table.simplified_rules:
        st.success(ui.plain(dt.simplification_banner(table)))
        ui.section_title(f"Simplified table ({len(table.simplified_rules)} rules)",
                         help="Rules with the same action that differ in one condition are merged.")
        show_rules(table, table.simplified_rules, transposed)
        st.caption(ui.plain(dt.LEGEND))
    ui.section_title("Why each rule is tested")
    for rule in table.rules:
        ui.html(f'<div class="atg-list-item">{ui.badge(rule.id, "primary")} '
                f'{ui.esc(dt.rule_reason(table, rule))}</div>')


def render() -> None:
    """Render the Analysis page."""
    ui.page_header("", "Analysis", "See the edge values, groups and rules behind every "
                                     "requirement, each with a plain reason.")
    ui.stepper(state.STEP_ANALYSIS)
    state.mark_visited(state.VISITED_ANALYSIS)
    if not state.get_project().requirements:
        ui.empty_state("", "Nothing to analyse yet",
                       "Add a requirement first, then come back to see its analysis.",
                       "Go to Requirements", state.PAGE_REQUIREMENTS, key="analysis_empty")
        return
    try:
        requirement, spec = select_target()
        mode = select_mode()
        render_summary(requirement, spec, mode)
        bva_tab, ep_tab, table_tab = st.tabs(
            ["Boundary Value Analysis", "Equivalence Partitioning", "Decision Table"])
        with bva_tab:
            render_bva(requirement, spec, mode)
        with ep_tab:
            render_ep(requirement, spec)
        with table_tab:
            render_table(requirement)
    except Exception as error:  # pylint: disable=broad-exception-caught
        st.error(f"Could not show the analysis: {error}", icon=ui.ICON_ERROR)
    ui.next_step_button("Next: Test Cases", state.PAGE_TEST_CASES)


render()
```
