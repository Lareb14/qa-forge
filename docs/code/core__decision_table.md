# `core/decision_table.py` (153 lines)

Decision tables: rule generation and simplification (Section 6.3).

| Name | Kind | What it does |
|---|---|---|
| `generate_rules` | function | Return all 2^n rules; the first condition changes slowest. |
| `_merge` | function | Return the merged rule when two rules can merge, otherwise None. |
| `_merge_first_pair` | function | Merge the first mergeable pair in place; return False when there is none. |
| `simplify` | function | Merge rules with don't-care values using the deterministic algorithm. |
| `build_table` | function | Build a decision table; ``rule_actions`` gives the action of R1, R2 ... |
| `refresh_simplified` | function | Recompute ``simplified_rules`` (only when every rule has an action). |
| `mark` | function | Return T, F or – for a rule value. |
| `yes_no` | function | Return Yes / No for a rule value (a don't-care is tested as Yes). |
| `classic_rows` | function | Return (header, rows) of the textbook layout: rules as columns. |
| `transposed_rows` | function | Return (header, rows) with rules as rows. |
| `conditions_text` | function | Return 'C1=Yes, C2=No' for a rule. |
| `_join_words` | function | Join parts as 'a, b and c'. |
| `rule_reason` | function | Return the reason sentence of a rule test case. |
| `find_rule` | function | Return the full-table rule that matches the given condition values. |
| `simplification_banner` | function | Return '✨ Simplified: 8 rules → 5 rules'. |

## Code

```python
"""Decision tables: rule generation and simplification (Section 6.3)."""
from __future__ import annotations

import itertools
from typing import Sequence

from core.models import DecisionTable, Rule

YES = "Yes"
NO = "No"
DONT_CARE = "–"
TRUE_MARK = "T"
FALSE_MARK = "F"
CHECK_MARK = "✔"
LEGEND = "T = Yes, F = No, – = doesn't matter"


def generate_rules(conditions: Sequence[str]) -> list[Rule]:
    """Return all 2^n rules; the first condition changes slowest."""
    combos = itertools.product([True, False], repeat=len(conditions))
    return [Rule(id=f"R{number}", values=list(combo), action=None)
            for number, combo in enumerate(combos, start=1)]


def _merge(first: Rule, second: Rule) -> Rule | None:
    """Return the merged rule when two rules can merge, otherwise None."""
    if first.action != second.action or len(first.values) != len(second.values):
        return None
    differing = [index for index, (a, b) in enumerate(zip(first.values, second.values)) if a != b]
    if len(differing) != 1:
        return None
    position = differing[0]
    if first.values[position] is None or second.values[position] is None:
        return None
    values = list(first.values)
    values[position] = None
    return Rule(id=first.id, values=values, action=first.action)


def _merge_first_pair(rules: list[Rule]) -> bool:
    """Merge the first mergeable pair in place; return False when there is none."""
    for i, j in itertools.combinations(range(len(rules)), 2):
        merged = _merge(rules[i], rules[j])
        if merged is not None:
            rules[i] = merged
            del rules[j]
            return True
    return False


def simplify(rules: Sequence[Rule]) -> list[Rule]:
    """Merge rules with don't-care values using the deterministic algorithm."""
    work = [Rule(id=rule.id, values=list(rule.values), action=rule.action) for rule in rules]
    while _merge_first_pair(work):
        pass
    unique: list[Rule] = []
    seen: set[tuple] = set()
    for rule in work:
        key = (tuple(rule.values), rule.action)
        if key not in seen:
            seen.add(key)
            unique.append(rule)
    for number, rule in enumerate(unique, start=1):
        rule.id = f"R{number}"
    return unique


def build_table(name: str, conditions: Sequence[str], actions: Sequence[str],
                rule_actions: Sequence[str | None] | None = None) -> DecisionTable:
    """Build a decision table; ``rule_actions`` gives the action of R1, R2 ..."""
    rules = generate_rules(conditions)
    if rule_actions is not None:
        for rule, action in zip(rules, rule_actions):
            rule.action = action
    table = DecisionTable(name=name, conditions=list(conditions), actions=list(actions),
                          rules=rules)
    refresh_simplified(table)
    return table


def refresh_simplified(table: DecisionTable) -> None:
    """Recompute ``simplified_rules`` (only when every rule has an action)."""
    if table.rules and all(rule.action for rule in table.rules):
        table.simplified_rules = simplify(table.rules)
    else:
        table.simplified_rules = []


def mark(value: bool | None) -> str:
    """Return T, F or – for a rule value."""
    if value is None:
        return DONT_CARE
    return TRUE_MARK if value else FALSE_MARK


def yes_no(value: bool | None) -> str:
    """Return Yes / No for a rule value (a don't-care is tested as Yes)."""
    return NO if value is False else YES


def classic_rows(table: DecisionTable, rules: Sequence[Rule]) -> tuple[list[str], list[list[str]]]:
    """Return (header, rows) of the textbook layout: rules as columns."""
    header = [""] + [rule.id for rule in rules]
    rows: list[list[str]] = []
    for index, condition in enumerate(table.conditions):
        rows.append([f"C{index + 1}: {condition}"] + [mark(rule.values[index]) for rule in rules])
    for index, action in enumerate(table.actions):
        rows.append([f"A{index + 1}: {action}"]
                    + [CHECK_MARK if rule.action == action else "" for rule in rules])
    return header, rows


def transposed_rows(table: DecisionTable, rules: Sequence[Rule]) -> tuple[list[str], list[list[str]]]:
    """Return (header, rows) with rules as rows."""
    header = ["Rule"] + list(table.conditions) + ["Action"]
    rows = [[rule.id] + [mark(value) for value in rule.values] + [rule.action or ""]
            for rule in rules]
    return header, rows


def conditions_text(table: DecisionTable, rule: Rule, separator: str = ", ") -> str:
    """Return 'C1=Yes, C2=No' for a rule."""
    return separator.join(f"{condition}={yes_no(value)}"
                          for condition, value in zip(table.conditions, rule.values))


def _join_words(parts: list[str]) -> str:
    """Join parts as 'a, b and c'."""
    if len(parts) <= 1:
        return "".join(parts)
    return ", ".join(parts[:-1]) + " and " + parts[-1]


def rule_reason(table: DecisionTable, rule: Rule) -> str:
    """Return the reason sentence of a rule test case."""
    parts = [f"{condition} is {yes_no(value)}"
             for condition, value in zip(table.conditions, rule.values)]
    return (f"Rule {rule.id}: when {_join_words(parts)}, "
            f"the system should give {rule.action}.")


def find_rule(table: DecisionTable, values: Sequence[bool]) -> Rule | None:
    """Return the full-table rule that matches the given condition values."""
    for rule in table.rules:
        if list(rule.values) == list(values):
            return rule
    return None


def simplification_banner(table: DecisionTable) -> str:
    """Return '✨ Simplified: 8 rules → 5 rules'."""
    return f"✨ Simplified: {len(table.rules)} rules → {len(table.simplified_rules)} rules"
```
