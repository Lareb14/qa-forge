# `tests/test_parser.py` (246 lines)

Plain-English and short-form parser (Section 5.2).

35 test functions.

## Code

```python
"""Plain-English and short-form parser (Section 5.2)."""
from __future__ import annotations

import pytest

from core.models import DataType
from core.parser import EXAMPLE_TEXT, clean_field_name, parse_requirements, split_sentences


def one(text):
    """Parse a single line and return its field."""
    result = parse_requirements(text)
    assert result.errors == [], result.errors
    assert len(result.fields) == 1
    return result.fields[0]


# ---- short forms S1-S7 ----

def test_s1_range():
    spec = one("Age: 18 to 60")
    assert (spec.name, spec.data_type, spec.min_value, spec.max_value) == (
        "Age", DataType.INTEGER, 18, 60)
    assert spec.required is True


def test_s1_dash_and_decimal():
    assert (one("Age: 18-60").min_value, one("Age: 18-60").max_value) == (18, 60)
    spec = one("CGPA: 0.00 to 4.00")
    assert spec.data_type == DataType.DECIMAL and spec.decimal_places == 2
    assert (spec.min_value, spec.max_value) == (0.0, 4.0)


def test_s1_negative_numbers():
    spec = one("Temp: -10 to 40")
    assert (spec.min_value, spec.max_value) == (-10, 40)
    spec = one("Temp: -10--5")
    assert (spec.min_value, spec.max_value) == (-10, -5)


@pytest.mark.parametrize("text", ["Password: 8 to 16 characters", "Password: 8-16 chars"])
def test_s2_characters(text):
    spec = one(text)
    assert (spec.data_type, spec.min_length, spec.max_length) == (DataType.STRING, 8, 16)


@pytest.mark.parametrize("text", ["Quantity: at least 1", "Quantity: min 1"])
def test_s3_at_least(text):
    spec = one(text)
    assert (spec.min_value, spec.max_value) == (1, None)


@pytest.mark.parametrize("text", ["Discount: max 50", "Discount: at most 50"])
def test_s4_at_most(text):
    spec = one(text)
    assert (spec.min_value, spec.max_value) == (None, 50)


def test_s5_email():
    assert one("Email: email").data_type == DataType.EMAIL


@pytest.mark.parametrize("text", ["Program: BSCS | BSSE | BSIT", "Program: one of BSCS, BSSE, BSIT"])
def test_s6_enum(text):
    spec = one(text)
    assert spec.data_type == DataType.ENUM
    assert spec.allowed_values == ["BSCS", "BSSE", "BSIT"]


def test_s7_optional():
    spec = one("Middle Name: 0 to 30 characters optional")
    assert (spec.name, spec.min_length, spec.max_length, spec.required) == (
        "Middle Name", 0, 30, False)
    assert one("Age: 18 to 60 optional").required is False


# ---- the 12 sentence patterns ----

def test_p1_between():
    spec = one("Age must be between 18 and 60")
    assert (spec.data_type, spec.min_value, spec.max_value) == (DataType.INTEGER, 18, 60)


@pytest.mark.parametrize("text", ["Marks must be from 0 to 100", "Marks must be 0-100",
                                  "Marks must be 0 to 100"])
def test_p2_from_to(text):
    spec = one(text)
    assert (spec.data_type, spec.min_value, spec.max_value) == (DataType.INTEGER, 0, 100)


@pytest.mark.parametrize("text", ["Password must be 8 to 16 characters",
                                  "Password must be 8 to 16 characters long",
                                  "Password must be between 8 and 16 characters"])
def test_p3_characters(text):
    spec = one(text)
    assert (spec.data_type, spec.min_length, spec.max_length) == (DataType.STRING, 8, 16)


def test_p4_at_least():
    spec = one("Quantity must be at least 1")
    assert (spec.data_type, spec.min_value, spec.max_value) == (DataType.INTEGER, 1, None)


def test_p5_at_least_characters():
    spec = one("Username must be at least 5 characters")
    assert (spec.data_type, spec.min_length, spec.max_length) == (DataType.STRING, 5, None)


@pytest.mark.parametrize("text", ["Discount must be at most 50", "Discount must be no more than 50",
                                  "Discount cannot exceed 50"])
def test_p6_at_most(text):
    spec = one(text)
    assert (spec.min_value, spec.max_value) == (None, 50)


def test_p7_greater_than():
    spec = one("Salary must be greater than 0")
    assert (spec.min_value, spec.max_value) == (1, None)
    spec = one("Rate must be greater than 0.5")
    assert spec.data_type == DataType.DECIMAL and spec.min_value == 0.6


def test_p8_less_than():
    spec = one("Temperature must be less than 100")
    assert (spec.min_value, spec.max_value) == (None, 99)


def test_negated_comparisons():
    assert one("Discount cannot be more than 50").max_value == 50
    assert one("Quantity cannot be less than 1").min_value == 1


@pytest.mark.parametrize("text", ["Email must be a valid email", "Email must be a valid email address."])
def test_p9_email(text):
    assert one(text).data_type == DataType.EMAIL


@pytest.mark.parametrize("text", ["Program must be one of BSCS, BSSE, BSIT",
                                  "Program must be one of BSCS, BSSE and BSIT",
                                  "Program must be one of BSCS, BSSE or BSIT"])
def test_p10_one_of(text):
    assert one(text).allowed_values == ["BSCS", "BSSE", "BSIT"]


def test_p11_p12_required_optional_updates():
    result = parse_requirements("Phone: 10 to 15 characters\nPhone is optional")
    assert result.errors == [] and len(result.fields) == 1
    assert result.fields[0].required is False
    result = parse_requirements("Phone: 10 to 15 characters optional\nPhone is mandatory")
    assert result.fields[0].required is True
    result = parse_requirements("Middle name must be at most 30 characters. Middle name is optional.")
    assert result.fields[0].required is False
    result = parse_requirements("Age: 18 to 60 optional\nAge is required")
    assert result.fields[0].required is True


def test_required_without_field_is_an_error():
    result = parse_requirements("Phone is required")
    assert result.fields == [] and len(result.errors) == 1


# ---- general behaviour ----

def test_negative_numbers_in_sentences():
    spec = one("Temperature must be between -10 and 40")
    assert (spec.min_value, spec.max_value) == (-10, 40)


def test_decimals():
    spec = one("CGPA must be between 0.00 and 4.00.")
    assert spec.data_type == DataType.DECIMAL
    assert (spec.min_value, spec.max_value, spec.decimal_places) == (0.0, 4.0, 2)
    assert one("GPA must be between 0.0 and 4.0").decimal_places == 1


def test_the_is_stripped_and_title_case():
    assert one("the user age must be between 18 and 60").name == "User Age"
    assert clean_field_name("the user age") == "User Age"
    assert clean_field_name("CGPA") == "CGPA"
    assert clean_field_name("middle name") == "Middle Name"


@pytest.mark.parametrize("verb", ["must", "should", "shall", "has to", "needs to"])
def test_verbs(verb):
    assert one(f"Age {verb} be between 18 and 60").max_value == 60


def test_is_verb_and_case_insensitive_and_spaces():
    assert one("Age is between 18 and 60").min_value == 18
    assert one("  AGE   MUST BE   BETWEEN 18 AND 60.  ").max_value == 60


def test_multiple_lines_example():
    result = parse_requirements(EXAMPLE_TEXT)
    assert result.errors == []
    assert [f.name for f in result.fields] == ["Age", "Password", "Email", "CGPA", "Program"]
    assert [f.data_type for f in result.fields] == [
        DataType.INTEGER, DataType.STRING, DataType.EMAIL, DataType.DECIMAL, DataType.ENUM]
    assert result.sentences[0] == "Age: 18 to 60"
    assert result.sentences[1] == "Password must be 8 to 16 characters."
    assert len(result.sentences) == len(result.fields)


def test_sentences_on_one_line():
    assert split_sentences("Age must be between 18 and 60. CGPA must be between 0.00 and 4.00.") == [
        "Age must be between 18 and 60.", "CGPA must be between 0.00 and 4.00."]


def test_unknown_sentence_gives_error():
    result = parse_requirements("Make it nice")
    assert result.fields == []
    assert result.errors == [
        'Could not understand: "Make it nice". Try a format like "Age: 18 to 60" '
        'or "Age must be between 18 and 60".']


def test_good_and_bad_lines_mixed():
    result = parse_requirements("Age: 18 to 60\nMake it nice\nEmail: email")
    assert len(result.fields) == 2 and len(result.errors) == 1


@pytest.mark.parametrize("text", ["", "   \n  \n", None])
def test_empty_input(text):
    result = parse_requirements(text)
    assert result.fields == [] and result.errors == [] and result.sentences == []


@pytest.mark.parametrize("text,low,high", [
    ("Quantity must be minimum 1", 1, None), ("Discount must be maximum 50", None, 50),
    ("Quantity: minimum 1", 1, None), ("Discount: maximum 50", None, 50)])
def test_minimum_maximum_synonyms(text, low, high):
    spec = one(text)
    assert (spec.min_value, spec.max_value) == (low, high)


@pytest.mark.parametrize("text", ["Name: 1.5 to 3 characters", "Program: one of BSCS",
                                  "Age: something odd", "Age must be purple"])
def test_bad_rules_are_errors(text):
    result = parse_requirements(text)
    assert result.fields == [] and len(result.errors) == 1


def test_at_most_characters():
    spec = one("Bio must be at most 200 characters")
    assert (spec.data_type, spec.min_length, spec.max_length) == (DataType.STRING, None, 200)
```
