# `tests/test_bva.py` (163 lines)

Boundary Value Analysis (Section 6.1).

18 test functions.

## Code

```python
"""Boundary Value Analysis (Section 6.1)."""
from __future__ import annotations

from decimal import Decimal

from conftest import dec_field, email_field, enum_field, int_field, str_field
from core import bva
from core.models import Expected


def values(points):
    return [p.value for p in points]


def labels(points):
    return [p.label for p in points]


def test_age_robust():
    points = bva.generate_bva(int_field())
    assert values(points) == [17, 18, 19, 59, 60, 61]
    assert labels(points) == ["Min-1", "Min", "Min+1", "Max-1", "Max", "Max+1"]
    assert all(isinstance(p.value, int) for p in points)


def test_age_normal():
    points = bva.generate_bva(int_field(), "normal")
    assert values(points) == [18, 19, 59, 60]
    assert all(p.expected == Expected.VALID for p in points)


def test_expected_flags():
    points = bva.generate_bva(int_field())
    assert [p.expected for p in points] == [
        Expected.INVALID, Expected.VALID, Expected.VALID, Expected.VALID, Expected.VALID,
        Expected.INVALID]


def test_reason_texts():
    reasons = [p.reason for p in bva.generate_bva(int_field())]
    assert reasons == [
        "17 is just below the lowest allowed value (18). It should be rejected.",
        "18 is the lowest allowed value. It should be accepted.",
        "19 is just inside the lower limit. It should be accepted.",
        "59 is just inside the upper limit. It should be accepted.",
        "60 is the highest allowed value. It should be accepted.",
        "61 is just above the highest allowed value (60). It should be rejected.",
    ]


def test_descriptions_and_source_label():
    points = bva.generate_bva(int_field())
    assert bva.source_label(points[0]) == "Min-1 (just below lower limit)"
    assert [p.description for p in points] == [
        "just below lower limit", "lower limit", "just above lower limit",
        "just below upper limit", "upper limit", "just above upper limit"]
    assert all(p.field_id for p in points)


def test_decimal_step():
    spec = dec_field()
    points = bva.generate_bva(spec)
    assert values(points) == [-0.01, 0.0, 0.01, 3.99, 4.0, 4.01]
    assert bva.step_of(spec) == Decimal("0.01")
    assert points[-1].reason == (
        "4.01 is just above the highest allowed value (4.00). It should be rejected.")
    assert values(bva.generate_bva(dec_field(places=1))) == [-0.1, 0.0, 0.1, 3.9, 4.0, 4.1]


def test_min_only():
    points = bva.generate_bva(int_field(low=1, high=None))
    assert labels(points) == ["Min-1", "Min", "Min+1"]
    assert values(points) == [0, 1, 2]
    assert labels(bva.generate_bva(int_field(low=1, high=None), "normal")) == ["Min", "Min+1"]


def test_max_only():
    points = bva.generate_bva(int_field(low=None, high=50))
    assert labels(points) == ["Max-1", "Max", "Max+1"]
    assert values(points) == [49, 50, 51]


def test_min_equals_max():
    points = bva.generate_bva(int_field(low=5, high=5))
    assert labels(points) == ["Min-1", "Min", "Max+1"]
    assert values(points) == [4, 5, 6]
    assert [p.expected for p in points] == [Expected.INVALID, Expected.VALID, Expected.INVALID]


def test_18_19_keeps_boundary_labels():
    points = bva.generate_bva(int_field(low=18, high=19))
    assert labels(points) == ["Min-1", "Min", "Max", "Max+1"]
    assert values(points) == [17, 18, 19, 20]


def test_18_20_shared_inner_point_kept_once():
    points = bva.generate_bva(int_field(low=18, high=20))
    assert values(points) == [17, 18, 19, 20, 21]
    assert labels(points) == ["Min-1", "Min", "Min+1", "Max", "Max+1"]


def test_string_lengths():
    points = bva.generate_bva(str_field())
    assert [len(p.value) for p in points] == [7, 8, 9, 15, 16, 17]
    assert points[2].value == "Test1234T"
    assert points[0].value == "Test123"
    assert [p.expected for p in points] == [
        Expected.INVALID, Expected.VALID, Expected.VALID, Expected.VALID, Expected.VALID,
        Expected.INVALID]
    assert points[0].reason == (
        "A 7-character value is just below the minimum length (8). It should be rejected.")
    assert points[1].reason.startswith("An 8-character value")


def test_min_length_zero_skips_minus_one():
    points = bva.generate_bva(str_field(low=0, high=30, required=False))
    assert [len(p.value) for p in points] == [0, 1, 29, 30, 31]
    assert points[0].value == "" and points[0].expected == Expected.VALID
    required = bva.generate_bva(str_field(low=0, high=30, required=True))
    assert required[0].expected == Expected.INVALID


def test_string_one_sided():
    assert [len(p.value) for p in bva.generate_bva(str_field(low=5, high=None))] == [4, 5, 6]
    assert [len(p.value) for p in bva.generate_bva(str_field(low=None, high=5))] == [4, 5, 6]


def test_enum_not_applicable():
    assert bva.generate_bva(enum_field()) == []


def test_email_without_limits_not_applicable():
    assert bva.generate_bva(email_field()) == []


def test_email_with_limits():
    points = bva.generate_bva(email_field(low=15, high=30))
    assert [len(p.value) for p in points] == [14, 15, 16, 29, 30, 31]
    assert all("@" in p.value for p in points)
    short = bva.generate_bva(email_field(low=3, high=30))
    assert short[1].expected == Expected.INVALID  # 3 characters cannot be an email


def test_helpers():
    assert bva.make_string(0) == "" and bva.make_string(-1) == ""
    assert bva.make_string(9) == "Test1234T"
    assert len(bva.make_email(20)) == 20 and bva.make_email(20).endswith("@example.com")
    assert bva.make_email(7) == "aa@b.co"
    assert bva.make_email(3) == "Tes"
    assert bva.display_value("") == "(empty)"
    assert bva.display_value("  ") == "(spaces)"
    assert bva.display_value(None) == "(empty)"
    assert bva.display_value(True) == "Yes" and bva.display_value(False) == "No"
    assert bva.display_value(4.0, dec_field()) == "4.00"
    assert bva.display_value(18, int_field()) == "18"
    assert bva.display_value(18.5) == "18.5"
    assert bva.format_number(int_field(), 18.5) == "18.5"
    assert bva.article(8) == "An" and bva.article(18) == "An" and bva.article(7) == "A"
    spec = str_field()
    point = bva.generate_bva(spec)[0]
    assert bva.point_length_or_value(spec, point) == 7
    assert bva.point_length_or_value(int_field(), bva.generate_bva(int_field())[0]) == 17
```
