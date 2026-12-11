# `core/validators.py` (442 lines)

Input validation and the exact error messages (Section 13).

| Name | Kind | What it does |
|---|---|---|
| `_is_whole` | function | Return True when the value is missing or a whole number. |
| `validate_title` | function | V1: the requirement title must not be empty. |
| `validate_field_name` | function | V2-V4: the field name is required, at most 40 chars and unique. |
| `_never_negative` | function | Return True when the field name says the value cannot be below zero (e.g. Age). |
| `_validate_number_field` | function | V5-V8 for INTEGER and DECIMAL fields. |
| `_validate_length_limits` | function | V9-V12 for STRING (limits required) and EMAIL (limits optional). |
| `validate_allowed_values` | function | V13-V15 for ENUM fields. |
| `validate_field` | function | Validate one field (V2-V15) and return every error, not just the first. |
| `validate_requirement` | function | Validate the Form Builder input: title (V1) plus the field (V2-V15). |
| `validate_decision_table` | function | V16-V20: check the conditions, actions and (optionally) the rules. |
| `validate_english_text` | function | V21: the plain-English box must not be empty. |
| `looks_like_words` | function | True when the text reads like words, False for random letters such as 'gdfgdf'. |
| `ManualCase` | class | What the tester typed into the manual test case form. |
| `_manual_sentences` | function | Check the free-text boxes: required ones are filled in and all read like words. |
| `validate_manual_test_case` | function | A manual test case must name a real field, use real words and real test data. |
| `validate_case_limit` | function | The number of wanted test cases: empty (all), or a whole number from 1 to `possible`. |
| `validate_can_generate` | function | V22: there must be at least one requirement before generating. |
| `validate_export` | function | V23: there must be something to export. |
| `format_size` | function | Return a size such as '1 MB' or '512 KB'. |
| `validate_upload` | function | V24: the uploaded file must have an allowed type and size. |
| `validate_gap_input` | function | V25: the tester must paste or upload something. |
| `validate_gap_requirements` | function | V26: there must be requirements to compare with. |
| `validate_test_count` | function | V27 and V29: at least one and at most 1000 tests. |
| `UrlResult` | class | Result of checking a website address. |
| `normalize_url` | function | V31-V33: trim the address, add https:// when missing and validate it. |
| `status_phrase` | function | Return the standard phrase of an HTTP status code ('Not Found'). |
| `msg_page_unreachable` | function | V34 message. |
| `msg_page_error` | function | V35 message. |
| `msg_not_html` | function | V36 message. |
| `msg_r1` | function | R1 row warning. |
| `msg_r2` | function | R2 row warning. |
| `msg_r3` | function | R3 row warning. |
| `msg_r4` | function | R4 row warning. |

## Code

```python
"""Input validation and the exact error messages (Section 13).

Each validator returns a list of error messages; an empty list means valid.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from http import HTTPStatus
from typing import Iterable, Sequence
from urllib.parse import urlsplit

from core.models import DataType, FieldSpec, Rule

MAX_FIELD_NAME_LENGTH = 40
MIN_DECIMAL_PLACES = 1
MAX_DECIMAL_PLACES = 4
MAX_STRING_LENGTH = 1000
MIN_ENUM_VALUES = 2
MAX_ENUM_VALUES = 20
MIN_CONDITIONS = 2
MAX_CONDITIONS = 4
MIN_ACTIONS = 1
MAX_ACTIONS = 6
MAX_UPLOAD_BYTES = 1024 * 1024
MAX_TESTS = 1000
UPLOAD_EXTENSIONS = (".csv", ".xlsx")
ALLOWED_SCHEMES = ("http", "https")

MSG_V1 = "Requirement title is required."
MSG_V2 = "Field name is required."
MSG_V3 = "Field name must be 40 characters or fewer."
MSG_V4 = "Field name '{name}' already exists."
MSG_V5 = "Please enter a minimum value, a maximum value, or both."
MSG_V6 = "Minimum value must be less than maximum value."
MSG_V6_SAME = ("Minimum and maximum value cannot be the same ({value}). "
               "A range needs two different numbers, for example 18 to 60.")
MSG_V6_NEGATIVE = "'{name}' cannot be negative. Minimum value must be 0 or more."

# Fields with these words in the name count real things, so they can never go below zero.
NEVER_NEGATIVE_WORDS = ("age", "quantity", "qty", "count", "price", "amount", "salary", "fee",
                        "weight", "height", "length", "marks", "score", "percentage", "percent",
                        "year", "years", "month", "months", "experience", "stock", "items",
                        "size", "cgpa", "gpa", "semester", "students", "seats")
MSG_V7 = "Integer limits must be whole numbers."
MSG_V8 = "Decimal places must be between 1 and 4."
MSG_V9 = "Minimum length cannot be negative."
MSG_V10 = "Minimum length must be less than or equal to maximum length."
MSG_V11 = "Maximum length cannot exceed 1000."
MSG_V12 = "Please enter minimum and/or maximum length."
MSG_V13 = "Please enter at least 2 allowed values."
MSG_V14 = "Allowed values must be unique."
MSG_V15 = "You can enter at most 20 allowed values."
MSG_V16 = "A decision table needs at least 2 conditions."
MSG_V17 = "A decision table can have at most 4 conditions."
MSG_V18 = "Condition names must be filled in and unique."
MSG_V19 = "Please add at least one action."
MSG_V20 = "Please choose an action for rules: {ids}."
MSG_V21 = "Please type at least one requirement."
MSG_V22 = "Add at least one requirement before generating test cases."
MSG_V23 = ("There is nothing to export yet. Generate test cases, run a gap check "
           "or check a website first.")
MSG_V24 = "Please upload a valid {ext} file (max {size})."
MSG_V25 = "Please paste or upload your test cases first."
MSG_V26 = "Add requirements first so there is something to compare your test cases with."
MSG_V27 = "No test cases were found in your input."
MSG_V28 = ("Could not read your table. Use the columns Field, Value and Expected, "
           "or one column per field.")
MSG_V29 = "You can check at most 1000 test cases at a time."
MSG_V30 = "Please add a Field column so each value can be matched to a rule."
MSG_V31 = "Please enter a website address."
MSG_V32 = "Only http:// and https:// addresses can be checked."
MSG_V33 = "This does not look like a valid web address."
MSG_V34 = "Could not open the page: {reason}."
MSG_V35 = "The page returned an error: {code} {phrase}."
MSG_V36 = "This address is not an HTML page (content type: {type})."

MSG_M1 = "Choose the field this test case is about."
MSG_M2 = "{label} is required."
MSG_M3 = ("{label} does not read like real words: '{text}'. "
          "Write a short clear sentence, for example '{example}'.")
MSG_M4 = "Write at least one step, one per line."
MSG_M5 = "Expected must be one of: {choices}."
MSG_M6 = "Test data line '{line}' must look like Name=value, for example '{example}'."
MSG_M7 = "Test data name '{name}' is not part of this requirement. Use: {names}."
MSG_M8 = "Add the test data: at least one line like '{example}'."
MSG_M9 = "Number of test cases must be a whole number, 1 or more."
MSG_M10 = ("These requirements give at most {count} test cases, because every test case checks "
           "a different value or rule. Enter {count} or less, or leave the box empty to get all.")
MIN_SENTENCE_WORDS = 2
MAX_CONSONANT_RUN = 4

MSG_R1 = "Row {n}: field '{name}' does not match any rule."
MSG_R2 = "Test {id}: not all conditions of '{table}' are set (missing: {names})."
MSG_R3 = "Row {n}: '{value}' is not a yes/no value for '{condition}'."
MSG_R4 = "Row {n}: expected result '{text}' was not understood, so it was not checked."

MSG_INVALID_PROJECT = "This file is not a valid QA Forge project."
MSG_V1_PROJECT = ("Opened a version 1.0 project. Execution runs and bugs are not used "
                  "in 2.0 and were skipped.")
INFO_HTTPS_ADDED = "Added https:// to the address."

_SCHEME_RE = re.compile(r"^([A-Za-z][A-Za-z0-9+.\-]*):(.*)$", re.S)
_HOST_RE = re.compile(r"^[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*$")


def _is_whole(value: float | None) -> bool:
    """Return True when the value is missing or a whole number."""
    return value is None or float(value) == int(value)


def validate_title(title: str) -> list[str]:
    """V1: the requirement title must not be empty."""
    return [] if (title or "").strip() else [MSG_V1]


def validate_field_name(name: str, existing_names: Iterable[str] = ()) -> list[str]:
    """V2-V4: the field name is required, at most 40 chars and unique."""
    errors: list[str] = []
    clean = (name or "").strip()
    if not clean:
        return [MSG_V2]
    if len(clean) > MAX_FIELD_NAME_LENGTH:
        errors.append(MSG_V3)
    if clean.lower() in {other.strip().lower() for other in existing_names}:
        errors.append(MSG_V4.format(name=clean))
    return errors


def _never_negative(name: str) -> bool:
    """Return True when the field name says the value cannot be below zero (e.g. Age)."""
    words = re.findall(r"[a-z]+", (name or "").lower())
    return any(word in NEVER_NEGATIVE_WORDS for word in words)


def _validate_number_field(spec: FieldSpec) -> list[str]:
    """V5-V8 for INTEGER and DECIMAL fields."""
    errors: list[str] = []
    if spec.min_value is None and spec.max_value is None:
        errors.append(MSG_V5)
    elif spec.min_value is not None and spec.max_value is not None:
        if spec.min_value > spec.max_value:
            errors.append(MSG_V6)
        elif spec.min_value == spec.max_value:
            errors.append(MSG_V6_SAME.format(value=f"{spec.min_value:g}"))
    if _never_negative(spec.name) and any(
            limit is not None and limit < 0 for limit in (spec.min_value, spec.max_value)):
        errors.append(MSG_V6_NEGATIVE.format(name=spec.name.strip()))
    if spec.data_type == DataType.INTEGER:
        if not (_is_whole(spec.min_value) and _is_whole(spec.max_value)):
            errors.append(MSG_V7)
    elif not MIN_DECIMAL_PLACES <= int(spec.decimal_places) <= MAX_DECIMAL_PLACES:
        errors.append(MSG_V8)
    return errors


def _validate_length_limits(spec: FieldSpec, limits_required: bool) -> list[str]:
    """V9-V12 for STRING (limits required) and EMAIL (limits optional)."""
    errors: list[str] = []
    low, high = spec.min_length, spec.max_length
    if low is None and high is None:
        return [MSG_V12] if limits_required else []
    if low is not None and low < 0:
        errors.append(MSG_V9)
    if low is not None and high is not None and low > high:
        errors.append(MSG_V10)
    if high is not None and high > MAX_STRING_LENGTH:
        errors.append(MSG_V11)
    return errors


def validate_allowed_values(values: Sequence[str]) -> list[str]:
    """V13-V15 for ENUM fields."""
    errors: list[str] = []
    clean = [str(value).strip() for value in values if str(value).strip()]
    if len(clean) < MIN_ENUM_VALUES:
        errors.append(MSG_V13)
    if len(set(clean)) != len(clean):
        errors.append(MSG_V14)
    if len(clean) > MAX_ENUM_VALUES:
        errors.append(MSG_V15)
    return errors


def validate_field(spec: FieldSpec, existing_names: Iterable[str] = ()) -> list[str]:
    """Validate one field (V2-V15) and return every error, not just the first."""
    errors = validate_field_name(spec.name, existing_names)
    if spec.data_type in (DataType.INTEGER, DataType.DECIMAL):
        errors += _validate_number_field(spec)
    elif spec.data_type == DataType.STRING:
        errors += _validate_length_limits(spec, limits_required=True)
    elif spec.data_type == DataType.EMAIL:
        errors += _validate_length_limits(spec, limits_required=False)
    elif spec.data_type == DataType.ENUM:
        errors += validate_allowed_values(spec.allowed_values)
    return errors


def validate_requirement(title: str, spec: FieldSpec,
                         existing_names: Iterable[str] = ()) -> list[str]:
    """Validate the Form Builder input: title (V1) plus the field (V2-V15)."""
    return validate_title(title) + validate_field(spec, existing_names)


def validate_decision_table(conditions: Sequence[str], actions: Sequence[str],
                            rules: Sequence[Rule] | None = None) -> list[str]:
    """V16-V20: check the conditions, actions and (optionally) the rules."""
    errors: list[str] = []
    clean_conditions = [str(c or "").strip() for c in conditions]
    if len(clean_conditions) < MIN_CONDITIONS:
        errors.append(MSG_V16)
    if len(clean_conditions) > MAX_CONDITIONS:
        errors.append(MSG_V17)
    lowered = [c.lower() for c in clean_conditions]
    if any(not c for c in clean_conditions) or len(set(lowered)) != len(lowered):
        errors.append(MSG_V18)
    clean_actions = [str(a or "").strip() for a in actions if str(a or "").strip()]
    if len(clean_actions) < MIN_ACTIONS:
        errors.append(MSG_V19)
    if rules is not None:
        missing = [rule.id for rule in rules if not (rule.action or "").strip()]
        if missing:
            errors.append(MSG_V20.format(ids=", ".join(missing)))
    return errors


def validate_english_text(text: str) -> list[str]:
    """V21: the plain-English box must not be empty."""
    return [] if (text or "").strip() else [MSG_V21]


def looks_like_words(text: str) -> bool:
    """True when the text reads like words, False for random letters such as 'gdfgdf'.

    A real word has a vowel and no long run of consonants. The text needs at least two
    words, and most of its words must be real. (Short codes such as 'QA' are fine.)
    This catches random typing; it cannot judge whether a sentence makes sense.
    """
    words = re.findall(r"[A-Za-z]+", text)
    if len(words) < MIN_SENTENCE_WORDS or len({word.lower() for word in words}) == 1:
        return False
    long_words = [word.lower() for word in words if len(word) > 2]
    real = [word for word in long_words
            if re.search(r"[aeiouy]", word)
            and not re.search(r"[^aeiouy]{%d,}" % (MAX_CONSONANT_RUN + 1), word)
            and not re.search(r"(.)\1\1", word)]
    return bool(real) and len(real) * 2 > len(long_words)


@dataclass
class ManualCase:
    """What the tester typed into the manual test case form."""

    field_name: str = ""
    scenario: str = ""
    precondition: str = ""
    steps: list[str] = field(default_factory=list)
    test_data: list[str] = field(default_factory=list)
    expected: str = ""
    reason: str = ""


def _manual_sentences(case: ManualCase) -> list[str]:
    """Check the free-text boxes: required ones are filled in and all read like words."""
    errors = []
    checks = (("Scenario", case.scenario, True, "Check that age 25 is accepted"),
              ("Precondition", case.precondition, False, "The registration form is open"),
              ("Reason", case.reason, False, "25 is inside the allowed range"))
    for label, text, required, example in checks:
        if not text:
            errors += [MSG_M2.format(label=label)] if required else []
        elif not looks_like_words(text):
            errors.append(MSG_M3.format(label=label, text=text, example=example))
    if not case.steps:
        errors.append(MSG_M4)
    for number, step in enumerate(case.steps, start=1):
        if not looks_like_words(step):
            errors.append(MSG_M3.format(label=f"Step {number}", text=step,
                                        example="Type 25 in the Age box"))
    return errors


def validate_manual_test_case(case: ManualCase, field_names: Sequence[str],
                              data_names: Sequence[str],
                              expected_choices: Sequence[str]) -> list[str]:
    """A manual test case must name a real field, use real words and real test data.

    field_names: the fields of the chosen requirement; data_names: the names allowed on
    the left of '=' in the test data; expected_choices: the allowed expected results.
    """
    errors = []
    if case.field_name.lower() not in [name.lower() for name in field_names]:
        errors.append(MSG_M1)
    errors += _manual_sentences(case)
    if case.expected.lower() not in [choice.lower() for choice in expected_choices]:
        errors.append(MSG_M5.format(choices=", ".join(expected_choices)))
    example = f"{data_names[0]}=25" if data_names else "Age=25"
    if not case.test_data:
        errors.append(MSG_M8.format(example=example))
    allowed = [name.lower() for name in data_names]
    for line in case.test_data:
        name, found, _ = line.partition("=")
        if not found or not name.strip():
            errors.append(MSG_M6.format(line=line, example=example))
        elif name.strip().lower() not in allowed:
            errors.append(MSG_M7.format(name=name.strip(), names=", ".join(data_names)))
    return errors


def validate_case_limit(text: str, possible: int) -> list[str]:
    """The number of wanted test cases: empty (all), or a whole number from 1 to `possible`."""
    if not text.strip():
        return []
    if not text.strip().isdigit() or int(text) < 1:
        return [MSG_M9]
    return [MSG_M10.format(count=possible)] if int(text) > possible else []


def validate_can_generate(requirement_count: int) -> list[str]:
    """V22: there must be at least one requirement before generating."""
    return [] if requirement_count > 0 else [MSG_V22]


def validate_export(has_content: bool) -> list[str]:
    """V23: there must be something to export."""
    return [] if has_content else [MSG_V23]


def format_size(size_bytes: int) -> str:
    """Return a size such as '1 MB' or '512 KB'."""
    if size_bytes % (1024 * 1024) == 0:
        return f"{size_bytes // (1024 * 1024)} MB"
    return f"{size_bytes // 1024} KB"


def validate_upload(file_name: str, size_bytes: int,
                    extensions: Sequence[str] = UPLOAD_EXTENSIONS,
                    max_bytes: int = MAX_UPLOAD_BYTES) -> list[str]:
    """V24: the uploaded file must have an allowed type and size."""
    lowered = (file_name or "").lower()
    if any(lowered.endswith(ext) for ext in extensions) and 0 < size_bytes <= max_bytes:
        return []
    return [MSG_V24.format(ext=" or ".join(extensions), size=format_size(max_bytes))]


def validate_gap_input(text: str | None, file_bytes: bytes | None) -> list[str]:
    """V25: the tester must paste or upload something."""
    return [] if (text or "").strip() or file_bytes else [MSG_V25]


def validate_gap_requirements(requirement_count: int) -> list[str]:
    """V26: there must be requirements to compare with."""
    return [] if requirement_count > 0 else [MSG_V26]


def validate_test_count(count: int) -> list[str]:
    """V27 and V29: at least one and at most 1000 tests."""
    if count == 0:
        return [MSG_V27]
    if count > MAX_TESTS:
        return [MSG_V29]
    return []


@dataclass
class UrlResult:
    """Result of checking a website address."""

    url: str = ""
    errors: list[str] = field(default_factory=list)
    info: str = ""


def normalize_url(text: str) -> UrlResult:
    """V31-V33: trim the address, add https:// when missing and validate it."""
    address = (text or "").strip()
    if not address:
        return UrlResult(errors=[MSG_V31])
    info = ""
    match = _SCHEME_RE.match(address)
    has_scheme = "://" in address or (
        match is not None and not match.group(2).split("/")[0].isdigit())
    if not has_scheme:
        address = "https://" + address
        info = INFO_HTTPS_ADDED
    try:
        parts = urlsplit(address)
        host = parts.hostname or ""
    except ValueError:
        return UrlResult(errors=[MSG_V33])
    if parts.scheme.lower() not in ALLOWED_SCHEMES:
        return UrlResult(errors=[MSG_V32])
    is_ipv6 = ":" in host
    looks_valid = bool(host) and (
        is_ipv6 or host.lower() == "localhost" or ("." in host and _HOST_RE.match(host)))
    if not looks_valid:
        return UrlResult(errors=[MSG_V33])
    return UrlResult(url=address, info=info)


def status_phrase(code: int) -> str:
    """Return the standard phrase of an HTTP status code ('Not Found')."""
    try:
        return HTTPStatus(code).phrase
    except ValueError:
        return "Unknown Status"


def msg_page_unreachable(reason: str) -> str:
    """V34 message."""
    return MSG_V34.format(reason=reason.rstrip("."))


def msg_page_error(code: int) -> str:
    """V35 message."""
    return MSG_V35.format(code=code, phrase=status_phrase(code))


def msg_not_html(content_type: str) -> str:
    """V36 message."""
    return MSG_V36.format(type=content_type or "unknown")


def msg_r1(row: int, name: str) -> str:
    """R1 row warning."""
    return MSG_R1.format(n=row, name=name)


def msg_r2(test_id: str, table: str, names: Sequence[str]) -> str:
    """R2 row warning."""
    return MSG_R2.format(id=test_id, table=table, names=", ".join(names))


def msg_r3(row: int, value: str, condition: str) -> str:
    """R3 row warning."""
    return MSG_R3.format(n=row, value=value, condition=condition)


def msg_r4(row: int, text: str) -> str:
    """R4 row warning."""
    return MSG_R4.format(n=row, text=text)
```
