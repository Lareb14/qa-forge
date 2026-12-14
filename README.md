# 🧪 QA Forge: Automatic Test Analysis & Test Case Generator

> **Type a rule. Get your test cases.**

QA Forge is a web app (Python + Flask backend, HTML / CSS / JavaScript frontend) for software testers and students of
Software Verification & Validation. You type a rule such as `Age: 18 to 60` and the tool works
out the test values for you with Boundary Value Analysis (BVA), Equivalence Partitioning (EP)
and Decision Table Testing, each with a short reason. It can then compare your own test cases
with the generated ones to show what you missed, check a web page for broken links, missing
image descriptions and load time, and export everything to one formatted Excel workbook.
Version 2.0 · Course: Software Verification & Validation (SVV).

## Features

1. **Test case generator** – turns rules into test values with EP, BVA and decision tables,
   with a reason for every value.
2. **Test gap checker** – compares your own test cases with the generated values and lists
   what is missing, e.g. "You tested 18 but not 17 (Min-1)."
3. **Website checker** – opens one web page and reports broken links, images without alt text,
   load time and page-quality mistakes (accessibility, HTML, security, SEO).
4. **Excel export** – downloads test cases, gap results and website results as one formatted
   workbook.

### Highlight features

| Feature | What it does |
|---|---|
| One-line rules | Type `Age: 18 to 60` or "Password must be 8 to 16 characters" and the tool understands it. |
| Reasons for every value | "17 is just below the lowest allowed value (18). It should be rejected." |
| Visual BVA number line | Interactive chart with the valid (green) and invalid (red) zones and every edge value. |
| Decision table simplification | Merges rules with don't-care (–) values, e.g. "8 rules → 5 rules". |
| Gap checker | Coverage score, missing values, untested groups and wrong expected results. |
| Website checker | Checks every link and image on a page and times the page load. |
| One-click Excel | A styled workbook with up to 10 sheets. |

## Screenshots

Placeholders – add your own screenshots to `docs/screenshots/`:

| Page | File |
|---|---|
| Home | `docs/screenshots/home.png` |
| Requirements | `docs/screenshots/requirements.png` |
| Analysis (BVA number line) | `docs/screenshots/analysis.png` |
| Test Cases | `docs/screenshots/test_cases.png` |
| Gap Checker | `docs/screenshots/gap_checker.png` |
| Website Checker | `docs/screenshots/website_checker.png` |
| Export | `docs/screenshots/export.png` |

## Live site and code

- **Live site:** https://qa-forge-flame.vercel.app (nothing to install, open it in a browser)
- **Code on GitHub:** https://github.com/Lareb14/qa-forge

The live site is hosted on Vercel. Every push to the `main` branch on GitHub is built and put
live by Vercel on its own.

## Technology stack

| Part | What is used | Where |
|---|---|---|
| Backend language | Python 3.10+ | `server.py`, `core/`, `web/` |
| Web framework | Flask 3 (pages + JSON API) | `server.py`, `web/routes/` |
| Frontend structure | HTML5 with Jinja2 templates (Jinja2 comes with Flask) | `web/templates/` |
| Frontend style | Plain CSS (no Bootstrap, no Tailwind), light and dark mode | `web/static/css/` |
| Frontend behaviour | Plain JavaScript (no React, no jQuery), `fetch()` to call the API | `web/static/js/` |
| Fonts and icons | Google Fonts (Inter, Plus Jakarta Sans, JetBrains Mono, Material Symbols) | loaded in `theme.css` |
| Excel export | openpyxl | `core/exporter_excel.py` |
| Help texts | markdown (turns Markdown text into HTML) | `web/texts.py` |
| Website checker | Python standard library (`urllib`, `html.parser`) + certifi for HTTPS | `core/website_checker.py`, `core/html_scanner.py` |
| Data storage | No database: JSON files on the server + a copy in the browser (localStorage) | `web/store.py`, `core/project_io.py` |
| Tests | pytest + pytest-cov (493 automated tests) | `tests/` |
| Code quality | pylint | `.pylintrc` |
| Hosting | Vercel (live site), gunicorn for other Linux hosts (`Procfile`) | – |
| Version control | Git + GitHub | – |

**Every kind of code has its own files.** Python is only in `.py` files, HTML only in
`web/templates/*.html`, CSS only in `web/static/css/*.css` and JavaScript only in
`web/static/js/*.js`. The HTML files hold no `<style>` blocks, no `style="..."` and no script
code; they only link the CSS and JavaScript files.

**How one click travels:** button in the HTML → JavaScript calls `api()` (in `common.js`) →
Flask route in `web/routes/` → function in `core/` → JSON answer → JavaScript draws the result
on the page.

## Installation and run

### Easiest way on Windows (from the zip file)

1. Install Python 3.11 or newer from https://www.python.org/downloads/ and tick
   **"Add python.exe to PATH"** during the installation.
2. Unzip the project and open the `QA Forge` folder.
3. Double-click **`run.bat`**. The first run needs internet and takes a few minutes (it installs
   Flask and the other packages into a `venv` folder). Later runs start in a few seconds.
4. The app opens in the browser at http://localhost:5000. Keep the black window open while you
   use the app; close it to stop the app.

The same steps, in simple words, are in `HOW_TO_RUN.txt`.

### By hand (any system)

Python 3.10 or newer is required.

```
# Windows
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python server.py

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 server.py

# Tests
pytest -v
pytest --cov=core --cov-report=html
pylint core web server.py
```

Then open http://localhost:5000 in your browser (on Windows you can simply double-click
`run.bat`). It runs locally: no database, no login and no cloud service.

## How to use

The main workflow has 5 steps, shown as a stepper at the top of each workflow page:

`① Requirements → ② Analysis → ③ Test Cases → ④ Gap Check → ⑤ Export`

**Quick start:** open **Requirements** and click **Load demo** (Student Registration System),
or click **Try a quick rule** on the Home page, type a rule and click Generate.

1. **Requirements** – add rules in one of three ways: the **Form Builder** (title, field, type,
   limits), **Plain English** (type one rule per line, click *Understand Requirements*, fix the
   preview table, click *Confirm & Add*), or the **Decision Table** builder (2–4 yes/no
   conditions, 1–6 actions, choose an action for every rule).
2. **Analysis** – pick a requirement and see its plain summary, the BVA edge values with a
   number line, the EP groups as cards, and the decision table (classic and simplified).
3. **Test Cases** – click **⚡ Generate Test Cases**. Filter and search the table, edit the
   scenario / expected / reason, open a test case to see its steps, add manual test cases.
4. **Gap Check** – paste or upload your own test cases (or click *Try sample file*), then
   **🔎 Check for Gaps**. You get a coverage score, the missing values, untested groups, wrong
   expected results and rows that could not be matched.
5. **Export** – tick the sections and download the Excel workbook.

**Website Checker** (standalone tool, not part of the stepper): enter an address and click
**🌐 Check Website**, or click **🧪 Try the built-in test page** to check a small local page
with deliberate problems (no internet needed). Its results also go into the Excel export.

**Projects:** open the **Project** menu (top right) to name the project, start a new one or load the demo. Work is saved automatically.

## Supported rule formats

Parsing ignores capital letters, extra spaces and a trailing full stop. The parser is
rule-based (regular expressions only, no AI service).

### Short form: `<Field>: <rule>`

| # | Pattern | Example | Result |
|---|---|---|---|
| S1 | `<F>: A to B` / `<F>: A-B` | `Age: 18 to 60` | INTEGER 18–60 (DECIMAL if A or B contains ".") |
| S2 | `<F>: A to B characters` / `chars` | `Password: 8 to 16 characters` | STRING length 8–16 |
| S3 | `<F>: at least A` / `min A` | `Quantity: at least 1` | min = 1, no max |
| S4 | `<F>: at most B` / `max B` | `Discount: max 50` | max = 50, no min |
| S5 | `<F>: email` | `Email: email` | EMAIL |
| S6 | `<F>: one of X, Y, Z` / `<F>: X \| Y \| Z` | `Program: BSCS \| BSSE \| BSIT` | ENUM [BSCS, BSSE, BSIT] |
| S7 | add `optional` at the end | `Middle Name: 0 to 30 characters optional` | required = False |

### Sentence form

Accepted verbs: must / should / shall / has to / needs to / is / cannot.

| # | Pattern | Example | Result |
|---|---|---|---|
| 1 | `<F>` must be between A and B | Age must be between 18 and 60 | INTEGER 18–60 (DECIMAL if A or B contains ".") |
| 2 | `<F>` must be from A to B / A-B / A to B | Marks must be from 0 to 100 | INTEGER 0–100 |
| 3 | `<F>` must be A to B characters [long] / between A and B characters | Password must be 8 to 16 characters | STRING length 8–16 |
| 4 | `<F>` must be at least A | Quantity must be at least 1 | min = 1, no max |
| 5 | `<F>` must be at least A characters | Username must be at least 5 characters | STRING min_length = 5 |
| 6 | `<F>` must be at most B / no more than B / cannot exceed B | Discount cannot exceed 50 | max = 50, no min |
| 7 | `<F>` must be greater than A | Salary must be greater than 0 | min = A + step (1 for integers) |
| 8 | `<F>` must be less than B | Temperature must be less than 100 | max = B − step |
| 9 | `<F>` must be a valid email [address] | Email must be a valid email | EMAIL |
| 10 | `<F>` must be one of X, Y and/or Z | Program must be one of BSCS, BSSE, BSIT | ENUM |
| 11 | `<F>` is required / mandatory | Phone is required | required = True |
| 12 | `<F>` is optional | Middle name is optional | required = False |

Negative numbers (`Temp: -10 to 40`, `-10--5`) and decimals (`between 0.00 and 4.00`) are
supported. "minimum / maximum" are synonyms for "at least / at most". The field name is the
text before the verb or colon in Title Case, without a leading "the". A line that cannot be
understood gives:
`Could not understand: "<sentence>". Try a format like "Age: 18 to 60" or "Age must be between 18 and 60".`

## Gap checker input

### Formats

**Format A – long table** (one value per row; rows with the same Test ID form one test):

```
Test ID,Field,Value,Expected
T1,Age,17,Invalid
T2,Age,18,Valid
T3,Valid Username,Yes,Login Success
T3,Valid Password,No,Login Success
```

**Format B – wide table** (one column per field or condition; each row is one test):

```
Test ID,Valid Username,Valid Password,Expected
T1,Yes,Yes,Login Success
T2,Yes,No,Show Error
```

**Format C – lines** (no header; pairs separated by `;`, expected result after `->`, `=>` or `→`):

```
Age = 17 -> Invalid
Valid Username = Yes; Valid Password = No -> Show Error
```

Input can be pasted or uploaded as `.csv` or `.xlsx` (first sheet; max 1 MB; max 1000 tests).
The delimiter (comma, tab or semicolon) is detected automatically. CSV files are read as UTF-8
(with or without BOM), falling back to cp1252.

| Column role | Accepted header names (any case; spaces, `_` and `-` ignored) |
|---|---|
| Test ID | test id, id, tc id, test case id, tc, test |
| Requirement (optional) | requirement, req, req id, requirement id |
| Field | field, field name, parameter, input field, name |
| Value | value, input, test data, data, test value, input value |
| Expected | expected, expected result, expected output, result, outcome |

### Value tokens

| Text in the value cell | Means |
|---|---|
| `(empty)` or a blank cell | the empty string |
| `(spaces)` | a single space |
| `len=8`, `length: 8`, `8 chars`, `8 characters` | STRING/EMAIL fields only: a value of that length |
| any other text | the literal value |

Expected results: Valid = valid, pass, passed, accept, accepted, success, ok, true, yes,
positive. Invalid = invalid, fail, failed, reject, rejected, error, false, no, negative. For
decision tables the text is compared with the action names. A blank expected result means
"not given". Yes/no values for conditions: yes, y, true, t, 1 / no, n, false, f, 0.

### Matching rules

- Each value name is matched to a field or decision-table condition of the selected
  requirements. With a Requirement column only that requirement is searched.
- A name that matches nothing gives warning R1 and the value is ignored. A test with no
  matched value goes to the "Not matched" list.
- A decision-table test must set all conditions of the table (otherwise warning R2). The full
  table, not the simplified one, is used.
- A BVA point is covered when a tester value equals it (numbers are compared as decimals, so
  "4.00" equals "4"; text is compared by length). An EP class is covered when a tester value is
  classified into it.
- The tool's expected result is Valid only if every given field value is valid; for a
  decision-table test it is the action of the matching rule. Differences are listed as
  "Wrong expected results" with the reason.
- Coverage = covered items ÷ all items (BVA points + EP classes + rules). ≥ 90% GOOD,
  60–89.9% WARNING, < 60% BAD.

### Example file

`samples/sample_tester_tests.csv` holds 16 tests with deliberate gaps, one wrong expected
result (T3: Age 60 expected Invalid) and one misspelt field (T15: "Agee"). With the demo
project it gives: 16 tests read, 15 matched, 18 of 59 items covered, **30.5% (BAD)**,
1 wrong expected result.

## Website checker

**What it checks** (one page only):

- **Broken links** – links that return an error such as 404 or 500, or cannot be reached.
  HEAD is tried first, then one GET when the server refuses HEAD.
- **Missing image descriptions** – images with no `alt` attribute are problems; an empty
  `alt=""` is a notice (fine for decorative images). Broken image files are also reported.
- **Load time** – the page is downloaded 1–5 times; the average is rated Fast (≤ 1 s),
  OK (≤ 3 s) or Slow.

**What it does not check:** other pages of the site (no crawling), pages that need a login,
links that only appear after JavaScript runs, a full accessibility audit, or full page-speed
analysis. `mailto:`, `tel:`, `sms:`, `javascript:`, `data:`, `ftp:` and same-page `#` links are
skipped. 401 / 403 / 429 answers are shown as "Blocked" (a warning), because the site refused
the automated check and a browser may still open the link.

**Why load time can differ from a browser:** the checker measures only the time to download
the page's HTML. It does not include images, styles or scripts, so a browser may take longer.

**Politeness and safety:** at most 8 requests at a time, a timeout on every request, the
User-Agent `QAForge/2.0 (website checker)`, only http/https addresses, and SSL verification
is never turned off. Only check sites you are allowed to test.

## Testing

```
pytest -v
pytest --cov=core --cov-report=term-missing --cov-report=html
pylint core ui
```

- No unit test uses the internet. HTTP tests use the local test server
  (`core/test_site_server.py`) or a fake fetcher. Tests marked `@pytest.mark.network` are
  skipped by default (`addopts = -m "not network"` in `pytest.ini`).
- Targets: all tests pass, coverage of `core/` ≥ 85%, pylint ≥ 8.5/10.
- Evidence (pytest output, coverage HTML, pylint output) is saved in `docs/evidence/`.
- Acceptance testing: see [docs/UAT_Checklist.md](docs/UAT_Checklist.md).

### Test results

| Check | Result |
|---|---|
| PyTest | 444 passed, 0 failed (no internet used) |
| Coverage of `core/` | 99% (target: 85%) |
| Pylint (`pylint core web server.py`) | 10.00/10 (target: 8.5) |

The full outputs are in `docs/evidence/` (`pytest_output.txt`, `pylint_output.txt`, `coverage_html/`).

### Code review checklist (verification)

- [ ] Naming: modules, functions and variables have clear, consistent names.
- [ ] Docstrings: every public function and class has one; type hints are used everywhere.
- [ ] No Flask import inside `core/` (the logic knows nothing about the web).
- [ ] No duplicated logic: the classifier is the single source of expected results.
- [ ] Error handling: user-triggered actions are wrapped and show a friendly message.
- [ ] Timeouts on all network calls.
- [ ] No magic numbers: constants are defined at the top of each module.
- [ ] Requirement review: every requirement of the specification maps to at least one test.

### System test cases (manual, through the UI)

| ID | Scenario | Steps | Expected |
|---|---|---|---|
| ST-01 | Quick try | Home → Try a quick rule → Generate with "Age: 18 to 60" | Summary lines and 12 test cases with reasons |
| ST-02 | Add integer requirement | Form: Age, Integer, 18, 60 → Add | REQ card appears, toast shown |
| ST-03 | Min > Max error | Form: Min 60, Max 18 → Add | V6 message, nothing added |
| ST-04 | Parse English + short form | Try example → Understand → Confirm | 5 requirements added |
| ST-05 | Unknown sentence | Type "Make it nice" → Understand | "Could not understand..." error |
| ST-06 | BVA chart | Analysis → Age → BVA tab | 6 points with reasons, number line with green zone |
| ST-07 | EP cards | Analysis → Email → EP tab | 7 class cards, 1 green |
| ST-08 | Decision table | Build the Login table | 4 rules, simplified to 3 |
| ST-09 | 5th condition blocked | Try to add a 5th condition | Add button disabled / V17 shown |
| ST-10 | Generate test cases | Test Cases → Generate (demo) | 57 TCs listed, chips show counts |
| ST-11 | Filter and search | Filter Technique = BVA; search "61" | Only matching rows |
| ST-12 | Manual test case | Add a manual TC | Appears with technique MANUAL |
| ST-13 | Gap check with sample | Gap Checker → Try sample file → Check | 30.5%, red banner, "You tested 18 but not 17 (Min-1)." |
| ST-14 | Wrong expected found | Open the Wrong expected results tab | T3 Age = 60 listed with reason |
| ST-15 | Unmatched field | Open the Not matched tab | T15 "Agee" listed |
| ST-16 | Gap upload .xlsx | Upload the sample saved as .xlsx | Same result as ST-13 |
| ST-17 | Bad gap input | Paste "hello world" → Check | V28 shown |
| ST-18 | Website test page | Website Checker → Try the built-in test page | 2 broken links, 1 broken image, 1 missing alt, 5 page-quality problems, verdict BAD |
| ST-19 | Website bad address | Enter "ftp://x.com" | V32 shown |
| ST-20 | Website real site | Check https://example.com | Result within 30 s, load time shown |
| ST-21 | Excel export | Export → Excel (demo) | File downloads, 10 sheets, formatted |
| ST-22 | Save/Open project | Save JSON → New → Open JSON | Same data restored, incl. gap and website results |
| ST-23 | Delete requirement | Delete a REQ with TCs → confirm | REQ and its TCs removed, gap result cleared |
| ST-24 | Empty states | New project → visit each page | Helpful empty state on each |

## Project structure

```
autotestgen/
├── server.py                   # Flask app: serves the pages, registers the API routes
├── run.bat                     # Windows: double-click to install and start
├── HOW_TO_RUN.txt              # Short start guide for the zip file
├── requirements.txt
├── README.md
├── pytest.ini                  # testpaths = tests ; markers = network
├── .pylintrc                   # max-line-length = 110
├── core/                       # Pure Python testing logic (no web code)
│   ├── __init__.py
│   ├── models.py               # Dataclasses
│   ├── validators.py           # Input validation + error messages
│   ├── parser.py               # Plain-English + short-form parser
│   ├── bva.py                  # Boundary Value Analysis
│   ├── ep.py                   # Equivalence Partitioning
│   ├── decision_table.py       # Decision tables + simplification
│   ├── testcase_generator.py   # Test case generation
│   ├── test_import.py          # Reading pasted/uploaded tester test cases
│   ├── classifier.py           # Value -> EP class / expected result
│   ├── gap_checker.py          # Gap analysis
│   ├── html_scanner.py         # Finds links and images in HTML
│   ├── website_checker.py      # Fetches page, checks links, load time
│   ├── test_site_server.py     # Local test website for demo + tests
│   ├── exporter_excel.py       # Excel export
│   └── project_io.py           # JSON save/load, demo project
├── web/                        # Web layer
│   ├── store.py                # One project per browser + JSON answer helpers
│   ├── view.py                 # Status texts and table helpers
│   ├── texts.py                # Help texts (Markdown)
│   ├── routes/                 # BACKEND API (Flask), one file per page
│   │   ├── project.py          # Whole project + Quick Try page
│   │   ├── requirements.py
│   │   ├── analysis.py
│   │   ├── test_cases.py
│   │   ├── gap.py
│   │   ├── website.py
│   │   └── export.py
│   ├── templates/              # FRONTEND: HTML (base.html + one file per page)
│   └── static/
│       ├── css/                # FRONTEND: theme.css (colours), app.css (layout),
│       │                       #   effects.css (animations), home.css, sync.css
│       └── js/                 # FRONTEND: common.js (shared), mode.js (light / dark),
│                               #   effects.js + one file per page
├── samples/
│   ├── demo_project.json       # Demo project (python -m core.project_io --build-demo)
│   ├── sample_tester_tests.csv # Tester test cases with deliberate gaps
│   └── test_site/              # Pages served by test_site_server.py
│       ├── index.html
│       ├── about.html
│       └── images/ logo.png, photo.png, divider.png
├── docs/
│   ├── CODE_GUIDE.md           # Every code file, what it is for, its functions
│   ├── code/                   # One Markdown file per code file, with the full code
│   ├── make_code_guide.py      # Writes CODE_GUIDE.md and code/ again
│   ├── UAT_Checklist.md
│   └── evidence/               # pytest, coverage and pylint output
└── tests/
    ├── conftest.py             # Shared fixtures (incl. the local test site)
    ├── test_validators.py
    ├── test_parser.py
    ├── test_bva.py
    ├── test_ep.py
    ├── test_decision_table.py
    ├── test_testcase_generator.py
    ├── test_test_import.py
    ├── test_classifier.py
    ├── test_gap_checker.py
    ├── test_html_scanner.py
    ├── test_website_checker.py
    ├── test_exporter_excel.py
    ├── test_project_io.py
    └── test_integration.py
```

## Design decisions and assumptions

Where the specification was silent, the simplest behaviour that fits the rest was chosen:

- **Page-quality audit (user request, beyond Section 9).** `core/page_audit.py` reads the page
  HTML for mistakes the link check cannot see (labels, button text, duplicate ids, broken
  same-page links, broken CSS/JS files, mixed content, missing title/lang/viewport, security
  headers). Findings are stored in `WebsiteCheck.issues` with a severity of problem, warning or
  tip; problems and warnings count towards the verdict, tips do not. `problems` and `warnings`
  keep their Section 9.5 meaning (links and images). The export gets a tenth sheet,
  "Website Issues". The check can be turned off under Options.
- **Look and name (user request).** The app is shown as **QA Forge** (the project-file id stays
  `AutoTestGen` so older saved projects still open). The UI departs from the look described in
  spec Section 12: a white theme with one blue accent (light mode is the default), the menu down the left
  side, a turning 3D cube with orbit rings on Home,
  glass cards on a softly glowing background, large headings, pill buttons and gentle motion
  (rise-in, button sheen, parts that fade in on scroll; see `web/static/css/effects.css`), a
  dark / light mode switch (round button at the right of the top bar; every CSS colour is a
  variable in `web/static/css/theme.css`), a
  navigation bar at the top instead of a sidebar (project actions are in the Project
  menu on the right), Material icons instead of emoji. The sidebar checklist and the Home
  "How it works" strip were removed and the Test Cases filters are folded; all functionality
  is unchanged.
- **Backend and frontend are separate.** The backend is Python with Flask (`server.py`,
  `web/routes/`): it serves the pages and answers the browser with JSON. The frontend is plain
  HTML (`web/templates/`), CSS (`web/static/css/`) and JavaScript (`web/static/js/`), with no
  frontend framework. Charts (number line, bars, donut) are drawn with SVG and CSS. Each
  browser gets its own project, which is also written to `instance/sessions/`, so a page
  refresh or a server restart does not lose the work. The colour mode is stored in the browser.
- **Workflow bar.** The 5-step bar is shown on the workflow pages. The Gap Checker shows it
  only when you arrive with the "Next" button; opened from the top menu it is a standalone
  tool, like the Website Checker.
- **Website Checker speed test.** The website is checked once. Only the page download is
  repeated to measure the speed ("Speed test repeats", default 1, up to 5).

- Editing a requirement removes its generated test cases and clears the last gap check, because
  they no longer match the rule; the page asks the user to generate again.

- **Test case ids.** On every generation the generated test cases are renumbered, starting
  after the highest manual test case id (TC-001 when there are no manual test cases). Manual
  test cases keep their ids.
- **Same name in several requirements.** In the gap checker a field or condition name that
  exists in more than one requirement is matched to the first requirement (unless a
  Requirement column is given).
- **Length tokens.** A literal value that looks like a length token (e.g. the 7-character
  text "8 chars") is read as a length for STRING/EMAIL fields. This is accepted because
  testers usually describe lengths that way.
- **EMAIL fields with length limits.** Their boundary values are email-shaped strings of the
  required length (not the plain "Test1234" pattern), so only the length decides the result.
  Lengths too short to be a real address (under 6 characters) are Invalid.
- **Required STRING with minimum length 1.** There is no separate "Too short" class, because
  its only member (the empty string) is already the "Empty" class.
- **"Phone is required" / "… is optional".** These sentences only update a field that was
  already parsed in the same batch; on their own they give a "Could not understand" error.
- **Wide format (B).** Columns that match no field or condition name are ignored (they are
  usually notes), instead of producing warnings.
- **Extra model attributes.** A few attributes were added to the models of Section 4:
  `GapResult.warnings` and `GapResult.banner`, `FieldCoverage.note`,
  `TesterTest.requirement` and `TesterTest.value_rows`, `WebsiteCheck.warnings` and
  `WebsiteCheck.notes`, `LinkResult.occurrences`, `ImageResult.error`.
- **"No tests for … at all."** This extra line is stored in `FieldCoverage.note` and shown
  first in the field's group, so it does not change the item counts.
- **Images are not de-duplicated.** Every `<img>` occurrence gets its own alt-text check; the
  image file itself is requested once per URL.
- **Stored enum values.** Expected, priority, type and coverage values are stored as display
  text ("Valid", "High", "Positive", "Covered").
- **Standard library.** A few standard-library modules beyond the list in the specification
  are used where unavoidable: `enum`, `typing`, `types`, `html`, `sys`, `zlib`, `struct`.
- **Decision-table don't-cares.** A test case generated from a simplified rule uses Yes for a
  don't-care condition.
- **Website summary.** Counts are written with correct singular/plural forms
  ("1 broken image").
- **Version 1.0 projects.** Runs, bugs and old result data are skipped when a 1.0 file is
  opened; requirements and test cases are kept.
