"""QA Forge web server (Flask).

Backend:  Python + Flask.  The testing logic lives in ``core/``; the routes in
          ``web/routes/`` answer the browser with JSON.
Frontend: HTML templates in ``web/templates/``, CSS in ``web/static/css/`` and
          JavaScript in ``web/static/js/``.

Run with:  python server.py      then open  http://localhost:5000
"""
from __future__ import annotations

import json
import os
import re
from datetime import timedelta

from flask import Flask, g, jsonify, render_template, request, session

from web import store, texts, view
from web.routes import analysis, export, gap, project, requirements, test_cases, website

# (address, template, title, subtitle, icon, workflow step or 0)
PAGES = {
    "home": ("/", "home.html", "Home", "", "home", 0),
    "projects": ("/projects", "projects.html", "My projects", "", "folder", 0),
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
    "checks": ("/checks", "checks.html", "Optional checks",
               "Run either check, try both, or go straight to export.", "fact_check", 4),
    "gap_checker": ("/gap-checker", "gap_checker.html", "Gap Checker",
                    "Paste or upload your own test cases and see which values you missed.",
                    "troubleshoot", 4),
    "website_checker": ("/website-checker", "website_checker.html", "Website Checker",
                        "Find broken links, check page quality and see how fast a page loads.",
                        "language", 4),
    "export": ("/export", "export.html", "Export",
               "Download your test cases, gap results and website results.", "download", 5),
    "help": ("/help", "help.html", "Help",
             "How to use QA Forge, step by step.", "help", 0),
}
# Top bar links: (label, address, pages that light the link up)
NAV = (
    ("Home", "/", ("home",)),
    ("Test Generator", "/requirements", ("requirements", "analysis", "test_cases", "quick_try", "checks")),
    ("Gap Checker", "/gap-checker", ("gap_checker",)),
    ("Website Checker", "/website-checker", ("website_checker",)),
    ("Export", "/export", ("export",)),
    ("Help", "/help", ("help",)),
)
# Sent with every answer. The pages use their own files, Google Fonts and nothing else.
SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; "
        "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
}
STEP_ADDRESSES = ("/requirements", "/analysis", "/test-cases", "/checks", "/export")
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
        # Tools opened from the navbar stay standalone.
        checker = name in ("gap_checker", "website_checker")
        show_steps = step and (not checker or request.args.get("flow") == "1")
        extra = {}
        if name == "home":
            extra["glance"] = glance()
        elif name == "help":
            extra["guide"] = [(title, icon, address, button,
                               [texts.to_html(step) for step in steps], texts.to_html(tip))
                              for title, icon, address, button, steps, tip in texts.GUIDE]
            extra["sections"] = [(heading, texts.to_html(body))
                                 for heading, body in texts.HELP_SECTIONS]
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


SYNC_ADDRESS = "/api/project/sync"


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

    @flask_app.before_request
    def ask_for_project():
        """This server copy has an older project than the browser: ask the browser for it."""
        if request.path.startswith("/static/"):
            return None
        key = request.headers.get("X-QA-Project")
        if key is not None and request.path.startswith("/api/"):
            if not re.fullmatch(r"[0-9a-f]{32}", key):
                return store.fail("Invalid project ID.", 400)
            g.workspace_key = store.session_id() + ":" + key
            newest = request.headers.get("X-QA-Revision", "")
            if request.path == "/api/project/discard":
                return None
            if not re.fullmatch(r"[0-9]{1,24}", newest):
                return store.fail("Invalid project revision.", 400)
            current = store.revision(g.workspace_key)
            if request.path == SYNC_ADDRESS:
                request.max_content_length = 32 * 1024 * 1024
                if current and int(current) > int(newest):
                    return store.fail("A newer project version is available. Refresh this page.", 409)
                return None
            if current and not store.is_behind(g.workspace_key, newest):
                return None
            g.behind = True
            response = jsonify(ok=False, errors=["Restore the browser project."])
            response.headers["X-Need-Project"] = "1"
            return response, 409
        if request.path == "/api/project/prepare":
            request.max_content_length = 32 * 1024 * 1024
            return None
        if request.path == SYNC_ADDRESS or request.path == "/api/project/legacy":
            return None
        newest = request.cookies.get(store.REVISION_COOKIE)
        if not newest or "sid" not in session or not store.is_behind(session["sid"], newest):
            return None
        g.behind = True
        if request.path.startswith("/api/"):
            answer = jsonify(ok=False, errors=["Loading your project, please try again."])
            answer.headers["X-Need-Project"] = "1"
            return answer, 409
        return render_template("sync.html") if request.method == "GET" else None

    @flask_app.after_request
    def save_after_change(response):
        """Save after every change and give the browser its copy of the changed project."""
        is_api = request.path.startswith("/api/")
        for name, value in SECURITY_HEADERS.items():
            response.headers.setdefault(name, value)
        if not request.path.startswith("/static/"):
            response.headers["Cache-Control"] = "no-store"
        if g.get("behind") or request.path in (SYNC_ADDRESS, "/api/project/prepare",
                                                 "/api/project/legacy", "/api/project/discard"):
            return response
        if request.method != "GET" and is_api:
            store.save_project()
        sid = g.get("workspace_key") or session.get("sid")
        revision = store.revision(sid)
        if g.get("workspace_key"):
            if response.is_json and revision and request.headers.get("X-QA-Revision") != revision:
                answer = response.get_json()
                if isinstance(answer, dict):
                    answer["_state"] = store.snapshot(sid)
                    response.set_data(json.dumps(answer))
            return response
        if is_api and response.is_json and revision \
                and request.cookies.get(store.REVISION_COOKIE) != revision:
            answer = response.get_json()
            if isinstance(answer, dict):
                answer["_state"] = store.snapshot(sid)
                response.set_data(json.dumps(answer))
                response.set_cookie(store.REVISION_COOKIE, revision, samesite="Lax",
                                    max_age=int(flask_app.permanent_session_lifetime.total_seconds()))
        return response

    @flask_app.errorhandler(413)
    def too_large(_error):
        return store.fail("The file is too large (max 1 MB).", 413)

    return flask_app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False,
            threaded=True)
