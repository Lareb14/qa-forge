# `tests/test_ep.py` (151 lines)

Equivalence Partitioning (Section 6.2).

16 test functions.

## Code

```python
"""Equivalence Partitioning (Section 6.2)."""
from __future__ import annotations

import re

from conftest import dec_field, email_field, enum_field, int_field, str_field
from core import ep
from core.models import Expected


def names(classes):
    return [c.name for c in classes]


def reps(classes):
    return [c.representative for c in classes]


def test_integer_classes():
    classes = ep.generate_ep(int_field())
    assert names(classes) == ["Correct", "Too small", "Too big", "Not a number",
                              "Not a whole number", "Empty"]
    assert reps(classes) == [39, 13, 65, "abc", 18.5, ""]
    assert [c.id for c in classes] == ["EC1", "EC2", "EC3", "EC4", "EC5", "EC6"]
    assert [c.kind for c in classes] == ["valid"] + ["invalid"] * 5
    assert classes[0].expected == Expected.VALID
    assert all(c.expected == Expected.INVALID for c in classes[1:])
    assert [c.range_text for c in classes[:3]] == ["18 ≤ Age ≤ 60", "Age < 18", "Age > 60"]


def test_integer_reasons():
    classes = ep.generate_ep(int_field())
    assert [c.reason for c in classes] == [
        "Stands for every value from 18 to 60; one test covers the whole group.",
        "Stands for all values under 18; they should all be rejected.",
        "Stands for all values over 60; they should all be rejected.",
        "Letters are not a number, so the field must reject them.",
        "Age must be a whole number, so 18.5 should be rejected.",
        "The field is required, so an empty value must be rejected.",
    ]


def test_decimal_has_no_whole_number_class():
    classes = ep.generate_ep(dec_field())
    assert names(classes) == ["Correct", "Too small", "Too big", "Not a number", "Empty"]
    assert reps(classes) == [2.0, -0.05, 4.05, "abc", ""]
    assert classes[0].range_text == "0.00 ≤ CGPA ≤ 4.00"


def test_not_required_drops_empty():
    assert "Empty" not in names(ep.generate_ep(int_field(required=False)))
    assert "Empty" not in names(ep.generate_ep(email_field(required=False)))
    assert "Empty" not in names(ep.generate_ep(enum_field(required=False)))
    optional = names(ep.generate_ep(str_field(required=False)))
    assert optional == ["Correct length", "Too short", "Too long"]


def test_one_sided_numbers():
    low_only = ep.generate_ep(int_field(low=1, high=None))
    assert names(low_only) == ["Correct", "Too small", "Not a number", "Not a whole number", "Empty"]
    assert reps(low_only)[:2] == [11, -4]
    assert low_only[0].range_text == "Age ≥ 1"
    assert [c.id for c in low_only] == ["EC1", "EC2", "EC3", "EC4", "EC5"]
    high_only = ep.generate_ep(int_field(low=None, high=50))
    assert names(high_only) == ["Correct", "Too big", "Not a number", "Not a whole number", "Empty"]
    assert reps(high_only)[:2] == [40, 55]
    assert high_only[3].representative == 49.5
    assert high_only[0].range_text == "Age ≤ 50"


def test_negative_nominal_uses_floor():
    assert ep.generate_ep(int_field(low=-10, high=-5))[0].representative == -8


def test_no_limits_gives_no_classes():
    assert ep.generate_ep(int_field(low=None, high=None)) == []
    assert ep.generate_ep(str_field(low=None, high=None)) == []
    assert ep.generate_ep(enum_field(values=[])) == []


def test_string_classes():
    classes = ep.generate_ep(str_field())
    assert names(classes) == ["Correct length", "Too short", "Too long", "Only spaces", "Empty"]
    assert [len(c.representative) for c in classes] == [12, 7, 17, 1, 0]
    assert classes[3].representative == " "
    assert classes[0].representative == "Test1234Test"
    assert [c.range_text for c in classes[:3]] == ["8 ≤ length ≤ 16", "length < 8", "length > 16"]
    assert classes[0].reason == "Stands for every length from 8 to 16 characters."
    assert classes[1].reason == "Fewer than 8 characters should be rejected."
    assert classes[2].reason == "More than 16 characters should be rejected."


def test_string_min_zero_skips_too_short_and_empty():
    classes = ep.generate_ep(str_field(low=0, high=30))
    assert names(classes) == ["Correct length", "Too long", "Only spaces"]
    assert [c.id for c in classes] == ["EC1", "EC2", "EC3"]


def test_string_min_only_and_max_only():
    min_only = ep.generate_ep(str_field(low=5, high=None))
    assert names(min_only) == ["Correct length", "Too short", "Only spaces", "Empty"]
    assert len(min_only[0].representative) == 15
    assert min_only[0].range_text == "length ≥ 5"
    max_only = ep.generate_ep(str_field(low=None, high=10))
    assert names(max_only) == ["Correct length", "Too long", "Only spaces"]
    assert len(max_only[0].representative) == 5


def test_string_min_one_required_has_no_duplicate_empty_value():
    classes = ep.generate_ep(str_field(low=1, high=5))
    assert reps(classes).count("") == 1
    assert "Too short" not in names(classes)


def test_email_seven_classes():
    classes = ep.generate_ep(email_field())
    assert names(classes) == ["Correct email", "Missing @", "Missing domain", "Missing username",
                              "Contains a space", "Missing dot in domain", "Empty"]
    assert reps(classes) == ["student@example.com", "studentexample.com", "student@",
                             "@example.com", "stu dent@example.com", "student@example", ""]
    assert sum(1 for c in classes if c.kind == "valid") == 1
    assert classes[1].reason == "Without @ it is not an email address."


def test_email_regex():
    assert re.match(ep.EMAIL_REGEX, "student@example.com")
    assert not re.match(ep.EMAIL_REGEX, "student@example")


def test_enum_classes_with_lowercase():
    classes = ep.generate_ep(enum_field())
    assert names(classes) == ["BSCS", "BSSE", "BSIT", "Not in the list", "Wrong letter case", "Empty"]
    assert reps(classes) == ["BSCS", "BSSE", "BSIT", "INVALID_OPTION", "bscs", ""]
    assert [c.kind for c in classes] == ["valid"] * 3 + ["invalid"] * 3
    assert classes[0].reason == '"BSCS" is one of the allowed options.'
    assert classes[4].reason == 'Options are case-sensitive, so "bscs" should be rejected.'


def test_ids_renumbered_after_skipping():
    classes = ep.generate_ep(enum_field(values=["red", "green"]))
    assert names(classes) == ["red", "green", "Not in the list", "Empty"]
    assert [c.id for c in classes] == ["EC1", "EC2", "EC3", "EC4"]


def test_field_id_and_valid_representative():
    spec = int_field()
    assert all(c.field_id == spec.id for c in ep.generate_ep(spec))
    assert ep.valid_representative(spec) == 39
    assert ep.valid_representative(enum_field()) == "BSCS"
    assert ep.valid_representative(int_field(low=None, high=None)) == ""
```
