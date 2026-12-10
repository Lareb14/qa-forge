# `tests/test_integration.py` (71 lines)

Full pipeline without the UI (Section 15.3).

1 test functions.

## Code

```python
"""Full pipeline without the UI (Section 15.3)."""
from __future__ import annotations

import io

from openpyxl import load_workbook

from core import (bva, decision_table as dt, ep, exporter_excel, gap_checker, project_io,
                  website_checker)
from core import test_import
from core.models import Project, Verdict
from core.parser import EXAMPLE_TEXT, parse_requirements
from core.testcase_generator import (apply_generation, requirement_from_field,
                                     requirement_from_table)


def test_full_pipeline(test_site):
    # 1. parse the 5 example lines
    parsed = parse_requirements(EXAMPLE_TEXT)
    assert parsed.errors == [] and len(parsed.fields) == 5
    project = Project(name="Student Registration System")
    for spec, sentence in zip(parsed.fields, parsed.sentences):
        project.add_requirement(requirement_from_field(spec, text=sentence, source="english"))

    # 2. add the Login and Scholarship decision tables
    login = dt.build_table("Login", project_io.LOGIN_CONDITIONS, project_io.LOGIN_ACTIONS,
                           project_io.LOGIN_RULES)
    scholarship = dt.build_table("Scholarship", project_io.SCHOLARSHIP_CONDITIONS,
                                 project_io.SCHOLARSHIP_ACTIONS, project_io.SCHOLARSHIP_RULES)
    project.add_requirement(requirement_from_table(login))
    project.add_requirement(requirement_from_table(scholarship))
    assert len(project.requirements) == 7
    assert len(login.simplified_rules) == 3 and len(scholarship.simplified_rules) == 5

    # 3. generate the analysis
    fields = [spec for req in project.requirements for spec in req.fields]
    points = [point for spec in fields for point in bva.generate_bva(spec)]
    classes = [ep_class for spec in fields for ep_class in ep.generate_ep(spec)]
    assert len(points) == 18 and len(classes) == 29
    assert all(point.reason for point in points) and all(c.reason for c in classes)

    # 4. generate test cases
    assert apply_generation(project) == 57
    assert len(project.test_cases) == 57

    # 5. read the sample file and check gaps
    sample = project_io.SAMPLE_TESTS_PATH
    imported = test_import.read_tests(file_bytes=sample.read_bytes(), file_name=sample.name,
                                      known_names=gap_checker.known_names(project))
    assert imported.errors == [] and len(imported.tests) == 16
    project.gap_result = gap_checker.check_gaps(project, imported.tests, None, "robust",
                                                source_name=sample.name)
    assert project.gap_result.coverage_pct == 30.5
    assert project.gap_result.verdict == Verdict.BAD
    assert len(project.gap_result.mismatches) == 1

    # 6. check the test page on the local test server
    check = website_checker.check_website(test_site.url)
    project.add_website_check(check)
    assert len(check.problems) == 4 and check.verdict == Verdict.BAD
    assert website_checker.total_problems(check) == 9

    # 7. export Excel
    workbook = load_workbook(io.BytesIO(exporter_excel.export_excel(project)))
    assert len(workbook.sheetnames) == 10
    assert workbook.sheetnames == list(exporter_excel.SHEET_ORDER)

    # 8. save and reload
    reloaded = project_io.load(project_io.save(project))
    assert reloaded == project
```
