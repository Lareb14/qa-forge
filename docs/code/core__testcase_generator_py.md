# `core/testcase_generator.py` (400 lines)

Test case generation (Section 7).

| Name | Kind | What it does |
|---|---|---|
| `GenerationOptions` | class | Options of the test case generator. |
| `bva_priority` | function | Priority of a BVA test case (Section 7.4). |
| `ep_priority` | function | Priority of an EP test case (Section 7.4). |
| `higher_priority` | function | Return the higher of two priorities. |
| `value_key` | function | Return a key that is equal for equal input values of one field. |
| `_field_test_case` | function | Build a field test case without id, technique, reason and priority. |
| `_field_cases` | function | Return the BVA and EP test cases of one field (duplicates merged). |
| `_rule_case` | function | Build the test case of one decision-table rule. |
| `requirement_cases` | function | Return the test cases of one requirement (ids are not set yet). |
| `_id_number` | function | Return the number of a TC id ('TC-012' -> 12; 0 when it has none). |
| `all_cases` | function | Every test case the requirements give with these options (ids are not set yet). |
| `most_important` | function | Keep at most `limit` test cases: the most important ones of every requirement. |
| `generate_test_cases` | function | Generate all test cases of the project. |
| `apply_generation` | function | Generate test cases, store them in the project and clear the gap result. |
| `add_manual_test_case` | function | Add a manual test case with the next free id. |
| `count_summary` | function | Return the counts shown as summary chips on the Test Cases page. |
| `format_test_data` | function | Return test data as 'Age = 17; Name = (empty)'. |
| `field_rule_text` | function | Return the rule of a field in short words ('18 to 60', 'length 8 to 16'). |
| `field_type_chip` | function | Return the type chip of a field, e.g. 'INTEGER 18–60'. |
| `describe_field` | function | Return the live preview sentence of a field rule. |
| `field_summary` | function | Return the plain summary lines of a field (label, text). |
| `requirement_from_field` | function | Wrap one field into a requirement (the id is given when it is added). |
| `requirement_from_table` | function | Wrap a decision table into a requirement. |

## Code

```python
"""Test case generation (Section 7)."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from core import bva, decision_table as dt, ep
from core.models import (BVAPoint, DataType, DecisionTable, EPClass, Expected, FieldSpec,
                         Priority, Project, Requirement, Rule, Technique, TestCase, TestType,
                         default_settings)

TECHNIQUE_MERGED = "BVA, EP"
HIGH_PRIORITY_LABELS = (bva.LABEL_MIN_MINUS, bva.LABEL_MIN, bva.LABEL_MAX, bva.LABEL_MAX_PLUS)
PRIORITY_ORDER = {Priority.HIGH: 0, Priority.MEDIUM: 1, Priority.LOW: 2}

SCENARIO_FIELD = "Verify {field} with {label} value: {value}"
SCENARIO_RULE = "Verify rule {rule_id}: {conditions}"
PRECONDITION_FIELD = "Application is running and the {title} input form is open."
PRECONDITION_RULE = "Application is running and the {table} module is open."
EXPECTED_VALID = "System accepts {field} = {value} and proceeds successfully."
EXPECTED_INVALID = "System rejects {field} = {value} and shows a validation error."
EXPECTED_ACTION = "System performs action: {action}."


@dataclass
class GenerationOptions:
    """Options of the test case generator."""

    bva_mode: str = bva.MODE_ROBUST
    include_ep: bool = True
    remove_duplicates: bool = True
    dt_use_simplified: bool = False
    max_cases: int | None = None   # None = all of them

    @classmethod
    def from_settings(cls, settings: dict[str, Any] | None) -> "GenerationOptions":
        """Build the options from the project settings dictionary."""
        merged = {**default_settings(), **(settings or {})}
        return cls(bva_mode=str(merged["bva_mode"]), include_ep=bool(merged["include_ep"]),
                   remove_duplicates=bool(merged["remove_duplicates"]),
                   dt_use_simplified=bool(merged["dt_use_simplified"]),
                   max_cases=merged.get("max_cases") or None)

    def to_settings(self) -> dict[str, Any]:
        """Return the options as a project settings dictionary."""
        return {"bva_mode": self.bva_mode, "include_ep": self.include_ep,
                "remove_duplicates": self.remove_duplicates,
                "dt_use_simplified": self.dt_use_simplified,
                **({"max_cases": self.max_cases} if self.max_cases else {})}


def bva_priority(point: BVAPoint) -> Priority:
    """Priority of a BVA test case (Section 7.4)."""
    return Priority.HIGH if point.label in HIGH_PRIORITY_LABELS else Priority.MEDIUM


def ep_priority(ep_class: EPClass) -> Priority:
    """Priority of an EP test case (Section 7.4)."""
    return Priority.LOW if ep_class.kind == ep.KIND_VALID else Priority.MEDIUM


def higher_priority(first: Priority, second: Priority) -> Priority:
    """Return the higher of two priorities."""
    return first if PRIORITY_ORDER[first] <= PRIORITY_ORDER[second] else second


def value_key(spec: FieldSpec, value: Any) -> str:
    """Return a key that is equal for equal input values of one field."""
    if bva.is_number_type(spec) and isinstance(value, str):
        try:
            return f"n:{bva.to_decimal(value.strip()).normalize()}"
        except ArithmeticError:
            return f"s:{value}"
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return f"n:{bva.to_decimal(value).normalize()}"
    return f"s:{value}"


def _field_test_case(requirement: Requirement, spec: FieldSpec, value: Any, expected: Expected,
                     label: str) -> TestCase:
    """Build a field test case without id, technique, reason and priority."""
    shown = bva.display_value(value, spec)
    test_data = {other.name: ep.valid_representative(other) for other in requirement.fields}
    test_data[spec.name] = value
    template = EXPECTED_VALID if expected == Expected.VALID else EXPECTED_INVALID
    return TestCase(
        requirement_id=requirement.id,
        field_name=spec.name,
        scenario=SCENARIO_FIELD.format(field=spec.name, label=label, value=shown),
        precondition=PRECONDITION_FIELD.format(title=requirement.title),
        steps=[
            f"Open the {requirement.title} form.",
            f'Enter "{shown}" in the {spec.name} field.',
            "Fill all other fields with valid data.",
            "Click Submit.",
            "Observe the system response.",
        ],
        test_data=test_data,
        expected=expected.value,
        expected_text=template.format(field=spec.name, value=shown),
        test_type=TestType.POSITIVE if expected == Expected.VALID else TestType.NEGATIVE,
    )


def _field_cases(requirement: Requirement, spec: FieldSpec,
                 options: GenerationOptions) -> list[TestCase]:
    """Return the BVA and EP test cases of one field (duplicates merged)."""
    cases: list[TestCase] = []
    by_value: dict[str, TestCase] = {}
    for point in bva.generate_bva(spec, options.bva_mode):
        case = _field_test_case(requirement, spec, point.value, point.expected, point.label)
        case.technique = Technique.BVA.value
        case.reason = point.reason
        case.priority = bva_priority(point)
        case.source_label = bva.source_label(point)
        cases.append(case)
        by_value.setdefault(value_key(spec, point.value), case)
    if not options.include_ep:
        return cases
    for ep_class in ep.generate_ep(spec):
        key = value_key(spec, ep_class.representative)
        first = by_value.get(key)
        if first is not None and options.remove_duplicates:
            first.technique = TECHNIQUE_MERGED
            first.source_label = f"{first.source_label} / {ep_class.id}"
            first.reason = f"{first.reason} {ep_class.reason}"
            first.priority = higher_priority(first.priority, ep_priority(ep_class))
            continue
        case = _field_test_case(requirement, spec, ep_class.representative, ep_class.expected,
                                ep_class.name)
        case.technique = Technique.EP.value
        case.reason = ep_class.reason
        case.priority = ep_priority(ep_class)
        case.source_label = ep_class.id
        cases.append(case)
        by_value.setdefault(key, case)
    return cases


def _rule_case(requirement: Requirement, table: DecisionTable, rule: Rule) -> TestCase:
    """Build the test case of one decision-table rule."""
    first_action = table.actions[0] if table.actions else ""
    steps = [f"Open the {table.name} module."]
    steps += [f"Set {condition} to {dt.yes_no(value)}."
              for condition, value in zip(table.conditions, rule.values)]
    steps += ["Submit / trigger the action.", "Observe the system response."]
    return TestCase(
        requirement_id=requirement.id,
        field_name=table.name,
        technique=Technique.DECISION_TABLE.value,
        scenario=SCENARIO_RULE.format(rule_id=rule.id,
                                      conditions=dt.conditions_text(table, rule)),
        precondition=PRECONDITION_RULE.format(table=table.name),
        steps=steps,
        test_data={condition: dt.yes_no(value)
                   for condition, value in zip(table.conditions, rule.values)},
        expected=rule.action or "",
        expected_text=EXPECTED_ACTION.format(action=rule.action or ""),
        reason=dt.rule_reason(table, rule),
        priority=Priority.HIGH,
        test_type=TestType.POSITIVE if rule.action == first_action else TestType.NEGATIVE,
        source_label=rule.id,
    )


def requirement_cases(requirement: Requirement, options: GenerationOptions) -> list[TestCase]:
    """Return the test cases of one requirement (ids are not set yet)."""
    cases: list[TestCase] = []
    for spec in requirement.fields:
        cases += _field_cases(requirement, spec, options)
    table = requirement.decision_table
    if table is not None:
        use_simplified = options.dt_use_simplified and table.simplified_rules
        rules = table.simplified_rules if use_simplified else table.rules
        cases += [_rule_case(requirement, table, rule) for rule in rules]
    return cases


def _id_number(test_case_id: str) -> int:
    """Return the number of a TC id ('TC-012' -> 12; 0 when it has none)."""
    digits = "".join(ch for ch in test_case_id if ch.isdigit())
    return int(digits) if digits else 0


def all_cases(project: Project, options: GenerationOptions) -> list[TestCase]:
    """Every test case the requirements give with these options (ids are not set yet)."""
    return [case for requirement in project.requirements
            for case in requirement_cases(requirement, options)]


def most_important(cases: list[TestCase], limit: int | None) -> list[TestCase]:
    """Keep at most `limit` test cases: the most important ones of every requirement.

    The requirements take turns, each giving its next most important test case
    (High before Medium before Low), so no requirement is left out. The test cases
    that are kept stay in their normal order.
    """
    if limit is None or limit >= len(cases):
        return cases
    order = list(Priority)
    queues: dict[str, list[int]] = {}
    for index, case in enumerate(cases):
        queues.setdefault(case.requirement_id, []).append(index)
    for queue in queues.values():
        queue.sort(key=lambda index: order.index(cases[index].priority))
    kept: set[int] = set()
    while len(kept) < limit:
        for queue in queues.values():
            if queue and len(kept) < limit:
                kept.add(queue.pop(0))
    return [case for index, case in enumerate(cases) if index in kept]


def generate_test_cases(project: Project,
                        options: GenerationOptions | None = None) -> list[TestCase]:
    """Generate all test cases of the project.

    Manual test cases are kept with their ids. With ``max_cases`` only the most
    important test cases are made. Generated test cases are
    numbered in order (requirement order, then BVA, EP, decision table),
    continuing after the highest manual id. The project is not changed; use
    ``apply_generation`` to store the result.
    """
    opts = options or GenerationOptions.from_settings(project.settings)
    manual = [case for case in project.test_cases if case.technique == Technique.MANUAL.value]
    number = max((_id_number(case.id) for case in manual), default=0)
    generated = most_important(all_cases(project, opts), opts.max_cases)
    for case in generated:
        number += 1
        case.id = f"TC-{number:03d}"
    return manual + generated


def apply_generation(project: Project, options: GenerationOptions | None = None) -> int:
    """Generate test cases, store them in the project and clear the gap result.

    Returns the number of generated (non-manual) test cases.
    """
    opts = options or GenerationOptions.from_settings(project.settings)
    cases = generate_test_cases(project, opts)
    project.test_cases = cases
    project.settings.pop("max_cases", None)
    project.settings.update(opts.to_settings())
    project.counters["tc"] = max((_id_number(case.id) for case in cases), default=0) + 1
    project.gap_result = None
    project.touch()
    return sum(1 for case in cases if case.technique != Technique.MANUAL.value)


def add_manual_test_case(project: Project, case: TestCase) -> TestCase:
    """Add a manual test case with the next free id."""
    case.id = project.next_test_case_id()
    case.technique = Technique.MANUAL.value
    project.test_cases.append(case)
    project.touch()
    return case


def count_summary(cases: list[TestCase]) -> dict[str, int]:
    """Return the counts shown as summary chips on the Test Cases page."""
    return {
        "Total": len(cases),
        "Positive": sum(1 for c in cases if c.test_type == TestType.POSITIVE),
        "Negative": sum(1 for c in cases if c.test_type == TestType.NEGATIVE),
        "High": sum(1 for c in cases if c.priority == Priority.HIGH),
        "Medium": sum(1 for c in cases if c.priority == Priority.MEDIUM),
        "Low": sum(1 for c in cases if c.priority == Priority.LOW),
    }


def format_test_data(test_data: dict[str, Any]) -> str:
    """Return test data as 'Age = 17; Name = (empty)'."""
    return "; ".join(f"{name} = {bva.display_value(value)}" for name, value in test_data.items())


def field_rule_text(spec: FieldSpec) -> str:
    """Return the rule of a field in short words ('18 to 60', 'length 8 to 16')."""
    if spec.data_type == DataType.ENUM:
        return ", ".join(spec.allowed_values)
    if spec.data_type == DataType.EMAIL and spec.min_length is None and spec.max_length is None:
        return "valid email"
    low, high = bva.limits_of(spec)
    low_text = None if low is None else bva.format_number(spec, low)
    high_text = None if high is None else bva.format_number(spec, high)
    prefix = "length " if bva.is_length_type(spec) else ""
    if low_text is not None and high_text is not None:
        text = f"{prefix}{low_text} to {high_text}"
    elif low_text is not None:
        text = f"{prefix}at least {low_text}"
    else:
        text = f"{prefix}at most {high_text}"
    return f"valid email, {text}" if spec.data_type == DataType.EMAIL else text


def field_type_chip(spec: FieldSpec) -> str:
    """Return the type chip of a field, e.g. 'INTEGER 18–60'."""
    if spec.data_type == DataType.ENUM:
        return f"ENUM ({len(spec.allowed_values)} options)"
    low, high = bva.limits_of(spec)
    if low is None and high is None:
        return spec.data_type.value
    low_text = "…" if low is None else bva.format_number(spec, low)
    high_text = "…" if high is None else bva.format_number(spec, high)
    prefix = "length " if bva.is_length_type(spec) else ""
    return f"{spec.data_type.value} {prefix}{low_text}–{high_text}"


def describe_field(spec: FieldSpec) -> str:
    """Return the live preview sentence of a field rule."""
    required = "required" if spec.required else "optional"
    name = spec.name or "Field"
    low, high = bva.limits_of(spec)
    low_text = None if low is None else bva.format_number(spec, low)
    high_text = None if high is None else bva.format_number(spec, high)
    if spec.data_type in (DataType.INTEGER, DataType.DECIMAL):
        kind = "a whole number" if spec.data_type == DataType.INTEGER else \
            f"a number with up to {spec.decimal_places} decimal places"
        if low_text is not None and high_text is not None:
            rule = f"{kind} from {low_text} to {high_text}"
        elif low_text is not None:
            rule = f"{kind} of at least {low_text}"
        elif high_text is not None:
            rule = f"{kind} of at most {high_text}"
        else:
            rule = kind
        return f"{name} must be {rule} ({required})."
    if spec.data_type == DataType.ENUM:
        return f"{name} must be one of {', '.join(spec.allowed_values) or '…'} ({required})."
    if low_text is not None and high_text is not None:
        length = f"{low_text} to {high_text} characters long"
    elif low_text is not None:
        length = f"at least {low_text} characters long"
    elif high_text is not None:
        length = f"at most {high_text} characters long"
    else:
        length = ""
    if spec.data_type == DataType.EMAIL:
        extra = f", {length}" if length else ""
        return f"{name} must be a valid email address{extra} ({required})."
    return f"{name} must be {length or 'text'} ({required})."


def field_summary(spec: FieldSpec, mode: str = bva.MODE_ROBUST) -> list[tuple[str, str]]:
    """Return the plain summary lines of a field (label, text).

    Numbers: Too small / Correct / Too big / Edge values to test. Strings use
    lengths. Emails and enums list the valid and invalid groups by name.
    """
    low, high = bva.limits_of(spec)
    lines: list[tuple[str, str]] = []
    if spec.data_type in (DataType.INTEGER, DataType.DECIMAL, DataType.STRING) \
            and not (low is None and high is None):
        low_text = None if low is None else bva.format_number(spec, low)
        high_text = None if high is None else bva.format_number(spec, high)
        is_string = spec.data_type == DataType.STRING
        unit = " characters" if is_string else ""
        if low_text is not None and not (is_string and low == 0):
            lines.append(("Too short", f"fewer than {low_text} characters") if is_string
                         else ("Too small", f"under {low_text}"))
        if low_text is not None and high_text is not None:
            correct = f"{low_text} to {high_text}{unit}"
        elif low_text is not None:
            correct = f"{low_text}{unit} or more"
        else:
            correct = f"{high_text}{unit} or less"
        lines.append(("Correct", correct))
        if high_text is not None:
            lines.append(("Too long", f"more than {high_text} characters") if is_string
                         else ("Too big", f"over {high_text}"))
    else:
        classes = ep.generate_ep(spec)
        valid = [c.name for c in classes if c.kind == ep.KIND_VALID]
        invalid = [c.name for c in classes if c.kind == ep.KIND_INVALID]
        lines.append(("Correct", ", ".join(valid)))
        lines.append(("Not accepted", ", ".join(invalid)))
    points = bva.generate_bva(spec, mode)
    if points:
        if bva.is_length_type(spec):
            edges = ", ".join(str(len(str(p.value))) for p in points)
            lines.append(("Edge lengths to test", edges))
        else:
            edges = ", ".join(bva.format_number(spec, p.value) for p in points)
            lines.append(("Edge values to test", edges))
    return lines


def requirement_from_field(spec: FieldSpec, title: str = "", text: str = "",
                           source: str = "form") -> Requirement:
    """Wrap one field into a requirement (the id is given when it is added)."""
    return Requirement(title=title or f"{spec.name} validation",
                       text=text or describe_field(spec), source=source, fields=[spec])


def requirement_from_table(table: DecisionTable) -> Requirement:
    """Wrap a decision table into a requirement."""
    text = (f"Decision table '{table.name}' with conditions "
            f"{', '.join(table.conditions)} and actions {', '.join(table.actions)}.")
    return Requirement(title=f"{table.name} decision table", text=text,
                       source="decision_table", decision_table=table)
```
