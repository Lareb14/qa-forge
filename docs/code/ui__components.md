# `ui/components.py` (366 lines)

Reusable UI widgets (Section 12.7).

| Name | Kind | What it does |
|---|---|---|
| `plain` | function | Return the text without emoji (the minimal theme shows status with words and color). |
| `icon_html` | function | Return a Material Symbols icon (the icon font ships with Streamlit). |
| `html` | function | Render raw HTML. |
| `esc` | function | Escape a value for use inside HTML. |
| `page_header` | function | Big page title with an icon tile and a muted subtitle. |
| `stepper` | function | 5-step progress bar: steps before ``current`` are done, ``current`` is active. |
| `standalone_chip` | function | Chip shown on the Website Checker instead of the stepper. |
| `metric_card_html` | function | Return the HTML of a KPI card: icon tile, label and a big value tinted by ``color``. |
| `metric_card` | function | KPI card. |
| `metric_row` | function | Row of KPI cards given as (icon, value, label[, color[, sub]]). |
| `badge` | function | Return a pill badge; kind is valid, invalid, warn, muted or primary. |
| `status_badge` | function | Return a badge (colored dot + text) for an Expected / coverage / link / alt / verdict. |
| `_status_pair` | function | Return (text, badge kind) of a status value. |
| `status_text` | function | Return the text of a status (for table cells, where HTML is not possible). |
| `chips` | function | Row of chips; an item is text or (text, kind) with kind valid/invalid/warn/muted. |
| `pill` | function | Return a monospace code pill. |
| `card_html` | function | Return the HTML of a card; kind may be valid, invalid, warn or primary. |
| `card` | function | Generic card with an HTML body. |
| `card_container` | function | Context-manager card that can hold Streamlit widgets. |
| `summary_card` | function | Plain summary card ('Too small: under 18' ...). |
| `verdict_banner` | function | Colored banner for GOOD / WARNING / BAD / NONE (always with an emoji). |
| `progress_bar_html` | function | Return a colored progress bar (green >= 90, amber >= 60, red below). |
| `empty_state` | function | Centered block with a call-to-action button. |
| `section_title` | function | Section heading with an optional tooltip. |
| `confirm_button` | function | Two-step destructive confirmation; returns True once the user confirms. |
| `next_step_button` | function | Right-aligned navigation button to the next page. |
| `table_html` | function | Return a styled HTML table (used for the classic decision-table layout). |
| `toast_ok` | function | Success toast. |
| `show_errors` | function | Show every error message (not just the first one). |
| `reset_card_counter` | function | Restart the numbering of the keyed card containers (called once per script run). |
| `_cell_style` | function | Return the CSS of one status cell (green / red / amber / grey tint). |
| `style_status` | function | Return the table as a pandas Styler with tinted status cells. |
| `grid_html` | function | Return a responsive grid of card HTML (items appear one after another). |

## Code

```python
"""Reusable UI widgets (Section 12.7).

Functions ending in ``_html`` (and ``badge`` / ``status_badge``) return an
HTML string so they can be combined; the others render straight away.
"""
from __future__ import annotations

import re
from contextlib import contextmanager
from html import escape
from typing import Any, Iterator, Sequence

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from core.models import AltStatus, CoverageStatus, Expected, LinkCategory, Verdict
from ui import state
from ui.styles import (COLOR_ACCENT, COLOR_BORDER, COLOR_CARD, COLOR_DANGER, COLOR_DANGER_BG,
                       COLOR_DANGER_TEXT, COLOR_MUTED, COLOR_NEUTRAL_BG, COLOR_PRIMARY,
                       COLOR_SUCCESS, COLOR_SUCCESS_BG, COLOR_SUCCESS_TEXT, COLOR_WARNING,
                       COLOR_WARNING_BG, COLOR_WARNING_TEXT)

BADGE_KINDS = ("valid", "invalid", "warn", "muted", "primary")
COLOR_VIOLET = "#FB7185"
FONT_FAMILY = "Inter, system-ui, -apple-system, Segoe UI, sans-serif"
KEY_CARD_COUNTER = "_atg_card_counter"
MAX_METRICS_PER_ROW = 4
METRICS_WRAP_COLUMNS = 3
PLOT_CONFIG = {"displayModeBar": False}
ATG_TEMPLATE = go.layout.Template(layout={
    "font": {"family": FONT_FAMILY, "color": COLOR_MUTED, "size": 13},
    "paper_bgcolor": "rgba(0,0,0,0)",
    "plot_bgcolor": "rgba(0,0,0,0)",
    "colorway": [COLOR_PRIMARY, COLOR_ACCENT, COLOR_SUCCESS, COLOR_DANGER, COLOR_WARNING,
                 COLOR_VIOLET],
    "xaxis": {"gridcolor": COLOR_BORDER, "linecolor": COLOR_BORDER, "zeroline": False,
              "title": {"font": {"size": 13}}},
    "yaxis": {"gridcolor": COLOR_BORDER, "linecolor": COLOR_BORDER, "zeroline": False,
              "title": {"font": {"size": 13}}},
    "hoverlabel": {"bgcolor": COLOR_CARD, "bordercolor": "#2E3C66",
                   "font": {"family": FONT_FAMILY, "color": "#F1F3F9", "size": 13}},
    "margin": {"l": 10, "r": 10, "t": 10, "b": 10},
})
STATUS_COLUMNS = ("Expected", "Status", "Alt status", "Category", "Tool expects", "Type",
                  "Priority", "Kind")
_CELL_RED = ("invalid", "missing", "broken", "server error", "could not reach", "no alt",
             "unreachable", "negative", "high")
_CELL_GREEN = ("valid", "covered", "ok", "redirected", "positive")
_CELL_AMBER = ("blocked", "empty", "medium")
_CELL_GREY = ("skipped", "low")
VERDICT_ICONS = {Verdict.GOOD: "check_circle", Verdict.WARNING: "warning",
                 Verdict.BAD: "cancel", Verdict.NONE: "info"}
VERDICT_WORDS = {Verdict.GOOD: "Good", Verdict.WARNING: "Warning", Verdict.BAD: "Bad",
                 Verdict.NONE: "No result"}
VERDICT_CLASSES = {Verdict.GOOD: "good", Verdict.WARNING: "warning", Verdict.BAD: "bad",
                   Verdict.NONE: "none"}
ICON_OK = ":material/check_circle:"
ICON_ERROR = ":material/error:"
ICON_WARNING = ":material/warning:"
ICON_INFO = ":material/info:"
ICON_DONE = ":material/celebration:"
DEFAULT_EMPTY_ICON = "inbox"
_EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF☀-⛿⬀-⯿⏩-⏺✅❌❓"
    "✨➕✍✏ℹ]️? ?")
_STATUS_MAP: dict[Any, tuple[str, str]] = {
    Expected.VALID: ("Valid", "valid"),
    Expected.INVALID: ("Invalid", "invalid"),
    CoverageStatus.COVERED: ("Covered", "valid"),
    CoverageStatus.MISSING: ("Missing", "invalid"),
    LinkCategory.OK: ("OK", "valid"),
    LinkCategory.REDIRECT: ("Redirected", "valid"),
    LinkCategory.BROKEN_4XX: ("Broken", "invalid"),
    LinkCategory.BROKEN_5XX: ("Server error", "invalid"),
    LinkCategory.BLOCKED: ("Blocked", "warn"),
    LinkCategory.UNREACHABLE: ("Unreachable", "invalid"),
    LinkCategory.SKIPPED: ("Skipped", "muted"),
    AltStatus.OK: ("Alt OK", "valid"),
    AltStatus.EMPTY: ("Empty alt", "warn"),
    AltStatus.MISSING: ("No alt text", "invalid"),
    Verdict.GOOD: ("Good", "valid"),
    Verdict.WARNING: ("Warning", "warn"),
    Verdict.BAD: ("Bad", "invalid"),
    Verdict.NONE: ("None", "muted"),
}
_WORD_KINDS = {"valid": ("Valid", "valid"), "invalid": ("Invalid", "invalid"),
               "covered": ("Covered", "valid"), "missing": ("Missing", "invalid")}


def plain(text: Any) -> str:
    """Return the text without emoji (the minimal theme shows status with words and color)."""
    return _EMOJI.sub("", str(text))


def icon_html(name: str) -> str:
    """Return a Material Symbols icon (the icon font ships with Streamlit)."""
    return f'<span class="atg-ico" aria-hidden="true">{esc(name)}</span>'


def html(markup: str) -> None:
    """Render raw HTML."""
    st.markdown(markup, unsafe_allow_html=True)


def esc(value: Any) -> str:
    """Escape a value for use inside HTML."""
    return escape(str(value))


PAGE_ICONS = {"Requirements": "edit_note", "Analysis": "analytics", "Test Cases": "checklist",
              "Gap Checker": "troubleshoot", "Website Checker": "language",
              "Export": "download", "Help": "help"}
METRIC_ICONS = {"Requirements": "edit_note", "Test cases": "checklist",
                "Gap coverage": "donut_large", "Last website verdict": "language",
                "Problems": "error", "Warnings": "warning", "Links checked": "link",
                "Avg load": "speed"}
DEFAULT_METRIC_ICON = "insights"


def page_header(icon: str, title: str, subtitle: str) -> None:
    """Big page title with an icon tile and a muted subtitle."""
    name = icon if icon.isascii() and icon else PAGE_ICONS.get(title, "article")
    html(f'<div class="atg-page-head"><div class="atg-page-icon">{icon_html(name)}</div>'
         f'<div><p class="atg-page-title">{esc(title)}</p>'
         f'<p class="atg-page-subtitle">{esc(subtitle)}</p></div></div>')


def stepper(current: int) -> None:
    """5-step progress bar: steps before ``current`` are done, ``current`` is active."""
    parts = []
    for number, name in enumerate(state.STEP_NAMES, start=1):
        done = number < current and state.step_done(number)
        css = "done" if done else "active" if number == current else ""
        mark = "✓" if done else str(number)
        parts.append(f'<div class="atg-step {css}"><span class="dot">{mark}</span>'
                     f'{esc(name)}</div>')
    html(f'<div class="atg-stepper">{"".join(parts)}</div>')


def standalone_chip() -> None:
    """Chip shown on the Website Checker instead of the stepper."""
    html('<div class="atg-chips"><span class="atg-chip muted">Standalone tool</span></div>')


def metric_card_html(icon: str, value: Any, label: str, sub: str | None = None,
                     color: str | None = None) -> str:
    """Return the HTML of a KPI card: icon tile, label and a big value tinted by ``color``."""
    name = icon if icon.isascii() and icon else METRIC_ICONS.get(label, DEFAULT_METRIC_ICON)
    style = f' style="color:{color}"' if color else ""
    sub_html = f'<div class="sub">{esc(sub)}</div>' if sub else ""
    return (f'<div class="atg-card atg-metric"><div class="tile"{style}>{icon_html(name)}</div>'
            f'<div class="body"><div class="label">{esc(label)}</div>'
            f'<div class="value"{style} title="{esc(value)}">{esc(value)}</div>'
            f'{sub_html}</div></div>')


def metric_card(icon: str, value: Any, label: str, sub: str | None = None,
                color: str | None = None) -> None:
    """KPI card."""
    html(metric_card_html(icon, value, label, sub, color))


def metric_row(cards: Sequence[tuple]) -> None:
    """Row of KPI cards given as (icon, value, label[, color[, sub]])."""
    rendered = [metric_card_html(entry[0], entry[1], entry[2],
                                 sub=entry[4] if len(entry) > 4 else None,
                                 color=entry[3] if len(entry) > 3 else None)
                for entry in cards]
    columns = len(cards) if len(cards) <= MAX_METRICS_PER_ROW else METRICS_WRAP_COLUMNS
    html(grid_html(rendered, columns, "atg-metrics"))


def badge(text: str, kind: str = "primary") -> str:
    """Return a pill badge; kind is valid, invalid, warn, muted or primary."""
    css = kind if kind in BADGE_KINDS else "primary"
    return f'<span class="atg-badge atg-{css}">{esc(text)}</span>'


def status_badge(value: Any) -> str:
    """Return a badge (colored dot + text) for an Expected / coverage / link / alt / verdict."""
    text, kind = _status_pair(value)
    return badge(text, kind)


def _status_pair(value: Any) -> tuple[str, str]:
    """Return (text, badge kind) of a status value."""
    if value in _STATUS_MAP and not isinstance(value, str):
        return _STATUS_MAP[value]
    word = str(getattr(value, "value", value))
    return _WORD_KINDS.get(word.lower(), (word, "primary"))


def status_text(value: Any) -> str:
    """Return the text of a status (for table cells, where HTML is not possible)."""
    return _status_pair(value)[0]


def chips(items: Sequence[str | tuple[str, str]]) -> None:
    """Row of chips; an item is text or (text, kind) with kind valid/invalid/warn/muted."""
    parts = []
    for item in items:
        text, kind = (item, "") if isinstance(item, str) else item
        parts.append(f'<span class="atg-chip {esc(kind)}">{esc(text)}</span>')
    html(f'<div class="atg-chips">{"".join(parts)}</div>')


def pill(value: Any) -> str:
    """Return a monospace code pill."""
    return f'<span class="atg-pill">{esc(value)}</span>'


def card_html(title: str, body_html: str, kind: str = "") -> str:
    """Return the HTML of a card; kind may be valid, invalid, warn or primary."""
    title_html = f'<p class="atg-card-title">{esc(title)}</p>' if title else ""
    return f'<div class="atg-card {esc(kind)}">{title_html}{body_html}</div>'


def card(title: str, body_html: str, kind: str = "") -> None:
    """Generic card with an HTML body."""
    html(card_html(title, body_html, kind))


@contextmanager
def card_container(title: str | None = None) -> Iterator[None]:
    """Context-manager card that can hold Streamlit widgets."""
    number = st.session_state.get(KEY_CARD_COUNTER, 0) + 1
    st.session_state[KEY_CARD_COUNTER] = number
    with st.container(border=True, key=f"atgcard_{number}"):
        if title:
            html(f'<p class="atg-card-title">{esc(title)}</p>')
        yield


def summary_card(title: str, lines: Sequence[tuple[str, str]]) -> None:
    """Plain summary card ('Too small: under 18' ...)."""
    rows = "".join(f'<div><span class="k">{esc(label)}:</span>'
                   f'<span class="v">{esc(text)}</span></div>' for label, text in lines)
    card(title, f'<div class="atg-summary">{rows}</div>', "primary")


def verdict_banner(verdict: Verdict | str, text: str) -> None:
    """Colored banner for GOOD / WARNING / BAD / NONE (always with an emoji)."""
    value = Verdict(str(getattr(verdict, "value", verdict)))
    html(f'<div class="atg-banner {VERDICT_CLASSES[value]}" role="status">'
         f'<div class="emoji">{icon_html(VERDICT_ICONS[value])}</div>'
         f'<div><div class="word">{VERDICT_WORDS[value]}</div>'
         f'<div class="text">{esc(text)}</div></div></div>')


def progress_bar_html(percent: float) -> str:
    """Return a colored progress bar (green >= 90, amber >= 60, red below)."""
    color = COLOR_SUCCESS if percent >= 90 else COLOR_WARNING if percent >= 60 else COLOR_DANGER
    width = max(0.0, min(100.0, percent))
    return (f'<div class="atg-progress"><div style="width:{width}%;background:{color}">'
            '</div></div>')


def empty_state(icon: str, title: str, text: str, button_label: str | None = None,
                target_page: str | None = None, key: str | None = None) -> None:
    """Centered block with a call-to-action button."""
    html(f'<div class="atg-empty"><div class="icon">'
         f'{icon_html(icon if icon.isascii() and icon else DEFAULT_EMPTY_ICON)}</div>'
         f'<div class="title">{esc(title)}</div><div class="text">{esc(text)}</div></div>')
    if button_label and target_page:
        _, middle, _ = st.columns([2, 1, 2])
        with middle:
            if st.button(button_label, type="primary", use_container_width=True,
                         key=key or f"empty_{target_page}"):
                st.switch_page(target_page)


def section_title(text: str, help: str | None = None) -> None:  # pylint: disable=redefined-builtin
    """Section heading with an optional tooltip."""
    tip = f' <span title="{esc(help)}" style="cursor:help;color:#64748B">ⓘ</span>' if help else ""
    html(f'<p class="atg-section-title">{esc(text)}{tip}</p>')


def confirm_button(label: str, key: str, warning: str, primary: bool = False,
                   disabled: bool = False, help_text: str | None = None) -> bool:
    """Two-step destructive confirmation; returns True once the user confirms."""
    flag = f"confirm_{key}"
    if not st.session_state.get(flag):
        if st.button(label, key=f"{key}_ask", type="primary" if primary else "secondary",
                     use_container_width=True, disabled=disabled, help=help_text):
            st.session_state[flag] = True
            st.rerun()
        return False
    st.warning(warning, icon=ICON_WARNING)
    yes, no = st.columns(2)
    if yes.button("Yes, continue", key=f"{key}_yes", type="primary", use_container_width=True):
        st.session_state[flag] = False
        return True
    if no.button("Cancel", key=f"{key}_no", use_container_width=True):
        st.session_state[flag] = False
        st.rerun()
    return False


def next_step_button(label: str, page: str) -> None:
    """Right-aligned navigation button to the next page."""
    with st.container(horizontal=True, horizontal_alignment="right", key=f"atg_next_{page}"):
        if st.button(f"{label} →", key=f"next_{page}", type="primary"):
            st.switch_page(page)


def table_html(header: Sequence[str], rows: Sequence[Sequence[Any]]) -> str:
    """Return a styled HTML table (used for the classic decision-table layout)."""
    head = "".join(f"<th>{esc(cell)}</th>" for cell in header)
    body = "".join("<tr>" + "".join(f"<td>{esc(cell)}</td>" for cell in row) + "</tr>"
                   for row in rows)
    return ('<div class="atg-table-wrap"><table class="atg-table">'
            f'<thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')


def toast_ok(message: str) -> None:
    """Success toast."""
    st.toast(message, icon=ICON_OK)


def show_errors(errors: Sequence[str]) -> None:
    """Show every error message (not just the first one)."""
    for message in errors:
        st.error(message, icon=ICON_ERROR)


def reset_card_counter() -> None:
    """Restart the numbering of the keyed card containers (called once per script run)."""
    st.session_state[KEY_CARD_COUNTER] = 0


def _cell_style(value: Any) -> str:
    """Return the CSS of one status cell (green / red / amber / grey tint)."""
    text = str(value).lower()
    for words, background, color in ((_CELL_RED, COLOR_DANGER_BG, COLOR_DANGER_TEXT),
                                     (_CELL_AMBER, COLOR_WARNING_BG, COLOR_WARNING_TEXT),
                                     (_CELL_GREY, COLOR_NEUTRAL_BG, COLOR_MUTED),
                                     (_CELL_GREEN, COLOR_SUCCESS_BG, COLOR_SUCCESS_TEXT)):
        if any(re.search(rf"\b{re.escape(word)}\b", text) for word in words):
            return f"background-color:{background};color:{color};font-weight:600"
    return ""


def style_status(data: Any, columns: Sequence[str] = STATUS_COLUMNS) -> Any:
    """Return the table as a pandas Styler with tinted status cells.

    ``data`` is a DataFrame or a list of row dicts; only the status columns
    that exist are colored (green = good, red = bad, amber = warning).
    """
    frame = data if isinstance(data, pd.DataFrame) else pd.DataFrame(data)
    text_columns = frame.select_dtypes(include="object").columns
    frame = frame.copy()
    for name in text_columns:
        frame[name] = frame[name].map(lambda cell: plain(cell) if isinstance(cell, str) else cell)
    subset = [name for name in columns if name in frame.columns]
    styler = frame.style
    if not subset or frame.empty:
        return styler
    apply = getattr(styler, "map", None) or styler.applymap  # pandas < 2.1 has no Styler.map
    return apply(_cell_style, subset=subset)


def grid_html(cards: Sequence[str], columns: int, extra_class: str = "") -> str:
    """Return a responsive grid of card HTML (items appear one after another)."""
    return f'<div class="atg-grid cols-{columns} {esc(extra_class)}">{"".join(cards)}</div>'
```
