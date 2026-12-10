# `ui/pages/home.py` (218 lines)

Home page: hero, quick try, how it works, features and project overview.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun or page switch. |
| `render_marquee` | function | A slow moving strip with the techniques the app covers. |
| `render_features` | function | Four feature cards; a click on a card opens its page. |
| `render_hero` | function | Plain hero: tagline, one sentence and the main button. |
| `quick_cases` | function | Generate the test cases of one rule in a temporary project (nothing is saved). |
| `add_to_project` | function | Add the quick-try rules to the real project as requirements. |
| `render_try_result` | function | Show the summary and test cases of the typed rule. |
| `use_example` | function | Put an example rule into the box and show its test cases. |
| `render_try_it` | function | 'See it in action' card: one rule in, summary and test cases out. |
| `render_glance` | function | Four metric cards about the loaded project. |
| `render` | function | Render the Home page. |

## Code

```python
"""Home page: hero, quick try, how it works, features and project overview."""
from __future__ import annotations

import pandas as pd
import streamlit as st

from core import bva
from core.models import FieldSpec, Project
from core.parser import parse_requirements
from core.testcase_generator import (apply_generation, field_summary, field_type_chip,
                                     requirement_from_field)
from core.validators import validate_english_text, validate_field
from ui import components as ui
from ui import state
from ui.styles import COLOR_DANGER, COLOR_SUCCESS, COLOR_WARNING

TRY_DEFAULT = "Age: 18 to 60"
KEY_TRY_TEXT = "draft_try_text"
KEY_TRY_RESULT = "draft_try_result"
HERO_SENTENCE = ("Type a rule and get edge values, groups and ready-to-use test cases, "
                 "then check your own tests and your website.")
HOW_IT_WORKS = [
    ("Type rules", "Write a rule such as “Age: 18 to 60” or build a decision table."),
    ("See the analysis", "Edge values, groups and rules, each with a plain reason."),
    ("Get test cases", "Ready-to-use test cases with steps, data and expected results."),
    ("Check gaps & export", "Compare your own tests, check a website and download Excel."),
]
VERDICT_COLORS = {"GOOD": COLOR_SUCCESS, "WARNING": COLOR_WARNING, "BAD": COLOR_DANGER}


def flash(kind: str, message: str) -> None:
    """Queue a message that is shown after the next rerun or page switch."""
    st.session_state.setdefault("flash", []).append((kind, message))


HERO_TAGS = ("Boundary values", "Equivalence classes", "Decision tables")
HERO_ART = (
    '<div class="atg-art" aria-hidden="true"><div class="glow"></div>'
    '<div class="ring r3"></div><div class="ring r2"></div><div class="ring r1"></div>'
    f'<div class="core"><i></i><i></i><b>{ui.icon_html("check")}</b></div>'
    + "".join(f'<div class="tag t{index}">{ui.icon_html("check_circle")}{ui.esc(label)}</div>'
              for index, label in enumerate(HERO_TAGS, start=1))
    + '</div>')
FEATURES = (
    ("bolt", "Test case generator", "Edge values, groups and decision-table rules from one rule.",
     state.PAGE_REQUIREMENTS),
    ("troubleshoot", "Gap checker", "Compare your own tests and see which values you missed.",
     state.PAGE_GAP_CHECKER),
    ("language", "Website checker", "Broken links, accessibility, security and HTML mistakes.",
     state.PAGE_WEBSITE_CHECKER),
    ("download", "Excel export", "One formatted workbook with every result.", state.PAGE_EXPORT),
)


MARQUEE_WORDS = ("Boundary values", "Equivalence classes", "Decision tables", "Gap checker",
                 "Website checker", "Excel export")


def render_marquee() -> None:
    """A slow moving strip with the techniques the app covers."""
    words = "".join(
        f'<span class="{"ghost" if index % 2 else "solid"}">{ui.esc(word)}</span>'
        + ('<span class="star">*</span>' if index % 3 == 2 else "")
        for index, word in enumerate(MARQUEE_WORDS))
    ui.html(f'<div class="atg-marquee" aria-hidden="true"><div class="track">{words}{words}</div></div>')


def render_features() -> None:
    """Four feature cards; a click on a card opens its page."""
    ui.section_title("What you can do")
    target = None
    for index, (column, (icon, title, text, page)) in enumerate(zip(st.columns(4), FEATURES)):
        with column, st.container(key=f"atg_feat_{index}"):
            ui.html(f'<div class="atg-card atg-feature"><div class="tile">{ui.icon_html(icon)}</div>'
                    f'<div class="atg-card-title">{ui.esc(title)}</div>'
                    f'<div class="atg-caption">{ui.esc(text)}</div></div>')
            if st.button(f"Open {title}", key=f"home_feature_{index}"):
                target = page
    if target:
        st.switch_page(target)


def render_hero() -> None:
    """Plain hero: tagline, one sentence and the main button."""
    with st.container(key="atg_hero"):
        left, right = st.columns([1.2, 1], gap="large", vertical_alignment="center")
        with left:
            ui.html('<div class="atg-hero">'
                    '<h1>Type a rule.<br><span class="hl">Get your test cases.</span></h1>'
                    f'<p>{ui.esc(HERO_SENTENCE)}</p></div>')
            with st.container(horizontal=True, key="atg_hero_buttons"):
                start = st.button("Start New Project", key="home_start", type="primary",
                                  help="Go to the Requirements page and add your first rule.")
        with right:
            ui.html(HERO_ART)
    if start:
        st.switch_page(state.PAGE_REQUIREMENTS)


def quick_cases(spec: FieldSpec, sentence: str) -> pd.DataFrame:
    """Generate the test cases of one rule in a temporary project (nothing is saved)."""
    temp = Project(name="Quick try")
    temp.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
    apply_generation(temp)
    return pd.DataFrame([{
        "ID": case.id,
        "Technique": case.technique,
        "Value": bva.display_value(case.test_data.get(spec.name), spec),
        "Expected": ui.status_text(case.expected),
        "Reason": case.reason,
    } for case in temp.test_cases])


def add_to_project(specs: list[FieldSpec], sentences: list[str]) -> None:
    """Add the quick-try rules to the real project as requirements."""
    project = state.get_project()
    existing = {requirement.text.strip().lower() for requirement in project.requirements}
    new = [(spec, sentence) for spec, sentence in zip(specs, sentences)
           if sentence.strip().lower() not in existing]
    if not new:
        st.toast("This rule is already in your project", icon=ui.ICON_INFO)
        return
    added = [project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))
             for spec, sentence in new]
    project.gap_result = None
    st.toast(f"Requirement {', '.join(req.id for req in added)} added", icon=ui.ICON_OK)


def render_try_result(text: str) -> None:
    """Show the summary and test cases of the typed rule."""
    errors = validate_english_text(text)
    if errors:
        ui.show_errors(errors)
        return
    result = parse_requirements(text)
    ui.show_errors(result.errors)
    if not result.fields:
        return
    problems = [message for spec in result.fields for message in validate_field(spec)]
    if problems:
        ui.show_errors(problems)
        return
    for spec, sentence in zip(result.fields, result.sentences):
        ui.summary_card(f"{spec.name} · {field_type_chip(spec)}", field_summary(spec))
        cases = quick_cases(spec, sentence)
        st.caption(f"{len(cases)} test cases, each with its expected result and reason:")
        st.dataframe(ui.style_status(cases), hide_index=True, use_container_width=True)
    if st.button("Add to my project", key="home_try_add",
                 help="Add this rule to your project as a requirement."):
        add_to_project(result.fields, result.sentences)


TRY_EXAMPLES = ("Age: 18 to 60", "Password must be 8 to 16 characters", "CGPA: 0.00 to 4.00",
                "Email must be a valid email")


def use_example(text: str) -> None:
    """Put an example rule into the box and show its test cases."""
    st.session_state[KEY_TRY_TEXT] = text
    st.session_state[KEY_TRY_RESULT] = text


def render_try_it() -> None:
    """'See it in action' card: one rule in, summary and test cases out."""
    ui.section_title("See it in action")
    st.session_state.setdefault(KEY_TRY_TEXT, TRY_DEFAULT)
    with ui.card_container():
        with st.container(horizontal=True, vertical_alignment="bottom", key="atg_try_row"):
            text = st.text_input("Rule", key=KEY_TRY_TEXT, label_visibility="collapsed",
                                 placeholder="For example: Age: 18 to 60")
            if st.button("Generate", type="primary", key="home_try_generate",
                         help="Show the test values for this rule."):
                st.session_state[KEY_TRY_RESULT] = text
        with st.container(horizontal=True, vertical_alignment="center", key="atg_try_examples"):
            st.markdown('<span class="atg-try-label">Try an example</span>',
                        unsafe_allow_html=True, width="content")
            for index, example in enumerate(TRY_EXAMPLES):
                st.button(example, key=f"home_try_example_{index}", on_click=use_example,
                          args=(example,))
        shown = st.session_state.get(KEY_TRY_RESULT)
        if shown is not None:
            try:
                with st.spinner("Generating..."):
                    render_try_result(shown)
            except Exception as error:  # pylint: disable=broad-exception-caught
                st.error(f"Could not generate test cases: {error}", icon=ui.ICON_ERROR)


def render_glance() -> None:
    """Four metric cards about the loaded project."""
    project = state.get_project()
    if not project.has_data():
        return
    ui.section_title("Your project at a glance")
    gap = project.gap_result
    check = project.website_checks[0] if project.website_checks else None
    gap_color = VERDICT_COLORS.get(gap.verdict.value) if gap is not None else None
    web_color = VERDICT_COLORS.get(check.verdict.value) if check is not None else None
    ui.metric_row([
        ("", len(project.requirements), "Requirements"),
        ("", len(project.test_cases), "Test cases"),
        ("", f"{gap.coverage_pct}%" if gap is not None else "–", "Gap coverage", gap_color),
        ("", ui.status_text(check.verdict) if check is not None else "–",
         "Last website verdict", web_color),
    ])


def render() -> None:
    """Render the Home page."""
    render_hero()
    render_marquee()
    render_try_it()
    render_glance()
    render_features()


render()
```
