# `tests/test_testcase_generator.py` (258 lines)

Test case generator (Section 7).

20 test functions.

## Code

```python
"""Test case generator (Section 7)."""
from __future__ import annotations

import time
from collections import Counter

import pytest

from conftest import dec_field, email_field, enum_field, int_field, str_field
from core import testcase_generator as tg
from core.models import (Priority, Project, Requirement, Technique, TestCase, TestType)

EXPECTED_COUNTS = {"REQ-001": 12, "REQ-002": 9, "REQ-003": 7, "REQ-004": 11, "REQ-005": 6,
                   "REQ-006": 4, "REQ-007": 8}


def by_req(project, req_id):
    return [c for c in project.test_cases if c.requirement_id == req_id]


def single(spec, **options):
    project = Project()
    project.add_requirement(tg.requirement_from_field(spec))
    return tg.generate_test_cases(project, tg.GenerationOptions(**options))


def test_demo_counts_per_requirement(generated_project):
    counts = Counter(c.requirement_id for c in generated_project.test_cases)
    assert dict(counts) == EXPECTED_COUNTS
    assert len(generated_project.test_cases) == 57


@pytest.mark.parametrize("req_id,bva_n,ep_n,merged", [
    ("REQ-001", 6, 6, 0), ("REQ-002", 4, 3, 2), ("REQ-003", 0, 7, 0), ("REQ-004", 6, 5, 0),
    ("REQ-005", 0, 6, 0)])
def test_demo_technique_split(generated_project, req_id, bva_n, ep_n, merged):
    techniques = Counter(c.technique for c in by_req(generated_project, req_id))
    assert techniques.get("BVA", 0) == bva_n
    assert techniques.get("EP", 0) == ep_n
    assert techniques.get("BVA, EP", 0) == merged


def test_sequential_ids_in_order(generated_project):
    ids = [c.id for c in generated_project.test_cases]
    assert ids == [f"TC-{n:03d}" for n in range(1, 58)]
    assert [c.requirement_id for c in generated_project.test_cases] == sorted(
        c.requirement_id for c in generated_project.test_cases)
    age = by_req(generated_project, "REQ-001")
    assert [c.technique for c in age] == ["BVA"] * 6 + ["EP"] * 6
    assert generated_project.counters["tc"] == 58


def test_duplicate_merge(generated_project):
    merged = [c for c in by_req(generated_project, "REQ-002") if c.technique == "BVA, EP"]
    assert [len(c.test_data["Password"]) for c in merged] == [7, 17]
    first = merged[0]
    assert first.source_label == "Min-1 (just below lower limit) / EC2"
    assert first.reason == ("A 7-character value is just below the minimum length (8). "
                            "It should be rejected. Fewer than 8 characters should be rejected.")
    assert first.priority == Priority.HIGH
    assert merged[1].source_label == "Max+1 (just above upper limit) / EC3"


def test_remove_duplicates_off_keeps_both():
    assert len(single(str_field(), remove_duplicates=False)) == 11
    assert len(single(str_field())) == 9


def test_options_change_counts(demo_requirements):
    assert len(single(int_field(), bva_mode="normal")) == 10
    assert len(single(int_field(), include_ep=False)) == 6
    cases = tg.generate_test_cases(demo_requirements, tg.GenerationOptions(dt_use_simplified=True))
    assert len([c for c in cases if c.requirement_id == "REQ-007"]) == 5
    assert len([c for c in cases if c.requirement_id == "REQ-006"]) == 3


def test_test_data_has_all_fields():
    project = Project()
    requirement = Requirement(title="Signup", fields=[int_field(), str_field(), email_field(),
                                                      enum_field()])
    project.add_requirement(requirement)
    cases = tg.generate_test_cases(project)
    assert cases
    for case in cases:
        assert set(case.test_data) == {"Age", "Password", "Email", "Program"}
    first = cases[0]
    assert first.field_name == "Age" and first.test_data["Age"] == 17
    assert first.test_data["Password"] == "Test1234Test"
    assert first.test_data["Email"] == "student@example.com"
    assert first.test_data["Program"] == "BSCS"


def test_priority_rules(generated_project):
    age = {c.source_label.split(" ")[0]: c for c in by_req(generated_project, "REQ-001")}
    for label in ("Min-1", "Min", "Max", "Max+1"):
        assert age[label].priority == Priority.HIGH
    for label in ("Min+1", "Max-1"):
        assert age[label].priority == Priority.MEDIUM
    assert age["EC1"].priority == Priority.LOW
    for label in ("EC2", "EC3", "EC4", "EC5", "EC6"):
        assert age[label].priority == Priority.MEDIUM
    rules = by_req(generated_project, "REQ-007")
    assert all(c.priority == Priority.HIGH for c in rules)


def test_type_rules(generated_project):
    for case in generated_project.test_cases:
        if case.technique == Technique.DECISION_TABLE.value:
            continue
        expected_type = TestType.POSITIVE if case.expected == "Valid" else TestType.NEGATIVE
        assert case.test_type == expected_type
    login = by_req(generated_project, "REQ-006")
    assert [c.test_type for c in login] == [TestType.POSITIVE] + [TestType.NEGATIVE] * 3
    scholarship = by_req(generated_project, "REQ-007")
    assert [c.test_type for c in scholarship].count(TestType.POSITIVE) == 1


def test_field_templates(generated_project):
    case = generated_project.test_cases[0]
    assert case.scenario == "Verify Age with Min-1 value: 17"
    assert case.precondition == "Application is running and the Age validation input form is open."
    assert case.steps == [
        "Open the Age validation form.", 'Enter "17" in the Age field.',
        "Fill all other fields with valid data.", "Click Submit.", "Observe the system response."]
    assert case.expected == "Invalid"
    assert case.expected_text == "System rejects Age = 17 and shows a validation error."
    assert case.reason == "17 is just below the lowest allowed value (18). It should be rejected."
    valid = generated_project.test_cases[1]
    assert valid.expected_text == "System accepts Age = 18 and proceeds successfully."
    assert valid.field_name == "Age" and valid.requirement_id == "REQ-001"


def test_decision_table_templates(generated_project):
    case = by_req(generated_project, "REQ-007")[2]
    assert case.technique == "DECISION_TABLE" and case.field_name == "Scholarship"
    assert case.scenario == "Verify rule R3: High CGPA=Yes, Low Income=No, Full Time=Yes"
    assert case.precondition == "Application is running and the Scholarship module is open."
    assert case.steps == [
        "Open the Scholarship module.", "Set High CGPA to Yes.", "Set Low Income to No.",
        "Set Full Time to Yes.", "Submit / trigger the action.", "Observe the system response."]
    assert case.test_data == {"High CGPA": "Yes", "Low Income": "No", "Full Time": "Yes"}
    assert case.expected == "Partial Scholarship"
    assert case.expected_text == "System performs action: Partial Scholarship."
    assert case.reason.startswith("Rule R3: when High CGPA is Yes")
    assert case.source_label == "R3"


def test_every_test_case_has_a_reason(generated_project):
    assert all(c.reason and c.scenario and c.steps for c in generated_project.test_cases)


def test_manual_test_cases_are_kept(generated_project):
    manual = tg.add_manual_test_case(generated_project, TestCase(
        requirement_id="REQ-001", field_name="Age", scenario="My own check"))
    assert manual.id == "TC-058" and manual.technique == "MANUAL"
    generated = tg.apply_generation(generated_project)
    assert generated == 57
    cases = generated_project.test_cases
    assert len(cases) == 58
    assert cases[0].id == "TC-058" and cases[0].scenario == "My own check"
    assert [c.id for c in cases[1:]] == [f"TC-{n:03d}" for n in range(59, 116)]
    assert generated_project.counters["tc"] == 116


def test_apply_generation_clears_gap_result_and_stores_settings(demo_project):
    assert demo_project.gap_result is not None
    tg.apply_generation(demo_project, tg.GenerationOptions(bva_mode="normal"))
    assert demo_project.gap_result is None
    assert demo_project.settings["bva_mode"] == "normal"
    assert len(demo_project.test_cases) == 53  # Age and CGPA lose Min-1 and Max+1


def test_empty_and_spaces_rendering(generated_project):
    age_empty = next(c for c in by_req(generated_project, "REQ-001") if c.source_label == "EC6")
    assert age_empty.scenario == "Verify Age with Empty value: (empty)"
    assert age_empty.steps[1] == 'Enter "(empty)" in the Age field.'
    assert age_empty.expected_text == "System rejects Age = (empty) and shows a validation error."
    assert age_empty.test_data["Age"] == ""
    spaces = next(c for c in by_req(generated_project, "REQ-002") if c.source_label == "EC4")
    assert "(spaces)" in spaces.scenario and "(spaces)" in spaces.expected_text
    assert tg.format_test_data({"Age": "", "Name": " ", "N": 5}) == (
        "Age = (empty); Name = (spaces); N = 5")


def test_500_test_cases_in_under_two_seconds():
    project = Project()
    for number in range(50):
        project.add_requirement(tg.requirement_from_field(int_field(name=f"Field{number}")))
    start = time.perf_counter()
    cases = tg.generate_test_cases(project)
    elapsed = time.perf_counter() - start
    assert len(cases) == 600 >= 500
    assert elapsed < 2.0


def test_options_round_trip_and_summary(generated_project):
    options = tg.GenerationOptions.from_settings({"bva_mode": "normal"})
    assert options.bva_mode == "normal" and options.include_ep is True
    assert tg.GenerationOptions.from_settings(None).to_settings() == {
        "bva_mode": "robust", "include_ep": True, "remove_duplicates": True,
        "dt_use_simplified": False}
    summary = tg.count_summary(generated_project.test_cases)
    assert summary["Total"] == 57
    assert summary["Positive"] + summary["Negative"] == 57
    assert summary["High"] + summary["Medium"] + summary["Low"] == 57


def test_field_summary():
    assert tg.field_summary(int_field()) == [
        ("Too small", "under 18"), ("Correct", "18 to 60"), ("Too big", "over 60"),
        ("Edge values to test", "17, 18, 19, 59, 60, 61")]
    lines = dict(tg.field_summary(str_field()))
    assert lines["Too short"] == "fewer than 8 characters"
    assert lines["Too long"] == "more than 16 characters"
    assert lines["Edge lengths to test"] == "7, 8, 9, 15, 16, 17"
    email = dict(tg.field_summary(email_field()))
    assert email["Correct"] == "Correct email" and "Missing @" in email["Not accepted"]
    assert dict(tg.field_summary(enum_field()))["Correct"] == "BSCS, BSSE, BSIT"
    assert dict(tg.field_summary(int_field(high=None)))["Correct"] == "18 or more"
    assert dict(tg.field_summary(int_field(low=None)))["Correct"] == "60 or less"
    assert dict(tg.field_summary(int_field(), "normal"))["Edge values to test"] == "18, 19, 59, 60"


def test_describe_and_rule_text():
    assert tg.describe_field(int_field()) == "Age must be a whole number from 18 to 60 (required)."
    assert "optional" in tg.describe_field(int_field(required=False))
    assert "at least 18" in tg.describe_field(int_field(high=None))
    assert "at most 60" in tg.describe_field(int_field(low=None))
    assert "2 decimal places" in tg.describe_field(dec_field())
    assert tg.describe_field(str_field()) == "Password must be 8 to 16 characters long (required)."
    assert "at least 8" in tg.describe_field(str_field(high=None))
    assert "at most 16" in tg.describe_field(str_field(low=None))
    assert tg.describe_field(email_field()) == "Email must be a valid email address (required)."
    assert "5 to 50 characters" in tg.describe_field(email_field(low=5, high=50))
    assert tg.describe_field(enum_field()) == "Program must be one of BSCS, BSSE, BSIT (required)."
    assert tg.field_rule_text(int_field()) == "18 to 60"
    assert tg.field_rule_text(str_field()) == "length 8 to 16"
    assert tg.field_rule_text(enum_field()) == "BSCS, BSSE, BSIT"
    assert tg.field_rule_text(email_field()) == "valid email"
    assert tg.field_rule_text(int_field(high=None)) == "at least 18"
    assert tg.field_rule_text(int_field(low=None)) == "at most 60"
    assert tg.field_rule_text(dec_field()) == "0.00 to 4.00"
    assert "length 5 to 50" in tg.field_rule_text(email_field(low=5, high=50))
    assert tg.field_type_chip(int_field()) == "INTEGER 18–60"
    assert tg.field_type_chip(str_field()) == "STRING length 8–16"
    assert tg.field_type_chip(email_field()) == "EMAIL"
    assert tg.field_type_chip(enum_field()) == "ENUM (3 options)"
    assert tg.field_type_chip(int_field(high=None)) == "INTEGER 18–…"


def test_requirement_builders(demo_requirements):
    requirement = tg.requirement_from_field(int_field())
    assert requirement.title == "Age validation" and requirement.source == "form"
    assert requirement.text == "Age must be a whole number from 18 to 60 (required)."
    table_req = demo_requirements.requirements[5]
    assert table_req.title == "Login decision table" and table_req.source == "decision_table"
    assert "Valid Username" in table_req.text
```
