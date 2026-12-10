# `tests/conftest.py` (97 lines)

Shared fixtures and field factories for the QA Forge tests.

1 test functions.

## Code

```python
"""Shared fixtures and field factories for the QA Forge tests."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import pytest  # noqa: E402

from core import project_io  # noqa: E402
from core.models import DataType, FieldSpec, Project  # noqa: E402
from core.test_site_server import DEFAULT_SITE_ROOT, start_test_server  # noqa: E402
from core.testcase_generator import apply_generation  # noqa: E402


def int_field(name="Age", low=18, high=60, required=True):
    """INTEGER field factory."""
    return FieldSpec(name=name, data_type=DataType.INTEGER, min_value=low, max_value=high,
                     required=required)


def dec_field(name="CGPA", low=0.0, high=4.0, places=2, required=True):
    """DECIMAL field factory."""
    return FieldSpec(name=name, data_type=DataType.DECIMAL, min_value=low, max_value=high,
                     decimal_places=places, required=required)


def str_field(name="Password", low=8, high=16, required=True):
    """STRING field factory."""
    return FieldSpec(name=name, data_type=DataType.STRING, min_length=low, max_length=high,
                     required=required)


def email_field(name="Email", low=None, high=None, required=True):
    """EMAIL field factory."""
    return FieldSpec(name=name, data_type=DataType.EMAIL, min_length=low, max_length=high,
                     required=required)


def enum_field(name="Program", values=("BSCS", "BSSE", "BSIT"), required=True):
    """ENUM field factory."""
    return FieldSpec(name=name, data_type=DataType.ENUM, allowed_values=list(values),
                     required=required)


def copy_project(project: Project) -> Project:
    """Deep copy of a project through its JSON form."""
    return Project.from_dict(project.to_dict())


@pytest.fixture(scope="session")
def test_site():
    """The local test website (no internet needed)."""
    server = start_test_server(DEFAULT_SITE_ROOT)
    yield server
    server.stop()


@pytest.fixture(scope="session")
def _demo_base():
    return project_io.build_demo_project(with_website=False)


@pytest.fixture(scope="session")
def _full_demo_base():
    return project_io.build_demo_project(with_website=True)


@pytest.fixture
def demo_project(_demo_base):
    """Demo project: 7 requirements, 57 test cases and the sample gap result."""
    return copy_project(_demo_base)


@pytest.fixture
def full_demo(_full_demo_base):
    """Demo project including a website check of the local test site."""
    return copy_project(_full_demo_base)


@pytest.fixture
def demo_requirements():
    """Demo project with requirements only (no test cases, no gap result)."""
    project = Project(name="Demo")
    project_io.add_demo_requirements(project)
    return project


@pytest.fixture
def generated_project(demo_requirements):
    """Demo requirements plus generated test cases."""
    apply_generation(demo_requirements)
    return demo_requirements
```
