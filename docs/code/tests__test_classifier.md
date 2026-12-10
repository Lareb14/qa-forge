# `tests/test_classifier.py` (175 lines)

Value classifier (Section 8.3).

23 test functions.

## Code

```python
"""Value classifier (Section 8.3)."""
from __future__ import annotations

import pytest

from conftest import dec_field, email_field, enum_field, int_field, str_field
from core import bva, ep
from core.classifier import classify, parse_number
from core.models import Expected

VALID, INVALID = Expected.VALID, Expected.INVALID


def name_of(spec, value):
    """Return (class name or None, expected) of a value."""
    result = classify(spec, value)
    by_id = {c.id: c.name for c in ep.generate_ep(spec)}
    return by_id.get(result.ep_class_id), result.expected


# ---- INTEGER / DECIMAL ----

@pytest.mark.parametrize("value", ["", "   "])
def test_number_empty_required(value):
    assert name_of(int_field(), value) == ("Empty", INVALID)


def test_number_empty_optional():
    result = classify(int_field(required=False), "")
    assert (result.ep_class_id, result.expected) == (None, VALID)


@pytest.mark.parametrize("value", ["abc", "12a", "NaN", "Infinity", "1,5"])
def test_not_a_number(value):
    assert name_of(int_field(), value) == ("Not a number", INVALID)


def test_integer_not_whole():
    assert name_of(int_field(), "18.5") == ("Not a whole number", INVALID)


def test_18_point_0_counts_as_18():
    assert name_of(int_field(), "18.0") == ("Correct", VALID)


def test_decimal_too_many_places():
    result = classify(dec_field(), "2.555")
    assert result.expected == INVALID and result.ep_class_id is None
    assert result.note == "More decimal places than allowed (2)"
    assert name_of(dec_field(), "2.500") == ("Correct", VALID)
    assert name_of(dec_field(), "2.5") == ("Correct", VALID)


@pytest.mark.parametrize("value,expected", [
    ("17", ("Too small", INVALID)), ("-5", ("Too small", INVALID)),
    ("61", ("Too big", INVALID)), ("18", ("Correct", VALID)), ("60", ("Correct", VALID)),
    (" 30 ", ("Correct", VALID))])
def test_number_range(value, expected):
    assert name_of(int_field(), value) == expected


def test_decimal_range():
    assert name_of(dec_field(), "4.01") == ("Too big", INVALID)
    assert name_of(dec_field(), "-0.01") == ("Too small", INVALID)
    assert name_of(dec_field(), "4.00") == ("Correct", VALID)
    assert name_of(dec_field(), "abc") == ("Not a number", INVALID)


def test_one_sided_number():
    assert name_of(int_field(high=None), "1000000") == ("Correct", VALID)
    assert name_of(int_field(low=None), "-1000000") == ("Correct", VALID)


def test_parse_number():
    assert parse_number("4.00") == 4 and parse_number("x") is None and parse_number("nan") is None


# ---- STRING ----

def test_string_empty_required():
    assert name_of(str_field(), "") == ("Empty", INVALID)
    # no Empty class and no Too short class when min_length is 0
    assert name_of(str_field(low=0, high=30), "") == (None, INVALID)


def test_string_empty_optional():
    assert name_of(str_field(low=0, high=30, required=False), "") == ("Correct length", VALID)
    assert name_of(str_field(low=8, high=16, required=False), "") == (None, VALID)


def test_string_only_spaces():
    assert name_of(str_field(), "   ") == ("Only spaces", INVALID)
    # not required: spaces are judged by length
    assert name_of(str_field(low=2, high=5, required=False), "   ") == ("Correct length", VALID)


@pytest.mark.parametrize("length,expected", [
    (7, ("Too short", INVALID)), (8, ("Correct length", VALID)), (16, ("Correct length", VALID)),
    (17, ("Too long", INVALID))])
def test_string_length(length, expected):
    assert name_of(str_field(), bva.make_string(length)) == expected


# ---- EMAIL (rule order matters) ----

def test_email_empty():
    assert name_of(email_field(), "") == ("Empty", INVALID)
    assert name_of(email_field(required=False), "") == (None, VALID)


@pytest.mark.parametrize("value,name", [
    ("stu dent@example.com", "Contains a space"),
    ("stu dent", "Contains a space"),          # space is checked before the missing @
    ("studentexample.com", "Missing @"),
    ("@example.com", "Missing username"),
    ("@", "Missing username"),                 # starts-with is checked before ends-with
    ("student@", "Missing domain"),
    ("student@example", "Missing dot in domain"),
])
def test_email_rule_order(value, name):
    assert name_of(email_field(), value) == (name, INVALID)


def test_email_valid():
    assert name_of(email_field(), "student@example.com") == ("Correct email", VALID)


def test_email_otherwise_invalid():
    result = classify(email_field(), "stu!dent@example.com")
    assert (result.ep_class_id, result.expected, result.note) == (
        None, INVALID, "Not a valid email address")
    assert classify(email_field(), "a@b.c").expected == INVALID


def test_email_length_limits_can_make_it_invalid():
    spec = email_field(low=5, high=10)
    assert name_of(spec, "student@example.com") == ("Correct email", INVALID)
    assert name_of(spec, "a@b.co") == ("Correct email", VALID)
    assert name_of(email_field(low=30, high=40), "a@b.co") == ("Correct email", INVALID)


# ---- ENUM ----

def test_enum_rules():
    spec = enum_field()
    assert name_of(spec, "") == ("Empty", INVALID)
    assert name_of(spec, "BSSE") == ("BSSE", VALID)
    assert name_of(spec, "bsse") == ("Wrong letter case", INVALID)
    assert name_of(spec, "BSXX") == ("Not in the list", INVALID)
    assert name_of(enum_field(required=False), "") == (None, VALID)


def test_enum_case_without_wrong_case_class():
    assert name_of(enum_field(values=["red", "green"]), "RED") == ("Not in the list", INVALID)


# ---- consistency: the classifier is the single source of expected results ----

@pytest.mark.parametrize("spec", [
    int_field(), dec_field(), str_field(), email_field(), enum_field(),
    int_field(high=None), int_field(low=None), str_field(low=0, high=30, required=False),
    email_field(low=15, high=30), int_field(required=False)], ids=lambda s: s.name + s.data_type)
def test_generated_values_agree_with_classifier(spec):
    classes = ep.generate_ep(spec)
    for ep_class in classes:
        result = classify(spec, str(ep_class.representative), classes)
        assert result.expected == ep_class.expected, ep_class.name
        assert result.ep_class_id == ep_class.id, ep_class.name
    for point in bva.generate_bva(spec):
        assert classify(spec, str(point.value), classes).expected == point.expected, point.label


def test_none_value_is_treated_as_empty():
    assert classify(int_field(), None).expected == INVALID
```
