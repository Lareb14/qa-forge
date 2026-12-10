# `core/gap_checker.py` (467 lines)

Test gap checker (Section 8).

| Name | Kind | What it does |
|---|---|---|
| `_FieldState` | class | Working data of one field during a gap check. |
| `_TableState` | class | Working data of one decision table during a gap check. |
| `_Given` | class | One matched field value of a tester test. |
| `verdict_for` | function | Return the verdict for a coverage percentage (Section 8.6). |
| `banner_text` | function | Return the banner sentence of a verdict. |
| `known_names` | function | Return all field and condition names of the selected requirements. |
| `_selected` | function | Return the selected requirements in project order. |
| `_point_matches` | function | Return True when a tester value hits a BVA point. |
| `_point_text` | function | Return the value of a point as used in messages ('17' or 'length 7'). |
| `_missing_point_message` | function | Return the message of a missing BVA point (neighbour rule of Section 8.6). |
| `_tc_for_value` | function | Return the id of the generated test case with the same field and value. |
| `_tc_for_rule` | function | Return the id of the generated test case of the same rule. |
| `_with_tc` | function | Append 'See TC-007.' to a missing-item message when a test case exists. |
| `_field_items` | function | Build the gap items (BVA points, then EP classes) of one field. |
| `_table_items` | function | Build the gap items (full-table rules) of one decision table. |
| `_percent` | function | Return covered / total as a percentage with one decimal. |
| `_Checker` | class | Runs one gap check (keeps the working state together). |
| `check_gaps` | function | Compare the tester's tests with the generated values of the project. |
| `missing_messages` | function | Return the missing-item sentences (optionally of one field), notes first. |

## Code

```python
"""Test gap checker (Section 8).

Compares the tester's own test cases with the generated BVA points, EP
classes and decision-table rules and reports what is missing.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Sequence

from core import bva, decision_table as dt, ep
from core.classifier import Classification, classify, parse_number
from core.models import (BVAPoint, CoverageStatus, DecisionTable, EPClass, Expected,
                         ExpectedMismatch, FieldCoverage, FieldSpec, GapItem, GapResult, Project,
                         Requirement, Rule, Technique, TestCase, TesterTest, UnmatchedRow,
                         Verdict)
from core.test_import import normalize_name, parse_expected, parse_yes_no, resolve_value
from core.testcase_generator import value_key
from core.validators import msg_r1, msg_r2, msg_r3, msg_r4

GOOD_THRESHOLD = 90.0
WARNING_THRESHOLD = 60.0
BANNER_GOOD = "Well covered: {pct}% of the generated values are tested."
BANNER_WARNING = "Some gaps: {n} values or groups are not tested."
BANNER_BAD = "Many gaps: only {pct}% of the generated values are tested."
BANNER_NONE = "There is nothing to compare yet."
MSG_NEIGHBOUR = "You tested {covered} but not {value} ({label})."
MSG_NO_NEIGHBOUR = "Missing {label}: {value} ({description})."
MSG_EP = "No test for group {id} '{name}' ({range_text}). Try {representative}."
MSG_RULE = "Rule {id} ({conditions}) has no test. Expected action: {action}."
MSG_NO_FIELD_TESTS = "No tests for {field} at all."
MSG_NO_TABLE_TESTS = "No tests for decision table {name} at all."
MSG_MIXED = ("Test {id} mixes fields from {first} and {second}, so its expected result "
             "was not checked.")
MSG_MISMATCH = "Test {id}: you expected {yours} for {field} = {value}, but {reason}"
MSG_UNMATCHED = "No value of this test matches a field or condition of the selected rules."
SEE_TC = " See {tc_id}."


@dataclass
class _FieldState:
    """Working data of one field during a gap check."""

    requirement: Requirement
    spec: FieldSpec
    points: list[BVAPoint]
    classes: list[EPClass]
    point_cover: dict[int, list[str]] = field(default_factory=dict)
    class_cover: dict[str, list[str]] = field(default_factory=dict)
    tested: bool = False


@dataclass
class _TableState:
    """Working data of one decision table during a gap check."""

    requirement: Requirement
    table: DecisionTable
    rule_cover: dict[str, list[str]] = field(default_factory=dict)
    tested: bool = False


@dataclass
class _Given:
    """One matched field value of a tester test."""

    state: _FieldState
    value: str
    result: Classification
    row: int


def verdict_for(coverage_pct: float, total_items: int) -> Verdict:
    """Return the verdict for a coverage percentage (Section 8.6)."""
    if total_items == 0:
        return Verdict.NONE
    if coverage_pct >= GOOD_THRESHOLD:
        return Verdict.GOOD
    if coverage_pct >= WARNING_THRESHOLD:
        return Verdict.WARNING
    return Verdict.BAD


def banner_text(verdict: Verdict, coverage_pct: float, missing: int) -> str:
    """Return the banner sentence of a verdict."""
    if verdict == Verdict.GOOD:
        return BANNER_GOOD.format(pct=coverage_pct)
    if verdict == Verdict.WARNING:
        return BANNER_WARNING.format(n=missing)
    if verdict == Verdict.BAD:
        return BANNER_BAD.format(pct=coverage_pct)
    return BANNER_NONE


def known_names(project: Project, requirement_ids: Sequence[str] | None = None) -> list[str]:
    """Return all field and condition names of the selected requirements."""
    names: list[str] = []
    for requirement in _selected(project, requirement_ids):
        names += [spec.name for spec in requirement.fields]
        if requirement.decision_table is not None:
            names += list(requirement.decision_table.conditions)
    return names


def _selected(project: Project, requirement_ids: Sequence[str] | None) -> list[Requirement]:
    """Return the selected requirements in project order."""
    if requirement_ids is None:
        return list(project.requirements)
    wanted = set(requirement_ids)
    return [requirement for requirement in project.requirements if requirement.id in wanted]


def _point_matches(spec: FieldSpec, point: BVAPoint, value: str) -> bool:
    """Return True when a tester value hits a BVA point."""
    if bva.is_length_type(spec):
        return len(value) == len(str(point.value))
    number = parse_number(value)
    return number is not None and number == bva.to_decimal(point.value)


def _point_text(spec: FieldSpec, point: BVAPoint) -> str:
    """Return the value of a point as used in messages ('17' or 'length 7')."""
    if bva.is_length_type(spec):
        return f"length {len(str(point.value))}"
    return bva.format_number(spec, point.value)


def _missing_point_message(state: _FieldState, index: int) -> str:
    """Return the message of a missing BVA point (neighbour rule of Section 8.6)."""
    point = state.points[index]
    edge = bva.LOWER_EDGE if point.label in bva.LOWER_EDGE else bva.UPPER_EDGE
    covered = [(i, p) for i, p in enumerate(state.points)
               if p.label in edge and state.point_cover.get(i)]
    if not covered:
        return MSG_NO_NEIGHBOUR.format(label=point.label, value=_point_text(state.spec, point),
                                       description=point.description)
    boundary = [p for _, p in covered if p.label in bva.BOUNDARY_LABELS]
    if boundary:
        neighbour = boundary[0]
    else:
        neighbour = min(covered, key=lambda item: abs(item[0] - index))[1]
    return MSG_NEIGHBOUR.format(covered=_point_text(state.spec, neighbour),
                                value=_point_text(state.spec, point), label=point.label)


def _tc_for_value(cases: Sequence[TestCase], requirement_id: str, spec: FieldSpec,
                  value: Any) -> str:
    """Return the id of the generated test case with the same field and value."""
    key = value_key(spec, value)
    for case in cases:
        if case.requirement_id == requirement_id and case.field_name == spec.name \
                and spec.name in case.test_data \
                and value_key(spec, case.test_data[spec.name]) == key:
            return case.id
    return ""


def _tc_for_rule(cases: Sequence[TestCase], requirement_id: str, table: DecisionTable,
                 rule: Rule) -> str:
    """Return the id of the generated test case of the same rule."""
    data = {condition: dt.yes_no(value) for condition, value in zip(table.conditions, rule.values)}
    for case in cases:
        if case.requirement_id == requirement_id \
                and case.technique == Technique.DECISION_TABLE.value and case.test_data == data:
            return case.id
    return ""


def _with_tc(message: str, tc_id: str) -> str:
    """Append 'See TC-007.' to a missing-item message when a test case exists."""
    return message + SEE_TC.format(tc_id=tc_id) if tc_id else message


def _field_items(state: _FieldState, cases: Sequence[TestCase]) -> list[GapItem]:
    """Build the gap items (BVA points, then EP classes) of one field."""
    items: list[GapItem] = []
    spec, req_id = state.spec, state.requirement.id
    for index, point in enumerate(state.points):
        covered_by = state.point_cover.get(index, [])
        tc_id = _tc_for_value(cases, req_id, spec, point.value)
        items.append(GapItem(
            requirement_id=req_id, field_name=spec.name, technique=Technique.BVA.value,
            item_label=point.label, value=bva.display_value(point.value, spec),
            expected=point.expected.value,
            status=CoverageStatus.COVERED if covered_by else CoverageStatus.MISSING,
            covered_by=list(covered_by), tc_id=tc_id,
            message="" if covered_by else _with_tc(_missing_point_message(state, index), tc_id)))
    for ep_class in state.classes:
        covered_by = state.class_cover.get(ep_class.id, [])
        tc_id = _tc_for_value(cases, req_id, spec, ep_class.representative)
        message = MSG_EP.format(id=ep_class.id, name=ep_class.name,
                                range_text=ep_class.range_text,
                                representative=bva.display_value(ep_class.representative, spec))
        items.append(GapItem(
            requirement_id=req_id, field_name=spec.name, technique=Technique.EP.value,
            item_label=f"{ep_class.id} {ep_class.name}",
            value=bva.display_value(ep_class.representative, spec),
            expected=ep_class.expected.value,
            status=CoverageStatus.COVERED if covered_by else CoverageStatus.MISSING,
            covered_by=list(covered_by), tc_id=tc_id,
            message="" if covered_by else _with_tc(message, tc_id)))
    return items


def _table_items(state: _TableState, cases: Sequence[TestCase]) -> list[GapItem]:
    """Build the gap items (full-table rules) of one decision table."""
    items: list[GapItem] = []
    table, req_id = state.table, state.requirement.id
    for rule in table.rules:
        covered_by = state.rule_cover.get(rule.id, [])
        tc_id = _tc_for_rule(cases, req_id, table, rule)
        conditions = dt.conditions_text(table, rule)
        message = MSG_RULE.format(id=rule.id, conditions=conditions, action=rule.action or "")
        items.append(GapItem(
            requirement_id=req_id, field_name=table.name,
            technique=Technique.DECISION_TABLE.value, item_label=rule.id, value=conditions,
            expected=rule.action or "",
            status=CoverageStatus.COVERED if covered_by else CoverageStatus.MISSING,
            covered_by=list(covered_by), tc_id=tc_id,
            message="" if covered_by else _with_tc(message, tc_id)))
    return items


def _percent(covered: int, total: int) -> float:
    """Return covered / total as a percentage with one decimal."""
    return round(covered / total * 100, 1) if total else 0.0


class _Checker:
    """Runs one gap check (keeps the working state together)."""

    def __init__(self, project: Project, requirement_ids: Sequence[str] | None,
                 bva_mode: str) -> None:
        self.cases = [c for c in project.test_cases if c.technique != Technique.MANUAL.value]
        self.field_states: list[_FieldState] = []
        self.table_states: list[_TableState] = []
        self.order: list[_FieldState | _TableState] = []
        self.fields_by_name: dict[str, _FieldState] = {}
        self.conditions_by_name: dict[str, tuple[_TableState, int]] = {}
        self.warnings: list[str] = []
        self.mismatches: list[ExpectedMismatch] = []
        self.unmatched: list[UnmatchedRow] = []
        self.matched = 0
        for requirement in _selected(project, requirement_ids):
            for spec in requirement.fields:
                state = _FieldState(requirement, spec, bva.generate_bva(spec, bva_mode),
                                    ep.generate_ep(spec))
                self.field_states.append(state)
                self.order.append(state)
                self.fields_by_name.setdefault(normalize_name(spec.name), state)
            table = requirement.decision_table
            if table is not None:
                table_state = _TableState(requirement, table)
                self.table_states.append(table_state)
                self.order.append(table_state)
                for index, condition in enumerate(table.conditions):
                    self.conditions_by_name.setdefault(normalize_name(condition),
                                                       (table_state, index))

    def _allowed(self, requirement: Requirement, wanted: str) -> bool:
        """Return True when the requirement matches the optional Requirement column."""
        if not wanted:
            return True
        return normalize_name(wanted) in (normalize_name(requirement.id),
                                          normalize_name(requirement.title))

    def _lookup(self, name: str, wanted: str) -> _FieldState | tuple[_TableState, int] | None:
        """Find the field or condition a value name belongs to."""
        key = normalize_name(name)
        if wanted:
            for state in self.field_states:
                if normalize_name(state.spec.name) == key \
                        and self._allowed(state.requirement, wanted):
                    return state
            for table_state in self.table_states:
                if not self._allowed(table_state.requirement, wanted):
                    continue
                for index, condition in enumerate(table_state.table.conditions):
                    if normalize_name(condition) == key:
                        return table_state, index
            return None
        return self.fields_by_name.get(key) or self.conditions_by_name.get(key)

    def _record_field(self, state: _FieldState, test: TesterTest, raw: str, row: int) -> _Given:
        """Classify a field value and record what it covers."""
        value = resolve_value(raw, state.spec)
        result = classify(state.spec, value, state.classes)
        state.tested = True
        for index, point in enumerate(state.points):
            if _point_matches(state.spec, point, value):
                state.point_cover.setdefault(index, []).append(test.test_id)
        if result.ep_class_id:
            state.class_cover.setdefault(result.ep_class_id, []).append(test.test_id)
        return _Given(state, value, result, row)

    def run_test(self, test: TesterTest) -> None:
        """Match one tester test, record its coverage and check its expected result."""
        first_row = test.row_numbers[0] if test.row_numbers else 0
        givens: list[_Given] = []
        table_values: dict[int, tuple[_TableState, dict[int, bool]]] = {}
        any_match = False
        for name, raw in test.values.items():
            row = test.value_rows.get(name, first_row)
            target = self._lookup(name, test.requirement)
            if target is None:
                self.warnings.append(msg_r1(row, name))
                continue
            any_match = True
            if isinstance(target, _FieldState):
                givens.append(self._record_field(target, test, raw, row))
                continue
            table_state, index = target
            table_state.tested = True
            answer = parse_yes_no(resolve_value(raw))
            if answer is None:
                self.warnings.append(msg_r3(row, str(raw).strip(),
                                            table_state.table.conditions[index]))
                continue
            table_values.setdefault(id(table_state), (table_state, {}))[1][index] = answer
        if not any_match:
            self.unmatched.append(UnmatchedRow(test.test_id, list(test.row_numbers),
                                               MSG_UNMATCHED))
            return
        self.matched += 1
        rules: list[tuple[_TableState, Rule]] = []
        for table_state, answers in table_values.values():
            table = table_state.table
            missing = [c for i, c in enumerate(table.conditions) if i not in answers]
            if missing:
                self.warnings.append(msg_r2(test.test_id, table.name, missing))
                continue
            rule = dt.find_rule(table, [answers[i] for i in range(len(table.conditions))])
            if rule is not None:
                table_state.rule_cover.setdefault(rule.id, []).append(test.test_id)
                rules.append((table_state, rule))
        self._check_expected(test, givens, rules, first_row)

    def _check_expected(self, test: TesterTest, givens: list[_Given],
                        rules: list[tuple[_TableState, Rule]], row: int) -> None:
        """Compare the tester's expected result with the tool's (Section 8.5)."""
        expected_raw = test.expected_raw.strip()
        if not expected_raw:
            return
        requirement_ids: list[str] = []
        for req_id in [g.state.requirement.id for g in givens] + \
                [state.requirement.id for state, _ in rules]:
            if req_id not in requirement_ids:
                requirement_ids.append(req_id)
        if len(requirement_ids) > 1:
            self.warnings.append(MSG_MIXED.format(id=test.test_id, first=requirement_ids[0],
                                                  second=requirement_ids[1]))
            return
        if rules:
            self._check_rule_expected(test, rules[0], expected_raw, row)
        elif givens:
            self._check_field_expected(test, givens, expected_raw, row)

    def _check_rule_expected(self, test: TesterTest, match: tuple[_TableState, Rule],
                             expected_raw: str, row: int) -> None:
        """Expected-result check of a decision-table test."""
        table_state, rule = match
        table = table_state.table
        actions = {action.strip().lower(): action for action in table.actions}
        yours = actions.get(expected_raw.lower())
        if yours is None:
            self.warnings.append(msg_r4(row, expected_raw))
            return
        if yours != rule.action:
            conditions = dt.conditions_text(table, rule)
            reason = dt.rule_reason(table, rule)
            self.mismatches.append(ExpectedMismatch(
                test_id=test.test_id, field_name=table.name, value=conditions,
                your_expected=yours, tool_expected=rule.action or "",
                reason=MSG_MISMATCH.format(id=test.test_id, yours=yours, field=table.name,
                                           value=conditions, reason=reason)))

    def _check_field_expected(self, test: TesterTest, givens: list[_Given],
                              expected_raw: str, row: int) -> None:
        """Expected-result check of a field test."""
        yours = parse_expected(expected_raw)
        if yours is None:
            self.warnings.append(msg_r4(row, expected_raw))
            return
        invalid = [g for g in givens if g.result.expected == Expected.INVALID]
        tool = Expected.INVALID if invalid else Expected.VALID
        if yours == tool:
            return
        deciding = invalid[0] if invalid else givens[0]
        spec = deciding.state.spec
        reason = deciding.result.note
        for point in deciding.state.points:
            if _point_matches(spec, point, deciding.value):
                reason = point.reason
                break
        shown = bva.display_value(deciding.value)
        self.mismatches.append(ExpectedMismatch(
            test_id=test.test_id, field_name=spec.name, value=shown,
            your_expected=yours.value, tool_expected=tool.value,
            reason=MSG_MISMATCH.format(id=test.test_id, yours=yours.value, field=spec.name,
                                       value=shown, reason=reason)))

    def build(self, tests_total: int, source_name: str) -> GapResult:
        """Build the final GapResult from the recorded coverage."""
        items: list[GapItem] = []
        per_field: list[FieldCoverage] = []
        for state in self.order:
            if isinstance(state, _FieldState):
                own = _field_items(state, self.cases)
                bva_items = [i for i in own if i.technique == Technique.BVA.value]
                ep_items = [i for i in own if i.technique == Technique.EP.value]
                covered = sum(1 for i in own if i.status == CoverageStatus.COVERED)
                per_field.append(FieldCoverage(
                    requirement_id=state.requirement.id, field_name=state.spec.name,
                    bva_covered=sum(1 for i in bva_items if i.status == CoverageStatus.COVERED),
                    bva_total=len(bva_items),
                    ep_covered=sum(1 for i in ep_items if i.status == CoverageStatus.COVERED),
                    ep_total=len(ep_items), percent=_percent(covered, len(own)),
                    note="" if state.tested else MSG_NO_FIELD_TESTS.format(field=state.spec.name)))
            else:
                own = _table_items(state, self.cases)
                covered = sum(1 for i in own if i.status == CoverageStatus.COVERED)
                per_field.append(FieldCoverage(
                    requirement_id=state.requirement.id, field_name=state.table.name,
                    rules_covered=covered, rules_total=len(own),
                    percent=_percent(covered, len(own)),
                    note="" if state.tested
                    else MSG_NO_TABLE_TESTS.format(name=state.table.name)))
            items += own
        covered_total = sum(1 for i in items if i.status == CoverageStatus.COVERED)
        coverage = _percent(covered_total, len(items))
        verdict = verdict_for(coverage, len(items))
        return GapResult(
            source_name=source_name, tests_total=tests_total, tests_matched=self.matched,
            items=items, mismatches=self.mismatches, unmatched=self.unmatched,
            per_field=per_field, coverage_pct=coverage, verdict=verdict,
            warnings=self.warnings,
            banner=banner_text(verdict, coverage, len(items) - covered_total))


def check_gaps(project: Project, tests: Sequence[TesterTest],
               requirement_ids: Sequence[str] | None = None,
               bva_mode: str = bva.MODE_ROBUST, source_name: str = "") -> GapResult:
    """Compare the tester's tests with the generated values of the project.

    Works straight from the requirements; when generated test cases exist,
    every missing item is linked to its TC id.
    """
    checker = _Checker(project, requirement_ids, bva_mode)
    for test in tests:
        checker.run_test(test)
    return checker.build(len(tests), source_name)


def missing_messages(result: GapResult, field_name: str | None = None) -> list[str]:
    """Return the missing-item sentences (optionally of one field), notes first."""
    messages: list[str] = []
    for coverage in result.per_field:
        if field_name is not None and coverage.field_name != field_name:
            continue
        if coverage.note:
            messages.append(coverage.note)
        messages += [item.message for item in result.items
                     if item.field_name == coverage.field_name
                     and item.requirement_id == coverage.requirement_id
                     and item.status == CoverageStatus.MISSING]
    return messages
```
