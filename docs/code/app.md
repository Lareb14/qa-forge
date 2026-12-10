# `app.py` (195 lines)

QA Forge entry point: page config, theme CSS, top bar and navigation.

| Name | Kind | What it does |
|---|---|---|
| `build_pages` | function | Create the st.Page objects, grouped as in the specification. |
| `topbar_logo` | function | Logo block: app mark and name. |
| `sidebar_project_name` | function | Editable project name. |
| `topbar_navigation` | function | Navigation links in workflow order; the active page is highlighted. |
| `_open_project_file` | function | Handle the Open (.json) uploader. |
| `_new_project_button` | function | New: asks for confirmation when the current project has data. |
| `_load_demo_button` | function | Load Demo: asks for confirmation when the current project has data. |
| `project_menu` | function | Project menu (a popover): name, New, Load Demo, Save and Open. |
| `current_mode` | function | Return the colour mode of the app (one setting shared by every open tab). |
| `apply_streamlit_theme` | function | Make the built-in widgets (inputs, tables, menus) follow the colour mode. |
| `mode_toggle` | function | Round button in the top bar that switches between dark and light mode. |
| `show_flash` | function | Show messages that were queued before a rerun. |
| `main` | function | Configure the page, draw the top bar and run the selected page. |

## Code

```python
"""QA Forge entry point: page config, theme CSS, top bar and navigation.

Run with:  streamlit run app.py
"""
from __future__ import annotations

import streamlit as st

from core import project_io
from ui import components as ui
from ui import state
from ui.styles import MODE_DARK, MODE_LIGHT, STREAMLIT_THEME, css_block

TAGLINE = "Type a rule. Get your test cases."
NAV_GROUPS: dict[str, list[tuple[str, str, str]]] = {
    "Start": [(state.PAGE_HOME, "Home", ":material/home:")],
    "Build": [
        (state.PAGE_REQUIREMENTS, "Requirements", ":material/edit_note:"),
        (state.PAGE_ANALYSIS, "Analysis", ":material/analytics:"),
        (state.PAGE_TEST_CASES, "Test Cases", ":material/checklist:"),
    ],
    "Check": [
        (state.PAGE_GAP_CHECKER, "Gap Checker", ":material/troubleshoot:"),
        (state.PAGE_WEBSITE_CHECKER, "Website Checker", ":material/language:"),
    ],
    "Report": [(state.PAGE_EXPORT, "Export", ":material/download:")],
    "Learn": [(state.PAGE_HELP, "Help", ":material/help:")],
}


def build_pages() -> dict[str, list]:
    """Create the st.Page objects, grouped as in the specification."""
    return {
        group: [st.Page(path, title=title, icon=icon, default=path == state.PAGE_HOME)
                for path, title, icon in entries]
        for group, entries in NAV_GROUPS.items()
    }


def topbar_logo() -> None:
    """Logo block: app mark and name."""
    ui.html('<div class="atg-logo"><div class="mark">QA</div>'
            '<div><div class="name">QA Forge</div>'
            f'<div class="tag">{ui.esc(TAGLINE)}</div></div></div>')


def sidebar_project_name() -> None:
    """Editable project name."""
    project = state.get_project()
    name = st.text_input("Project name", value=project.name, key=f"project_name_{id(project)}",
                         help="The name of your project. It is used in the Excel file name.")
    if name.strip() and name != project.name:
        project.name = name.strip()
        project.touch()


def topbar_navigation(pages: dict[str, list], current: object) -> None:
    """Navigation links in workflow order; the active page is highlighted."""
    current_path = getattr(current, "url_path", None)
    with st.container(key="atg_nav", horizontal=True):
        for group_pages in pages.values():
            for page in group_pages:
                active = "on" if page.url_path == current_path else "off"
                slug = "".join(char for char in page.title.lower() if char.isalnum())
                with st.container(key=f"atg_nav{active}_{slug}"):
                    st.page_link(page, label=page.title, icon=None)


def _open_project_file() -> None:
    """Handle the Open (.json) uploader."""
    uploaded = st.file_uploader("Open project (.json)", type=["json"], key="open_project_file",
                                help="Open a project that you saved earlier as a .json file.")
    if uploaded is None:
        st.session_state["opened_file_id"] = None
        return
    file_id = getattr(uploaded, "file_id", uploaded.name)
    if st.session_state.get("opened_file_id") == file_id:
        return
    st.session_state["opened_file_id"] = file_id
    try:
        project, info = project_io.load_with_info(uploaded.getvalue().decode("utf-8-sig"))
    except (project_io.ProjectFileError, UnicodeDecodeError):
        st.error(project_io.MSG_INVALID_PROJECT, icon=ui.ICON_ERROR)
        return
    state.set_project(project)
    st.session_state["flash"] = [("toast", f"Opened project '{project.name}'")]
    if info:
        st.session_state["flash"].append(("info", info))
    st.rerun()


def _new_project_button(has_data: bool) -> None:
    """New: asks for confirmation when the current project has data."""
    if has_data:
        if ui.confirm_button("New", "new_project",
                             "Start a new project? Unsaved changes will be lost."):
            state.reset_project()
            st.session_state["flash"] = [("toast", "New project started")]
            st.rerun()
    elif st.button("New", key="new_project_plain", use_container_width=True,
                   help="Start a new, empty project."):
        state.reset_project()
        st.rerun()


def _load_demo_button(has_data: bool) -> None:
    """Load Demo: asks for confirmation when the current project has data."""
    if has_data:
        load_demo = ui.confirm_button("Load Demo", "load_demo",
                                      "Load the demo project? It replaces the current project.",
                                      help_text="Load the Student Registration System demo.")
    else:
        load_demo = st.button("Load Demo", key="load_demo_plain", use_container_width=True,
                              help="Load the Student Registration System demo project.")
    if load_demo:
        state.set_project(project_io.load_demo())
        st.session_state["flash"] = [("toast", "Demo project loaded")]
        st.rerun()


def project_menu() -> None:
    """Project menu (a popover): name, New, Load Demo, Save and Open."""
    project = state.get_project()
    has_data = project.has_data()
    try:
        with st.container(key="atg_project"), st.popover("Project", icon=":material/folder:"):
            sidebar_project_name()
            _new_project_button(has_data)
            _load_demo_button(has_data)
            file_name = "_".join(project.name.split()) or "project"
            st.download_button("Save (.json)", data=project_io.save(project),
                               file_name=f"{file_name}.json", mime="application/json",
                               use_container_width=True, key="save_project",
                               help="Download the whole project as a .json file.")
            _open_project_file()
    except Exception as error:  # pylint: disable=broad-exception-caught
        st.error(f"Something went wrong: {error}", icon=ui.ICON_ERROR)


def current_mode() -> str:
    """Return the colour mode of the app (one setting shared by every open tab)."""
    return MODE_LIGHT if st.get_option("theme.base") == "light" else MODE_DARK


def apply_streamlit_theme(mode: str) -> None:
    """Make the built-in widgets (inputs, tables, menus) follow the colour mode."""
    for option, value in STREAMLIT_THEME[mode].items():
        st._config.set_option(f"theme.{option}", value)  # pylint: disable=protected-access


def mode_toggle() -> None:
    """Round button in the top bar that switches between dark and light mode."""
    dark = current_mode() == MODE_DARK
    with st.container(key="atg_mode"):
        clicked = st.button("", key="mode_toggle",
                            icon=":material/light_mode:" if dark else ":material/dark_mode:",
                            help="Switch to light mode" if dark else "Switch to dark mode")
    if clicked:
        apply_streamlit_theme(MODE_LIGHT if dark else MODE_DARK)
        st.rerun()


def show_flash() -> None:
    """Show messages that were queued before a rerun."""
    for kind, message in st.session_state.pop("flash", []):
        if kind == "toast":
            st.toast(message, icon=ui.ICON_OK)
        elif kind == "info":
            st.info(message, icon=ui.ICON_INFO)
        elif kind == "warning":
            st.warning(message, icon=ui.ICON_WARNING)
        else:
            st.error(message, icon=ui.ICON_ERROR)


def main() -> None:
    """Configure the page, draw the top bar and run the selected page."""
    st.set_page_config(page_title="QA Forge", page_icon=":material/science:", layout="wide",
                       initial_sidebar_state="collapsed")
    st.markdown(css_block(current_mode()), unsafe_allow_html=True)
    state.init_state()
    ui.reset_card_counter()
    pages = build_pages()
    navigation = st.navigation(pages, position="hidden")
    with st.container(key="atg_topbar", horizontal=True, vertical_alignment="center"):
        topbar_logo()
        topbar_navigation(pages, navigation)
        project_menu()
        mode_toggle()
    show_flash()
    navigation.run()


main()
```
