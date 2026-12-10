# `tests/test_validators.py` (258 lines)

Validation rules V1-V36 and the row warnings (Section 13).

38 test functions.

## Code

```python
"""Validation rules V1-V36 and the row warnings (Section 13)."""
from __future__ import annotations

import pytest

from conftest import dec_field, email_field, enum_field, int_field, str_field
from core import validators as v
from core.decision_table import generate_rules
from core.models import DataType, FieldSpec


def test_v1_title():
    assert v.validate_title("") == [v.MSG_V1]
    assert v.validate_title("   ") == ["Requirement title is required."]
    assert v.validate_title("Age validation") == []


def test_v2_field_name_required():
    assert v.validate_field_name("") == ["Field name is required."]
    assert v.validate_field_name("Age") == []


def test_v3_field_name_length():
    assert v.validate_field_name("x" * 41) == ["Field name must be 40 characters or fewer."]
    assert v.validate_field_name("x" * 40) == []


def test_v4_duplicate_name():
    assert v.validate_field_name("age", ["Age"]) == ["Field name 'age' already exists."]
    assert v.validate_field_name("Age", ["Name"]) == []


def test_v5_no_limits():
    spec = FieldSpec(name="Age", data_type=DataType.INTEGER)
    assert v.validate_field(spec) == ["Please enter a minimum value, a maximum value, or both."]
    assert v.validate_field(int_field(high=None)) == []
    assert v.validate_field(int_field(low=None)) == []


def test_v6_min_greater_than_max():
    assert v.validate_field(int_field(low=60, high=18)) == [
        "Minimum value must be less than maximum value."]
    assert v.validate_field(int_field(low=18, high=18)) == [v.MSG_V6_SAME.format(value="18")]


def test_v6_age_cannot_be_negative():
    spec = int_field(low=-1, high=60)
    spec.name = "Age"
    assert v.validate_field(spec) == [v.MSG_V6_NEGATIVE.format(name="Age")]
    spec.name = "Temperature"
    assert v.validate_field(spec) == []


def test_v7_integer_whole_numbers():
    assert v.validate_field(int_field(low=18.5)) == ["Integer limits must be whole numbers."]
    assert v.validate_field(int_field(low=18.0, high=60.0)) == []


@pytest.mark.parametrize("places,ok", [(0, False), (5, False), (1, True), (4, True)])
def test_v8_decimal_places(places, ok):
    errors = v.validate_field(dec_field(places=places))
    assert errors == ([] if ok else ["Decimal places must be between 1 and 4."])


def test_v9_negative_length():
    assert v.validate_field(str_field(low=-1)) == ["Minimum length cannot be negative."]
    assert v.validate_field(str_field(low=0)) == []


def test_v10_min_length_greater_than_max():
    assert v.validate_field(str_field(low=20, high=10)) == [
        "Minimum length must be less than or equal to maximum length."]
    assert v.validate_field(str_field(low=10, high=10)) == []


def test_v11_max_length_limit():
    assert v.validate_field(str_field(high=1001)) == ["Maximum length cannot exceed 1000."]
    assert v.validate_field(str_field(high=1000)) == []


def test_v12_string_needs_limits():
    assert v.validate_field(str_field(low=None, high=None)) == [
        "Please enter minimum and/or maximum length."]
    assert v.validate_field(str_field(low=None, high=5)) == []
    # EMAIL: limits are optional, but checked when given
    assert v.validate_field(email_field()) == []
    assert v.validate_field(email_field(low=30, high=10)) == [v.MSG_V10]


def test_v13_enum_two_values():
    assert v.validate_field(enum_field(values=["A"])) == ["Please enter at least 2 allowed values."]
    assert v.validate_field(enum_field(values=["A", "B"])) == []


def test_v14_enum_unique():
    assert v.validate_field(enum_field(values=["A", "B", "A"])) == ["Allowed values must be unique."]
    assert v.validate_allowed_values(["A", "B", "a"]) == []


def test_v15_enum_max_values():
    many = [f"V{i}" for i in range(21)]
    assert v.validate_field(enum_field(values=many)) == ["You can enter at most 20 allowed values."]
    assert v.validate_field(enum_field(values=many[:20])) == []


def test_all_errors_are_returned_not_just_the_first():
    spec = FieldSpec(name="", data_type=DataType.INTEGER)
    assert v.validate_requirement("", spec) == [v.MSG_V1, v.MSG_V2, v.MSG_V5]
    assert v.validate_requirement("Title", int_field()) == []


def test_v16_too_few_conditions():
    assert "A decision table needs at least 2 conditions." in v.validate_decision_table(["A"], ["X"])
    assert v.validate_decision_table(["A", "B"], ["X"]) == []


def test_v17_too_many_conditions():
    errors = v.validate_decision_table(["A", "B", "C", "D", "E"], ["X"])
    assert errors == ["A decision table can have at most 4 conditions."]
    assert v.validate_decision_table(["A", "B", "C", "D"], ["X"]) == []


def test_v18_condition_names():
    message = "Condition names must be filled in and unique."
    assert v.validate_decision_table(["A", ""], ["X"]) == [message]
    assert v.validate_decision_table(["A", "a"], ["X"]) == [message]
    assert v.validate_decision_table(["A", "B"], ["X"]) == []


def test_v19_actions():
    assert v.validate_decision_table(["A", "B"], []) == ["Please add at least one action."]
    assert v.validate_decision_table(["A", "B"], ["", " "]) == [v.MSG_V19]
    assert v.validate_decision_table(["A", "B"], ["X"]) == []


def test_v20_rule_without_action():
    rules = generate_rules(["A", "B", "C"])
    for rule in rules:
        rule.action = "X"
    rules[2].action = None
    rules[6].action = ""
    assert v.validate_decision_table(["A", "B", "C"], ["X"], rules) == [
        "Please choose an action for rules: R3, R7."]
    rules[2].action = rules[6].action = "X"
    assert v.validate_decision_table(["A", "B", "C"], ["X"], rules) == []


def test_v21_english_text():
    assert v.validate_english_text("  ") == ["Please type at least one requirement."]
    assert v.validate_english_text("Age: 18 to 60") == []


def test_v22_generate():
    assert v.validate_can_generate(0) == [
        "Add at least one requirement before generating test cases."]
    assert v.validate_can_generate(1) == []


def test_v23_export():
    assert v.validate_export(False) == [
        "There is nothing to export yet. Generate test cases, run a gap check or check a "
        "website first."]
    assert v.validate_export(True) == []


def test_v24_upload():
    message = "Please upload a valid .csv or .xlsx file (max 1 MB)."
    assert v.validate_upload("tests.txt", 10) == [message]
    assert v.validate_upload("tests.csv", 1024 * 1024 + 1) == [message]
    assert v.validate_upload("tests.csv", 0) == [message]
    assert v.validate_upload("tests.CSV", 10) == []
    assert v.validate_upload("tests.xlsx", 1024 * 1024) == []
    assert v.format_size(512 * 1024) == "512 KB"


def test_v25_gap_input():
    assert v.validate_gap_input("", None) == ["Please paste or upload your test cases first."]
    assert v.validate_gap_input("Age = 1", None) == []
    assert v.validate_gap_input(None, b"x") == []


def test_v26_gap_requirements():
    assert v.validate_gap_requirements(0) == [
        "Add requirements first so there is something to compare your test cases with."]
    assert v.validate_gap_requirements(2) == []


def test_v27_and_v29_test_count():
    assert v.validate_test_count(0) == ["No test cases were found in your input."]
    assert v.validate_test_count(1001) == ["You can check at most 1000 test cases at a time."]
    assert v.validate_test_count(1) == []
    assert v.validate_test_count(1000) == []


def test_v28_and_v30_messages():
    assert v.MSG_V28 == ("Could not read your table. Use the columns Field, Value and "
                         "Expected, or one column per field.")
    assert v.MSG_V30 == "Please add a Field column so each value can be matched to a rule."


def test_v31_empty_address():
    assert v.normalize_url("  ").errors == ["Please enter a website address."]
    assert v.normalize_url("https://example.com").errors == []


@pytest.mark.parametrize("address", ["ftp://x.com", "file:///c:/x.html", "javascript:alert(1)",
                                     "mailto:a@b.com"])
def test_v32_wrong_scheme(address):
    assert v.normalize_url(address).errors == [
        "Only http:// and https:// addresses can be checked."]


@pytest.mark.parametrize("address", ["http://example.com", "HTTPS://Example.com/page?x=1"])
def test_v32_passes(address):
    result = v.normalize_url(address)
    assert result.errors == [] and result.url == address and result.info == ""


@pytest.mark.parametrize("address", ["https://nodot", "http://", "https://exa mple.com",
                                     "https://.com", "hello world"])
def test_v33_invalid_host(address):
    assert v.normalize_url(address).errors == ["This does not look like a valid web address."]


@pytest.mark.parametrize("address", ["http://localhost:8501", "http://127.0.0.1:8000/x",
                                     "https://sub.example.co.uk", "http://[::1]:8000/"])
def test_v33_passes(address):
    assert v.normalize_url(address).errors == []


def test_url_normalisation_adds_https():
    result = v.normalize_url("  example.com  ")
    assert result.url == "https://example.com"
    assert result.info == "Added https:// to the address."
    assert result.errors == []
    assert v.normalize_url("localhost:8501").url == "https://localhost:8501"
    assert v.normalize_url("example.com:8080/path").url == "https://example.com:8080/path"


def test_v34_v35_v36_messages():
    assert v.msg_page_unreachable("Domain not found") == "Could not open the page: Domain not found."
    assert v.msg_page_error(404) == "The page returned an error: 404 Not Found."
    assert v.msg_page_error(500) == "The page returned an error: 500 Internal Server Error."
    assert v.msg_not_html("image/png") == (
        "This address is not an HTML page (content type: image/png).")
    assert v.msg_not_html("") == "This address is not an HTML page (content type: unknown)."
    assert v.status_phrase(999) == "Unknown Status"


def test_row_warning_messages():
    assert v.msg_r1(16, "Agee") == "Row 16: field 'Agee' does not match any rule."
    assert v.msg_r2("T1", "Login", ["Valid Password"]) == (
        "Test T1: not all conditions of 'Login' are set (missing: Valid Password).")
    assert v.msg_r3(3, "maybe", "Valid Username") == (
        "Row 3: 'maybe' is not a yes/no value for 'Valid Username'.")
    assert v.msg_r4(4, "banana") == (
        "Row 4: expected result 'banana' was not understood, so it was not checked.")
```
