# `tests/test_test_import.py` (274 lines)

Reading the tester's test cases (Section 8.2).

31 test functions.

## Code

```python
"""Reading the tester's test cases (Section 8.2)."""
from __future__ import annotations

import io

import pytest
from openpyxl import Workbook

from conftest import email_field, int_field, str_field
from core import gap_checker, project_io
from core import test_import as ti
from core import validators as v
from core.models import Expected

SAMPLE = project_io.SAMPLE_TESTS_PATH
FORMAT_A = "Test ID,Field,Value,Expected\nT1,Age,17,Invalid\nT2,Age,18,Valid\n"
FORMAT_B = ("Test ID,Valid Username,Valid Password,Expected\n"
            "T1,Yes,Yes,Login Success\nT2,Yes,No,Show Error\n")
FORMAT_C = ("Age = 17 -> Invalid\nAge = 18 -> Valid\n"
            "Valid Username = Yes; Valid Password = No -> Show Error\n")
NAMES = ["Age", "Password", "Valid Username", "Valid Password"]


def xlsx_bytes(rows):
    workbook = Workbook()
    sheet = workbook.active
    for row in rows:
        sheet.append(row)
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def test_format_a_detected():
    result = ti.read_tests(text=FORMAT_A, known_names=NAMES)
    assert result.errors == [] and result.format_name == ti.FORMAT_A
    assert [(t.test_id, t.values, t.expected_raw) for t in result.tests] == [
        ("T1", {"Age": "17"}, "Invalid"), ("T2", {"Age": "18"}, "Valid")]
    assert result.tests[0].row_numbers == [2]


def test_format_b_detected():
    result = ti.read_tests(text=FORMAT_B, known_names=NAMES)
    assert result.errors == [] and result.format_name == ti.FORMAT_B
    assert result.tests[1].values == {"Valid Username": "Yes", "Valid Password": "No"}
    assert result.tests[1].expected_raw == "Show Error"
    assert result.row_count == 2


def test_format_b_column_names_ignore_case_spaces_underscores():
    text = "id,valid_username,VALID-PASSWORD,notes,result\nT1,Yes,No,hello,Show Error\n"
    result = ti.read_tests(text=text, known_names=NAMES)
    assert result.format_name == ti.FORMAT_B
    assert result.tests[0].values == {"valid_username": "Yes", "VALID-PASSWORD": "No"}
    assert result.tests[0].test_id == "T1" and result.tests[0].expected_raw == "Show Error"
    assert ti.normalize_name("valid_username") == ti.normalize_name("Valid Username")


def test_format_b_without_known_names():
    result = ti.read_tests(text=FORMAT_B)
    assert result.format_name == ti.FORMAT_B and len(result.tests) == 2


def test_format_c_detected():
    result = ti.read_tests(text=FORMAT_C, known_names=NAMES)
    assert result.errors == [] and result.format_name == ti.FORMAT_C
    assert [t.test_id for t in result.tests] == ["Line 1", "Line 2", "Line 3"]
    assert result.tests[0].values == {"Age": "17"} and result.tests[0].expected_raw == "Invalid"
    assert result.tests[2].values == {"Valid Username": "Yes", "Valid Password": "No"}
    assert result.tests[2].expected_raw == "Show Error"


@pytest.mark.parametrize("arrow", ["->", "=>", "→"])
def test_format_c_arrows_and_no_expected(arrow):
    result = ti.read_tests(text=f"Age = 17 {arrow} Invalid\n\nAge = 30\n")
    assert [t.test_id for t in result.tests] == ["Line 1", "Line 3"]
    assert result.tests[0].expected_raw == "Invalid" and result.tests[1].expected_raw == ""


@pytest.mark.parametrize("delimiter", ["\t", ";"])
def test_tab_and_semicolon_delimiters(delimiter):
    text = FORMAT_A.replace(",", delimiter)
    result = ti.read_tests(text=text, known_names=NAMES)
    assert result.errors == [] and result.format_name == ti.FORMAT_A
    assert result.tests[0].values == {"Age": "17"}
    assert ti.detect_delimiter(text) == delimiter


def test_delimiter_falls_back_to_comma():
    assert ti.detect_delimiter("hello") == ","


def test_xlsx_upload():
    data = xlsx_bytes([[], ["Test ID", "Field", "Value", "Expected"], ["T1", "Age", 17, "Invalid"],
                       ["T2", "Age", 18.0, "Valid"], ["T3", "CGPA", 2.5, "Valid"],
                       [None, None, None, None], ["T4", "Flag", True, None]])
    result = ti.read_tests(file_bytes=data, file_name="tests.xlsx", known_names=NAMES)
    assert result.errors == [] and result.format_name == ti.FORMAT_A
    assert [t.values for t in result.tests] == [
        {"Age": "17"}, {"Age": "18"}, {"CGPA": "2.5"}, {"Flag": "Yes"}]
    assert result.tests[0].row_numbers == [3]


def test_sample_file_as_csv_and_xlsx_give_the_same_tests():
    csv_result = ti.read_tests(file_bytes=SAMPLE.read_bytes(), file_name=SAMPLE.name)
    rows = [line.split(",") for line in SAMPLE.read_text(encoding="utf-8").splitlines()]
    xlsx_result = ti.read_tests(file_bytes=xlsx_bytes(rows), file_name="sample.xlsx")
    assert len(csv_result.tests) == 16 and csv_result.row_count == 17
    assert csv_result.caption == (
        "Detected: table (Field / Value / Expected) – 16 tests from 17 rows.")
    assert [(t.test_id, t.values, t.expected_raw) for t in csv_result.tests] == [
        (t.test_id, t.values, t.expected_raw) for t in xlsx_result.tests]


def test_bom_and_cp1252():
    result = ti.read_tests(file_bytes=b"\xef\xbb\xbf" + FORMAT_A.encode("utf-8"),
                           file_name="t.csv")
    assert result.errors == [] and result.tests[0].test_id == "T1"
    assert ti.read_tests(text="﻿" + FORMAT_A).tests[0].test_id == "T1"
    latin = "Test ID,Field,Value,Expected\nT1,Name,Jos\xe9,Valid\n".encode("cp1252")
    assert ti.read_tests(file_bytes=latin, file_name="t.csv").tests[0].values == {"Name": "José"}


def test_test_id_grouping():
    result = ti.read_tests(file_bytes=SAMPLE.read_bytes(), file_name=SAMPLE.name)
    t16 = result.tests[-1]
    assert t16.test_id == "T16" and t16.row_numbers == [17, 18]
    assert t16.values == {"Valid Username": "Yes", "Valid Password": "Yes"}
    assert t16.value_rows == {"Valid Username": 17, "Valid Password": 18}


def test_expected_is_first_non_empty_of_joined_rows():
    text = "Test ID,Field,Value,Expected\nT1,A,Yes,\nT1,B,No,Show Error\nT1,C,No,Other\n"
    assert ti.read_tests(text=text).tests[0].expected_raw == "Show Error"


def test_row_n_names_without_test_id_column():
    result = ti.read_tests(text="Field,Value,Expected\nAge,17,Invalid\n\nAge,18,Valid\n")
    assert [t.test_id for t in result.tests] == ["Row 2", "Row 4"]


def test_requirement_column():
    text = "Req,Field,Value,Expected\nREQ-001,Age,17,Invalid\n"
    assert ti.read_tests(text=text).tests[0].requirement == "REQ-001"


def test_blank_rows_ignored_and_names_trimmed_but_not_values():
    text = "Test ID,Field,Value,Expected\n\n T1 , Age ,17, Invalid \n,,,\nT2,Name,   ,Invalid\n"
    result = ti.read_tests(text=text)
    assert [t.test_id for t in result.tests] == ["T1", "T2"]
    assert result.tests[0].values == {"Age": "17"} and result.tests[0].expected_raw == "Invalid"
    assert result.tests[1].values == {"Name": "   "}


def test_tokens():
    string, number, email = str_field(), int_field(), email_field(low=5, high=40)
    assert ti.resolve_value("(empty)", string) == ""
    assert ti.resolve_value("", string) == ""
    assert ti.resolve_value("(Empty)", number) == ""
    assert ti.resolve_value("(spaces)", string) == " "
    assert ti.resolve_value("   ", string) == "   "
    assert ti.resolve_value("len=8", string) == "Test1234"
    assert ti.resolve_value("length: 9", string) == "Test1234T"
    assert ti.resolve_value("8 chars", string) == "Test1234"
    assert len(ti.resolve_value("17 characters", string)) == 17
    assert len(ti.resolve_value("len=20", email)) == 20
    assert ti.resolve_value("hello", string) == "hello"
    # length tokens only apply to STRING / EMAIL fields
    assert ti.resolve_value("len=8", number) == "len=8"
    assert ti.resolve_value(" 18 ", number) == "18"
    assert ti.resolve_value(None) == ""


@pytest.mark.parametrize("word", ["valid", "Pass", "PASSED", "accept", "accepted", "success", "ok",
                                  "true", "yes", "positive"])
def test_expected_valid_synonyms(word):
    assert ti.parse_expected(f" {word} ") == Expected.VALID


@pytest.mark.parametrize("word", ["invalid", "Fail", "FAILED", "reject", "rejected", "error",
                                  "false", "no", "negative"])
def test_expected_invalid_synonyms(word):
    assert ti.parse_expected(word) == Expected.INVALID


def test_expected_unknown():
    assert ti.parse_expected("banana") is None and ti.parse_expected("") is None


@pytest.mark.parametrize("word,answer", [
    ("yes", True), ("Y", True), ("TRUE", True), ("t", True), ("1", True),
    ("no", False), ("N", False), ("false", False), ("F", False), ("0", False),
    ("maybe", None), ("", None)])
def test_yes_no_parsing(word, answer):
    assert ti.parse_yes_no(word) is answer


def test_column_roles():
    assert ti.column_role("Test Case ID") == ti.ROLE_TEST_ID
    assert ti.column_role("input_value") == ti.ROLE_VALUE
    assert ti.column_role("Expected Result") == ti.ROLE_EXPECTED
    assert ti.column_role("REQ ID") == ti.ROLE_REQUIREMENT
    assert ti.column_role("Parameter") == ti.ROLE_FIELD
    assert ti.column_role("Age") is None


@pytest.mark.parametrize("kwargs", [{}, {"text": ""}, {"text": "   \n "}])
def test_v25_no_input(kwargs):
    assert ti.read_tests(**kwargs).errors == [v.MSG_V25]


def test_v27_no_tests_found():
    assert ti.read_tests(text="Test ID,Field,Value,Expected\n").errors == [v.MSG_V27]
    assert ti.read_tests(file_bytes=b"\n\n", file_name="t.csv").errors == [v.MSG_V27]
    assert ti.read_tests(text="no pairs here = \n").tests[0].values == {"no pairs here": ""}
    assert ti.read_tests(text="= 5\n").errors == [v.MSG_V27]


def test_v28_columns_not_recognised():
    assert ti.read_tests(text="hello world", known_names=NAMES).errors == [v.MSG_V28]
    assert ti.read_tests(text="hello world").errors == [v.MSG_V28]
    assert ti.read_tests(text="Colour,Size\nred,5\n", known_names=NAMES).errors == [v.MSG_V28]
    assert ti.read_tests(file_bytes=b"not a workbook", file_name="t.xlsx").errors == [v.MSG_V28]


def test_v29_more_than_1000_tests():
    lines = ["Field,Value,Expected"] + [f"Age,{n},Valid" for n in range(1001)]
    result = ti.read_tests(text="\n".join(lines))
    assert result.errors == [v.MSG_V29] and result.tests == []


def test_1000_test_limit_is_allowed():
    lines = ["Field,Value,Expected"] + [f"Age,{n},Valid" for n in range(1000)]
    result = ti.read_tests(text="\n".join(lines))
    assert result.errors == [] and len(result.tests) == 1000


def test_v30_field_column_needed():
    text = "Value,Expected\n17,Invalid\n"
    assert ti.read_tests(text=text, known_names=NAMES).errors == [v.MSG_V30]
    assert ti.read_tests(text=text).errors == [v.MSG_V30]
    result = ti.read_tests(text=text, known_names=["Age"])
    assert result.errors == [] and result.tests[0].values == {"Age": "17"}
    assert result.tests[0].test_id == "Row 2"


def test_v24_upload_type_and_size():
    message = "Please upload a valid .csv or .xlsx file (max 1 MB)."
    assert ti.read_tests(file_bytes=b"x", file_name="tests.pdf").errors == [message]
    big = b"a" * (1024 * 1024 + 1)
    assert ti.read_tests(file_bytes=big, file_name="tests.csv").errors == [message]


def test_r3_and_r4_row_warnings(demo_requirements):
    text = ("Test ID,Field,Value,Expected\n"
            "T1,Valid Username,maybe,Login Success\n"
            "T1,Valid Password,Yes,Login Success\n"
            "T2,Age,30,banana\n"
            "T3,Valid Username,Yes,Launch Rocket\n"
            "T3,Valid Password,Yes,Launch Rocket\n")
    imported = ti.read_tests(text=text, known_names=gap_checker.known_names(demo_requirements))
    result = gap_checker.check_gaps(demo_requirements, imported.tests)
    assert "Row 2: 'maybe' is not a yes/no value for 'Valid Username'." in result.warnings
    assert ("Row 4: expected result 'banana' was not understood, so it was not checked."
            in result.warnings)
    assert ("Row 5: expected result 'Launch Rocket' was not understood, so it was not checked."
            in result.warnings)
    assert result.mismatches == []


def test_template_csv_is_format_a():
    result = ti.read_tests(text=ti.TEMPLATE_CSV)
    assert result.format_name == ti.FORMAT_A and len(result.tests) == 2
```
