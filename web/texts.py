"""Long help texts (Markdown). The server turns them into HTML for the pages."""
# pylint: disable=line-too-long
from __future__ import annotations

import markdown

from core.models import APP_VERSION

BVA_TEXT = """
**Boundary Value Analysis (BVA)** tests the values at the *edges* of a range, because that is
where most mistakes hide (for example `<` written instead of `<=`).

For a range from **min** to **max** QA Forge gives up to 6 edge values:

| Label | Value | Expected |
|---|---|---|
| Min-1 | just below the lower limit | Invalid |
| Min | the lower limit | Valid |
| Min+1 | just above the lower limit | Valid |
| Max-1 | just below the upper limit | Valid |
| Max | the upper limit | Valid |
| Max+1 | just above the upper limit | Invalid |

**Worked example:** `Age: 18 to 60` → **17, 18, 19, 59, 60, 61**.
17 and 61 must be rejected; the other four must be accepted.

*Robust* mode gives all 6 values. *Normal* mode gives only the 4 valid ones (18, 19, 59, 60).
For text fields the edges are **lengths**: `Password: 8 to 16 characters` → lengths
7, 8, 9, 15, 16, 17. For decimals the step is the smallest place: `CGPA 0.00 to 4.00` →
-0.01, 0.00, 0.01, 3.99, 4.00, 4.01.
"""

EP_TEXT = """
**Equivalence Partitioning (EP)** splits all possible inputs into *groups* (classes) that the
system should treat in the same way. One test per group is enough, because every value in a
group behaves like the others.

**Worked example:** `Age: 18 to 60` (whole number, required)

| Group | Kind | Range | Value to test |
|---|---|---|---|
| EC1 Correct | valid | 18 ≤ Age ≤ 60 | 39 |
| EC2 Too small | invalid | Age < 18 | 13 |
| EC3 Too big | invalid | Age > 60 | 65 |
| EC4 Not a number | invalid | letters | abc |
| EC5 Not a whole number | invalid | a fraction | 18.5 |
| EC6 Empty | invalid | nothing typed | (empty) |

Text fields get groups such as *Too short*, *Too long* and *Only spaces*; emails get
*Missing @*, *Missing domain* and so on; lists of options get one valid group per option plus
*Not in the list* and *Wrong letter case*.
"""

DT_TEXT = """
**Decision Table Testing** is used when the result depends on a *combination* of yes/no
conditions. With *n* conditions there are 2ⁿ combinations (rules), and each rule becomes one
test case.

**Worked example:** Login

| | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| C1: Valid Username | T | T | F | F |
| C2: Valid Password | T | F | T | F |
| A1: Login Success | ✔ | | | |
| A2: Show Error | | ✔ | ✔ | ✔ |

**Simplification** merges rules that have the same action and differ in only one condition.
That condition becomes a don't-care (–): the Login table goes from 4 rules to 3:
R1 (T, T → Login Success), R2 (–, F → Show Error), R3 (F, T → Show Error).

T = Yes, F = No, – = doesn't matter.
"""

FORMATS_TEXT = """
Type one rule per line. Capital letters, extra spaces and a full stop at the end do not matter.

**Short form:** `<Field>: <rule>`

| # | Pattern | Example | Result |
|---|---|---|---|
| S1 | `<F>: A to B` / `<F>: A-B` | Age: 18 to 60 | whole number 18–60 (decimal if A or B has a ".") |
| S2 | `<F>: A to B characters` / `chars` | Password: 8 to 16 characters | text, length 8–16 |
| S3 | `<F>: at least A` / `min A` | Quantity: at least 1 | min = 1, no max |
| S4 | `<F>: at most B` / `max B` | Discount: max 50 | max = 50, no min |
| S5 | `<F>: email` | Email: email | email address |
| S6 | `<F>: one of X, Y, Z` / `<F>: X \\| Y \\| Z` | Program: BSCS \\| BSSE \\| BSIT | list of options |
| S7 | add `optional` at the end | Middle Name: 0 to 30 characters optional | not required |

**Sentence form** (verbs: must / should / shall / has to / needs to / is / cannot)

| # | Pattern | Example | Result |
|---|---|---|---|
| 1 | `<F>` must be between A and B | Age must be between 18 and 60 | whole number 18–60 |
| 2 | `<F>` must be from A to B / A-B / A to B | Marks must be from 0 to 100 | whole number 0–100 |
| 3 | `<F>` must be A to B characters [long] | Password must be 8 to 16 characters | text, length 8–16 |
| 4 | `<F>` must be at least A | Quantity must be at least 1 | min = 1 |
| 5 | `<F>` must be at least A characters | Username must be at least 5 characters | min length 5 |
| 6 | `<F>` must be at most B / no more than B / cannot exceed B | Discount cannot exceed 50 | max = 50 |
| 7 | `<F>` must be greater than A | Salary must be greater than 0 | min = A + 1 step |
| 8 | `<F>` must be less than B | Temperature must be less than 100 | max = B − 1 step |
| 9 | `<F>` must be a valid email [address] | Email must be a valid email | email address |
| 10 | `<F>` must be one of X, Y and/or Z | Program must be one of BSCS, BSSE, BSIT | list of options |
| 11 | `<F>` is required / mandatory | Phone is required | required (updates a field of the same batch) |
| 12 | `<F>` is optional | Middle name is optional | not required |

Negative numbers (`Temp: -10 to 40`, `-10--5`) and decimals (`between 0.00 and 4.00`) work.
"minimum / maximum" mean the same as "at least / at most".
"""

GAP_TEXT = """
The Gap Checker compares **your own test cases** with the values QA Forge generates
(BVA edge values, EP groups and decision-table rules) and lists what is missing, for example
*"You tested 18 but not 17 (Min-1)."*

**Input formats**

- **A – long table:** columns `Test ID, Field, Value, Expected`, one value per row. Rows with the
  same Test ID are one test.
- **B – wide table:** one column per field (or condition), one test per row.
- **C – lines:** `Age = 17 -> Invalid`; several pairs with `;`.

You can paste the text or upload a `.csv` / `.xlsx` file (max 1 MB, max 1000 tests).

**Special values:** `(empty)` = nothing typed · `(spaces)` = one space ·
`len=8`, `8 chars` = a text of that length (text fields only).

**Expected results:** valid / pass / accept / ok / yes ... or invalid / fail / reject / error / no ...
For decision tables write the action name. Leave it blank if you do not want it checked.

**Matching**

- Field and column names are matched to your rules ignoring capitals, spaces, `_` and `-`.
- A name that matches nothing gives a warning and the value is ignored. A test with no matched
  value appears under *Not matched*.
- An edge value is covered when you tested exactly that value (for text: that length).
  A group is covered when one of your values falls into it.
- A decision-table test must set **all** conditions of the table.
- If your expected result differs from the rule, it is listed under *Wrong expected results*
  with the reason.

**Score:** covered items ÷ all items. 90% or more = well covered, 60–89.9% = some gaps,
below 60% = many gaps.
"""

WEBSITE_TEXT = """
The Website Checker opens **one page** and checks four things:

1. **Broken links** – every link is requested. 404, 500 and similar answers, or no answer at
   all, are problems.
2. **Image descriptions** – images without an `alt` attribute are problems (screen readers
   cannot describe them). An empty `alt=""` is only a notice: it is fine for decorative images.
3. **Load time** – the page is downloaded a few times and the average is rated
   Fast (≤ 1 s), OK (≤ 3 s) or Slow.
4. **Page quality** – the HTML is read for common mistakes:
   - *Accessibility:* form fields without a label, buttons and links without text, vague link
     text ("click here"), missing page language, missing or skipped headings.
   - *HTML:* duplicate ids, same-page links that point nowhere, old tags, missing doctype.
   - *Resources:* CSS and JavaScript files that do not load.
   - *Security:* HTTP files on an HTTPS page, new-tab links without `rel="noopener"`,
     password fields on a page without HTTPS, missing security headers.
   - *SEO and mobile:* missing title, description or viewport tag.

   Every finding is a **problem** (a real bug), a **warning** (should be fixed) or a
   **suggestion** (does not change the verdict), and comes with a short "Fix" hint.

**Limits**

- Only the page you enter is checked. The tool does not crawl the rest of the site.
- Links that appear only after JavaScript runs, and pages behind a login, are not seen.
- `mailto:`, `tel:`, `javascript:` and `#top` style links are skipped.
- At most 8 requests run at the same time and every request has a timeout.
- Only `http://` and `https://` addresses are accepted, and SSL certificates are always verified.
- Only check sites you are allowed to test.

No website of your own? Click one of the well-known pages under the address box (Wikipedia, WHO, W3C).
Its address appears in the box and the page is checked live.
"""

FAQ = (
    ('Why is 39 not an edge value?',
     "39 is the middle of 18 to 60. Edge values sit right at the limits (17, 18, 19, 59, 60, 61). The middle value is the representative of the EP group 'Correct', so it is still tested, just under Equivalence Partitioning."),
    ('Why is a 403 link only a warning?',
     "401, 403 and 429 usually mean the site refused an automated request, not that the page is gone. A person with a browser may open it normally, so it is shown as 'Blocked' and you are asked to confirm it by hand."),
    ('Why is my load time shorter than in my browser?',
     "The checker measures only the download of the page's HTML. A browser also loads images, styles and scripts and then draws the page, so it takes longer."),
    ("Why did two test cases become one with the technique 'BVA, EP'?",
     "When a BVA value and an EP value of the same field are equal (for example a 7-character password is both 'Min-1' and 'Too short'), the duplicate is removed and the reasons are joined. Turn off 'Remove duplicates' on the Test Cases page to keep both."),
    ('My sentence was not understood. What can I do?',
     "Use the short form, e.g. 'Age: 18 to 60', or one of the sentence patterns under 'Supported rule formats'. You can also use the Form Builder tab instead."),
    ('Does QA Forge run my tests or use the internet?',
     'No. It only designs test cases; it does not execute them. Everything runs on your own computer. Only the Website Checker sends requests, and only to the page you enter and its links.'),
    ('Why does my gap score change with the BVA mode?',
     'Robust mode expects 6 edge values per range, Normal mode only the 4 valid ones. Fewer expected items means a different percentage.'),
    ('How do I keep my work?',
     'Your work is saved automatically, so it is still there after a refresh. The project name is on the Export page; it is used for the name of the Excel file. Use Export to download everything as an Excel workbook.'),
)

SHORT_FORM_HELP = """
| # | Pattern | Example | Result |
|---|---|---|---|
| S1 | `<F>: A to B` / `<F>: A-B` | `Age: 18 to 60` | Integer 18–60 (Decimal if A or B contains ".") |
| S2 | `<F>: A to B characters / chars` | `Password: 8 to 16 characters` | String length 8–16 |
| S3 | `<F>: at least A` / `min A` | `Quantity: at least 1` | min = 1, no max |
| S4 | `<F>: at most B` / `max B` | `Discount: max 50` | max = 50, no min |
| S5 | `<F>: email` | `Email: email` | Email |
| S6 | `<F>: one of X, Y, Z` / `<F>: X \\| Y \\| Z` | `Program: BSCS \\| BSSE \\| BSIT` | Enum |
| S7 | add `optional` at the end | `Middle Name: 0 to 30 characters optional` | not required |
"""

SENTENCE_HELP = """
| # | Pattern | Example | Result |
|---|---|---|---|
| 1 | `<F> must be between A and B` | Age must be between 18 and 60 | Integer 18–60 |
| 2 | `<F> must be from A to B` / `A-B` | Marks must be from 0 to 100 | Integer 0–100 |
| 3 | `<F> must be A to B characters [long]` | Password must be 8 to 16 characters | String 8–16 |
| 4 | `<F> must be at least A` | Quantity must be at least 1 | min = 1 |
| 5 | `<F> must be at least A characters` | Username must be at least 5 characters | min length 5 |
| 6 | `<F> must be at most B` / `no more than B` / `cannot exceed B` | Discount cannot exceed 50 | max = 50 |
| 7 | `<F> must be greater than A` | Salary must be greater than 0 | min = A + step |
| 8 | `<F> must be less than B` | Temperature must be less than 100 | max = B − step |
| 9 | `<F> must be a valid email [address]` | Email must be a valid email | Email |
| 10 | `<F> must be one of X, Y and/or Z` | Program must be one of BSCS, BSSE, BSIT | Enum |
| 11 | `<F> is required / mandatory` | Phone is required | required |
| 12 | `<F> is optional` | Middle name is optional | not required |

Verbs: must / should / shall / has to / needs to / is / cannot. Negative numbers and decimals
are supported. "minimum / maximum" mean "at least / at most".
"""

GAP_PLACEHOLDER = 'Test ID,Field,Value,Expected\nT1,Age,17,Invalid\nT2,Age,18,Valid\nT3,Valid Username,Yes,Login Success\nT3,Valid Password,No,Login Success'

GAP_FORMATS_HELP = """
**Format A: table with Field / Value / Expected (long format).** One value per row.
Rows with the same Test ID form one test.

```
Test ID,Field,Value,Expected
T1,Age,17,Invalid
T2,Age,18,Valid
T3,Valid Username,Yes,Login Success
T3,Valid Password,No,Login Success
```

**Format B: one column per field (wide format).** Each row is one test.

```
Test ID,Valid Username,Valid Password,Expected
T1,Yes,Yes,Login Success
T2,Yes,No,Show Error
```

**Format C: lines (no header).** One test per line, `Field = value`, several pairs
separated by `;`, optional expected result after `->`, `=>` or `→`.

```
Age = 17 -> Invalid
Age = 18 -> Valid
Valid Username = Yes; Valid Password = No -> Show Error
```

**Special values**

| Text in the value cell | Means |
|---|---|
| `(empty)` or a blank cell | the empty string |
| `(spaces)` | a single space |
| `len=8`, `length: 8`, `8 chars`, `8 characters` | text fields only: a value of that length |
| any other text | the literal value |

**Expected results:** Valid = valid, pass, accept, success, ok, true, yes, positive ·
Invalid = invalid, fail, reject, error, false, no, negative. For decision tables write the
action name. A blank expected result is fine: coverage still counts.

Columns may be separated by commas, tabs (pasted from Excel) or semicolons.
"""

ABOUT_TEXT = f"""
**QA Forge: Automatic Test Analysis & Test Case Generator** · version {APP_VERSION}

*"Type a rule. Get your test cases."*

QA Forge turns your rules into test cases with boundary value analysis, equivalence
partitioning and decision tables, checks your own test cases for gaps, checks a web page
for common problems, and puts everything into one Excel workbook.

You do not need an account: your project is kept in your own browser.
"""


def to_html(text: str) -> str:
    """Turn Markdown text (with tables and code blocks) into HTML."""
    return markdown.markdown(text, extensions=["tables", "fenced_code"])


# The Help page: how to use QA Forge, one part per page of the app.
# Every part: title, icon, address of its page, label of its button, the steps and a tip.
GUIDE = (
    ("Manage your projects", "folder_open", "/projects", "My projects",
     ("Choose **Create project** on Home or **My projects** and give it a name.",
      "Use the folder in the navigation bar to switch projects. Each tab can work on its own project.",
      "Open **Project history** to search by date or website and reopen a saved report.",
      "Use **Project options** to rename, duplicate, back up or delete the selected project.",
      "Choose **Import backup** in My projects to restore a JSON file as a separate project."),
     "Projects belong to this browser profile and site address. Download a backup before clearing "
     "browser data or moving to a different device. Anyone using this profile can open these projects."),
    ("Add your requirements", "edit_note", "/requirements", "Open Requirements",
     ("Open **Requirements**. A requirement is one rule of the system you test, for example "
      "*Age must be between 18 and 60*.",
      "Pick one of the three tabs: **Form Builder** (fill the boxes), **Plain English** (type the "
      "rule as a sentence) or **Decision Table** (several conditions that decide a result).",
      "Click **Add Requirement**. It appears in the list on the right, where you can edit or "
      "delete it with the two round buttons.",
      "Add one requirement for every field or rule you want to test."),
     "No rules of your own yet? Click **Load demo** above the list to get a ready-made project."),
    ("Look at the analysis", "insights", "/analysis", "Open Analysis",
     ("Open **Analysis** and choose a requirement at the top. You do not have to fill in anything "
      "on this page; it only shows how your rule will be tested.",
      "**Boundary Value Analysis** shows the edge values, for example 17, 18, 19 and 59, 60, 61 "
      "for *18 to 60*. Mistakes usually hide at the edges.",
      "**Equivalence Partitioning** shows the groups of values: one valid group that must be "
      "accepted and the invalid groups that must be rejected.",
      "**Decision Table** shows every combination of conditions, for a requirement that was "
      "made as a decision table."),
     "Green means the value should be accepted, red means it should be rejected."),
    ("Generate the test cases", "checklist", "/test-cases", "Open Test Cases",
     ("Open **Test Cases** and click **Generate Test Cases**.",
      "Use **Breakdown** to see the distribution of cases and the equivalence groups.",
      "Search by keyword or open **Filters** to narrow the list by technique, field or priority.",
      "Open a case ID to see its steps. Choose **All columns** to edit the reason as well as "
      "the scenario and expected result.",
      "Use **Add Manual Test Case** to add your own case.",
      "Choose **Next: Optional checks** to open Gap Checker or Website Checker. "
      "You can run both or go directly to **Export**."),
     "Generating again replaces the generated test cases, but keeps the ones you added by hand."),
    ("Check your own tests", "fact_check", "/gap-checker", "Open Gap Checker",
     ("Open **Gap Checker**. It compares test cases you wrote yourself with what the requirements need.",
      "Paste your test cases as text, or upload a CSV or Excel file. **Try sample file** fills in "
      "an example.",
      "Click **Preview tests** and look at the preview to see that they were understood.",
      "Click **Check for Gaps**. You get a coverage percentage and the list of values you "
      "have not tested yet."),
     "Add the missing values to your tests and check again until the coverage is 100%."),
    ("Check a website", "language", "/website-checker", "Open Website Checker",
     ("Open **Website Checker**, type the address of one web page and click **Check Website**.",
      "Open an entry in **All issues** for its location, HTML and suggested fix.",
      "**Links**, **Images** and **Load time** show the detailed results.",
      "Choose **Run built-in demo** to try a local example, or open **Check settings and sample pages** "
      "for live examples. Find previous reports under **Recent checks**."),
     "Only check websites you are allowed to test: the checker sends a request to every link."),
    ("Download everything", "download", "/export", "Open Export",
     ("Open **Export** and tick what you want in the file: test cases, gap results, website results.",
      "Type a **project name** if you like; it becomes the name of the file.",
      "Click **Download Excel workbook**. You get one formatted Excel file with a sheet per result."),
     "Your work is saved automatically while you go, so you can come back later and export again."),
)

HELP_SECTIONS = (
    ("Ways to type a rule in Plain English", FORMATS_TEXT),
    ("File formats the Gap Checker can read", GAP_FORMATS_HELP),
)
