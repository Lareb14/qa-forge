"""Tests of the Flask web layer: every page opens and the JSON API works end to end."""
from __future__ import annotations

import io
import json
import time

import pytest

from core import project_io
from web import store


@pytest.fixture(name="client")
def client_fixture(tmp_path, monkeypatch):
    """A browser-like test client with its own empty session folder."""
    monkeypatch.setattr(store, "SESSIONS_DIR", tmp_path / "sessions")
    from server import app  # pylint: disable=import-outside-toplevel
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client


def post(client, url, body=None):
    """POST JSON and return the decoded answer."""
    return client.post(url, json=body or {}).get_json()


@pytest.mark.parametrize("address", ["/", "/quick-try", "/requirements", "/analysis", "/test-cases",
                                     "/checks", "/gap-checker", "/website-checker", "/export", "/help"])
def test_every_page_opens(client, address):
    response = client.get(address)
    assert response.status_code == 200
    assert b"QA Forge" in response.data


def test_gap_checker_shows_steps_only_in_the_workflow(client):
    assert b"atg-stepper" not in client.get("/gap-checker").data
    assert b"atg-stepper" in client.get("/gap-checker?flow=1").data
    assert b"atg-stepper" not in client.get("/website-checker").data


def test_checks_are_optional_and_both_tools_return_to_the_workflow(client):
    cases = client.get("/test-cases").data
    assert b'href="/checks"' in cases and b'/gap-checker?flow=1' not in cases
    choices = client.get("/checks").data
    assert b'Optional checks' in choices and b'Continue to export' in choices
    for path in ("/gap-checker?flow=1", "/website-checker?flow=1"):
        assert path.encode() in choices
        tool = client.get(path).data
        assert b'atg-stepper' in tool and b'href="/checks"' in tool
        assert b'Continue to export' in tool


def test_try_rule_returns_test_cases(client):
    answer = post(client, "/api/try", {"text": "Age: 18 to 60"})
    assert answer["ok"] and answer["results"][0]["count"] > 0
    assert answer["results"][0]["table"]["columns"][0] == "ID"


def test_try_rule_rejects_reversed_range(client):
    answer = post(client, "/api/try", {"text": "Age: 60 to 18"})
    assert not answer["ok"] and answer["errors"]


def test_add_tried_rule_skips_duplicates(client):
    assert post(client, "/api/try/add", {"text": "Age: 18 to 60"})["added"] == 1
    assert post(client, "/api/try/add", {"text": "Age: 18 to 60"})["added"] == 0
    assert len(client.get("/api/requirements").get_json()["requirements"]) == 1


def test_form_requirement_add_edit_delete(client):
    field = {"name": "Age", "data_type": "INTEGER", "min_value": "18", "max_value": "60",
             "required": True}
    assert post(client, "/api/requirements", {"title": "Age rule", "field": field})["ok"]
    listed = client.get("/api/requirements").get_json()["requirements"]
    assert listed[0]["field"]["min_value"] == 18
    field["max_value"] = "65"
    edited = post(client, "/api/requirements", {"title": "Age rule", "field": field,
                                                "edit_id": listed[0]["id"]})
    assert edited["ok"] and "updated" in edited["message"]
    assert client.delete(f"/api/requirements/{listed[0]['id']}").get_json()["ok"]
    assert client.get("/api/requirements").get_json()["requirements"] == []


def test_form_requirement_shows_validation_errors(client):
    field = {"name": "Age", "data_type": "INTEGER", "min_value": "60", "max_value": "18"}
    answer = client.post("/api/requirements", json={"title": "", "field": field})
    assert answer.status_code == 400 and len(answer.get_json()["errors"]) >= 2


def test_plain_english_parse_and_confirm(client):
    parsed = post(client, "/api/requirements/parse",
                  {"text": "Age: 18 to 60\nEmail must be a valid email"})
    assert parsed["ok"] and len(parsed["rows"]) == 2
    assert post(client, "/api/requirements/confirm", {"rows": parsed["rows"]})["ok"]
    assert len(client.get("/api/requirements").get_json()["requirements"]) == 2


def test_decision_table_flow(client):
    body = {"name": "Login", "conditions": ["Valid Username", "Valid Password"],
            "actions": ["Login Success", "Show Error"]}
    rules = post(client, "/api/decision-table/rules", body)
    assert rules["ok"] and len(rules["rules"]) == 4
    body["rule_actions"] = ["Login Success", "Show Error", "Show Error", "Show Error"]
    assert post(client, "/api/decision-table/preview", body)["ready"]
    assert post(client, "/api/decision-table", body)["ok"]
    listed = client.get("/api/requirements").get_json()["requirements"]
    assert listed[0]["is_table"] and listed[0]["table"]["rule_actions"][0] == "Login Success"


def test_demo_project_analysis_and_test_cases(client):
    assert post(client, "/api/project/demo")["ok"]
    analysis = client.get("/api/analysis").get_json()
    assert not analysis["empty"] and analysis["bva"]["line"]["points"]
    for requirement in analysis["requirements"]:
        answer = client.get(f"/api/analysis?requirement={requirement['id']}").get_json()
        assert answer["ok"] and answer["requirement"] == requirement["id"]
    assert post(client, "/api/test-cases/generate", {"bva_mode": "robust"})["ok"]
    cases = client.get("/api/test-cases").get_json()["cases"]
    assert cases
    edited = client.patch(f"/api/test-cases/{cases[0]['id']}", json={"reason": "Checked"})
    assert edited.get_json()["case"]["reason"] == "Checked"
    manual = post(client, "/api/test-cases/manual", {
        "requirement_id": cases[0]["requirement_id"], "field": cases[0]["field"],
        "scenario": "Check that a normal value is accepted", "steps": "Type the value in the box",
        "test_data": f"{cases[0]['field']}=25", "expected": "Valid"})
    assert manual["ok"]
    assert post(client, "/api/test-cases/delete", {"ids": [cases[0]["id"]]})["ok"]
    assert len(client.get("/api/test-cases").get_json()["cases"]) == len(cases)


def test_manual_test_case_needs_a_scenario(client):
    post(client, "/api/project/demo")
    assert not post(client, "/api/test-cases/manual", {"requirement_id": "REQ-001"})["ok"]


def test_number_of_test_cases_has_a_limit(client):
    post(client, "/api/project/demo")
    assert post(client, "/api/test-cases/generate", {})["ok"]
    total = len(client.get("/api/test-cases").get_json()["cases"])
    for bad in (str(total + 1), "100000", "0", "-3", "abc", "2.5"):
        assert not post(client, "/api/test-cases/generate", {"max_cases": bad})["ok"], bad
    assert len(client.get("/api/test-cases").get_json()["cases"]) == total
    assert post(client, "/api/test-cases/generate", {"max_cases": "10"})["ok"]
    cases = client.get("/api/test-cases").get_json()["cases"]
    assert len(cases) == 10
    assert len({case["requirement_id"] for case in cases}) == 7   # no requirement is left out
    assert [case["id"] for case in cases] == [f"TC-{n:03d}" for n in range(1, 11)]
    assert post(client, "/api/test-cases/generate", {"max_cases": ""})["ok"]
    assert len(client.get("/api/test-cases").get_json()["cases"]) == total


def test_pages_send_security_headers_and_a_description(client):
    page = client.get("/")
    for name in ("Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options"):
        assert page.headers.get(name), name
    assert b'<meta name="description"' in page.data


GOOD_MANUAL = {"requirement_id": "REQ-001", "field": "Age", "expected": "Valid",
               "scenario": "Check that age 25 is accepted", "steps": "Type 25 in the Age box",
               "test_data": "Age=25"}


def test_manual_test_case_rejects_random_letters(client):
    post(client, "/api/project/demo")
    assert post(client, "/api/test-cases/manual", GOOD_MANUAL)["ok"]
    for name, bad in (("scenario", "fgdfg"), ("steps", "dgfd"), ("field", "gdfgdf"),
                      ("expected", "Maybe"), ("test_data", "Height=25"), ("test_data", ""),
                      ("precondition", "dgdf"), ("steps", "")):
        answer = post(client, "/api/test-cases/manual", {**GOOD_MANUAL, name: bad})
        assert not answer["ok"] and answer["errors"], name


def test_manual_form_offers_the_fields_of_each_requirement(client):
    post(client, "/api/project/demo")
    first = client.get("/api/test-cases").get_json()["requirements"][0]
    assert first["fields"] == ["Age"] and first["expected"] == ["Valid", "Invalid"]


def test_gap_check_with_the_sample_file(client):
    post(client, "/api/project/demo")
    sample = client.get("/api/gap/sample").get_json()
    requirements = [item["id"] for item in client.get("/api/gap").get_json()["requirements"]]
    form = {"text": sample["text"], "source": sample["name"], "mode": "robust",
            "requirements": json.dumps(requirements)}
    assert client.post("/api/gap/read", data=form).get_json()["preview"]["table"]["rows"]
    answer = client.post("/api/gap/check", data=form).get_json()
    assert answer["ok"] and answer["result"]["missing"] > 0
    assert client.get("/api/gap/download").data[:2] == b"PK"   # an .xlsx file is a zip file


def test_gap_check_reads_an_uploaded_file(client):
    post(client, "/api/project/demo")
    data = {"file": (io.BytesIO(b"Test ID,Field,Value,Expected\nT1,Age,17,Invalid\n"), "mine.csv"),
            "requirements": "[]", "mode": "robust"}
    answer = client.post("/api/gap/check", data=data, content_type="multipart/form-data").get_json()
    assert answer["ok"] and "mine.csv" in answer["result"]["caption"]


def test_website_check_of_the_built_in_test_page(client):
    assert post(client, "/api/website/check", {"test_page": True, "options": {"load_runs": 1}})["ok"]
    for _ in range(120):
        job = client.get("/api/website/progress").get_json()
        if job["state"] != "running":
            break
        time.sleep(0.25)
    assert job["state"] == "done"
    page = client.get("/api/website").get_json()
    assert page["result"]["verdict"] == "BAD" and len(page["result"]["load"]["runs"]) == 1
    assert page["defaults"]["load_runs"] == 1
    assert client.get("/api/website/download?index=0").data[:2] == b"PK"


def test_website_check_rejects_a_bad_address(client):
    answer = client.post("/api/website/check", json={"url": "not a url!!"})
    assert answer.status_code == 400 and answer.get_json()["errors"]


def test_export_download_marks_the_last_step(client):
    assert not client.get("/api/export").get_json()["any"]
    post(client, "/api/project/demo")
    info = client.get("/api/export").get_json()
    assert info["any"] and not info["exported"]
    assert client.get("/api/export/download?sections=").status_code == 400
    assert client.get("/api/export/download?sections=test_cases,gap").data[:2] == b"PK"
    assert client.get("/api/export").get_json()["exported"]


def test_project_rename_and_new(client):
    post(client, "/api/project/demo")
    answer = post(client, "/api/project/name", {"name": "My Project"})
    assert answer["name"] == "My Project" and "saved" in answer["message"]
    assert client.get("/api/project").get_json()["name"] == "My Project"
    assert client.post("/api/project/name", json={"name": "  "}).status_code == 400
    assert post(client, "/api/project/new")["ok"]
    assert not client.get("/api/project").get_json()["has_data"]


def test_same_minimum_and_maximum_is_rejected(client):
    answer = client.post("/api/try", json={"text": "Age: 0 to 0"})
    assert answer.status_code == 400
    assert "cannot be the same" in " ".join(answer.get_json()["errors"])


def test_negative_age_is_rejected(client):
    answer = client.post("/api/try", json={"text": "Age: -1 to 60"})
    assert answer.status_code == 400
    assert "cannot be negative" in " ".join(answer.get_json()["errors"])


def test_project_survives_a_server_restart(client):
    post(client, "/api/try/add", {"text": "Age: 18 to 60"})
    store._PROJECTS.clear()  # pylint: disable=protected-access
    assert len(client.get("/api/requirements").get_json()["requirements"]) == 1


# ---------------------------------------------------------------- several server copies
def forget_everything(tmp_path):
    """Make this server look like a fresh copy that never saw the project."""
    for memory in (store._PROJECTS, store._EXTRAS, store._REVISIONS, store._SAVED):  # pylint: disable=protected-access
        memory.clear()
    for file in (tmp_path / "sessions").glob("*.json"):
        file.unlink()


def test_a_change_gives_the_browser_a_copy_of_the_project(client):
    answer = post(client, "/api/project/demo")
    assert answer["_state"]["rev"]
    assert "Student" in answer["_state"]["project"]
    assert client.get_cookie(store.REVISION_COOKIE).value == answer["_state"]["rev"]
    assert "_state" not in client.get("/api/requirements").get_json()


def test_a_fresh_server_copy_asks_for_the_project_and_gets_it_back(client, tmp_path):
    kept = post(client, "/api/project/demo")["_state"]
    count = len(client.get("/api/requirements").get_json()["requirements"])
    forget_everything(tmp_path)

    response = client.get("/api/requirements")
    assert response.status_code == 409 and response.headers["X-Need-Project"] == "1"
    assert b"sync.js" in client.get("/requirements").data
    assert client.get("/static/js/sync.js").status_code == 200

    assert post(client, "/api/project/sync", kept)["ok"]
    answer = client.get("/api/requirements").get_json()
    assert len(answer["requirements"]) == count and "_state" not in answer
    assert b"sync.js" not in client.get("/requirements").data


def test_sync_rejects_an_unusable_copy(client):
    assert not post(client, "/api/project/sync", {"rev": "1", "project": "not a project"})["ok"]


def test_a_request_that_changes_nothing_keeps_the_revision(client):
    first = post(client, "/api/project/demo")["_state"]["rev"]
    answer = post(client, "/api/requirements/describe", {"name": "Age", "type": "INTEGER"})
    assert "_state" not in answer
    assert client.get_cookie(store.REVISION_COOKIE).value == first


def test_test_cases_page_gets_the_equivalence_groups_of_every_field(client):
    post(client, "/api/project/demo")
    groups = client.get("/api/test-cases").get_json()["groups"]
    age = next(group for group in groups if "Age" in group["title"])
    assert [item["range"] for item in age["valid"]] == ["18 ≤ Age ≤ 60"]
    assert {"Age < 18", "Age > 60"} <= {item["range"] for item in age["invalid"]}
