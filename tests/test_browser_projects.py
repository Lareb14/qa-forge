"""Regression tests for browser-managed project caches and history."""
import json

import pytest

from core import project_io
from core.models import WebsiteCheck
from web import store
from web.routes import website


@pytest.fixture
def browser(tmp_path, monkeypatch):
    from server import create_app
    monkeypatch.setattr(store, "SESSIONS_DIR", tmp_path / "sessions")
    app = create_app()
    app.config.update(TESTING=True)
    with app.test_client() as client:
        yield client


def workspace(key, rev="1"):
    return {"X-QA-Project": key * 32, "X-QA-Revision": rev}


def restore(client, headers, project):
    body = {"project": project, "rev": headers["X-QA-Revision"]}
    assert client.post("/api/project/sync", json=body, headers=headers).json["ok"]


def test_browser_projects_are_isolated_and_recover_after_cache_loss(browser):
    a, b = workspace("a"), workspace("b")
    assert browser.get("/projects").status_code == 200
    assert browser.get("/api/project", headers=a).status_code == 409
    restore(browser, a, project_io.save(project_io.new_project("Alpha")))
    restore(browser, b, project_io.save(project_io.new_project("Beta")))
    answer = browser.post("/api/try/add", headers=a, json={"text": "Age: 18 to 60"}).json
    snapshot = answer["_state"]
    assert len(json.loads(snapshot["project"])["requirements"]) == 1
    assert browser.get_cookie(store.REVISION_COOKIE) is None
    assert browser.get("/api/project", headers=b).json["name"] == "Beta"
    assert browser.get("/api/requirements", headers=b).json["requirements"] == []
    assert browser.get("/api/project/legacy").json["saved"] is None
    assert browser.post("/api/project/discard", headers=a).json["ok"]
    a = workspace("a", snapshot["rev"])
    missed = browser.get("/api/project", headers=a)
    assert missed.status_code == 409 and missed.headers["X-Need-Project"] == "1"
    restore(browser, a, snapshot["project"])
    assert len(browser.get("/api/requirements", headers=a).json["requirements"]) == 1
    assert browser.get("/api/project", headers=b).json["name"] == "Beta"
    with browser.application.test_client() as other:
        assert other.get("/api/project", headers=a).status_code == 409


def test_invalid_or_stale_workspace_cannot_replace_a_newer_cache(browser):
    headers = workspace("c", "123")
    restore(browser, headers, project_io.save(project_io.new_project("Current")))
    stale = {"rev": "100", "project": project_io.save(project_io.new_project("Stale"))}
    assert browser.post("/api/project/sync", headers=workspace("c", "100"), json=stale).status_code == 409
    assert browser.get("/api/project", headers=headers).json["name"] == "Current"
    assert browser.get("/api/project", headers=workspace("/")).status_code == 400
    assert not browser.post("/api/project/prepare", json={"project": "bad"}).json["ok"]
    assert not browser.post("/api/project/discard").json["ok"]


def test_gap_snapshots_remain_viewable_and_exportable(browser):
    headers = workspace("e")
    prepared = browser.post("/api/project/prepare", json={"demo": True}).json
    restore(browser, headers, prepared["project"])
    sample = browser.get("/api/gap/sample", headers=headers).json["text"]
    reqs = browser.get("/api/gap", headers=headers).json["requirements"]
    body = {"requirements": json.dumps([r["id"] for r in reqs]), "text": sample, "source": "new.csv"}
    answer = browser.post("/api/gap/check", data=body, headers=headers).json
    assert answer["ok"]
    headers = workspace("e", answer["_state"]["rev"])
    assert len(browser.get("/api/gap", headers=headers).json["history"]) == 2
    assert "new.csv" not in browser.get("/api/gap?history=1", headers=headers).json["result"]["caption"]
    assert browser.get("/api/gap/download?history=1", headers=headers).data.startswith(b"PK")
    browser.delete("/api/requirements/" + reqs[0]["id"], headers=headers)
    assert browser.get("/api/gap", headers=headers).json["result"] is None
    assert browser.get("/api/gap?history=0", headers=headers).json["result"] is not None


def test_managed_website_history_keeps_more_than_five_reports(browser, monkeypatch):
    headers = workspace("f")
    restore(browser, headers, project_io.save(project_io.new_project("Sites")))
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(website.website_checker, "check_website",
                        lambda url, *args, **kwargs: WebsiteCheck(url=url))
    for i in range(7):
        answer = browser.post("/api/website/check", headers=headers, json={
            "url": f"https://example.org/page{i}"}).json
        assert answer["ok"]
        headers = workspace("f", answer["_state"]["rev"])
    checks = browser.get("/api/website?index=6", headers=headers).json
    assert len(checks["history"]) == 7
    assert "page0" in checks["result"]["caption"]
    assert browser.get("/api/website/download?index=6", headers=headers).data.startswith(b"PK")
