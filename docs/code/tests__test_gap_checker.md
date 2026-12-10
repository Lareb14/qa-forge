# `tests/test_gap_checker.py` (352 lines)

Gap checker (Section 8), including the exact Section 8.8 numbers.

32 test functions.

## Code

```python
"""Gap checker (Section 8), including the exact Section 8.8 numbers."""
from __future__ import annotations

import time

import pytest

from core import bva, gap_checker, project_io
from core import test_import as ti
from core import models
from core.models import CoverageStatus, Technique, Verdict


def sample_tests(project):
    path = project_io.SAMPLE_TESTS_PATH
    return ti.read_tests(file_bytes=path.read_bytes(), file_name=path.name,
                         known_names=gap_checker.known_names(project)).tests


def parse_tests(text, project):
    result = ti.read_tests(text=text, known_names=gap_checker.known_names(project))
    assert result.errors == [], result.errors
    return result.tests


def check(text, project, **kwargs):
    return gap_checker.check_gaps(project, parse_tests(text, project), **kwargs)


def coverage(result, name):
    return next(c for c in result.per_field if c.field_name == name)


@pytest.fixture
def sample_result(generated_project):
    return gap_checker.check_gaps(generated_project, sample_tests(generated_project), None,
                                  "robust", source_name="sample_tester_tests.csv")


# ---- Section 8.8: the sample file ----

def test_sample_tests_read_matched_not_matched(sample_result):
    assert sample_result.tests_total == 16
    assert sample_result.tests_matched == 15
    assert [(u.test_id, u.row_numbers) for u in sample_result.unmatched] == [("T15", [16])]
    assert sample_result.warnings == ["Row 16: field 'Agee' does not match any rule."]
    assert sample_result.source_name == "sample_tester_tests.csv"


def test_sample_items_coverage_and_verdict(sample_result):
    assert len(sample_result.items) == 59
    assert sample_result.items_covered == 18
    assert sample_result.items_missing == 41
    assert sample_result.coverage_pct == 30.5
    assert sample_result.verdict == Verdict.BAD
    assert sample_result.banner == "Many gaps: only 30.5% of the generated values are tested."


def test_sample_age(sample_result):
    age = coverage(sample_result, "Age")
    assert (age.bva_covered, age.bva_total, age.ep_covered, age.ep_total) == (3, 6, 3, 6)
    messages = gap_checker.missing_messages(sample_result, "Age")
    assert any(m.startswith("You tested 18 but not 17 (Min-1).") for m in messages)
    assert any(m.startswith("You tested 18 but not 19 (Min+1).") for m in messages)
    assert any(m.startswith("You tested 60 but not 59 (Max-1).") for m in messages)
    untested = [i.item_label for i in sample_result.items
                if i.field_name == "Age" and i.technique == "EP"
                and i.status == CoverageStatus.MISSING]
    assert untested == ["EC2 Too small", "EC5 Not a whole number", "EC6 Empty"]


@pytest.mark.parametrize("name,covered,total", [
    ("Password", 4, 11), ("Email", 2, 7), ("CGPA", 3, 11), ("Program", 2, 6)])
def test_sample_other_fields(sample_result, name, covered, total):
    c = coverage(sample_result, name)
    assert c.bva_covered + c.ep_covered == covered
    assert c.bva_total + c.ep_total == total


def test_sample_decision_tables(sample_result):
    login, scholarship = coverage(sample_result, "Login"), coverage(sample_result, "Scholarship")
    assert (login.rules_covered, login.rules_total) == (1, 4)
    assert (scholarship.rules_covered, scholarship.rules_total) == (0, 8)
    assert scholarship.note == "No tests for decision table Scholarship at all."
    assert login.note == ""
    assert gap_checker.missing_messages(sample_result, "Scholarship")[0] == scholarship.note


def test_sample_wrong_expected(sample_result):
    assert len(sample_result.mismatches) == 1
    mismatch = sample_result.mismatches[0]
    assert (mismatch.test_id, mismatch.field_name, mismatch.value) == ("T3", "Age", "60")
    assert (mismatch.your_expected, mismatch.tool_expected) == ("Invalid", "Valid")
    assert mismatch.reason == ("Test T3: you expected Invalid for Age = 60, but 60 is the "
                               "highest allowed value. It should be accepted.")


def test_sample_covered_by(sample_result):
    age_min = next(i for i in sample_result.items
                   if i.field_name == "Age" and i.item_label == "Min")
    assert age_min.status == CoverageStatus.COVERED and age_min.covered_by == ["T1"]
    assert age_min.message == ""
    correct = next(i for i in sample_result.items if i.item_label == "EC1 Correct"
                   and i.field_name == "Age")
    assert correct.covered_by == ["T1", "T2", "T3"]


# ---- message templates ----

def test_see_tc_link(sample_result):
    item = next(i for i in sample_result.items if i.field_name == "Age" and i.item_label == "Min-1")
    assert item.tc_id == "TC-001"
    assert item.message == "You tested 18 but not 17 (Min-1). See TC-001."
    rule = next(i for i in sample_result.items if i.field_name == "Scholarship"
                and i.item_label == "R1")
    assert rule.message.endswith("See TC-050.")
    assert all(i.message.rstrip(".").split(" ")[-1].startswith("TC-")
               for i in sample_result.items if i.status == CoverageStatus.MISSING)
    # without generated test cases there is no link
    fresh = models.Project()
    project_io.add_demo_requirements(fresh)
    plain = gap_checker.check_gaps(fresh, sample_tests(fresh))
    assert plain.coverage_pct == 30.5
    assert all("See TC-" not in i.message and i.tc_id == "" for i in plain.items)


def test_neighbour_rule(demo_requirements):
    result = check("Field,Value\nAge,19\nAge,59\n", demo_requirements,
                   requirement_ids=["REQ-001"])
    messages = gap_checker.missing_messages(result, "Age")
    # no Min / Max covered: the nearest covered point at that edge is used
    assert "You tested 19 but not 17 (Min-1)." in messages
    assert "You tested 19 but not 18 (Min)." in messages
    assert "You tested 59 but not 61 (Max+1)." in messages
    # Min is preferred over a nearer covered point
    result = check("Field,Value\nAge,17\nAge,18\n", demo_requirements,
                   requirement_ids=["REQ-001"])
    assert "You tested 18 but not 19 (Min+1)." in gap_checker.missing_messages(result, "Age")


def test_no_neighbour_rule(demo_requirements):
    result = check("Field,Value\nAge,30\n", demo_requirements, requirement_ids=["REQ-001"])
    messages = gap_checker.missing_messages(result, "Age")
    assert "Missing Min-1: 17 (just below lower limit)." in messages
    assert "Missing Max: 60 (upper limit)." in messages


def test_string_messages_use_length(demo_requirements):
    result = check("Field,Value\nPassword,Test1234\n", demo_requirements,
                   requirement_ids=["REQ-002"])
    messages = gap_checker.missing_messages(result, "Password")
    assert "You tested length 8 but not length 7 (Min-1)." in messages
    assert "Missing Max: length 16 (upper limit)." in messages


def test_length_tokens_cover_points(demo_requirements):
    result = check("Field,Value\nPassword,len=7\nPassword,16 chars\nPassword,(spaces)\n",
                   demo_requirements, requirement_ids=["REQ-002"])
    covered = [i.item_label for i in result.items if i.status == CoverageStatus.COVERED]
    assert covered == ["Min-1", "Max", "EC1 Correct length", "EC2 Too short", "EC4 Only spaces"]


def test_ep_message(demo_requirements):
    result = check("Field,Value\nAge,30\n", demo_requirements, requirement_ids=["REQ-001"])
    messages = gap_checker.missing_messages(result, "Age")
    assert "No test for group EC2 'Too small' (Age < 18). Try 13." in messages
    assert "No test for group EC6 'Empty' (empty). Try (empty)." in messages


def test_decision_table_message(demo_requirements):
    result = check("Test ID,Valid Username,Valid Password\nT1,Yes,Yes\n", demo_requirements,
                   requirement_ids=["REQ-006"])
    assert gap_checker.missing_messages(result, "Login") == [
        "Rule R2 (Valid Username=Yes, Valid Password=No) has no test. Expected action: Show Error.",
        "Rule R3 (Valid Username=No, Valid Password=Yes) has no test. Expected action: Show Error.",
        "Rule R4 (Valid Username=No, Valid Password=No) has no test. Expected action: Show Error."]


def test_at_all_lines(demo_requirements):
    result = check("Field,Value\nAge,30\n", demo_requirements)
    assert coverage(result, "Age").note == ""
    assert coverage(result, "Password").note == "No tests for Password at all."
    assert coverage(result, "Login").note == "No tests for decision table Login at all."
    assert gap_checker.missing_messages(result, "Password")[0] == "No tests for Password at all."
    assert len(gap_checker.missing_messages(result)) == 58 + 6


def test_decimal_values_compare_as_numbers(demo_requirements):
    result = check("Field,Value\nCGPA,4\nCGPA,0.0\n", demo_requirements,
                   requirement_ids=["REQ-004"])
    covered = [i.item_label for i in result.items
               if i.status == CoverageStatus.COVERED and i.technique == "BVA"]
    assert covered == ["Min", "Max"]


# ---- expected-result check ----

def test_decision_table_mismatch(demo_requirements):
    result = check("Test ID,Valid Username,Valid Password,Expected\nT1,Yes,Yes,Show Error\n"
                   "T2,No,No,show error\n", demo_requirements)
    assert len(result.mismatches) == 1
    mismatch = result.mismatches[0]
    assert (mismatch.test_id, mismatch.field_name) == ("T1", "Login")
    assert (mismatch.your_expected, mismatch.tool_expected) == ("Show Error", "Login Success")
    assert "Rule R1" in mismatch.reason


def test_mismatch_reason_for_non_boundary_value(demo_requirements):
    result = check("Test ID,Field,Value,Expected\nT1,Age,10,Valid\nT2,Age,30,fail\n",
                   demo_requirements)
    assert [m.test_id for m in result.mismatches] == ["T1", "T2"]
    assert result.mismatches[0].reason == (
        "Test T1: you expected Valid for Age = 10, but 10 is below the lowest allowed value "
        "(18). It should be rejected.")
    assert result.mismatches[1].tool_expected == "Valid"


def test_blank_expected_counts_coverage_without_mismatch(demo_requirements):
    result = check("Test ID,Field,Value,Expected\nT1,Age,60,\n", demo_requirements)
    assert result.mismatches == [] and result.warnings == []
    assert coverage(result, "Age").bva_covered == 1


def test_multi_field_test_is_valid_only_if_every_value_is_valid():
    from conftest import int_field, str_field
    from core.models import Project, Requirement
    project = Project()
    project.add_requirement(Requirement(title="Signup", fields=[int_field(), str_field()]))
    result = check("Test ID,Age,Password,Expected\nT1,18,Test1234,Valid\nT2,18,short,Valid\n"
                   "T3,17,Test1234,Invalid\n", project)
    assert [m.test_id for m in result.mismatches] == ["T2"]
    assert result.mismatches[0].field_name == "Password"
    assert coverage(result, "Age").bva_covered == 2


def test_mixed_requirement_note(demo_requirements):
    result = check("Age = 18; Password = Test1234 -> Invalid\n", demo_requirements)
    assert result.warnings == ["Test Line 1 mixes fields from REQ-001 and REQ-002, so its "
                               "expected result was not checked."]
    assert result.mismatches == []
    assert coverage(result, "Age").bva_covered == 1
    assert coverage(result, "Password").bva_covered == 1


# ---- row warnings ----

def test_r1_unknown_field(demo_requirements):
    result = check("Test ID,Field,Value,Expected\nT1,Agee,25,Valid\nT2,Age,25,Valid\n"
                   "T2,Colour,red,Valid\n", demo_requirements)
    assert result.warnings == ["Row 2: field 'Agee' does not match any rule.",
                               "Row 4: field 'Colour' does not match any rule."]
    assert [u.test_id for u in result.unmatched] == ["T1"]
    assert result.tests_matched == 1 and result.tests_total == 2


def test_r2_not_all_conditions(demo_requirements):
    result = check("Test ID,Field,Value,Expected\nT1,Valid Username,Yes,Login Success\n",
                   demo_requirements)
    assert result.warnings == [
        "Test T1: not all conditions of 'Login' are set (missing: Valid Password)."]
    assert coverage(result, "Login").rules_covered == 0
    assert coverage(result, "Login").note == ""
    assert result.tests_matched == 1


# ---- verdicts, filters, modes ----

@pytest.mark.parametrize("pct,total,verdict", [
    (100.0, 10, Verdict.GOOD), (90.0, 10, Verdict.GOOD), (89.9, 10, Verdict.WARNING),
    (60.0, 10, Verdict.WARNING), (59.9, 10, Verdict.BAD), (0.0, 10, Verdict.BAD),
    (0.0, 0, Verdict.NONE)])
def test_verdict_thresholds(pct, total, verdict):
    assert gap_checker.verdict_for(pct, total) == verdict


def test_banner_texts():
    assert gap_checker.banner_text(Verdict.GOOD, 95.0, 1) == (
        "Well covered: 95.0% of the generated values are tested.")
    assert gap_checker.banner_text(Verdict.WARNING, 70.0, 7) == (
        "Some gaps: 7 values or groups are not tested.")
    assert gap_checker.banner_text(Verdict.NONE, 0.0, 0) == "There is nothing to compare yet."


def test_no_requirements_gives_none(demo_requirements):
    result = gap_checker.check_gaps(demo_requirements, [], requirement_ids=[])
    assert result.verdict == Verdict.NONE and result.items == []
    assert result.banner == "There is nothing to compare yet."


def test_requirement_filter(demo_requirements):
    tests = sample_tests(demo_requirements)
    result = gap_checker.check_gaps(demo_requirements, tests, ["REQ-001"])
    assert len(result.items) == 12 and result.items_covered == 6
    assert result.coverage_pct == 50.0
    assert [c.field_name for c in result.per_field] == ["Age"]
    assert result.tests_matched == 5
    assert gap_checker.known_names(demo_requirements, ["REQ-006"]) == [
        "Valid Username", "Valid Password"]


def test_requirement_column_restricts_matching(demo_requirements):
    tests = [models.TesterTest(test_id="T1", row_numbers=[2], values={"Age": "18"},
                        requirement="REQ-002"),
             models.TesterTest(test_id="T2", row_numbers=[3], values={"Age": "18"},
                        requirement="REQ-001"),
             models.TesterTest(test_id="T3", row_numbers=[4], values={"Valid Username": "Yes",
                                                              "Valid Password": "No"},
                        requirement="Login decision table")]
    result = gap_checker.check_gaps(demo_requirements, tests)
    assert [u.test_id for u in result.unmatched] == ["T1"]
    assert coverage(result, "Age").bva_covered == 1
    assert coverage(result, "Login").rules_covered == 1


def test_normal_bva_mode_changes_item_count(demo_requirements):
    tests = sample_tests(demo_requirements)
    robust = gap_checker.check_gaps(demo_requirements, tests, None, "robust")
    normal = gap_checker.check_gaps(demo_requirements, tests, None, "normal")
    assert len(robust.items) == 59 and len(normal.items) == 53
    assert coverage(normal, "Age").bva_total == 4


def test_generated_test_cases_cover_everything(generated_project):
    tests = [models.TesterTest(test_id=case.id, row_numbers=[n],
                        values={k: str(val) for k, val in case.test_data.items()},
                        expected_raw=case.expected)
             for n, case in enumerate(generated_project.test_cases, start=2)]
    result = gap_checker.check_gaps(generated_project, tests)
    assert result.coverage_pct == 100.0 and result.verdict == Verdict.GOOD
    assert result.mismatches == [] and result.warnings == [] and result.unmatched == []
    assert result.banner == "Well covered: 100.0% of the generated values are tested."


def test_simplified_test_cases_still_link_rules(demo_requirements):
    from core.testcase_generator import GenerationOptions, apply_generation
    apply_generation(demo_requirements, GenerationOptions(dt_use_simplified=True))
    result = gap_checker.check_gaps(demo_requirements, [], ["REQ-007"])
    assert len(result.items) == 8  # the full table is always used
    assert sum(1 for i in result.items if i.tc_id) >= 4
    assert all(i.technique == Technique.DECISION_TABLE.value for i in result.items)


def test_gap_check_of_1000_tests_in_under_two_seconds(generated_project):
    tests = [models.TesterTest(test_id=f"T{n}", row_numbers=[n], values={"Age": str(n % 80)},
                        expected_raw="Valid") for n in range(1000)]
    start = time.perf_counter()
    result = gap_checker.check_gaps(generated_project, tests)
    assert time.perf_counter() - start < 2.0
    assert result.tests_total == 1000 and result.tests_matched == 1000
    assert coverage(result, "Age").bva_covered == 6
    assert bva.MODE_ROBUST == "robust"
```
