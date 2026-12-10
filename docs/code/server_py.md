# `server.py` (147 lines)

QA Forge web server (Flask).

| Name | Kind | What it does |
|---|---|---|
| `stepper` | function | The five workflow steps: finished steps before ``current`` get a tick. |
| `glance` | function | Four numbers about the project for the Home page (empty when there is no data). |
| `make_page` | function | Create the view function of one page. |
| `create_app` | function | Build the Flask application: pages, JSON API and the save-after-change hook. |

## Code

```python
"""QA Forge web server (Flask).

Backend:  Python + Flask.  The testing logic lives in ``core/``; the routes in
          ``web/routes/`` answer the browser with JSON.
Frontend: HTML templates in ``web/templates/``, CSS in ``web/static/css/`` and
          JavaScript in ``web/static/js/``.

Run with:  python server.py      then open  http://localhost:5000
"""
from __future__ import annotations

import os
from datetime import timedelta

from flask import Flask, render_template, request

from web import store, texts, view
from web.routes import analysis, export, gap, project, requirements, test_cases, website

# (address, template, title, subtitle, icon, workflow step or 0)
PAGES = {
    "home": ("/", "home.html", "Home", "", "home", 0),
    "requirements": ("/requirements", "requirements.html", "Requirements",
                     "Add the rules you want to test: with a form, in plain English or as a "
                     "decision table.", "edit_note", 1),
    "quick_try": ("/quick-try", "quick_try.html", "Quick Try",
                  "Type one rule and see its summary and test cases straight away.", "bolt", 0),
    "analysis": ("/analysis", "analysis.html", "Analysis",
                 "See the edge values, groups and rules behind every requirement, each with a "
                 "plain reason.", "analytics", 2),
    "test_cases": ("/test-cases", "test_cases.html", "Test Cases",
                   "Generate ready-to-use test cases from your requirements, then filter, edit "
                   "or add your own.", "checklist", 3),
    "gap_checker": ("/gap-checker", "gap_checker.html", "Gap Checker",
                    "Paste or upload your own test cases and see which values you missed.",
                    "troubleshoot", 4),
    "website_checker": ("/website-checker", "website_checker.html", "Website Checker",
                        "Check one web page for broken links, image, accessibility, security "
                        "and HTML mistakes, and load time.", "language", 0),
    "export": ("/export", "export.html", "Export",
               "Download your test cases, gap results and website results.", "download", 5),
    "help": ("/help", "help.html", "Help",
             "How the techniques, the rule formats and the checkers work.", "help", 0),
}
# Top bar links: (label, address, pages that light the link up)
NAV = (
    ("Home", "/", ("home",)),
    ("Test Generator", "/requirements", ("requirements", "analysis", "test_cases", "quick_try")),
    ("Gap Checker", "/gap-checker", ("gap_checker",)),
    ("Website Checker", "/website-checker", ("website_checker",)),
    ("Export", "/export", ("export",)),
    ("Help", "/help", ("help",)),
)
STEP_ADDRESSES = ("/requirements", "/analysis", "/test-cases", "/gap-checker?flow=1", "/export")
VERDICT_KINDS = {"GOOD": "valid", "WARNING": "warn", "BAD": "invalid"}


def stepper(current: int) -> list[dict]:
    """The five workflow steps: finished steps before ``current`` get a tick."""
    done = store.steps_done()
    return [{"number": number, "name": name, "address": STEP_ADDRESSES[number - 1],
             "state": "done" if number < current and done[number - 1]
             else "active" if number == current else ""}
            for number, name in enumerate(store.STEP_NAMES, start=1)]


def glance() -> list[dict]:
    """Four numbers about the project for the Home page (empty when there is no data)."""
    current = store.get_project()
    if not current.has_data():
        return []
    result = current.gap_result
    check = current.website_checks[0] if current.website_checks else None
    return [
        {"icon": "edit_note", "label": "Requirements", "value": len(current.requirements),
         "kind": ""},
        {"icon": "checklist", "label": "Test cases", "value": len(current.test_cases), "kind": ""},
        {"icon": "donut_large", "label": "Gap coverage",
         "value": f"{result.coverage_pct}%" if result is not None else "–",
         "kind": VERDICT_KINDS.get(result.verdict.value, "") if result is not None else ""},
        {"icon": "language", "label": "Last website verdict",
         "value": view.status_text(check.verdict) if check is not None else "–",
         "kind": VERDICT_KINDS.get(check.verdict.value, "") if check is not None else ""},
    ]


def make_page(name: str):
    """Create the view function of one page."""
    _, template, title, subtitle, icon, step = PAGES[name]

    def page():
        # The Gap Checker shows the workflow bar only when you arrive with the Next button.
        show_steps = step and (name != "gap_checker" or request.args.get("flow") == "1")
        extra = {}
        if name == "home":
            extra["glance"] = glance()
        elif name == "help":
            extra["sections"] = [(heading, texts.to_html(body))
                                 for heading, body in texts.HELP_SECTIONS]
            extra["faq"] = texts.FAQ
            extra["about"] = texts.to_html(texts.ABOUT_TEXT)
        elif name == "requirements":
            extra["short_help"] = texts.to_html(texts.SHORT_FORM_HELP)
            extra["sentence_help"] = texts.to_html(texts.SENTENCE_HELP)
        elif name == "gap_checker":
            extra["formats_help"] = texts.to_html(texts.GAP_FORMATS_HELP)
            extra["placeholder"] = texts.GAP_PLACEHOLDER
        return render_template(template, page=name, title=title, subtitle=subtitle, icon=icon,
                               steps=stepper(step) if show_steps else [],
                               project_name=store.get_project().name, **extra)
    page.__name__ = f"page_{name}"
    return page


def create_app() -> Flask:
    """Build the Flask application: pages, JSON API and the save-after-change hook."""
    flask_app = Flask(__name__, template_folder="web/templates", static_folder="web/static")
    flask_app.secret_key = os.environ.get("QA_FORGE_SECRET", "qa-forge-local-secret")
    flask_app.permanent_session_lifetime = timedelta(days=30)
    flask_app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 * 1024
    flask_app.jinja_env.globals["nav"] = NAV

    for name, (address, *_rest) in PAGES.items():
        flask_app.add_url_rule(address, endpoint=name, view_func=make_page(name))
    for module in (project, requirements, analysis, test_cases, gap, website, export):
        flask_app.register_blueprint(module.bp)

    @flask_app.after_request
    def save_after_change(response):
        """Write the project to disk after every request that may have changed it."""
        if request.method != "GET" and request.path.startswith("/api/"):
            store.save_project()
        return response

    @flask_app.errorhandler(413)
    def too_large(_error):
        return store.fail("The file is too large (max 1 MB).", 413)

    return flask_app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False,
            threaded=True)
```
