"""Write docs/CODE_GUIDE.md (overview) and docs/code/ (one Markdown file per Python file).

Run from the project folder:  python docs/make_code_guide.py
If the folder "QA Forge Code" exists on the Desktop, its copy is updated as well.
"""
from __future__ import annotations

import ast
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DESKTOP_COPY = Path.home() / "Desktop" / "QA Forge Code"
GROUPS = (("Entry point", "app.py"), ("Logic (core/)", "core/*.py"), ("Shared UI (ui/)", "ui/*.py"),
          ("Pages (ui/pages/)", "ui/pages/*.py"), ("Tests (tests/)", "tests/*.py"))
INTRO = """# QA Forge - Code Guide

This file lists every Python file of the project, what it is for, and its main
functions and classes. It is generated from the docstrings in the code by
`docs/make_code_guide.py`, so run that script again after changing the code.
The folder `docs/code/` holds one separate Markdown file per Python file,
with the full code.

Total: {total} lines of Python in {count} files.

## How to run

```
venv\\Scripts\\python -m streamlit run app.py
```

Tests: `venv\\Scripts\\python -m pytest -q`
Lint: `venv\\Scripts\\python -m pylint core ui app.py`

## How the code is organised

- `app.py` starts the app: page setup, colour mode, top bar and navigation.
- `core/` holds all logic (reading rules, generating test cases, gap check,
  website check, Excel export). It does not import Streamlit.
- `ui/` holds everything the user sees: `styles.py` (theme and CSS),
  `components.py` (shared pieces), `state.py` (session data) and `pages/`
  (one file per page).
- `tests/` holds the automated tests.
"""


def first_line(node: ast.AST) -> str:
    """Return the first docstring line of a module, class or function."""
    text = (ast.get_docstring(node) or "").strip()
    return text.split("\n\n")[0].replace("\n", " ").replace("|", "/")


def describe(path: Path, tests: bool) -> tuple[list[str], int]:
    """Return the Markdown lines for one file and its line count."""
    source = path.read_text(encoding="utf-8")
    tree = ast.parse(source)
    count = source.count("\n") + 1
    lines = [f"### `{path.relative_to(ROOT).as_posix()}` ({count} lines)", "",
             first_line(tree) or "(no description)", ""]
    if tests:
        found = sum(isinstance(node, ast.FunctionDef) and node.name.startswith("test")
                    for node in ast.walk(tree))
        return lines + [f"{found} test functions.", ""], count
    rows = [f"| `{node.name}` | {'class' if isinstance(node, ast.ClassDef) else 'function'} "
            f"| {first_line(node)} |"
            for node in tree.body
            if isinstance(node, (ast.FunctionDef, ast.ClassDef)) and not node.name.startswith("__")]
    if rows:
        lines += ["| Name | Kind | What it does |", "|---|---|---|", *rows, ""]
    return lines, count


def write_single(path: Path, tests: bool, folder: Path) -> tuple[str, str]:
    """Write one Markdown file for one Python file; return its (source name, file name)."""
    name = path.relative_to(ROOT).as_posix()
    lines, count = describe(path, tests)
    lines[0] = f"# `{name}` ({count} lines)"
    source = path.read_text(encoding="utf-8").rstrip()
    target = folder / (name.replace("/", "__")[:-3] + ".md")
    lines += ["## Code", "", "```python", source, "```", ""]
    target.write_text("\n".join(lines), encoding="utf-8")
    return name, target.name


def write_separate_files() -> int:
    """Write docs/code/: one Markdown file per Python file, plus an index."""
    folder = ROOT / "docs" / "code"
    folder.mkdir(exist_ok=True)
    index = ["# QA Forge - Code files", "",
             "One Markdown file per Python file: what it is for, its functions and its full code.",
             ""]
    written = 0
    for title, pattern in GROUPS:
        index += [f"## {title}", ""]
        for path in sorted(ROOT.glob(pattern)):
            if path.name == "__init__.py":
                continue
            name, file_name = write_single(path, title.startswith("Tests"), folder)
            index.append(f"- [{name}]({file_name})")
            written += 1
        index.append("")
    (folder / "README.md").write_text("\n".join(index), encoding="utf-8")
    return written


def main() -> None:
    """Build the overview and the separate files and save them next to this script."""
    body: list[str] = []
    total = files = 0
    for title, pattern in GROUPS:
        body += [f"## {title}", ""]
        for path in sorted(ROOT.glob(pattern)):
            if path.name == "__init__.py":
                continue
            lines, count = describe(path, title.startswith("Tests"))
            body += lines
            total += count
            files += 1
    target = ROOT / "docs" / "CODE_GUIDE.md"
    target.write_text(INTRO.format(total=total, count=files) + "\n" + "\n".join(body) + "\n",
                      encoding="utf-8")
    print(f"Wrote {target} ({files} files, {total} lines)")
    print(f"Wrote {write_separate_files()} separate files in {ROOT / 'docs' / 'code'}")
    if DESKTOP_COPY.is_dir():
        for source in [target, *sorted((ROOT / "docs" / "code").glob("*.md"))]:
            shutil.copy2(source, DESKTOP_COPY / source.name)
        print(f"Updated the copy in {DESKTOP_COPY}")


if __name__ == "__main__":
    main()
