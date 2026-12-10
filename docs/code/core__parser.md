# `core/parser.py` (230 lines)

Plain-English and short-form requirement parser (Section 5.2).

| Name | Kind | What it does |
|---|---|---|
| `ParseResult` | class | Result of parsing a block of requirement text. |
| `clean_field_name` | function | Strip a leading 'the' and convert the name to Title Case. |
| `split_sentences` | function | Split the text into requirement sentences (one per line or sentence). |
| `_places` | function | Return the number of decimal places needed for the given numbers. |
| `_number_spec` | function | Build an INTEGER or DECIMAL field (DECIMAL when a number contains '.'). |
| `_string_spec` | function | Build a STRING field with length limits (None if a length is not whole). |
| `_enum_spec` | function | Build an ENUM field from 'X, Y and Z' or 'X / Y / Z'. |
| `_parse_rule` | function | Turn the rule part of a sentence or short form into a FieldSpec. |
| `_strip_be` | function | Remove a leading 'be' / 'have' / 'contain' and filler words from the rule. |
| `_parse_sentence` | function | Parse one sentence. |
| `parse_requirements` | function | Parse one or more requirements written in plain English or short form. |

## Code

```python
"""Plain-English and short-form requirement parser (Section 5.2).

The parser is rule-based (regular expressions only).
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from decimal import Decimal

from core.models import DataType, FieldSpec
from core.validators import MAX_DECIMAL_PLACES, MIN_DECIMAL_PLACES

NUM = r"-?\d+(?:\.\d+)?"
CHARS = r"(?:characters|character|chars)"
MSG_NOT_UNDERSTOOD = ('Could not understand: "{sentence}". Try a format like '
                      '"Age: 18 to 60" or "Age must be between 18 and 60".')
EXAMPLE_TEXT = (
    "Age: 18 to 60\n"
    "Password must be 8 to 16 characters.\n"
    "Email must be a valid email address.\n"
    "CGPA must be between 0.00 and 4.00.\n"
    "Program must be one of BSCS, BSSE, BSIT."
)

_VERB_RE = re.compile(
    r"^(?P<name>.+?)\s+(?P<verb>must|should|shall|has to|needs to|is|cannot|can not)\b\s*"
    r"(?P<rest>.*)$", re.I)
_SHORT_RE = re.compile(r"^(?P<name>[^:]+):\s*(?P<rule>.+)$", re.S)
_OPTIONAL_END_RE = re.compile(r"[\s,(]*\boptional\)?$", re.I)
_SENTENCE_SPLIT_RE = re.compile(r"(?<=\.)\s+")

_RANGE_CHARS_RE = re.compile(
    rf"^(?:between\s+|from\s+)?({NUM})\s*(?:to|and|-|–)\s*({NUM})\s*{CHARS}(?:\s+long)?$", re.I)
_RANGE_RE = re.compile(rf"^(?:between\s+|from\s+)?({NUM})\s*(?:to|and|-|–)\s*({NUM})$", re.I)
_AT_LEAST_CHARS_RE = re.compile(
    rf"^(?:at least|minimum|min)\s+({NUM})\s*{CHARS}(?:\s+long)?$", re.I)
_AT_MOST_CHARS_RE = re.compile(
    rf"^(?:at most|maximum|max|no more than)\s+({NUM})\s*{CHARS}(?:\s+long)?$", re.I)
_AT_LEAST_RE = re.compile(rf"^(?:at least|minimum|min)\s+({NUM})$", re.I)
_AT_MOST_RE = re.compile(rf"^(?:at most|maximum|max|no more than|exceed)\s+({NUM})$", re.I)
_GREATER_RE = re.compile(rf"^(?:greater|more|higher|bigger|larger) than\s+({NUM})$", re.I)
_LESS_RE = re.compile(rf"^(?:less|lower|smaller|fewer) than\s+({NUM})$", re.I)
_EMAIL_RE = re.compile(r"^(?:an?\s+)?(?:valid\s+)?e-?mail(?:\s+address)?$", re.I)
_ONE_OF_RE = re.compile(r"^one of\s+(.+)$", re.I)
_REQUIRED_RE = re.compile(r"^(?:required|mandatory)$", re.I)
_OPTIONAL_RE = re.compile(r"^optional$", re.I)
_LIST_SPLIT_RE = re.compile(r"\s*,\s*(?:and\s+|or\s+)?|\s+and\s+|\s+or\s+", re.I)


@dataclass
class ParseResult:
    """Result of parsing a block of requirement text.

    ``sentences`` is parallel to ``fields``: the original line of each field.
    """

    fields: list[FieldSpec] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    sentences: list[str] = field(default_factory=list)


def clean_field_name(raw: str) -> str:
    """Strip a leading 'the' and convert the name to Title Case."""
    words = raw.strip().split()
    if len(words) > 1 and words[0].lower() == "the":
        words = words[1:]
    return " ".join(word[0].upper() + word[1:] for word in words)


def split_sentences(text: str) -> list[str]:
    """Split the text into requirement sentences (one per line or sentence)."""
    sentences: list[str] = []
    for line in (text or "").splitlines():
        for part in _SENTENCE_SPLIT_RE.split(line.strip()):
            if part.strip().strip("."):
                sentences.append(part.strip())
    return sentences


def _places(*numbers: str) -> int:
    """Return the number of decimal places needed for the given numbers."""
    longest = max((len(n.split(".")[1]) if "." in n else 0) for n in numbers)
    return max(MIN_DECIMAL_PLACES, min(MAX_DECIMAL_PLACES, longest))


def _number_spec(name: str, low: str | None, high: str | None,
                 exclusive: bool = False) -> FieldSpec:
    """Build an INTEGER or DECIMAL field (DECIMAL when a number contains '.')."""
    given = [n for n in (low, high) if n is not None]
    is_decimal = any("." in n for n in given)
    places = _places(*given) if is_decimal else 2
    step = Decimal(1).scaleb(-places) if is_decimal else Decimal(1)
    low_value = None if low is None else Decimal(low)
    high_value = None if high is None else Decimal(high)
    if exclusive:
        low_value = None if low_value is None else low_value + step
        high_value = None if high_value is None else high_value - step
    return FieldSpec(
        name=name,
        data_type=DataType.DECIMAL if is_decimal else DataType.INTEGER,
        min_value=None if low_value is None else float(low_value),
        max_value=None if high_value is None else float(high_value),
        decimal_places=places,
    )


def _string_spec(name: str, low: str | None, high: str | None) -> FieldSpec | None:
    """Build a STRING field with length limits (None if a length is not whole)."""
    if any(n is not None and ("." in n or n.startswith("-")) for n in (low, high)):
        return None
    return FieldSpec(name=name, data_type=DataType.STRING,
                     min_length=None if low is None else int(low),
                     max_length=None if high is None else int(high))


def _enum_spec(name: str, options_text: str) -> FieldSpec | None:
    """Build an ENUM field from 'X, Y and Z' or 'X | Y | Z'."""
    if "|" in options_text:
        options = [part.strip() for part in options_text.split("|")]
    else:
        options = [part.strip() for part in _LIST_SPLIT_RE.split(options_text)]
    options = [option.strip("\"'") for option in options if option.strip("\"' ")]
    if len(options) < 2:
        return None
    return FieldSpec(name=name, data_type=DataType.ENUM, allowed_values=options)


def _parse_rule(name: str, rule: str,  # pylint: disable=too-many-return-statements
                negated: bool = False) -> FieldSpec | None:
    """Turn the rule part of a sentence or short form into a FieldSpec."""
    rule = rule.strip()
    match = _RANGE_CHARS_RE.match(rule)
    if match:
        return _string_spec(name, match.group(1), match.group(2))
    match = _RANGE_RE.match(rule)
    if match:
        return _number_spec(name, match.group(1), match.group(2))
    match = _AT_LEAST_CHARS_RE.match(rule)
    if match:
        return _string_spec(name, match.group(1), None)
    match = _AT_MOST_CHARS_RE.match(rule)
    if match:
        return _string_spec(name, None, match.group(1))
    match = _AT_LEAST_RE.match(rule)
    if match:
        return _number_spec(name, match.group(1), None)
    match = _AT_MOST_RE.match(rule)
    if match:
        return _number_spec(name, None, match.group(1))
    match = _GREATER_RE.match(rule)
    if match:  # "cannot be more than 50" means at most 50
        if negated:
            return _number_spec(name, None, match.group(1))
        return _number_spec(name, match.group(1), None, exclusive=True)
    match = _LESS_RE.match(rule)
    if match:  # "cannot be less than 1" means at least 1
        if negated:
            return _number_spec(name, match.group(1), None)
        return _number_spec(name, None, match.group(1), exclusive=True)
    if _EMAIL_RE.match(rule):
        return FieldSpec(name=name, data_type=DataType.EMAIL)
    match = _ONE_OF_RE.match(rule)
    if match:
        return _enum_spec(name, match.group(1))
    if "|" in rule:
        return _enum_spec(name, rule)
    return None


def _strip_be(rest: str) -> str:
    """Remove a leading 'be' / 'have' / 'contain' and filler words from the rule."""
    return re.sub(r"^(?:be|have|contain|a length of|a value of)\s+", "", rest.strip(), flags=re.I)


def _parse_sentence(sentence: str) -> tuple[str, FieldSpec | None, bool | None]:
    """Parse one sentence.

    Returns (field name, field or None, required flag or None). A sentence
    such as 'Phone is required' gives no field but a required flag.
    """
    text = re.sub(r"\s+", " ", sentence.strip()).rstrip(".").strip()
    short = _SHORT_RE.match(text)
    if short:
        name = clean_field_name(short.group("name"))
        rule = short.group("rule").strip()
        optional = bool(_OPTIONAL_END_RE.search(rule)) and not _OPTIONAL_RE.match(rule)
        if optional:
            rule = _OPTIONAL_END_RE.sub("", rule).strip()
        if _REQUIRED_RE.match(rule):
            return name, None, True
        if _OPTIONAL_RE.match(rule):
            return name, None, False
        spec = _parse_rule(name, rule)
        if spec is not None and optional:
            spec.required = False
        return name, spec, None
    match = _VERB_RE.match(text)
    if not match:
        return "", None, None
    name = clean_field_name(match.group("name"))
    negated = match.group("verb").lower() in ("cannot", "can not")
    rest = _strip_be(match.group("rest"))
    if _REQUIRED_RE.match(rest):
        return name, None, True
    if _OPTIONAL_RE.match(rest):
        return name, None, False
    return name, _parse_rule(name, rest, negated), None


def parse_requirements(text: str) -> ParseResult:
    """Parse one or more requirements written in plain English or short form.

    Every line that cannot be understood becomes an error message.
    """
    result = ParseResult()
    by_name: dict[str, FieldSpec] = {}
    for sentence in split_sentences(text):
        name, spec, required = _parse_sentence(sentence)
        shown = sentence.strip()
        if spec is not None:
            result.fields.append(spec)
            result.sentences.append(shown)
            by_name[name.lower()] = spec
        elif required is not None and name.lower() in by_name:
            by_name[name.lower()].required = required
        else:
            result.errors.append(MSG_NOT_UNDERSTOOD.format(sentence=shown.rstrip(".")))
    return result
```
