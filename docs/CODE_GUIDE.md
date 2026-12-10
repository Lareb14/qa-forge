# QA Forge - Code Guide

This file lists every Python file of the project, what it is for, and its main
functions and classes. It is generated from the docstrings in the code by
`docs/make_code_guide.py`, so run that script again after changing the code.
The folder `docs/code/` holds one separate Markdown file per Python file,
with the full code.

Total: 12403 lines of Python in 44 files.

## How to run

```
venv\Scripts\python -m streamlit run app.py
```

Tests: `venv\Scripts\python -m pytest -q`
Lint: `venv\Scripts\python -m pylint core ui app.py`

## How the code is organised

- `app.py` starts the app: page setup, colour mode, top bar and navigation.
- `core/` holds all logic (reading rules, generating test cases, gap check,
  website check, Excel export). It does not import Streamlit.
- `ui/` holds everything the user sees: `styles.py` (theme and CSS),
  `components.py` (shared pieces), `state.py` (session data) and `pages/`
  (one file per page).
- `tests/` holds the automated tests.

## Entry point

### `app.py` (195 lines)

QA Forge entry point: page config, theme CSS, top bar and navigation.

| Name | Kind | What it does |
|---|---|---|
| `build_pages` | function | Create the st.Page objects, grouped as in the specification. |
| `topbar_logo` | function | Logo block: app mark and name. |
| `sidebar_project_name` | function | Editable project name. |
| `topbar_navigation` | function | Navigation links in workflow order; the active page is highlighted. |
| `_open_project_file` | function | Handle the Open (.json) uploader. |
| `_new_project_button` | function | New: asks for confirmation when the current project has data. |
| `_load_demo_button` | function | Load Demo: asks for confirmation when the current project has data. |
| `project_menu` | function | Project menu (a popover): name, New, Load Demo, Save and Open. |
| `current_mode` | function | Return the colour mode of the app (one setting shared by every open tab). |
| `apply_streamlit_theme` | function | Make the built-in widgets (inputs, tables, menus) follow the colour mode. |
| `mode_toggle` | function | Round button in the top bar that switches between dark and light mode. |
| `show_flash` | function | Show messages that were queued before a rerun. |
| `main` | function | Configure the page, draw the top bar and run the selected page. |

## Logic (core/)

### `core/bva.py` (254 lines)

Boundary Value Analysis (Section 6.1) and shared value helpers.

| Name | Kind | What it does |
|---|---|---|
| `is_number_type` | function | Return True for INTEGER and DECIMAL fields. |
| `is_length_type` | function | Return True for STRING and EMAIL fields (their limits are lengths). |
| `step_of` | function | Return the step size: 1 for integers and lengths, 10^-places for decimals. |
| `to_decimal` | function | Convert a number to Decimal without float noise. |
| `limits_of` | function | Return (min, max) as Decimals: values for numbers, lengths for strings. |
| `to_number` | function | Convert a Decimal to the stored value type (int, or float for decimals). |
| `format_number` | function | Format a number for display ('18', or '4.00' for a 2-place decimal). |
| `make_string` | function | Build a readable string of the given length from the 'Test1234' pattern. |
| `make_email` | function | Build an email-shaped string of the given length (plain text if too short). |
| `make_value_of_length` | function | Build a test value of the given length for a STRING or EMAIL field. |
| `display_value` | function | Return the text used for a value everywhere: (empty), (spaces) or the value. |
| `article` | function | Return 'An' for numbers that start with a vowel sound (8, 11, 18, 80...). |
| `_candidates` | function | Return the (label, value) candidates in table order, before de-duplication. |
| `_dedupe` | function | Keep one point per value; a boundary label wins over an inner label. |
| `_number_point` | function | Build a BVA point of a numeric field. |
| `_length_point` | function | Build a BVA point of a STRING or EMAIL field (the edge is a length). |
| `generate_bva` | function | Return the boundary values of a field. |
| `source_label` | function | Return the long label of a point, e.g. 'Min-1 (just below lower limit)'. |
| `point_length_or_value` | function | Return what a tester value is compared with: the number, or the length. |

### `core/classifier.py` (177 lines)

Classify a value against a field rule (Section 8.3).

| Name | Kind | What it does |
|---|---|---|
| `Classification` | class | Result of classifying one value. |
| `_result` | function | Build a Classification; the class is looked up by name (None if absent). |
| `parse_number` | function | Return the text as a finite Decimal, or None when it is not a number. |
| `_classify_number` | function | INTEGER / DECIMAL rules, in the order of the specification. |
| `_length_note` | function | Return (inside, note) for the length of a value. |
| `_classify_string` | function | STRING rules, in the order of the specification. |
| `_classify_email` | function | EMAIL rules, in the order of the specification. |
| `_classify_enum` | function | ENUM rules, in the order of the specification. |
| `classify` | function | Return the EP class, expected result and a short note for a value. |

### `core/decision_table.py` (153 lines)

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

### `core/ep.py` (233 lines)

Equivalence Partitioning (Section 6.2).

| Name | Kind | What it does |
|---|---|---|
| `_valid` | function | Build a valid class (the id and field id are filled in later). |
| `_invalid` | function | Build an invalid class (the id and field id are filled in later). |
| `nominal_value` | function | Return the fixed 'middle' representative of a range. |
| `_range_text` | function | Return the plain range text of the valid class ('18 ≤ Age ≤ 60'). |
| `_number_classes` | function | Classes of an INTEGER or DECIMAL field. |
| `_string_classes` | function | Classes of a STRING field (based on the length). |
| `_email_classes` | function | Classes of an EMAIL field. |
| `_enum_classes` | function | Classes of an ENUM field: one valid class per allowed value. |
| `generate_ep` | function | Return the equivalence classes of a field, numbered EC1, EC2 ... in order. |
| `valid_representative` | function | Return the representative of the first valid class ('' when there is none). |

### `core/exporter_excel.py` (362 lines)

Excel export with openpyxl (Section 10).

| Name | Kind | What it does |
|---|---|---|
| `status_color` | function | Return the fill color of a status text (None when it is not a status). |
| `export_file_name` | function | Return QAForge_<ProjectName>_<YYYYMMDD_HHMM>.xlsx. |
| `available_sections` | function | Return which sections have data to export. |
| `_write_header` | function | Write a styled header row (bold white on indigo). |
| `_write_rows` | function | Write data rows with borders, wrapping and status fills; return the next row. |
| `_fit_columns` | function | Fit the column widths to their content (at most 60). |
| `_table_sheet` | function | Create a sheet with one main table: frozen header, auto-filter, fitted columns. |
| `_summary_sheet` | function | Write the Summary sheet. |
| `_requirement_rows` | function | Rows of the Requirements sheet (one per field or decision table). |
| `_analysis_rows` | function | Rows of the BVA Analysis and EP Analysis sheets. |
| `_decision_table_sheet` | function | Write every decision table in classic format, followed by its simplified table. |
| `_test_case_rows` | function | Rows of the Test Cases sheet. |
| `_gap_sheet` | function | Write the Gap Check sheet: main table, wrong expected results, not matched. |
| `_website_sheets` | function | Write the Website Links, Website Images and Website Issues sheets. |
| `export_excel` | function | Return the project as a formatted .xlsx workbook. |

### `core/gap_checker.py` (467 lines)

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

### `core/html_scanner.py` (186 lines)

Finds the links and images of an HTML page (Section 9.3).

| Name | Kind | What it does |
|---|---|---|
| `FoundLink` | class | One link found on the page. |
| `FoundImage` | class | One image found on the page (``alt`` is None when the attribute is absent). |
| `PageScan` | class | Everything the scanner found on a page. |
| `host_key` | function | Return the host of a URL in lower case without a leading 'www.'. |
| `is_external` | function | Return True when the URL points to a different host than the page. |
| `skip_reason` | function | Return why a raw href is not checked ('' when it should be checked). |
| `absolute_url` | function | Make a raw href absolute and remove the fragment. |
| `_Scanner` | class | HTML parser that collects the title, links and images. |
| `scan` | function | Return the title, links and images of an HTML page. |

### `core/models.py` (518 lines)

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

### `core/page_audit.py` (462 lines)

Static quality audit of one HTML page.

| Name | Kind | What it does |
|---|---|---|
| `FoundResource` | class | A stylesheet or script file that the page loads. |
| `AuditResult` | class | Issues found in the HTML plus the resource files to check. |
| `_Facts` | class | What the parser saw on the page. |
| `is_local` | function | Return True for localhost / loopback addresses (test servers). |
| `_clean` | function | Join text parts and collapse white space. |
| `_Auditor` | class | HTML parser that collects facts and reports element-level issues. |
| `_head_issues` | function | Add the issues of the document head (doctype, title, lang, meta tags). |
| `_heading_issues` | function | Add the issues of the heading structure. |
| `_body_issues` | function | Add the issues that need the whole page: ids, same-page links, labels. |
| `_transport_issues` | function | Add the issues of the connection: HTTPS and security headers. |
| `_limit` | function | Keep at most MAX_PER_RULE issues per rule and say how many were left out. |
| `sort_issues` | function | Sort issues: problems first, then warnings, then tips; by line inside each. |
| `audit` | function | Return the quality issues of an HTML page and the files it loads. |

### `core/parser.py` (230 lines)

Plain-English and short-form requirement parser (Section 5.2).

| Name | Kind | What it does |
|---|---|---|
| `ParseResult` | class | Result of parsing a block of requirement text. |
| `clean_field_name` | function | Strip a leading 'the' and convert the name to Title Case. |
| `split_sentences` | function | Split the text into requirement sentences (one per line or sentence). |
| `_places` | function | Return the number of decimal places needed for the given numbers. |
| `_number_spec` | function | Build an INTEGER or DECIMAL field (DECIMAL when a number contains '.'). |
| `_string_spec` | function | Build a STRING field with length limits (None if a length is not whole). |
| `_enum_spec` | function | Build an ENUM field from 'X, Y and Z' or 'X / Y / Z'. |
| `_parse_rule` | function | Turn the rule part of a sentence or short form into a FieldSpec. |
| `_strip_be` | function | Remove a leading 'be' / 'have' / 'contain' and filler words from the rule. |
| `_parse_sentence` | function | Parse one sentence. |
| `parse_requirements` | function | Parse one or more requirements written in plain English or short form. |

### `core/project_io.py` (181 lines)

Project save/load as JSON and the demo project builder (Sections 11 and 14).

| Name | Kind | What it does |
|---|---|---|
| `ProjectFileError` | class | Raised when a file is not a valid QA Forge project. |
| `new_project` | function | Return an empty project. |
| `save` | function | Return the project as JSON text (with the app name and version). |
| `_repair_counters` | function | Make sure the id counters are past every id that is already used. |
| `load_with_info` | function | Load a project from JSON text; return (project, info message). |
| `load` | function | Load a project from JSON text. Raises ``ProjectFileError`` on failure. |
| `add_demo_requirements` | function | Add the seven demo requirements (five field rules and two decision tables). |
| `build_demo_project` | function | Build the demo project: requirements, test cases, gap result and website check. |
| `write_demo_file` | function | Build the demo project and write it to ``samples/demo_project.json``. |
| `load_demo` | function | Load the demo project file (building it first when it is missing). |
| `main` | function | Command line entry point: ``--build-demo`` rebuilds the demo project. |

### `core/test_import.py` (324 lines)

Reading the tester's own test cases (Section 8.2).

| Name | Kind | What it does |
|---|---|---|
| `ImportResult` | class | Result of reading the tester's test cases. |
| `normalize_name` | function | Normalise a column or field name: lower case without spaces, _ and -. |
| `column_role` | function | Return the role of a header cell (test id, field, value ...) or None. |
| `parse_yes_no` | function | Return True / False for a yes/no value, or None when it is neither. |
| `parse_expected` | function | Return VALID / INVALID for an expected-result word, or None. |
| `resolve_value` | function | Turn a value cell into the real value (handles the special tokens). |
| `decode_bytes` | function | Decode CSV bytes as UTF-8 (with or without BOM), falling back to cp1252. |
| `detect_delimiter` | function | Detect the delimiter (comma, tab or semicolon); fall back to a comma. |
| `_text_rows` | function | Split pasted text / CSV into (row number, cells); blank rows are dropped. |
| `_cell_text` | function | Convert an Excel cell value to text ('18' rather than '18.0'). |
| `_xlsx_rows` | function | Read the first sheet of an .xlsx file into (row number, cells). |
| `_parse_lines` | function | Format C: one test per line, 'Field = value; Field = value -> Expected'. |
| `_group_tests` | function | Join rows with the same test id into one test (row order kept). |
| `_cell` | function | Return the cell at ``index`` ('' when it is missing). |
| `_parse_table` | function | Formats A and B: a table whose first non-empty row is the header. |
| `read_tests` | function | Read the tester's test cases from pasted text or an uploaded file. |

### `core/test_site_server.py` (197 lines)

Local test website for the demo and the tests (Section 9.7).

| Name | Kind | What it does |
|---|---|---|
| `make_png` | function | Return a tiny valid PNG of one color (standard library only). |
| `build_test_site` | function | Create the test site files (pages and tiny PNG images) when missing. |
| `_make_handler` | function | Return a request handler class that serves ``root``. |
| `TestServer` | class | A running local test site with ``.url`` and ``.stop()``. |
| `start_test_server` | function | Start the test site on 127.0.0.1 in a daemon thread (port 0 = any free port). |

### `core/testcase_generator.py` (368 lines)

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

### `core/validators.py` (320 lines)

Input validation and the exact error messages (Section 13).

| Name | Kind | What it does |
|---|---|---|
| `_is_whole` | function | Return True when the value is missing or a whole number. |
| `validate_title` | function | V1: the requirement title must not be empty. |
| `validate_field_name` | function | V2-V4: the field name is required, at most 40 chars and unique. |
| `_validate_number_field` | function | V5-V8 for INTEGER and DECIMAL fields. |
| `_validate_length_limits` | function | V9-V12 for STRING (limits required) and EMAIL (limits optional). |
| `validate_allowed_values` | function | V13-V15 for ENUM fields. |
| `validate_field` | function | Validate one field (V2-V15) and return every error, not just the first. |
| `validate_requirement` | function | Validate the Form Builder input: title (V1) plus the field (V2-V15). |
| `validate_decision_table` | function | V16-V20: check the conditions, actions and (optionally) the rules. |
| `validate_english_text` | function | V21: the plain-English box must not be empty. |
| `validate_can_generate` | function | V22: there must be at least one requirement before generating. |
| `validate_export` | function | V23: there must be something to export. |
| `format_size` | function | Return a size such as '1 MB' or '512 KB'. |
| `validate_upload` | function | V24: the uploaded file must have an allowed type and size. |
| `validate_gap_input` | function | V25: the tester must paste or upload something. |
| `validate_gap_requirements` | function | V26: there must be requirements to compare with. |
| `validate_test_count` | function | V27 and V29: at least one and at most 1000 tests. |
| `UrlResult` | class | Result of checking a website address. |
| `normalize_url` | function | V31-V33: trim the address, add https:// when missing and validate it. |
| `status_phrase` | function | Return the standard phrase of an HTTP status code ('Not Found'). |
| `msg_page_unreachable` | function | V34 message. |
| `msg_page_error` | function | V35 message. |
| `msg_not_html` | function | V36 message. |
| `msg_r1` | function | R1 row warning. |
| `msg_r2` | function | R2 row warning. |
| `msg_r3` | function | R3 row warning. |
| `msg_r4` | function | R4 row warning. |

### `core/website_checker.py` (528 lines)

Website checker: broken links, image alt text, load time and page quality (Section 9).

| Name | Kind | What it does |
|---|---|---|
| `FetchResponse` | class | Result of one HTTP request. |
| `WebsiteCheckError` | class | Raised when the page itself cannot be checked (V34-V36). |
| `_LimitedRedirectHandler` | class | Follows at most five redirects. |
| `_seconds_text` | function | Return the timeout as text ('1' for 1.0, '2.5' for 2.5). |
| `plain_error` | function | Turn a network exception into a plain-language message. |
| `_ms_since` | function | Return the milliseconds since ``start``. |
| `_ssl_context` | function | Verified SSL context; uses the certifi certificates when that package is installed. |
| `default_fetcher` | function | Fetch a URL with urllib (redirects followed, SSL verified, timeout set). |
| `normalize_options` | function | Fill in defaults and clamp the numeric options to their ranges. |
| `rating_for` | function | Return Fast / OK / Slow for an average load time. |
| `_same_url` | function | Return True when two URLs are the same apart from fragment and trailing slash. |
| `categorize` | function | Return the link category of a response (Section 9.4). |
| `describe_category` | function | Return the text shown for a link category (with an emoji, never color alone). |
| `describe_alt` | function | Return the text shown for an image alt status. |
| `alt_status_of` | function | Return the alt status of an image. |
| `decode_html` | function | Decode HTML using the header charset, then <meta charset>, then UTF-8. |
| `check_url` | function | Check one link: HEAD first, then one GET retry for servers that refuse HEAD. |
| `_fetch_page` | function | GET the page ``load_runs`` times; return the first response and all timings. |
| `_timing` | function | Build the load-time numbers. |
| `_plan_links` | function | Turn the found links into results; the ones to check keep category None. |
| `_plan_images` | function | Turn the found images into results; the ones to check get status -1. |
| `_run_requests` | function | Check the URLs in parallel (at most 8 at a time) and report progress. |
| `_plural` | function | Return '1 link' / '2 links'. |
| `build_summary` | function | Return the summary sentence (parts that are zero are left out). |
| `collect_findings` | function | Return (problems, warnings) of a check (Section 9.5). |
| `issue_count` | function | Return how many page-quality issues of one severity a check has. |
| `total_problems` | function | Return all problems: broken links and images plus page-quality problems. |
| `total_warnings` | function | Return all warnings: link and image warnings plus page-quality warnings. |
| `quality_sentence` | function | Return the page-quality part of the summary ('' when quality was not checked). |
| `_resource_issues` | function | Return one problem for every stylesheet or script that does not load. |
| `verdict_for` | function | Return BAD with any problem, WARNING with only warnings, GOOD otherwise. |
| `check_website` | function | Check one web page: links, image alt text, load time and page quality. |

## Shared UI (ui/)

### `ui/components.py` (366 lines)

Reusable UI widgets (Section 12.7).

| Name | Kind | What it does |
|---|---|---|
| `plain` | function | Return the text without emoji (the minimal theme shows status with words and color). |
| `icon_html` | function | Return a Material Symbols icon (the icon font ships with Streamlit). |
| `html` | function | Render raw HTML. |
| `esc` | function | Escape a value for use inside HTML. |
| `page_header` | function | Big page title with an icon tile and a muted subtitle. |
| `stepper` | function | 5-step progress bar: steps before ``current`` are done, ``current`` is active. |
| `standalone_chip` | function | Chip shown on the Website Checker instead of the stepper. |
| `metric_card_html` | function | Return the HTML of a KPI card: icon tile, label and a big value tinted by ``color``. |
| `metric_card` | function | KPI card. |
| `metric_row` | function | Row of KPI cards given as (icon, value, label[, color[, sub]]). |
| `badge` | function | Return a pill badge; kind is valid, invalid, warn, muted or primary. |
| `status_badge` | function | Return a badge (colored dot + text) for an Expected / coverage / link / alt / verdict. |
| `_status_pair` | function | Return (text, badge kind) of a status value. |
| `status_text` | function | Return the text of a status (for table cells, where HTML is not possible). |
| `chips` | function | Row of chips; an item is text or (text, kind) with kind valid/invalid/warn/muted. |
| `pill` | function | Return a monospace code pill. |
| `card_html` | function | Return the HTML of a card; kind may be valid, invalid, warn or primary. |
| `card` | function | Generic card with an HTML body. |
| `card_container` | function | Context-manager card that can hold Streamlit widgets. |
| `summary_card` | function | Plain summary card ('Too small: under 18' ...). |
| `verdict_banner` | function | Colored banner for GOOD / WARNING / BAD / NONE (always with an emoji). |
| `progress_bar_html` | function | Return a colored progress bar (green >= 90, amber >= 60, red below). |
| `empty_state` | function | Centered block with a call-to-action button. |
| `section_title` | function | Section heading with an optional tooltip. |
| `confirm_button` | function | Two-step destructive confirmation; returns True once the user confirms. |
| `next_step_button` | function | Right-aligned navigation button to the next page. |
| `table_html` | function | Return a styled HTML table (used for the classic decision-table layout). |
| `toast_ok` | function | Success toast. |
| `show_errors` | function | Show every error message (not just the first one). |
| `reset_card_counter` | function | Restart the numbering of the keyed card containers (called once per script run). |
| `_cell_style` | function | Return the CSS of one status cell (green / red / amber / grey tint). |
| `style_status` | function | Return the table as a pandas Styler with tinted status cells. |
| `grid_html` | function | Return a responsive grid of card HTML (items appear one after another). |

### `ui/state.py` (109 lines)

Session-state helpers (Section 12.10).

| Name | Kind | What it does |
|---|---|---|
| `init_state` | function | Initialise every session key at app start. |
| `get_project` | function | Return the current project. |
| `clear_drafts` | function | Forget drafts and previews that belong to the previous project. |
| `set_project` | function | Replace the current project. |
| `reset_project` | function | Start a new, empty project. |
| `mark_visited` | function | Remember that a step was visited (for the sidebar checklist). |
| `was_visited` | function | Return True when the step was visited in this session. |
| `step_done` | function | Return True when workflow step ``number`` (1-5) really has a result in the project. |
| `checklist` | function | Return the sidebar checklist as (label, done) pairs. |

### `ui/styles.py` (845 lines)

Global CSS of the app, injected once in app.py.

| Name | Kind | What it does |
|---|---|---|
| `css_block` | function | Return the global CSS of one mode (dark or light) wrapped in a <style> tag. |

## Pages (ui/pages/)

### `ui/pages/analysis.py` (277 lines)

Analysis page: Boundary Value Analysis, Equivalence Partitioning and Decision Table.

| Name | Kind | What it does |
|---|---|---|
| `select_target` | function | Selector card: requirement, then field. |
| `select_mode` | function | Settings expander with the BVA mode radio; the choice is stored in the project. |
| `render_summary` | function | Plain summary card of the selected field or decision table. |
| `point_text` | function | Return the value of a point for the table ('Test1234T (9 chars)' for strings). |
| `number_line` | function | Build the BVA number line: green valid zone, red outside, a marker per point. |
| `render_bva` | function | Boundary Value Analysis tab. |
| `render_ep` | function | Equivalence Partitioning tab. |
| `show_rules` | function | Show rules in the classic layout (rules as columns) or transposed. |
| `render_table` | function | Decision Table tab. |
| `render` | function | Render the Analysis page. |

### `ui/pages/export.py` (114 lines)

Export page (Section 10): download everything as one formatted Excel workbook.

| Name | Kind | What it does |
|---|---|---|
| `_mark_exported` | function | Download callback: tick 'Excel exported' in the sidebar checklist. |
| `_nothing_to_export` | function | V23 with buttons to the pages that create data. |
| `_section_checklist` | function | Checklist of sections; a section without data is disabled with a caption. |
| `_website_choice` | function | Selectbox to choose which website check goes into the workbook (latest by default). |
| `render` | function | Draw the Export page. |

### `ui/pages/gap_checker.py` (380 lines)

Gap Checker page (Section 8.7): compare the tester's own tests with the generated values.

| Name | Kind | What it does |
|---|---|---|
| `_use_sample` | function | Button callback: put the sample file into the paste box and read it. |
| `_input_changed` | function | Widget callback: the tester changed the input, so the sample is no longer the source. |
| `_read_input` | function | Read the tester's tests from the sample file, the upload or the paste box. |
| `_source_name` | function | Return the name of the input source (stored in the gap result). |
| `_input_card` | function | Card 1: paste or upload the tester's test cases. Returns True when Read was clicked. |
| `_compare_card` | function | Card 2: choose the requirements and the BVA mode. Returns (ids, mode). |
| `_preview` | function | Preview table of the parsed tests with the caption and the warnings. |
| `_donut` | function | Donut of covered vs missing items with the percentage in the middle. |
| `_coverage_cards` | function | Per-field coverage cards, three per row. |
| `_missing_list` | function | Missing-item sentences grouped by field (optionally only some techniques). |
| `_result_tabs` | function | The five result tabs. |
| `_results` | function | Everything below the Check button: banner, donut, chips, cards, tabs, download. |
| `_run_check` | function | Read the input again (so it matches the selection) and run the gap check. |
| `render` | function | Draw the Gap Checker page. |

### `ui/pages/help.py` (249 lines)

Help page (Section 12.8): techniques, formats, how the checkers work, FAQ and About.

| Name | Kind | What it does |
|---|---|---|
| `render` | function | Draw the Help page. |

### `ui/pages/home.py` (218 lines)

Home page: hero, quick try, how it works, features and project overview.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun or page switch. |
| `render_marquee` | function | A slow moving strip with the techniques the app covers. |
| `render_features` | function | Four feature cards; a click on a card opens its page. |
| `render_hero` | function | Plain hero: tagline, one sentence and the main button. |
| `quick_cases` | function | Generate the test cases of one rule in a temporary project (nothing is saved). |
| `add_to_project` | function | Add the quick-try rules to the real project as requirements. |
| `render_try_result` | function | Show the summary and test cases of the typed rule. |
| `use_example` | function | Put an example rule into the box and show its test cases. |
| `render_try_it` | function | 'See it in action' card: one rule in, summary and test cases out. |
| `render_glance` | function | Four metric cards about the loaded project. |
| `render` | function | Render the Home page. |

### `ui/pages/requirements.py` (629 lines)

Requirements page: Form Builder, Plain English, Decision Table and the requirement list.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun. |
| `bump` | function | Increase a version counter (new widget keys = cleared widgets). |
| `drop_generated_cases` | function | Remove the generated test cases of a changed requirement and clear the gap result. |
| `_number` | function | Number input that may stay empty. |
| `_whole` | function | Return a stored limit as an int for the widgets (None stays None). |
| `form_inputs` | function | Draw the Form Builder inputs and return (title, field). |
| `save_form` | function | Validate the form and add or update the requirement. |
| `render_form_tab` | function | Form Builder tab. |
| `fill_example` | function | Callback of the Try example button: fill the text area. |
| `preview_frame` | function | Build the editable preview table of the parsed fields. |
| `understand` | function | Parse the typed requirements and store the preview. |
| `_optional` | function | Return a table cell as a float, or None when it is empty. |
| `_places_of` | function | Return the decimal places needed to write the given numbers (1 to 4). |
| `row_to_spec` | function | Turn one row of the preview table into a FieldSpec. |
| `confirm_preview` | function | Validate the edited preview rows and add each as its own requirement. |
| `render_english_tab` | function | Plain English tab. |
| `new_draft` | function | Return an empty decision-table draft (2 conditions, 2 actions). |
| `get_draft` | function | Return the decision table being built. |
| `draft_from_table` | function | Build a draft from an existing decision table (for editing). |
| `edit_list` | function | Draw the text inputs of the conditions or actions with a remove button each. |
| `rules_frame` | function | Build the rule table: one row per rule, T/F per condition and the action. |
| `save_table` | function | Validate the draft and save it as a requirement. |
| `render_rules` | function | Show the generated rules in an editor and the simplification preview. |
| `render_table_tab` | function | Decision Table builder tab. |
| `type_chip` | function | Return the type chip text of a requirement. |
| `start_edit` | function | Open a requirement in the Form Builder or the Decision Table tab. |
| `render_requirement_card` | function | One compact requirement row with icon buttons for Edit and Delete. |
| `render_list` | function | Right column: the requirement cards or the empty state. |
| `render` | function | Render the Requirements page. |

### `ui/pages/test_cases.py` (324 lines)

Test Cases page: generate, filter, edit, add manual test cases and delete.

| Name | Kind | What it does |
|---|---|---|
| `flash` | function | Queue a message that is shown after the next rerun. |
| `generate` | function | Generate the test cases and show the toast and banner. |
| `render_toolbar` | function | Toolbar card: generation options and the Generate button. |
| `render_chips` | function | Summary chips: Total, Positive, Negative, High, Medium, Low. |
| `render_filters` | function | Filters (folded until one is used); returns the test cases that match. |
| `cases_frame` | function | Build the main table. |
| `render_table` | function | Main table; Scenario, Expected and Reason can be edited. |
| `render_detail` | function | Detail card of one test case, including the numbered steps. |
| `parse_test_data` | function | Read key=value lines into a dictionary. |
| `manual_type` | function | POSITIVE when the expected result is Valid or the first action of the table. |
| `render_manual_form` | function | Expander with the form for a manual test case. |
| `render_delete` | function | Delete selected test cases (multiselect + confirmation). |
| `render` | function | Render the Test Cases page. |

### `ui/pages/website_checker.py` (407 lines)

Website Checker page (Section 9.6): links, images, load time and page quality.

| Name | Kind | What it does |
|---|---|---|
| `_use_test_page` | function | Button callback: start the built-in test site (once per session) and check it. |
| `_header_card` | function | Header card with the address and the two buttons. Returns True to start a check. |
| `_options` | function | Options expander: what to check and the limits. |
| `_short` | function | Shorten a long URL for the progress text. |
| `_run_check` | function | Validate the address, run the check with a progress bar and store the result. |
| `_counts` | function | Numbers of the metric row. |
| `_metric_row` | function | Problems · Warnings · Links checked · Avg load time. |
| `_problem_line` | function | One row of the Problems tab. |
| `_issue_lines` | function | Rows of the page-quality issues of one severity. |
| `_problems_tab` | function | One list of all problems, followed by the warnings and the suggestions. |
| `_links_tab` | function | Links table with category filter, search box and 'Show skipped' toggle. |
| `_images_tab` | function | Images table. |
| `_load_chart` | function | Horizontal bar per run, a dashed average line and Fast / OK / Slow zones. |
| `_load_tab` | function | Load-time numbers and a small bar chart of each run. |
| `_results` | function | Verdict banner, metric row, summary and the result tabs. |
| `_history` | function | History expander: the last five checks, each with a View button. |
| `render` | function | Draw the Website Checker page. |
| `_category_text` | function | Return the category description of the core without emoji. |

## Tests (tests/)

### `tests/conftest.py` (97 lines)

Shared fixtures and field factories for the QA Forge tests.

1 test functions.

### `tests/test_bva.py` (163 lines)

Boundary Value Analysis (Section 6.1).

18 test functions.

### `tests/test_classifier.py` (175 lines)

Value classifier (Section 8.3).

23 test functions.

### `tests/test_decision_table.py` (140 lines)

Decision tables (Section 6.3).

14 test functions.

### `tests/test_ep.py` (151 lines)

Equivalence Partitioning (Section 6.2).

16 test functions.

### `tests/test_exporter_excel.py` (239 lines)

Excel export (Section 10).

19 test functions.

### `tests/test_gap_checker.py` (352 lines)

Gap checker (Section 8), including the exact Section 8.8 numbers.

32 test functions.

### `tests/test_html_scanner.py` (139 lines)

HTML scanner (Section 9.3).

14 test functions.

### `tests/test_integration.py` (71 lines)

Full pipeline without the UI (Section 15.3).

1 test functions.

### `tests/test_page_audit.py` (178 lines)

Page-quality audit (accessibility, SEO, security and HTML mistakes).

11 test functions.

### `tests/test_parser.py` (246 lines)

Plain-English and short-form parser (Section 5.2).

35 test functions.

### `tests/test_project_io.py` (163 lines)

Project save/load and the demo project (Sections 11 and 14).

14 test functions.

### `tests/test_test_import.py` (274 lines)

Reading the tester's test cases (Section 8.2).

31 test functions.

### `tests/test_testcase_generator.py` (258 lines)

Test case generator (Section 7).

20 test functions.

### `tests/test_validators.py` (250 lines)

Validation rules V1-V36 and the row warnings (Section 13).

37 test functions.

### `tests/test_website_checker.py` (434 lines)

Website checker (Section 9). No test uses the internet.

32 test functions.

