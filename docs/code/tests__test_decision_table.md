# `tests/test_decision_table.py` (140 lines)

Decision tables (Section 6.3).

14 test functions.

## Code

```python
"""Decision tables (Section 6.3)."""
from __future__ import annotations

import pytest

from core import decision_table as dt
from core import project_io as pio
from core import validators as v
from core.models import Rule


def shape(rules):
    return [(r.id, "".join(dt.mark(x) for x in r.values), r.action) for r in rules]


@pytest.fixture
def login():
    return dt.build_table("Login", pio.LOGIN_CONDITIONS, pio.LOGIN_ACTIONS, pio.LOGIN_RULES)


@pytest.fixture
def scholarship():
    return dt.build_table("Scholarship", pio.SCHOLARSHIP_CONDITIONS, pio.SCHOLARSHIP_ACTIONS,
                          pio.SCHOLARSHIP_RULES)


def test_two_conditions_four_rules_in_order():
    rules = dt.generate_rules(["A", "B"])
    assert [r.id for r in rules] == ["R1", "R2", "R3", "R4"]
    assert [r.values for r in rules] == [[True, True], [True, False], [False, True], [False, False]]
    assert all(r.action is None for r in rules)


def test_three_conditions_eight_rules():
    rules = dt.generate_rules(["A", "B", "C"])
    assert len(rules) == 8
    assert [r.values[0] for r in rules] == [True] * 4 + [False] * 4
    assert [r.values[2] for r in rules] == [True, False] * 4


def test_four_conditions_sixteen_rules():
    rules = dt.generate_rules(["A", "B", "C", "D"])
    assert len(rules) == 16 and rules[-1].id == "R16"
    assert len({tuple(r.values) for r in rules}) == 16


def test_login_simplification(login):
    assert shape(login.simplified_rules) == [
        ("R1", "TT", "Login Success"), ("R2", "–F", "Show Error"), ("R3", "FT", "Show Error")]
    assert dt.simplification_banner(login) == "✨ Simplified: 4 rules → 3 rules"


def test_scholarship_simplification(scholarship):
    assert shape(scholarship.rules) == [
        ("R1", "TTT", "Full Scholarship"), ("R2", "TTF", "Not Eligible"),
        ("R3", "TFT", "Partial Scholarship"), ("R4", "TFF", "Not Eligible"),
        ("R5", "FTT", "Partial Scholarship"), ("R6", "FTF", "Not Eligible"),
        ("R7", "FFT", "Not Eligible"), ("R8", "FFF", "Not Eligible")]
    assert shape(scholarship.simplified_rules) == [
        ("R1", "TTT", "Full Scholarship"), ("R2", "––F", "Not Eligible"),
        ("R3", "TFT", "Partial Scholarship"), ("R4", "FTT", "Partial Scholarship"),
        ("R5", "FFT", "Not Eligible")]
    assert dt.simplification_banner(scholarship) == "✨ Simplified: 8 rules → 5 rules"


def test_simplify_does_not_change_the_input(scholarship):
    before = shape(scholarship.rules)
    dt.simplify(scholarship.rules)
    assert shape(scholarship.rules) == before


def test_no_merge_across_different_actions():
    rules = [Rule("R1", [True, True], "A"), Rule("R2", [True, False], "B"),
             Rule("R3", [False, True], "C"), Rule("R4", [False, False], "D")]
    assert shape(dt.simplify(rules)) == shape(rules)


def test_all_same_action_collapses_to_one_rule():
    rules = dt.generate_rules(["A", "B", "C"])
    for rule in rules:
        rule.action = "X"
    assert shape(dt.simplify(rules)) == [("R1", "–––", "X")]


def test_dont_care_handling():
    # None equals None in the other positions, so these merge
    merged = dt.simplify([Rule("R1", [True, None], "X"), Rule("R2", [False, None], "X")])
    assert shape(merged) == [("R1", "––", "X")]
    # a don't-care in the differing position blocks the merge
    kept = dt.simplify([Rule("R1", [None, False], "X"), Rule("R2", [False, True], "X")])
    assert len(kept) == 2
    kept = dt.simplify([Rule("R1", [True, None], "X"), Rule("R2", [True, False], "X")])
    assert len(kept) == 2


def test_exact_duplicates_removed_and_renumbered():
    rules = [Rule("R5", [True, None], "X"), Rule("R9", [True, None], "X"),
             Rule("R7", [False, True], "Y")]
    assert shape(dt.simplify(rules)) == [("R1", "T–", "X"), ("R2", "FT", "Y")]


def test_refresh_simplified_needs_every_action(login):
    login.rules[0].action = None
    dt.refresh_simplified(login)
    assert login.simplified_rules == []


def test_classic_and_transposed_rows(login):
    header, rows = dt.classic_rows(login, login.rules)
    assert header == ["", "R1", "R2", "R3", "R4"]
    assert rows == [
        ["C1: Valid Username", "T", "T", "F", "F"],
        ["C2: Valid Password", "T", "F", "T", "F"],
        ["A1: Login Success", "✔", "", "", ""],
        ["A2: Show Error", "", "✔", "✔", "✔"]]
    header, rows = dt.transposed_rows(login, login.simplified_rules)
    assert header == ["Rule", "Valid Username", "Valid Password", "Action"]
    assert rows[1] == ["R2", "–", "F", "Show Error"]
    assert dt.LEGEND == "T = Yes, F = No, – = doesn't matter"


def test_reason_text_and_helpers(scholarship, login):
    assert dt.rule_reason(scholarship, scholarship.rules[2]) == (
        "Rule R3: when High CGPA is Yes, Low Income is No and Full Time is Yes, "
        "the system should give Partial Scholarship.")
    assert dt.conditions_text(login, login.rules[1]) == "Valid Username=Yes, Valid Password=No"
    assert dt.yes_no(None) == "Yes" and dt.yes_no(False) == "No"
    assert dt.find_rule(login, [False, True]).id == "R3"
    assert dt.find_rule(login, [True]) is None


def test_v16_to_v20():
    assert v.MSG_V16 in v.validate_decision_table(["A"], ["X"])
    assert v.MSG_V17 in v.validate_decision_table(list("ABCDE"), ["X"])
    assert v.MSG_V18 in v.validate_decision_table(["A", "A"], ["X"])
    assert v.MSG_V19 in v.validate_decision_table(["A", "B"], [])
    rules = dt.generate_rules(["A", "B"])
    assert v.validate_decision_table(["A", "B"], ["X"], rules) == [
        "Please choose an action for rules: R1, R2, R3, R4."]
```
