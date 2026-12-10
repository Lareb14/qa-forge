# `core/classifier.py` (177 lines)

Classify a value against a field rule (Section 8.3).

| Name | Kind | What it does |
|---|---|---|
| `Classification` | class | Result of classifying one value. |
| `_result` | function | Build a Classification; the class is looked up by name (None if absent). |
| `parse_number` | function | Return the text as a finite Decimal, or None when it is not a number. |
| `_classify_number` | function | INTEGER / DECIMAL rules, in the order of the specification. |
| `_length_note` | function | Return (inside, note) for the length of a value. |
| `_classify_string` | function | STRING rules, in the order of the specification. |
| `_classify_email` | function | EMAIL rules, in the order of the specification. |
| `_classify_enum` | function | ENUM rules, in the order of the specification. |
| `classify` | function | Return the EP class, expected result and a short note for a value. |

## Code

```python
"""Classify a value against a field rule (Section 8.3).

The classifier is the single source of expected results: the gap checker uses
it for the tester's values, and the tests check that the generated BVA points
and EP classes agree with it.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation

from core import ep
from core.bva import format_number, limits_of, step_of
from core.models import DataType, EPClass, Expected, FieldSpec

EMAIL_PATTERN = re.compile(ep.EMAIL_REGEX)
NOTE_TOO_MANY_PLACES = "More decimal places than allowed ({places})"
NOTE_NOT_AN_EMAIL = "Not a valid email address"
NOTE_OPTIONAL_EMPTY = "The field is optional, so an empty value is accepted."


@dataclass
class Classification:
    """Result of classifying one value."""

    ep_class_id: str | None
    expected: Expected
    note: str = ""


def _result(classes: list[EPClass], name: str | None, expected: Expected,
            note: str = "") -> Classification:
    """Build a Classification; the class is looked up by name (None if absent)."""
    for ep_class in classes:
        if name is not None and ep_class.name == name:
            return Classification(ep_class.id, expected, note or ep_class.reason)
    return Classification(None, expected, note)


def parse_number(text: str) -> Decimal | None:
    """Return the text as a finite Decimal, or None when it is not a number."""
    try:
        number = Decimal(text.strip())
    except (InvalidOperation, ValueError):
        return None
    return number if number.is_finite() else None


def _classify_number(spec: FieldSpec, value: str, classes: list[EPClass]) -> Classification:
    """INTEGER / DECIMAL rules, in the order of the specification."""
    if value.strip() == "":
        if spec.required:
            return _result(classes, ep.NAME_EMPTY, Expected.INVALID, ep.REASON_EMPTY)
        return Classification(None, Expected.VALID, NOTE_OPTIONAL_EMPTY)
    number = parse_number(value)
    if number is None:
        return _result(classes, ep.NAME_NOT_A_NUMBER, Expected.INVALID,
                       f'"{value.strip()}" is not a number, so it should be rejected.')
    shown = value.strip()
    if spec.data_type == DataType.INTEGER and number != number.to_integral_value():
        return _result(classes, ep.NAME_NOT_WHOLE, Expected.INVALID,
                       f"{spec.name} must be a whole number, so {shown} should be rejected.")
    if spec.data_type == DataType.DECIMAL and number != number.quantize(step_of(spec)):
        return Classification(None, Expected.INVALID,
                              NOTE_TOO_MANY_PLACES.format(places=spec.decimal_places))
    low, high = limits_of(spec)
    if low is not None and number < low:
        return _result(classes, ep.NAME_TOO_SMALL, Expected.INVALID,
                       f"{shown} is below the lowest allowed value "
                       f"({format_number(spec, low)}). It should be rejected.")
    if high is not None and number > high:
        return _result(classes, ep.NAME_TOO_BIG, Expected.INVALID,
                       f"{shown} is above the highest allowed value "
                       f"({format_number(spec, high)}). It should be rejected.")
    return _result(classes, ep.NAME_CORRECT, Expected.VALID,
                   f"{shown} is inside the allowed range. It should be accepted.")


def _length_note(value: str, low: Decimal | None, high: Decimal | None) -> tuple[bool, str]:
    """Return (inside, note) for the length of a value."""
    length = len(value)
    if low is not None and length < low:
        return False, (f"A value of {length} characters is shorter than the minimum "
                       f"length ({int(low)}). It should be rejected.")
    if high is not None and length > high:
        return False, (f"A value of {length} characters is longer than the maximum "
                       f"length ({int(high)}). It should be rejected.")
    return True, f"A value of {length} characters has an allowed length. It should be accepted."


def _classify_string(spec: FieldSpec, value: str, classes: list[EPClass]) -> Classification:
    """STRING rules, in the order of the specification."""
    low, high = limits_of(spec)
    names = {ep_class.name for ep_class in classes}
    if value == "":
        if spec.required:
            name = ep.NAME_EMPTY if ep.NAME_EMPTY in names else ep.NAME_TOO_SHORT
            return _result(classes, name, Expected.INVALID, ep.REASON_EMPTY)
        zero_in_range = low is None or low <= 0
        return _result(classes, ep.NAME_CORRECT_LENGTH if zero_in_range else None,
                       Expected.VALID, NOTE_OPTIONAL_EMPTY)
    if value.strip() == "" and spec.required:
        return _result(classes, ep.NAME_ONLY_SPACES, Expected.INVALID,
                       "Spaces alone are not real input, so they should be rejected.")
    inside, note = _length_note(value, low, high)
    if inside:
        return _result(classes, ep.NAME_CORRECT_LENGTH, Expected.VALID, note)
    too_short = low is not None and len(value) < low
    return _result(classes, ep.NAME_TOO_SHORT if too_short else ep.NAME_TOO_LONG,
                   Expected.INVALID, note)


def _classify_email(spec: FieldSpec, value: str, classes: list[EPClass]) -> Classification:
    """EMAIL rules, in the order of the specification."""
    if value == "":
        if spec.required:
            return _result(classes, ep.NAME_EMPTY, Expected.INVALID, ep.REASON_EMPTY)
        return Classification(None, Expected.VALID, NOTE_OPTIONAL_EMPTY)
    name: str | None = None
    if " " in value:
        name = ep.NAME_CONTAINS_SPACE
    elif "@" not in value:
        name = ep.NAME_MISSING_AT
    elif value.startswith("@"):
        name = ep.NAME_MISSING_USERNAME
    elif value.endswith("@"):
        name = ep.NAME_MISSING_DOMAIN
    elif "." not in value.split("@", 1)[1]:
        name = ep.NAME_MISSING_DOT
    if name is not None:
        return _result(classes, name, Expected.INVALID)
    if not EMAIL_PATTERN.match(value):
        return Classification(None, Expected.INVALID, NOTE_NOT_AN_EMAIL)
    low, high = limits_of(spec)
    inside, note = _length_note(value, low, high)
    if not inside:
        return _result(classes, ep.NAME_CORRECT_EMAIL, Expected.INVALID, note)
    return _result(classes, ep.NAME_CORRECT_EMAIL, Expected.VALID,
                   "A normal, well-formed address should be accepted.")


def _classify_enum(spec: FieldSpec, value: str, classes: list[EPClass]) -> Classification:
    """ENUM rules, in the order of the specification."""
    names = {ep_class.name for ep_class in classes}
    if value == "":
        if spec.required:
            return _result(classes, ep.NAME_EMPTY, Expected.INVALID, ep.REASON_EMPTY)
        return Classification(None, Expected.VALID, NOTE_OPTIONAL_EMPTY)
    allowed = [str(option) for option in spec.allowed_values]
    if value in allowed:
        return _result(classes, value, Expected.VALID, f'"{value}" is one of the allowed options.')
    if value.lower() in {option.lower() for option in allowed}:
        name = ep.NAME_WRONG_CASE if ep.NAME_WRONG_CASE in names else ep.NAME_NOT_IN_LIST
        return _result(classes, name, Expected.INVALID,
                       f'Options are case-sensitive, so "{value}" should be rejected.')
    return _result(classes, ep.NAME_NOT_IN_LIST, Expected.INVALID,
                   f'"{value}" is not one of the allowed options, so it should be rejected.')


def classify(field: FieldSpec, value: str,
             classes: list[EPClass] | None = None) -> Classification:
    """Return the EP class, expected result and a short note for a value.

    ``classes`` may be passed in (the result of ``generate_ep``) to avoid
    rebuilding them for every value.
    """
    text = "" if value is None else str(value)
    known = ep.generate_ep(field) if classes is None else classes
    if field.data_type in (DataType.INTEGER, DataType.DECIMAL):
        return _classify_number(field, text, known)
    if field.data_type == DataType.STRING:
        return _classify_string(field, text, known)
    if field.data_type == DataType.EMAIL:
        return _classify_email(field, text, known)
    return _classify_enum(field, text, known)
```
