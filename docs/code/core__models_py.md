# `core/models.py` (522 lines)

Data models for QA Forge (Section 4 of the specification).

| Name | Kind | What it does |
|---|---|---|
| `DataType` | class | Data type of an input field. |
| `Technique` | class | Test design technique that produced a value. |
| `Expected` | class | Expected result of a field test. |
| `Priority` | class | Priority of a test case. |
| `TestType` | class | Positive or negative test. |
| `CoverageStatus` | class | Whether a generated item is covered by the tester's own tests. |
| `LinkCategory` | class | Result category of a checked link or image. |
| `AltStatus` | class | State of the alt text of an image. |
| `Verdict` | class | Overall verdict of a gap check or a website check. |
| `now_iso` | function | Return the current local time as an ISO string (seconds precision). |
| `short_id` | function | Return a short random id (8 hex characters). |
| `_dump` | function | Convert a model value into JSON-friendly data. |
| `_load` | function | Convert JSON data back into the type ``tp``. |
| `Model` | class | Mixin that gives every dataclass ``to_dict()`` and ``from_dict()``. |
| `FieldSpec` | class | One input field and its rule. |
| `Rule` | class | One decision-table rule. ``None`` in ``values`` means don't-care. |
| `DecisionTable` | class | A decision table with yes/no conditions. |
| `Requirement` | class | One requirement: a field rule or a decision table. |
| `BVAPoint` | class | One boundary value. |
| `EPClass` | class | One equivalence class. |
| `TestCase` | class | One generated or manual test case. |
| `TesterTest` | class | One test case written by the tester (input of the gap checker). |
| `GapItem` | class | One generated item (BVA point, EP class or rule) and its coverage. |
| `ExpectedMismatch` | class | A tester test whose expected result differs from the tool's. |
| `UnmatchedRow` | class | A tester test that could not be matched to any rule. |
| `FieldCoverage` | class | Coverage numbers of one field or decision table. |
| `GapResult` | class | Result of one gap check. |
| `LinkResult` | class | Result of one checked link. |
| `ImageResult` | class | Result of one image on the page. |
| `LoadTiming` | class | Load-time measurements of the page. |
| `PageIssue` | class | One page-quality finding (severity: problem, warning or tip). |
| `WebsiteCheck` | class | Result of one website check. |
| `default_settings` | function | Return the default project settings. |
| `default_counters` | function | Return the default id counters (next REQ and TC numbers). |
| `Project` | class | The whole project that lives in the session and in the JSON file. |

## Code

```python
"""Data models for QA Forge (Section 4 of the specification).

Every model is a dataclass that can be turned into plain JSON data with
``to_dict()`` and rebuilt with ``from_dict()``.
"""
from __future__ import annotations

import types
import uuid
from dataclasses import dataclass, field, fields, is_dataclass
from datetime import datetime
from enum import Enum
from typing import Any, Union, get_args, get_origin, get_type_hints

APP_NAME = "AutoTestGen"  # file-format id; kept so old project files still open
APP_VERSION = "2.0"
MAX_WEBSITE_CHECKS = 5
SHORT_ID_LENGTH = 8


class DataType(str, Enum):
    """Data type of an input field."""

    INTEGER = "INTEGER"
    DECIMAL = "DECIMAL"
    STRING = "STRING"
    EMAIL = "EMAIL"
    ENUM = "ENUM"


class Technique(str, Enum):
    """Test design technique that produced a value."""

    BVA = "BVA"
    EP = "EP"
    DECISION_TABLE = "DECISION_TABLE"
    MANUAL = "MANUAL"


class Expected(str, Enum):
    """Expected result of a field test."""

    VALID = "Valid"
    INVALID = "Invalid"


class Priority(str, Enum):
    """Priority of a test case."""

    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TestType(str, Enum):
    """Positive or negative test."""

    __test__ = False  # not a pytest test class

    POSITIVE = "Positive"
    NEGATIVE = "Negative"


class CoverageStatus(str, Enum):
    """Whether a generated item is covered by the tester's own tests."""

    COVERED = "Covered"
    MISSING = "Missing"


class LinkCategory(str, Enum):
    """Result category of a checked link or image."""

    OK = "OK"
    REDIRECT = "REDIRECT"
    BROKEN_4XX = "BROKEN_4XX"
    BROKEN_5XX = "BROKEN_5XX"
    BLOCKED = "BLOCKED"
    UNREACHABLE = "UNREACHABLE"
    SKIPPED = "SKIPPED"


class AltStatus(str, Enum):
    """State of the alt text of an image."""

    OK = "OK"
    EMPTY = "EMPTY"
    MISSING = "MISSING"


class Verdict(str, Enum):
    """Overall verdict of a gap check or a website check."""

    GOOD = "GOOD"
    WARNING = "WARNING"
    BAD = "BAD"
    NONE = "NONE"


def now_iso() -> str:
    """Return the current local time as an ISO string (seconds precision)."""
    return datetime.now().isoformat(timespec="seconds")


def short_id() -> str:
    """Return a short random id (8 hex characters)."""
    return uuid.uuid4().hex[:SHORT_ID_LENGTH]


def _dump(value: Any) -> Any:
    """Convert a model value into JSON-friendly data."""
    if isinstance(value, Enum):
        return value.value
    if is_dataclass(value) and not isinstance(value, type):
        return {f.name: _dump(getattr(value, f.name)) for f in fields(value)}
    if isinstance(value, (list, tuple)):
        return [_dump(item) for item in value]
    if isinstance(value, dict):
        return {str(key): _dump(item) for key, item in value.items()}
    return value


def _load(tp: Any, value: Any) -> Any:
    """Convert JSON data back into the type ``tp``."""
    if value is None or tp is Any:
        return value
    origin = get_origin(tp)
    if origin is Union or origin is types.UnionType:
        options = [arg for arg in get_args(tp) if arg is not types.NoneType]
        return _load(options[0], value) if options else value
    if origin is list:
        (inner,) = get_args(tp) or (Any,)
        return [_load(inner, item) for item in value]
    if origin is dict:
        args = get_args(tp)
        inner = args[1] if len(args) == 2 else Any
        return {str(key): _load(inner, item) for key, item in value.items()}
    if isinstance(tp, type) and issubclass(tp, Enum):
        return tp(value)
    if isinstance(tp, type) and is_dataclass(tp):
        return tp.from_dict(value)
    if tp is float and isinstance(value, (int, float)) and not isinstance(value, bool):
        return value
    return value


class Model:
    """Mixin that gives every dataclass ``to_dict()`` and ``from_dict()``."""

    def to_dict(self) -> dict[str, Any]:
        """Return the model as a plain dictionary (JSON friendly)."""
        return {f.name: _dump(getattr(self, f.name)) for f in fields(self)}  # type: ignore[arg-type]

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Any:
        """Build the model from a dictionary; missing keys get their defaults."""
        if not isinstance(data, dict):
            raise ValueError(f"{cls.__name__} data must be an object.")
        hints = get_type_hints(cls)
        kwargs = {
            f.name: _load(hints[f.name], data[f.name])
            for f in fields(cls)  # type: ignore[arg-type]
            if f.name in data
        }
        return cls(**kwargs)


@dataclass
class FieldSpec(Model):
    """One input field and its rule."""

    name: str = ""
    data_type: DataType = DataType.INTEGER
    min_value: float | None = None
    max_value: float | None = None
    decimal_places: int = 2
    min_length: int | None = None
    max_length: int | None = None
    allowed_values: list[str] = field(default_factory=list)
    required: bool = True
    description: str = ""
    id: str = field(default_factory=short_id)


@dataclass
class Rule(Model):
    """One decision-table rule. ``None`` in ``values`` means don't-care."""

    id: str = ""
    values: list[bool | None] = field(default_factory=list)
    action: str | None = None


@dataclass
class DecisionTable(Model):
    """A decision table with yes/no conditions."""

    name: str = ""
    conditions: list[str] = field(default_factory=list)
    actions: list[str] = field(default_factory=list)
    rules: list[Rule] = field(default_factory=list)
    simplified_rules: list[Rule] = field(default_factory=list)


@dataclass
class Requirement(Model):
    """One requirement: a field rule or a decision table."""

    id: str = ""
    title: str = ""
    text: str = ""
    source: str = "form"
    fields: list[FieldSpec] = field(default_factory=list)
    decision_table: DecisionTable | None = None
    created_at: str = field(default_factory=now_iso)


@dataclass
class BVAPoint(Model):
    """One boundary value."""

    field_id: str = ""
    label: str = ""
    description: str = ""
    value: Any = None
    expected: Expected = Expected.VALID
    reason: str = ""


@dataclass
class EPClass(Model):
    """One equivalence class."""

    id: str = ""
    field_id: str = ""
    name: str = ""
    kind: str = "valid"
    range_text: str = ""
    representative: Any = None
    expected: Expected = Expected.VALID
    reason: str = ""


@dataclass
class TestCase(Model):
    """One generated or manual test case."""

    __test__ = False  # not a pytest test class

    id: str = ""
    requirement_id: str = ""
    field_name: str = ""
    technique: str = Technique.BVA.value
    scenario: str = ""
    precondition: str = ""
    steps: list[str] = field(default_factory=list)
    test_data: dict[str, Any] = field(default_factory=dict)
    expected: str = Expected.VALID.value
    expected_text: str = ""
    reason: str = ""
    priority: Priority = Priority.MEDIUM
    test_type: TestType = TestType.POSITIVE
    source_label: str = ""


@dataclass
class TesterTest(Model):
    """One test case written by the tester (input of the gap checker)."""

    __test__ = False  # not a pytest test class

    test_id: str = ""
    row_numbers: list[int] = field(default_factory=list)
    values: dict[str, str] = field(default_factory=dict)
    expected_raw: str = ""
    requirement: str = ""
    value_rows: dict[str, int] = field(default_factory=dict)


@dataclass
class GapItem(Model):
    """One generated item (BVA point, EP class or rule) and its coverage."""

    requirement_id: str = ""
    field_name: str = ""
    technique: str = Technique.BVA.value
    item_label: str = ""
    value: str = ""
    expected: str = ""
    status: CoverageStatus = CoverageStatus.MISSING
    covered_by: list[str] = field(default_factory=list)
    tc_id: str = ""
    message: str = ""


@dataclass
class ExpectedMismatch(Model):
    """A tester test whose expected result differs from the tool's."""

    test_id: str = ""
    field_name: str = ""
    value: str = ""
    your_expected: str = ""
    tool_expected: str = ""
    reason: str = ""


@dataclass
class UnmatchedRow(Model):
    """A tester test that could not be matched to any rule."""

    test_id: str = ""
    row_numbers: list[int] = field(default_factory=list)
    message: str = ""


@dataclass
class FieldCoverage(Model):
    """Coverage numbers of one field or decision table."""

    requirement_id: str = ""
    field_name: str = ""
    bva_covered: int = 0
    bva_total: int = 0
    ep_covered: int = 0
    ep_total: int = 0
    rules_covered: int = 0
    rules_total: int = 0
    percent: float = 0.0
    note: str = ""


@dataclass
class GapResult(Model):
    """Result of one gap check."""

    checked_at: str = field(default_factory=now_iso)
    source_name: str = ""
    tests_total: int = 0
    tests_matched: int = 0
    items: list[GapItem] = field(default_factory=list)
    mismatches: list[ExpectedMismatch] = field(default_factory=list)
    unmatched: list[UnmatchedRow] = field(default_factory=list)
    per_field: list[FieldCoverage] = field(default_factory=list)
    coverage_pct: float = 0.0
    verdict: Verdict = Verdict.NONE
    warnings: list[str] = field(default_factory=list)
    banner: str = ""

    @property
    def items_covered(self) -> int:
        """Number of covered items."""
        return sum(1 for item in self.items if item.status == CoverageStatus.COVERED)

    @property
    def items_missing(self) -> int:
        """Number of missing items."""
        return len(self.items) - self.items_covered


@dataclass
class LinkResult(Model):
    """Result of one checked link."""

    url: str = ""
    text: str = ""
    line: int = 0
    is_external: bool = False
    status_code: int | None = None
    category: LinkCategory = LinkCategory.SKIPPED
    final_url: str = ""
    response_ms: int = 0
    error: str = ""
    occurrences: int = 1
    snippet: str = ""   # the HTML of the link, so the user can find it on the page


@dataclass
class ImageResult(Model):
    """Result of one image on the page."""

    src: str = ""
    alt: str | None = None
    alt_status: AltStatus = AltStatus.MISSING
    line: int = 0
    status_code: int | None = None
    category: LinkCategory = LinkCategory.SKIPPED
    error: str = ""
    snippet: str = ""   # the HTML of the image


@dataclass
class LoadTiming(Model):
    """Load-time measurements of the page."""

    runs_ms: list[int] = field(default_factory=list)
    average_ms: int = 0
    min_ms: int = 0
    max_ms: int = 0
    first_byte_ms: int = 0
    page_size_kb: float = 0.0
    rating: str = "Fast"


@dataclass
class PageIssue(Model):
    """One page-quality finding (severity: problem, warning or tip)."""

    severity: str = "warning"
    area: str = ""
    title: str = ""
    detail: str = ""
    fix: str = ""
    line: int = 0
    snippet: str = ""   # the HTML at that line


@dataclass
class WebsiteCheck(Model):
    """Result of one website check."""

    url: str = ""
    final_url: str = ""
    checked_at: str = field(default_factory=now_iso)
    status_code: int | None = None
    title: str = ""
    timing: LoadTiming = field(default_factory=LoadTiming)
    links: list[LinkResult] = field(default_factory=list)
    images: list[ImageResult] = field(default_factory=list)
    problems: list[str] = field(default_factory=list)
    summary: str = ""
    verdict: Verdict = Verdict.GOOD
    options: dict[str, Any] = field(default_factory=dict)
    warnings: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)
    is_test_page: bool = False   # the built-in practice page (its address is not shown)
    issues: list[PageIssue] = field(default_factory=list)


def default_settings() -> dict[str, Any]:
    """Return the default project settings."""
    return {
        "bva_mode": "robust",
        "include_ep": True,
        "remove_duplicates": True,
        "dt_use_simplified": False,
    }


def default_counters() -> dict[str, int]:
    """Return the default id counters (next REQ and TC numbers)."""
    return {"req": 1, "tc": 1}


@dataclass
class Project(Model):
    """The whole project that lives in the session and in the JSON file."""

    name: str = "Untitled Project"
    description: str = ""
    created_at: str = field(default_factory=now_iso)
    updated_at: str = field(default_factory=now_iso)
    requirements: list[Requirement] = field(default_factory=list)
    test_cases: list[TestCase] = field(default_factory=list)
    gap_result: GapResult | None = None
    website_checks: list[WebsiteCheck] = field(default_factory=list)
    settings: dict[str, Any] = field(default_factory=default_settings)
    counters: dict[str, int] = field(default_factory=default_counters)

    def touch(self) -> None:
        """Update the ``updated_at`` timestamp."""
        self.updated_at = now_iso()

    def next_requirement_id(self) -> str:
        """Return the next REQ id and advance the counter (ids are never reused)."""
        number = int(self.counters.get("req", 1))
        self.counters["req"] = number + 1
        return f"REQ-{number:03d}"

    def next_test_case_id(self) -> str:
        """Return the next TC id and advance the counter."""
        number = int(self.counters.get("tc", 1))
        self.counters["tc"] = number + 1
        return f"TC-{number:03d}"

    def add_requirement(self, requirement: Requirement) -> Requirement:
        """Give the requirement an id (if it has none) and add it to the project."""
        if not requirement.id:
            requirement.id = self.next_requirement_id()
        self.requirements.append(requirement)
        self.touch()
        return requirement

    def get_requirement(self, requirement_id: str) -> Requirement | None:
        """Return the requirement with this id, or None."""
        for requirement in self.requirements:
            if requirement.id == requirement_id:
                return requirement
        return None

    def delete_requirement(self, requirement_id: str) -> int:
        """Delete a requirement and its test cases and clear the gap result.

        Returns the number of test cases that were removed.
        """
        before = len(self.test_cases)
        self.requirements = [r for r in self.requirements if r.id != requirement_id]
        self.test_cases = [t for t in self.test_cases if t.requirement_id != requirement_id]
        self.gap_result = None
        self.touch()
        return before - len(self.test_cases)

    def add_website_check(self, check: WebsiteCheck) -> None:
        """Store a website check (newest first, at most five are kept)."""
        self.website_checks.insert(0, check)
        del self.website_checks[MAX_WEBSITE_CHECKS:]
        self.touch()

    def has_data(self) -> bool:
        """Return True when the project holds anything worth keeping."""
        return bool(self.requirements or self.test_cases or self.gap_result or self.website_checks)
```
