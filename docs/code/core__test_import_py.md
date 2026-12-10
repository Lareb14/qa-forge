# `core/test_import.py` (324 lines)

Reading the tester's own test cases (Section 8.2).

| Name | Kind | What it does |
|---|---|---|
| `ImportResult` | class | Result of reading the tester's test cases. |
| `normalize_name` | function | Normalise a column or field name: lower case without spaces, _ and -. |
| `column_role` | function | Return the role of a header cell (test id, field, value ...) or None. |
| `parse_yes_no` | function | Return True / False for a yes/no value, or None when it is neither. |
| `parse_expected` | function | Return VALID / INVALID for an expected-result word, or None. |
| `resolve_value` | function | Turn a value cell into the real value (handles the special tokens). |
| `decode_bytes` | function | Decode CSV bytes as UTF-8 (with or without BOM), falling back to cp1252. |
| `detect_delimiter` | function | Detect the delimiter (comma, tab or semicolon); fall back to a comma. |
| `_text_rows` | function | Split pasted text / CSV into (row number, cells); blank rows are dropped. |
| `_cell_text` | function | Convert an Excel cell value to text ('18' rather than '18.0'). |
| `_xlsx_rows` | function | Read the first sheet of an .xlsx file into (row number, cells). |
| `_parse_lines` | function | Format C: one test per line, 'Field = value; Field = value -> Expected'. |
| `_group_tests` | function | Join rows with the same test id into one test (row order kept). |
| `_cell` | function | Return the cell at ``index`` ('' when it is missing). |
| `_parse_table` | function | Formats A and B: a table whose first non-empty row is the header. |
| `read_tests` | function | Read the tester's test cases from pasted text or an uploaded file. |

## Code

```python
"""Reading the tester's own test cases (Section 8.2).

Accepts pasted text, .csv files and .xlsx files in three formats:
A = long table (Field / Value / Expected), B = wide table (one column per
field), C = lines such as ``Age = 17 -> Invalid``.
"""
from __future__ import annotations

import csv
import io
import re
from dataclasses import dataclass, field
from typing import Sequence

from core.bva import is_length_type, make_value_of_length
from core.models import Expected, FieldSpec, TesterTest
from core.validators import (MAX_TESTS, MAX_UPLOAD_BYTES, MSG_V25, MSG_V27, MSG_V28, MSG_V29,
                             MSG_V30, validate_upload)

__test__ = False  # this module is not a pytest test module

FORMAT_A = "table (Field / Value / Expected)"
FORMAT_B = "table (one column per field)"
FORMAT_C = "lines (Field = value -> Expected)"
DELIMITERS = ",\t;"
DEFAULT_DELIMITER = ","
ENCODINGS = ("utf-8-sig", "cp1252")
TEMPLATE_CSV = "Test ID,Field,Value,Expected\nT1,Age,17,Invalid\nT2,Age,18,Valid\n"

ROLE_TEST_ID = "test_id"
ROLE_REQUIREMENT = "requirement"
ROLE_FIELD = "field"
ROLE_VALUE = "value"
ROLE_EXPECTED = "expected"
SYNONYMS = {
    ROLE_TEST_ID: ("test id", "id", "tc id", "test case id", "tc", "test"),
    ROLE_REQUIREMENT: ("requirement", "req", "req id", "requirement id"),
    ROLE_FIELD: ("field", "field name", "parameter", "input field", "name"),
    ROLE_VALUE: ("value", "input", "test data", "data", "test value", "input value"),
    ROLE_EXPECTED: ("expected", "expected result", "expected output", "result", "outcome"),
}
VALID_WORDS = frozenset({"valid", "pass", "passed", "accept", "accepted", "success", "ok",
                         "true", "yes", "positive"})
INVALID_WORDS = frozenset({"invalid", "fail", "failed", "reject", "rejected", "error",
                           "false", "no", "negative"})
TRUE_WORDS = frozenset({"yes", "y", "true", "t", "1"})
FALSE_WORDS = frozenset({"no", "n", "false", "f", "0"})
TOKEN_EMPTY = "(empty)"
TOKEN_SPACES = "(spaces)"
_LENGTH_TOKEN_RE = re.compile(
    r"^(?:len\s*=\s*(\d+)|length\s*[:=]\s*(\d+)|(\d+)\s*(?:chars|characters))$", re.I)
_ARROW_RE = re.compile(r"\s*(?:->|=>|→)\s*")


@dataclass
class ImportResult:
    """Result of reading the tester's test cases."""

    tests: list[TesterTest] = field(default_factory=list)
    format_name: str = ""
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    row_count: int = 0

    @property
    def caption(self) -> str:
        """Return 'Detected: table (...) – 16 tests from 17 rows.'"""
        return (f"Detected: {self.format_name} – {len(self.tests)} tests "
                f"from {self.row_count} rows.")


def normalize_name(name: str) -> str:
    """Normalise a column or field name: lower case without spaces, _ and -."""
    return re.sub(r"[\s_\-]+", "", str(name or "")).lower()


_ROLE_BY_NAME = {normalize_name(word): role for role, words in SYNONYMS.items() for word in words}


def column_role(header: str) -> str | None:
    """Return the role of a header cell (test id, field, value ...) or None."""
    return _ROLE_BY_NAME.get(normalize_name(header))


def parse_yes_no(text: str) -> bool | None:
    """Return True / False for a yes/no value, or None when it is neither."""
    word = str(text or "").strip().lower()
    if word in TRUE_WORDS:
        return True
    if word in FALSE_WORDS:
        return False
    return None


def parse_expected(text: str) -> Expected | None:
    """Return VALID / INVALID for an expected-result word, or None."""
    word = str(text or "").strip().lower()
    if word in VALID_WORDS:
        return Expected.VALID
    if word in INVALID_WORDS:
        return Expected.INVALID
    return None


def resolve_value(raw: str, spec: FieldSpec | None = None) -> str:
    """Turn a value cell into the real value (handles the special tokens)."""
    text = "" if raw is None else str(raw)
    stripped = text.strip()
    if stripped.lower() == TOKEN_EMPTY:
        return ""
    if stripped.lower() == TOKEN_SPACES:
        return " "
    if spec is not None and is_length_type(spec):
        match = _LENGTH_TOKEN_RE.match(stripped)
        if match:
            length = int(next(group for group in match.groups() if group is not None))
            return make_value_of_length(spec, length)
        return text
    return text if stripped == "" else stripped


def decode_bytes(data: bytes) -> str:
    """Decode CSV bytes as UTF-8 (with or without BOM), falling back to cp1252."""
    for encoding in ENCODINGS:
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="replace")


def detect_delimiter(text: str) -> str:
    """Detect the delimiter (comma, tab or semicolon); fall back to a comma."""
    sample = "\n".join(text.splitlines()[:20])
    try:
        found = csv.Sniffer().sniff(sample, delimiters=DELIMITERS).delimiter
        if found in DELIMITERS:
            return found
    except csv.Error:
        pass
    first_line = next((line for line in text.splitlines() if line.strip()), "")
    counts = {delimiter: first_line.count(delimiter) for delimiter in DELIMITERS}
    best = max(counts, key=lambda delimiter: counts[delimiter])
    return best if counts[best] > 0 else DEFAULT_DELIMITER


def _text_rows(text: str) -> list[tuple[int, list[str]]]:
    """Split pasted text / CSV into (row number, cells); blank rows are dropped."""
    clean = text.lstrip("﻿")
    reader = csv.reader(io.StringIO(clean, newline=""), delimiter=detect_delimiter(clean))
    rows: list[tuple[int, list[str]]] = []
    for number, cells in enumerate(reader, start=1):
        if any(cell.strip() for cell in cells):
            rows.append((number, list(cells)))
    return rows


def _cell_text(value: object) -> str:
    """Convert an Excel cell value to text ('18' rather than '18.0')."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, float) and value == int(value):
        return str(int(value))
    return str(value)


def _xlsx_rows(data: bytes) -> list[tuple[int, list[str]]]:
    """Read the first sheet of an .xlsx file into (row number, cells)."""
    from openpyxl import load_workbook  # pylint: disable=import-outside-toplevel

    workbook = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    sheet = workbook.worksheets[0]
    rows: list[tuple[int, list[str]]] = []
    for number, cells in enumerate(sheet.iter_rows(values_only=True), start=1):
        texts = [_cell_text(cell) for cell in cells]
        if any(text.strip() for text in texts):
            rows.append((number, texts))
    workbook.close()
    return rows


def _parse_lines(rows: Sequence[tuple[int, str]]) -> list[TesterTest]:
    """Format C: one test per line, 'Field = value; Field = value -> Expected'."""
    tests: list[TesterTest] = []
    for number, line in rows:
        parts = _ARROW_RE.split(line.strip())
        expected = parts[-1].strip() if len(parts) > 1 else ""
        body = parts[0] if len(parts) > 1 else line
        test = TesterTest(test_id=f"Line {number}", row_numbers=[number], expected_raw=expected)
        for pair in body.split(";"):
            if "=" not in pair:
                continue
            name, value = pair.split("=", 1)
            if name.strip():
                value = value[1:] if value.startswith(" ") else value
                value = value[:-1] if value.endswith(" ") and value.strip() else value
                test.values[name.strip()] = value
                test.value_rows[name.strip()] = number
        if test.values:
            tests.append(test)
    return tests


def _group_tests(entries: list[tuple[str, int, dict[str, str], str, str]]) -> list[TesterTest]:
    """Join rows with the same test id into one test (row order kept)."""
    tests: dict[str, TesterTest] = {}
    for test_id, row, values, expected, requirement in entries:
        test = tests.setdefault(test_id, TesterTest(test_id=test_id))
        test.row_numbers.append(row)
        for name, value in values.items():
            test.values[name] = value
            test.value_rows[name] = row
        if not test.expected_raw and expected:
            test.expected_raw = expected
        if not test.requirement and requirement:
            test.requirement = requirement
    return list(tests.values())


def _cell(cells: list[str], index: int | None) -> str:
    """Return the cell at ``index`` ('' when it is missing)."""
    if index is None or index >= len(cells):
        return ""
    return cells[index]


def _parse_table(rows: list[tuple[int, list[str]]], known_names: Sequence[str] | None,
                 result: ImportResult) -> None:
    """Formats A and B: a table whose first non-empty row is the header."""
    header = [cell.strip() for cell in rows[0][1]]
    roles: dict[str, int] = {}
    for index, name in enumerate(header):
        role = column_role(name)
        if role is not None and role not in roles:
            roles[role] = index
    body = rows[1:]
    known = {normalize_name(name) for name in known_names or []}
    entries: list[tuple[str, int, dict[str, str], str, str]] = []
    if ROLE_VALUE in roles:
        result.format_name = FORMAT_A
        single = list(known_names or [])
        if ROLE_FIELD not in roles and len(single) != 1:
            result.errors.append(MSG_V30)
            return
        for row, cells in body:
            name = _cell(cells, roles.get(ROLE_FIELD)).strip() if ROLE_FIELD in roles else single[0]
            test_id = _cell(cells, roles.get(ROLE_TEST_ID)).strip() or f"Row {row}"
            entries.append((test_id, row, {name: _cell(cells, roles[ROLE_VALUE])} if name else {},
                            _cell(cells, roles.get(ROLE_EXPECTED)).strip(),
                            _cell(cells, roles.get(ROLE_REQUIREMENT)).strip()))
    else:
        role_columns = set(roles.values())
        value_columns = [index for index, name in enumerate(header)
                         if index not in role_columns and name
                         and (known_names is None or normalize_name(name) in known)]
        if not value_columns or (known_names is None and not roles):
            result.errors.append(MSG_V28)
            return
        result.format_name = FORMAT_B
        for row, cells in body:
            test_id = _cell(cells, roles.get(ROLE_TEST_ID)).strip() or f"Row {row}"
            values = {header[index]: _cell(cells, index) for index in value_columns}
            entries.append((test_id, row, values, _cell(cells, roles.get(ROLE_EXPECTED)).strip(),
                            _cell(cells, roles.get(ROLE_REQUIREMENT)).strip()))
    result.row_count = len(body)
    result.tests = _group_tests(entries)


def read_tests(text: str | None = None, file_bytes: bytes | None = None, file_name: str = "",
               known_names: Sequence[str] | None = None) -> ImportResult:
    """Read the tester's test cases from pasted text or an uploaded file.

    ``known_names`` are the field and condition names of the selected
    requirements; they are used to recognise the wide format (B) and to allow
    a table without a Field column when there is exactly one field.
    """
    result = ImportResult()
    try:
        if file_bytes is not None:
            errors = validate_upload(file_name, len(file_bytes), max_bytes=MAX_UPLOAD_BYTES)
            if errors:
                result.errors += errors
                return result
            if file_name.lower().endswith(".xlsx"):
                rows = _xlsx_rows(file_bytes)
            else:
                rows = _text_rows(decode_bytes(file_bytes))
        elif (text or "").strip():
            rows = _text_rows(text or "")
        else:
            result.errors.append(MSG_V25)
            return result
    except Exception:  # pylint: disable=broad-exception-caught
        result.errors.append(MSG_V28)
        return result
    if not rows:
        result.errors.append(MSG_V27)
        return result
    header_has_role = any(column_role(cell) for cell in rows[0][1])
    first_line = rows[0][1]
    if not header_has_role and any("=" in cell for cell in first_line):
        source = (text or "") if file_bytes is None else (
            "" if file_name.lower().endswith(".xlsx") else decode_bytes(file_bytes))
        if source:
            lines = [(number, line) for number, line in enumerate(source.splitlines(), start=1)
                     if line.strip()]
        else:
            lines = [(number, "; ".join(c for c in cells if c.strip())) for number, cells in rows]
        result.format_name = FORMAT_C
        result.tests = _parse_lines(lines)
        result.row_count = len(lines)
    else:
        _parse_table(rows, known_names, result)
    if result.errors:
        return result
    if not result.tests:
        result.errors.append(MSG_V27)
    elif len(result.tests) > MAX_TESTS:
        result.tests = []
        result.errors.append(MSG_V29)
    return result
```
