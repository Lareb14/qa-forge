# AutoTestGen – User Acceptance Test (UAT) Checklist

Thank you for testing AutoTestGen 2.0. Please do the 10 tasks below **without reading the Help
page first**, tick the result, and then fill in the ratings at the end.

- **Tester name:** ____________________  **Date:** ____________
- **Start the app:** `python server.py`, then open http://localhost:5000

## Part 1: Tasks

| # | Task | Expected result | Done? (Yes / No) | Time taken | Comments |
|---|---|---|---|---|---|
| 1 | On the Home page, type `Marks: 0 to 100` in **See it in action** and generate test cases. | Summary lines and edge values -1, 0, 1, 99, 100, 101 with reasons. | | | |
| 2 | Open the **Project** menu, click **Load Demo** and find out how many test cases it has. | 57 test cases. | | | |
| 3 | On Requirements, add a rule in plain English: "Username must be 5 to 12 characters". | A new requirement card appears. | | | |
| 4 | On Analysis, open the Age requirement and name the two invalid edge values. | 17 and 61, shown in red on the number line. | | | |
| 5 | Build a decision table with 2 conditions and 2 actions and save it. | 4 rules; a simplified table is shown. | | | |
| 6 | On Test Cases, show only the BVA test cases and search for "61". | Only the matching row(s) are listed. | | | |
| 7 | On Gap Checker, upload your own test cases from Lab 3 (or click **Try sample file**) and find two gaps. | A coverage score and "You tested … but not …" messages. | | | |
| 8 | In the gap result, find a test whose expected result is wrong and say why. | With the sample file: T3, Age = 60 should be Valid. | | | |
| 9 | On Website Checker, check your university's home page (or the built-in test page) and name one problem. | A verdict, a list of problems and the load time. | | | |
| 10 | On Export, download the Excel workbook and open it. Then save the project as .json. | A formatted workbook (up to 9 sheets) and a .json file. | | | |

## Part 2: Ratings

Circle one number per row (1 = very poor, 5 = excellent).

| Aspect | 1 | 2 | 3 | 4 | 5 | Comments |
|---|---|---|---|---|---|---|
| Ease of use (could you do the tasks without help?) | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Look (is the app clean and pleasant?) | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Usefulness (would it help you write test cases?) | ☐ | ☐ | ☐ | ☐ | ☐ | |
| Speed (did pages and results appear quickly?) | ☐ | ☐ | ☐ | ☐ | ☐ | |

## Part 3: Open questions

1. What did you like most?

   ________________________________________________________________

2. What was confusing or hard to find?

   ________________________________________________________________

3. Did you see any error or wrong result? Please describe the steps.

   ________________________________________________________________

4. What would you add or change?

   ________________________________________________________________

## Acceptance decision

- ☐ Accepted  ☐ Accepted with minor changes  ☐ Not accepted
- **Signature:** ____________________
