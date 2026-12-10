# `tests/test_project_io.py` (163 lines)

Project save/load and the demo project (Sections 11 and 14).

14 test functions.

## Code

```python
"""Project save/load and the demo project (Sections 11 and 14)."""
from __future__ import annotations

import json

import pytest

from conftest import int_field
from core import project_io as pio
from core.models import (DataType, FieldSpec, GapResult, Priority, Project, Requirement, TestCase,
                         Verdict, WebsiteCheck)


def test_round_trip_equality_with_gap_and_website(full_demo):
    assert full_demo.gap_result is not None and full_demo.website_checks
    text = pio.save(full_demo)
    loaded = pio.load(text)
    assert loaded == full_demo
    assert loaded.gap_result == full_demo.gap_result
    assert loaded.website_checks == full_demo.website_checks
    assert pio.save(loaded) == text


def test_saved_json_has_app_and_version(demo_project):
    data = json.loads(pio.save(demo_project))
    assert data["app"] == "AutoTestGen" and data["version"] == "2.0"
    assert data["name"] == "Student Registration System"
    assert len(data["requirements"]) == 7 and len(data["test_cases"]) == 57
    assert data["requirements"][0]["fields"][0]["data_type"] == "INTEGER"
    assert data["test_cases"][0]["priority"] == "High"


def test_types_are_restored(demo_project):
    loaded = pio.load(pio.save(demo_project))
    spec = loaded.requirements[0].fields[0]
    assert isinstance(spec, FieldSpec) and spec.data_type is DataType.INTEGER
    assert isinstance(loaded.test_cases[0], TestCase)
    assert loaded.test_cases[0].priority is Priority.HIGH
    assert isinstance(loaded.gap_result, GapResult) and loaded.gap_result.verdict is Verdict.BAD
    table = loaded.requirements[6].decision_table
    assert table.simplified_rules[1].values == [None, None, False]
    assert loaded.requirements[0].decision_table is None


@pytest.mark.parametrize("text", [
    "", "not json", "[1, 2, 3]", "{}", '{"app": "SomethingElse", "version": "2.0"}',
    '{"app": "AutoTestGen", "requirements": "nope"}',
    '{"app": "AutoTestGen", "requirements": [42]}',
    '{"app": "AutoTestGen", "name": 5}',
    '{"app": "AutoTestGen", "requirements": [{"fields": [{"data_type": "COLOUR"}]}]}'])
def test_invalid_json_rejected(text):
    with pytest.raises(pio.ProjectFileError) as error:
        pio.load(text)
    assert str(error.value) == "This file is not a valid QA Forge project."


def test_version_1_file_accepted():
    old = {
        "app": "AutoTestGen", "version": "1.0", "name": "Old Project",
        "requirements": [{"id": "REQ-001", "title": "Age validation", "text": "Age 18-60",
                          "source": "form",
                          "fields": [{"name": "Age", "data_type": "INTEGER", "min_value": 18,
                                      "max_value": 60}]}],
        "test_cases": [{"id": "TC-001", "requirement_id": "REQ-001", "field_name": "Age",
                        "technique": "BVA", "scenario": "old", "status": "PASSED"},
                       {"id": "TC-002", "technique": "STATE_TRANSITION"}],
        "runs": [{"id": "RUN-1", "passed": 3}],
        "bugs": [{"id": "BUG-1", "title": "old bug"}],
    }
    project, info = pio.load_with_info(json.dumps(old))
    assert info == ("Opened a version 1.0 project. Execution runs and bugs are not used in 2.0 "
                    "and were skipped.")
    assert project.name == "Old Project"
    assert len(project.requirements) == 1 and project.requirements[0].fields[0].max_value == 60
    assert [c.id for c in project.test_cases] == ["TC-001"]
    assert not hasattr(project, "runs") and not hasattr(project, "bugs")
    # missing fields get defaults
    assert project.settings["bva_mode"] == "robust" and project.gap_result is None
    assert project.requirements[0].fields[0].required is True
    # counters are moved past the ids that are already used
    assert project.next_requirement_id() == "REQ-002"
    assert project.next_test_case_id() == "TC-002"


def test_version_2_file_gives_no_info(demo_project):
    assert pio.load_with_info(pio.save(demo_project))[1] == ""


def test_demo_project_file_loads():
    project = pio.load(pio.DEMO_PATH.read_text(encoding="utf-8"))
    assert project.name == "Student Registration System"
    assert len(project.requirements) == 7
    assert len(project.test_cases) == 57
    assert project.gap_result is not None
    assert project.gap_result.coverage_pct == 30.5 and project.gap_result.verdict == Verdict.BAD
    assert len(project.gap_result.mismatches) == 1
    assert len(project.website_checks) == 1
    check = project.website_checks[0]
    assert isinstance(check, WebsiteCheck) and check.verdict == Verdict.BAD
    assert len(check.problems) == 4 and len(check.warnings) == 2
    assert pio.load_demo() == project


def test_demo_requirements_match_the_spec(demo_requirements):
    reqs = demo_requirements.requirements
    assert [r.id for r in reqs] == [f"REQ-00{n}" for n in range(1, 8)]
    assert [r.text for r in reqs[:5]] == [
        "Age: 18 to 60", "Password must be 8 to 16 characters.",
        "Email must be a valid email address.", "CGPA must be between 0.00 and 4.00.",
        "Program must be one of BSCS, BSSE, BSIT."]
    assert all(r.source == "english" for r in reqs[:5])
    assert reqs[5].decision_table.conditions == ["Valid Username", "Valid Password"]
    assert reqs[6].decision_table.actions == ["Full Scholarship", "Partial Scholarship",
                                              "Not Eligible"]
    assert len(reqs[6].decision_table.rules) == 8


def test_write_demo_file(tmp_path):
    path = tmp_path / "out" / "demo.json"
    project = pio.write_demo_file(path)
    assert path.exists()
    assert pio.load(path.read_text(encoding="utf-8")) == project
    assert len(project.test_cases) == 57 and len(project.website_checks) == 1


def test_main_usage(capsys):
    assert pio.main([]) == 1
    assert "--build-demo" in capsys.readouterr().out


def test_new_project_and_model_helpers():
    project = pio.new_project("Mine")
    assert project.name == "Mine" and not project.has_data()
    first = project.add_requirement(Requirement(title="A", fields=[int_field()]))
    second = project.add_requirement(Requirement(title="B", fields=[int_field(name="B")]))
    assert (first.id, second.id) == ("REQ-001", "REQ-002")
    assert project.get_requirement("REQ-002") is second
    assert project.get_requirement("REQ-999") is None
    assert project.has_data()


def test_requirement_ids_are_never_reused(demo_project):
    removed = demo_project.delete_requirement("REQ-001")
    assert removed == 12
    assert len(demo_project.test_cases) == 45 and demo_project.gap_result is None
    assert [r.id for r in demo_project.requirements][0] == "REQ-002"
    added = demo_project.add_requirement(Requirement(title="New", fields=[int_field()]))
    assert added.id == "REQ-008"


def test_at_most_five_website_checks_newest_first():
    project = Project()
    for number in range(7):
        project.add_website_check(WebsiteCheck(url=f"https://example.com/{number}"))
    assert len(project.website_checks) == 5
    assert project.website_checks[0].url.endswith("/6")
    assert project.website_checks[-1].url.endswith("/2")


def test_from_dict_rejects_non_objects():
    with pytest.raises(ValueError):
        Project.from_dict([])
```
