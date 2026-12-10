# `core/bva.py` (254 lines)

Boundary Value Analysis (Section 6.1) and shared value helpers.

| Name | Kind | What it does |
|---|---|---|
| `is_number_type` | function | Return True for INTEGER and DECIMAL fields. |
| `is_length_type` | function | Return True for STRING and EMAIL fields (their limits are lengths). |
| `step_of` | function | Return the step size: 1 for integers and lengths, 10^-places for decimals. |
| `to_decimal` | function | Convert a number to Decimal without float noise. |
| `limits_of` | function | Return (min, max) as Decimals: values for numbers, lengths for strings. |
| `to_number` | function | Convert a Decimal to the stored value type (int, or float for decimals). |
| `format_number` | function | Format a number for display ('18', or '4.00' for a 2-place decimal). |
| `make_string` | function | Build a readable string of the given length from the 'Test1234' pattern. |
| `make_email` | function | Build an email-shaped string of the given length (plain text if too short). |
| `make_value_of_length` | function | Build a test value of the given length for a STRING or EMAIL field. |
| `display_value` | function | Return the text used for a value everywhere: (empty), (spaces) or the value. |
| `article` | function | Return 'An' for numbers that start with a vowel sound (8, 11, 18, 80...). |
| `_candidates` | function | Return the (label, value) candidates in table order, before de-duplication. |
| `_dedupe` | function | Keep one point per value; a boundary label wins over an inner label. |
| `_number_point` | function | Build a BVA point of a numeric field. |
| `_length_point` | function | Build a BVA point of a STRING or EMAIL field (the edge is a length). |
| `generate_bva` | function | Return the boundary values of a field. |
| `source_label` | function | Return the long label of a point, e.g. 'Min-1 (just below lower limit)'. |
| `point_length_or_value` | function | Return what a tester value is compared with: the number, or the length. |

## Code

```python
"""Boundary Value Analysis (Section 6.1) and shared value helpers."""
from __future__ import annotations

from decimal import Decimal
from typing import Any

from core.models import BVAPoint, DataType, Expected, FieldSpec

STRING_PATTERN = "Test1234"
EMAIL_SUFFIX = "@example.com"
SHORT_EMAIL_SUFFIX = "@b.co"
MIN_EMAIL_LENGTH = len("a" + SHORT_EMAIL_SUFFIX)
MODE_ROBUST = "robust"
MODE_NORMAL = "normal"
EMPTY_TEXT = "(empty)"
SPACES_TEXT = "(spaces)"

LABEL_MIN_MINUS = "Min-1"
LABEL_MIN = "Min"
LABEL_MIN_PLUS = "Min+1"
LABEL_MAX_MINUS = "Max-1"
LABEL_MAX = "Max"
LABEL_MAX_PLUS = "Max+1"
BOUNDARY_LABELS = (LABEL_MIN, LABEL_MAX)
LOWER_EDGE = (LABEL_MIN_MINUS, LABEL_MIN, LABEL_MIN_PLUS)
UPPER_EDGE = (LABEL_MAX_MINUS, LABEL_MAX, LABEL_MAX_PLUS)

DESCRIPTIONS = {
    LABEL_MIN_MINUS: "just below lower limit",
    LABEL_MIN: "lower limit",
    LABEL_MIN_PLUS: "just above lower limit",
    LABEL_MAX_MINUS: "just below upper limit",
    LABEL_MAX: "upper limit",
    LABEL_MAX_PLUS: "just above upper limit",
}

NUMBER_REASONS = {
    LABEL_MIN_MINUS: "{value} is just below the lowest allowed value ({min}). It should be rejected.",
    LABEL_MIN: "{value} is the lowest allowed value. It should be accepted.",
    LABEL_MIN_PLUS: "{value} is just inside the lower limit. It should be accepted.",
    LABEL_MAX_MINUS: "{value} is just inside the upper limit. It should be accepted.",
    LABEL_MAX: "{value} is the highest allowed value. It should be accepted.",
    LABEL_MAX_PLUS: "{value} is just above the highest allowed value ({max}). It should be rejected.",
}

LENGTH_REASONS = {
    LABEL_MIN_MINUS: "{a} {value}-character value is just below the minimum length ({min}). "
                     "It should be rejected.",
    LABEL_MIN: "{a} {value}-character value is exactly the minimum length. It should be accepted.",
    LABEL_MIN_PLUS: "{a} {value}-character value is just inside the minimum length. "
                    "It should be accepted.",
    LABEL_MAX_MINUS: "{a} {value}-character value is just inside the maximum length. "
                     "It should be accepted.",
    LABEL_MAX: "{a} {value}-character value is exactly the maximum length. It should be accepted.",
    LABEL_MAX_PLUS: "{a} {value}-character value is just above the maximum length ({max}). "
                    "It should be rejected.",
}
REASON_EMPTY_REQUIRED = "The field is required, so an empty value must be rejected."
REASON_NOT_AN_EMAIL = "A value this short cannot be a real email address. It should be rejected."


def is_number_type(spec: FieldSpec) -> bool:
    """Return True for INTEGER and DECIMAL fields."""
    return spec.data_type in (DataType.INTEGER, DataType.DECIMAL)


def is_length_type(spec: FieldSpec) -> bool:
    """Return True for STRING and EMAIL fields (their limits are lengths)."""
    return spec.data_type in (DataType.STRING, DataType.EMAIL)


def step_of(spec: FieldSpec) -> Decimal:
    """Return the step size: 1 for integers and lengths, 10^-places for decimals."""
    if spec.data_type == DataType.DECIMAL:
        return Decimal(1).scaleb(-int(spec.decimal_places))
    return Decimal(1)


def to_decimal(value: Any) -> Decimal:
    """Convert a number to Decimal without float noise."""
    return Decimal(str(value))


def limits_of(spec: FieldSpec) -> tuple[Decimal | None, Decimal | None]:
    """Return (min, max) as Decimals: values for numbers, lengths for strings."""
    if is_number_type(spec):
        low, high = spec.min_value, spec.max_value
    else:
        low, high = spec.min_length, spec.max_length
    step = step_of(spec)
    return (
        None if low is None else to_decimal(low).quantize(step),
        None if high is None else to_decimal(high).quantize(step),
    )


def to_number(spec: FieldSpec, value: Decimal) -> int | float:
    """Convert a Decimal to the stored value type (int, or float for decimals)."""
    if spec.data_type == DataType.DECIMAL:
        return float(value.quantize(step_of(spec)))
    return int(value)


def format_number(spec: FieldSpec, value: Any) -> str:
    """Format a number for display ('18', or '4.00' for a 2-place decimal)."""
    if spec.data_type == DataType.DECIMAL:
        return f"{to_decimal(value).quantize(step_of(spec))}"
    number = to_decimal(value)
    return str(int(number)) if number == number.to_integral_value() else str(number.normalize())


def make_string(length: int) -> str:
    """Build a readable string of the given length from the 'Test1234' pattern."""
    if length <= 0:
        return ""
    repeats = length // len(STRING_PATTERN) + 1
    return (STRING_PATTERN * repeats)[:length]


def make_email(length: int) -> str:
    """Build an email-shaped string of the given length (plain text if too short)."""
    if length > len(EMAIL_SUFFIX):
        return make_string(length - len(EMAIL_SUFFIX)) + EMAIL_SUFFIX
    if length >= MIN_EMAIL_LENGTH:
        return "a" * (length - len(SHORT_EMAIL_SUFFIX)) + SHORT_EMAIL_SUFFIX
    return make_string(length)


def make_value_of_length(spec: FieldSpec, length: int) -> str:
    """Build a test value of the given length for a STRING or EMAIL field."""
    return make_email(length) if spec.data_type == DataType.EMAIL else make_string(length)


def display_value(value: Any, spec: FieldSpec | None = None) -> str:
    """Return the text used for a value everywhere: (empty), (spaces) or the value."""
    if value is None:
        return EMPTY_TEXT
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, str):
        if value == "":
            return EMPTY_TEXT
        if value.strip() == "":
            return SPACES_TEXT
        return value
    if spec is not None and is_number_type(spec):
        return format_number(spec, value)
    return str(value)


def article(number: int) -> str:
    """Return 'An' for numbers that start with a vowel sound (8, 11, 18, 80...)."""
    text = str(number)
    return "An" if text.startswith("8") or number in (11, 18) else "A"


def _candidates(low: Decimal | None, high: Decimal | None, step: Decimal,
                mode: str) -> list[tuple[str, Decimal]]:
    """Return the (label, value) candidates in table order, before de-duplication."""
    points: list[tuple[str, Decimal]] = []
    robust = mode != MODE_NORMAL
    if low is not None:
        if robust:
            points.append((LABEL_MIN_MINUS, low - step))
        points.append((LABEL_MIN, low))
        if high is None or low + step <= high:
            points.append((LABEL_MIN_PLUS, low + step))
    if high is not None:
        if low is None or high - step >= low:
            points.append((LABEL_MAX_MINUS, high - step))
        if low is None or high != low:
            points.append((LABEL_MAX, high))
        if robust:
            points.append((LABEL_MAX_PLUS, high + step))
    return points


def _dedupe(points: list[tuple[str, Decimal]]) -> list[tuple[str, Decimal]]:
    """Keep one point per value; a boundary label wins over an inner label."""
    kept: dict[Decimal, str] = {}
    for label, value in points:
        current = kept.get(value)
        if current is None or (label in BOUNDARY_LABELS and current not in BOUNDARY_LABELS):
            kept[value] = label
    return sorted(((label, value) for value, label in kept.items()), key=lambda item: item[1])


def _number_point(spec: FieldSpec, label: str, value: Decimal,
                  low: Decimal | None, high: Decimal | None) -> BVAPoint:
    """Build a BVA point of a numeric field."""
    inside = (low is None or value >= low) and (high is None or value <= high)
    reason = NUMBER_REASONS[label].format(
        value=format_number(spec, value),
        min="" if low is None else format_number(spec, low),
        max="" if high is None else format_number(spec, high),
    )
    return BVAPoint(
        field_id=spec.id, label=label, description=DESCRIPTIONS[label],
        value=to_number(spec, value),
        expected=Expected.VALID if inside else Expected.INVALID, reason=reason,
    )


def _length_point(spec: FieldSpec, label: str, length: int,
                  low: Decimal | None, high: Decimal | None) -> BVAPoint:
    """Build a BVA point of a STRING or EMAIL field (the edge is a length)."""
    inside = (low is None or length >= low) and (high is None or length <= high)
    reason = LENGTH_REASONS[label].format(
        a=article(length), value=length,
        min="" if low is None else int(low), max="" if high is None else int(high),
    )
    expected = Expected.VALID if inside else Expected.INVALID
    if inside and length == 0 and spec.required:
        expected, reason = Expected.INVALID, REASON_EMPTY_REQUIRED
    elif inside and spec.data_type == DataType.EMAIL and length < MIN_EMAIL_LENGTH:
        expected, reason = Expected.INVALID, REASON_NOT_AN_EMAIL
    return BVAPoint(
        field_id=spec.id, label=label, description=DESCRIPTIONS[label],
        value=make_value_of_length(spec, length), expected=expected, reason=reason,
    )


def generate_bva(field: FieldSpec, mode: str = MODE_ROBUST) -> list[BVAPoint]:
    """Return the boundary values of a field.

    Robust mode gives up to 6 edge values (with the invalid ones just outside
    the range); normal mode gives the valid edge values only. ENUM fields and
    EMAIL fields without length limits have no boundary values.
    """
    if field.data_type == DataType.ENUM:
        return []
    low, high = limits_of(field)
    if low is None and high is None:
        return []
    points = _dedupe(_candidates(low, high, step_of(field), mode))
    if is_length_type(field):
        return [
            _length_point(field, label, int(value), low, high)
            for label, value in points if value >= 0
        ]
    return [_number_point(field, label, value, low, high) for label, value in points]


def source_label(point: BVAPoint) -> str:
    """Return the long label of a point, e.g. 'Min-1 (just below lower limit)'."""
    return f"{point.label} ({point.description})"


def point_length_or_value(spec: FieldSpec, point: BVAPoint) -> Decimal:
    """Return what a tester value is compared with: the number, or the length."""
    if is_length_type(spec):
        return Decimal(len(str(point.value)))
    return to_decimal(point.value)
```
