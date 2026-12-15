"""Session storage and browser project caches.

Legacy sessions use one disk-backed project. IndexedDB workspaces use a distinct
in-memory cache per (browser session, project ID). The browser supplies the saved
revision again if the worker has restarted. Background jobs capture the same key.
"""
from __future__ import annotations

import os
import tempfile
import time
import uuid
from pathlib import Path
from typing import Any

from flask import g, jsonify, session

from core import project_io
from core.models import Project

# On Vercel the project folder is read-only, only the temporary folder can be written.
if os.environ.get("VERCEL"):
    SESSIONS_DIR = Path(tempfile.gettempdir()) / "qa-forge-sessions"
else:
    SESSIONS_DIR = Path(__file__).resolve().parent.parent / "instance" / "sessions"
STEP_NAMES = ["Requirements", "Analysis", "Test Cases", "Checks", "Export"]

_PROJECTS: dict[str, Project] = {}
_EXTRAS: dict[str, dict[str, Any]] = {}
_REVISIONS: dict[str, str] = {}
_SAVED: dict[str, str] = {}   # the project text that was saved last, to notice real changes
REVISION_COOKIE = "qf_rev"


def session_id() -> str:
    """Return the id of this browser (created on the first visit)."""
    if "sid" not in session:
        session["sid"] = uuid.uuid4().hex
        session.permanent = True
    return g.get("workspace_key", session["sid"])


def browser_project(sid: str) -> bool:
    return ":" in sid


def forget(sid: str) -> None:
    """Release one managed workspace without touching other projects."""
    for cache in (_PROJECTS, _EXTRAS, _REVISIONS, _SAVED):
        cache.pop(sid, None)


def _file_of(sid: str) -> Path:
    """Return the file that stores the project of one browser."""
    return SESSIONS_DIR / f"{sid}.json"


def project_of(sid: str) -> Project:
    """Return the project of the browser ``sid`` (memory, then file, then a new one)."""
    if sid not in _PROJECTS:
        if browser_project(sid):
            raise RuntimeError("Workspace must be restored before access")
        path = _file_of(sid)
        try:
            _PROJECTS[sid] = project_io.load(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            _PROJECTS[sid] = project_io.new_project()
        _SAVED[sid] = project_io.save(_PROJECTS[sid])
    return _PROJECTS[sid]


def get_project() -> Project:
    """Return the project of the current browser."""
    return project_of(session_id())


def save_project(sid: str | None = None) -> None:
    """Write the project to its file and give it a new revision, if it really changed."""
    sid = sid or session_id()
    if sid not in _PROJECTS:
        return
    text = project_io.save(_PROJECTS[sid])
    if text == _SAVED.get(sid):
        return
    _SAVED[sid] = text
    _REVISIONS[sid] = str(time.time_ns())
    _write_file(sid)


def _write_file(sid: str) -> None:
    """Write the project of ``sid`` to its file; without a disk it stays in memory."""
    if browser_project(sid):
        return
    try:
        SESSIONS_DIR.mkdir(parents=True, exist_ok=True)
        _file_of(sid).write_text(project_io.save(_PROJECTS[sid]), encoding="utf-8")
    except OSError:
        pass  # the project still lives in memory


def revision(sid: str | None) -> str:
    """Return the revision this server copy has of the project of ``sid`` ("" = none)."""
    return _REVISIONS.get(sid or "", "")


def is_behind(sid: str, newest: str) -> bool:
    """Is the project of this server copy older than revision ``newest`` of the browser?"""
    try:
        return int(revision(sid) or 0) < int(newest)
    except ValueError:
        return False


def snapshot(sid: str) -> dict[str, Any]:
    """Return everything the browser must keep to give the project back later."""
    return {"rev": revision(sid), "project": project_io.save(project_of(sid)),
            "exported": bool(_EXTRAS.get(sid, {}).get("exported"))}


def restore(sid: str, data: dict[str, Any]) -> bool:
    """Take the project back from the copy the browser kept; False if it is unusable."""
    try:
        project = project_io.load(str(data.get("project", "")))
    except ValueError:
        return False
    _PROJECTS[sid] = project
    _EXTRAS[sid] = {"exported": bool(data.get("exported"))}
    _REVISIONS[sid] = str(data.get("rev", ""))
    _SAVED[sid] = project_io.save(project)
    _write_file(sid)
    return True


def set_project(project: Project) -> None:
    """Replace the project of the current browser (clear everything, load the demo)."""
    sid = session_id()
    _PROJECTS[sid] = project
    _EXTRAS[sid] = {}
    _SAVED.pop(sid, None)
    save_project(sid)


def extra() -> dict[str, Any]:
    """Return small per-browser values that are not part of the project file."""
    return _EXTRAS.setdefault(session_id(), {})


def steps_done() -> list[bool]:
    """Return, for the five workflow steps, whether each one really has a result."""
    project = get_project()
    return [bool(project.requirements), bool(project.requirements), bool(project.test_cases),
            project.gap_result is not None or bool(project.website_checks),
            bool(extra().get("exported"))]


def ok(**data: Any):
    """Return a successful JSON answer."""
    return jsonify({"ok": True, **data})


def fail(errors: list[str] | str, status: int = 400):
    """Return a JSON answer with one or more error messages."""
    messages = [errors] if isinstance(errors, str) else list(errors)
    return jsonify({"ok": False, "errors": messages}), status
