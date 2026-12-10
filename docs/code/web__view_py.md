# `web/view.py` (73 lines)

Small helpers that turn core values into text for the browser.

| Name | Kind | What it does |
|---|---|---|
| `plain` | function | Return the text without emoji (status is shown with words and colour). |
| `status_pair` | function | Return (text, colour kind) of a status value. |
| `status_text` | function | Return only the text of a status value. |
| `badge` | function | Return a status as {"text", "kind"} for a coloured badge in the browser. |
| `table` | function | Return a table for the browser; ``status`` names the columns that get colours. |
| `plural` | function | Return '1 requirement' or '3 requirements'. |

## Code

```python
"""Small helpers that turn core values into text for the browser."""
from __future__ import annotations

import re
from typing import Any, Sequence

from core.models import AltStatus, CoverageStatus, Expected, LinkCategory, Verdict

_EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF☀-⛿⬀-⯿⏩-⏺✅❌❓"
    "✨➕✍✏ℹ]️? ?")

# value -> (text shown, colour kind: valid / invalid / warn / muted / primary)
_STATUS: dict[Any, tuple[str, str]] = {
    Expected.VALID: ("Valid", "valid"),
    Expected.INVALID: ("Invalid", "invalid"),
    CoverageStatus.COVERED: ("Covered", "valid"),
    CoverageStatus.MISSING: ("Missing", "invalid"),
    LinkCategory.OK: ("OK", "valid"),
    LinkCategory.REDIRECT: ("Redirected", "valid"),
    LinkCategory.BROKEN_4XX: ("Broken", "invalid"),
    LinkCategory.BROKEN_5XX: ("Server error", "invalid"),
    LinkCategory.BLOCKED: ("Blocked", "warn"),
    LinkCategory.UNREACHABLE: ("Unreachable", "invalid"),
    LinkCategory.SKIPPED: ("Skipped", "muted"),
    AltStatus.OK: ("Alt OK", "valid"),
    AltStatus.EMPTY: ("Empty alt", "warn"),
    AltStatus.MISSING: ("No alt text", "invalid"),
    Verdict.GOOD: ("Good", "valid"),
    Verdict.WARNING: ("Warning", "warn"),
    Verdict.BAD: ("Bad", "invalid"),
    Verdict.NONE: ("None", "muted"),
}
_WORDS = {"valid": ("Valid", "valid"), "invalid": ("Invalid", "invalid"),
          "covered": ("Covered", "valid"), "missing": ("Missing", "invalid")}


def plain(text: Any) -> str:
    """Return the text without emoji (status is shown with words and colour)."""
    return _EMOJI.sub("", str(text))


def status_pair(value: Any) -> tuple[str, str]:
    """Return (text, colour kind) of a status value."""
    if not isinstance(value, str) and value in _STATUS:
        return _STATUS[value]
    word = str(getattr(value, "value", value))
    return _WORDS.get(word.lower(), (word, "primary"))


def status_text(value: Any) -> str:
    """Return only the text of a status value."""
    return status_pair(value)[0]


def badge(value: Any) -> dict[str, str]:
    """Return a status as {"text", "kind"} for a coloured badge in the browser."""
    text, kind = status_pair(value)
    return {"text": text, "kind": kind}


def table(columns: Sequence[str], rows: Sequence[Sequence[Any]],
          status: Sequence[str] = ()) -> dict[str, Any]:
    """Return a table for the browser; ``status`` names the columns that get colours."""
    return {"columns": list(columns),
            "rows": [["" if cell is None else cell for cell in row] for row in rows],
            "status": list(status)}


def plural(count: int, word: str) -> str:
    """Return '1 requirement' or '3 requirements'."""
    return f"{count} {word}{'' if count == 1 else 's'}"
```
