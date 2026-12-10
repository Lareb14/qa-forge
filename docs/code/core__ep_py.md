# `core/ep.py` (233 lines)

Equivalence Partitioning (Section 6.2).

| Name | Kind | What it does |
|---|---|---|
| `_valid` | function | Build a valid class (the id and field id are filled in later). |
| `_invalid` | function | Build an invalid class (the id and field id are filled in later). |
| `nominal_value` | function | Return the fixed 'middle' representative of a range. |
| `_range_text` | function | Return the plain range text of the valid class ('18 ≤ Age ≤ 60'). |
| `_number_classes` | function | Classes of an INTEGER or DECIMAL field. |
| `_string_classes` | function | Classes of a STRING field (based on the length). |
| `_email_classes` | function | Classes of an EMAIL field. |
| `_enum_classes` | function | Classes of an ENUM field: one valid class per allowed value. |
| `generate_ep` | function | Return the equivalence classes of a field, numbered EC1, EC2 ... in order. |
| `valid_representative` | function | Return the representative of the first valid class ('' when there is none). |

## Code

```python
"""Equivalence Partitioning (Section 6.2)."""
from __future__ import annotations

import math
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from core.bva import (format_number, limits_of, make_email, make_string, step_of, to_number)
from core.models import DataType, EPClass, Expected, FieldSpec

KIND_VALID = "valid"
KIND_INVALID = "invalid"
NOMINAL_OFFSET_STEPS = 10
OUTSIDE_OFFSET_STEPS = 5
HALF = Decimal("0.5")

NAME_CORRECT = "Correct"
NAME_TOO_SMALL = "Too small"
NAME_TOO_BIG = "Too big"
NAME_NOT_A_NUMBER = "Not a number"
NAME_NOT_WHOLE = "Not a whole number"
NAME_EMPTY = "Empty"
NAME_CORRECT_LENGTH = "Correct length"
NAME_TOO_SHORT = "Too short"
NAME_TOO_LONG = "Too long"
NAME_ONLY_SPACES = "Only spaces"
NAME_CORRECT_EMAIL = "Correct email"
NAME_MISSING_AT = "Missing @"
NAME_MISSING_DOMAIN = "Missing domain"
NAME_MISSING_USERNAME = "Missing username"
NAME_CONTAINS_SPACE = "Contains a space"
NAME_MISSING_DOT = "Missing dot in domain"
NAME_NOT_IN_LIST = "Not in the list"
NAME_WRONG_CASE = "Wrong letter case"

REP_NOT_A_NUMBER = "abc"
REP_EMAIL_OK = "student@example.com"
REP_EMAIL_NO_AT = "studentexample.com"
REP_EMAIL_NO_DOMAIN = "student@"
REP_EMAIL_NO_USER = "@example.com"
REP_EMAIL_SPACE = "stu dent@example.com"
REP_EMAIL_NO_DOT = "student@example"
REP_NOT_IN_LIST = "INVALID_OPTION"

REASON_EMPTY = "The field is required, so an empty value must be rejected."
EMAIL_REGEX = r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"

EMAIL_INVALID_CLASSES = (
    (NAME_MISSING_AT, "no @", REP_EMAIL_NO_AT, "Without @ it is not an email address."),
    (NAME_MISSING_DOMAIN, "nothing after @", REP_EMAIL_NO_DOMAIN,
     "Nothing after @, so there is no domain."),
    (NAME_MISSING_USERNAME, "nothing before @", REP_EMAIL_NO_USER,
     "Nothing before @, so there is no username."),
    (NAME_CONTAINS_SPACE, "contains a space", REP_EMAIL_SPACE,
     "Email addresses cannot contain spaces."),
    (NAME_MISSING_DOT, "no dot in the domain", REP_EMAIL_NO_DOT,
     "The domain needs a dot and an ending such as .com."),
)


def _valid(name: str, range_text: str, representative: Any, reason: str) -> EPClass:
    """Build a valid class (the id and field id are filled in later)."""
    return EPClass(name=name, kind=KIND_VALID, range_text=range_text,
                   representative=representative, expected=Expected.VALID, reason=reason)


def _invalid(name: str, range_text: str, representative: Any, reason: str) -> EPClass:
    """Build an invalid class (the id and field id are filled in later)."""
    return EPClass(name=name, kind=KIND_INVALID, range_text=range_text,
                   representative=representative, expected=Expected.INVALID, reason=reason)


def nominal_value(low: Decimal | None, high: Decimal | None, step: Decimal,
                  whole: bool) -> Decimal:
    """Return the fixed 'middle' representative of a range."""
    if low is not None and high is not None:
        middle = (low + high) / 2
        if whole:
            return Decimal(math.floor(middle))
        return middle.quantize(step, rounding=ROUND_HALF_UP)
    if low is not None:
        return low + NOMINAL_OFFSET_STEPS * step
    assert high is not None
    return high - NOMINAL_OFFSET_STEPS * step


def _range_text(name: str, low: str | None, high: str | None) -> str:
    """Return the plain range text of the valid class ('18 ≤ Age ≤ 60')."""
    if low is not None and high is not None:
        return f"{low} ≤ {name} ≤ {high}"
    if low is not None:
        return f"{name} ≥ {low}"
    return f"{name} ≤ {high}"


def _number_classes(spec: FieldSpec) -> list[EPClass]:
    """Classes of an INTEGER or DECIMAL field."""
    low, high = limits_of(spec)
    if low is None and high is None:
        return []
    step = step_of(spec)
    is_integer = spec.data_type == DataType.INTEGER
    low_text = None if low is None else format_number(spec, low)
    high_text = None if high is None else format_number(spec, high)
    if low is not None and high is not None:
        correct_reason = (f"Stands for every value from {low_text} to {high_text}; "
                          "one test covers the whole group.")
    elif low is not None:
        correct_reason = (f"Stands for every value of {low_text} or more; "
                          "one test covers the whole group.")
    else:
        correct_reason = (f"Stands for every value of {high_text} or less; "
                          "one test covers the whole group.")
    nominal = nominal_value(low, high, step, is_integer)
    classes = [_valid(NAME_CORRECT, _range_text(spec.name, low_text, high_text),
                      to_number(spec, nominal), correct_reason)]
    if low is not None:
        classes.append(_invalid(
            NAME_TOO_SMALL, f"{spec.name} < {low_text}",
            to_number(spec, low - OUTSIDE_OFFSET_STEPS * step),
            f"Stands for all values under {low_text}; they should all be rejected."))
    if high is not None:
        classes.append(_invalid(
            NAME_TOO_BIG, f"{spec.name} > {high_text}",
            to_number(spec, high + OUTSIDE_OFFSET_STEPS * step),
            f"Stands for all values over {high_text}; they should all be rejected."))
    classes.append(_invalid(NAME_NOT_A_NUMBER, "not a number", REP_NOT_A_NUMBER,
                            "Letters are not a number, so the field must reject them."))
    if is_integer:
        fraction = float(low + HALF) if low is not None else float(high - HALF)  # type: ignore
        classes.append(_invalid(
            NAME_NOT_WHOLE, "not a whole number", fraction,
            f"{spec.name} must be a whole number, so {fraction} should be rejected."))
    if spec.required:
        classes.append(_invalid(NAME_EMPTY, "empty", "", REASON_EMPTY))
    return classes


def _string_classes(spec: FieldSpec) -> list[EPClass]:
    """Classes of a STRING field (based on the length)."""
    low, high = limits_of(spec)
    if low is None and high is None:
        return []
    floor_low = Decimal(0) if low is None else low
    nominal = int(nominal_value(floor_low if high is not None else low, high, Decimal(1), True))
    if high is not None:
        range_text = f"{int(floor_low)} ≤ length ≤ {int(high)}"
        reason = f"Stands for every length from {int(floor_low)} to {int(high)} characters."
    else:
        range_text = f"length ≥ {int(floor_low)}"
        reason = f"Stands for every length of {int(floor_low)} characters or more."
    classes = [_valid(NAME_CORRECT_LENGTH, range_text, make_string(nominal), reason)]
    has_empty_class = spec.required and floor_low > 0
    too_short_is_empty = has_empty_class and floor_low == 1
    if floor_low > 0 and not too_short_is_empty:
        classes.append(_invalid(
            NAME_TOO_SHORT, f"length < {int(floor_low)}", make_string(int(floor_low) - 1),
            f"Fewer than {int(floor_low)} characters should be rejected."))
    if high is not None:
        classes.append(_invalid(
            NAME_TOO_LONG, f"length > {int(high)}", make_string(int(high) + 1),
            f"More than {int(high)} characters should be rejected."))
    if spec.required:
        classes.append(_invalid(NAME_ONLY_SPACES, "only spaces", " ",
                                "Spaces alone are not real input, so they should be rejected."))
    if has_empty_class:
        classes.append(_invalid(NAME_EMPTY, "empty", "", REASON_EMPTY))
    return classes


def _email_classes(spec: FieldSpec) -> list[EPClass]:
    """Classes of an EMAIL field."""
    low, high = limits_of(spec)
    representative = REP_EMAIL_OK
    too_short = low is not None and len(representative) < low
    too_long = high is not None and len(representative) > high
    if too_short or too_long:  # keep the valid example inside the length limits
        floor_low = Decimal(0) if low is None else low
        length = int(nominal_value(floor_low if high is not None else low, high, Decimal(1), True))
        representative = make_email(length)
    classes = [_valid(NAME_CORRECT_EMAIL, "well-formed address", representative,
                      "A normal, well-formed address should be accepted.")]
    classes += [_invalid(*row) for row in EMAIL_INVALID_CLASSES]
    if spec.required:
        classes.append(_invalid(NAME_EMPTY, "empty", "", REASON_EMPTY))
    return classes


def _enum_classes(spec: FieldSpec) -> list[EPClass]:
    """Classes of an ENUM field: one valid class per allowed value."""
    values = [str(value) for value in spec.allowed_values]
    if not values:
        return []
    classes = [
        _valid(value, f'{spec.name} = "{value}"', value,
               f'"{value}" is one of the allowed options.')
        for value in values
    ]
    classes.append(_invalid(NAME_NOT_IN_LIST, "not in the list", REP_NOT_IN_LIST,
                            "Only the listed options are allowed."))
    lowered = values[0].lower()
    if lowered != values[0] and lowered not in values:
        classes.append(_invalid(
            NAME_WRONG_CASE, "wrong letter case", lowered,
            f'Options are case-sensitive, so "{lowered}" should be rejected.'))
    if spec.required:
        classes.append(_invalid(NAME_EMPTY, "empty", "", REASON_EMPTY))
    return classes


def generate_ep(field: FieldSpec) -> list[EPClass]:
    """Return the equivalence classes of a field, numbered EC1, EC2 ... in order."""
    if field.data_type in (DataType.INTEGER, DataType.DECIMAL):
        classes = _number_classes(field)
    elif field.data_type == DataType.STRING:
        classes = _string_classes(field)
    elif field.data_type == DataType.EMAIL:
        classes = _email_classes(field)
    else:
        classes = _enum_classes(field)
    for number, ep_class in enumerate(classes, start=1):
        ep_class.id = f"EC{number}"
        ep_class.field_id = field.id
    return classes


def valid_representative(field: FieldSpec) -> Any:
    """Return the representative of the first valid class ('' when there is none)."""
    for ep_class in generate_ep(field):
        if ep_class.kind == KIND_VALID:
            return ep_class.representative
    return ""
```
