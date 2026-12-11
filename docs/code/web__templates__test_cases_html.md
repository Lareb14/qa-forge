# `web/templates/test_cases.html` (103 lines)

Test Cases page: generate options, filters, the test case table, the detail card and the manual form.

## Code

```html
{% extends "base.html" %}
<!-- Test Cases page: generate options, filters, the test case table, the detail card and the manual form. -->
{% block content %}

<!-- Generate -->
<div class="box">
  <p class="atg-card-title">Generate test cases</p>
  <!-- BVA mode on the left, the options in the middle, the button on the right -->
  <div class="option-row">
    <label class="field" style="width:230px"><span>BVA mode</span><select id="tc-mode"></select></label>
    <div class="field"><span>Options</span>
      <div class="checks">
        <label class="check"><input type="checkbox" id="tc-ep"> Include EP</label>
        <label class="check"><input type="checkbox" id="tc-dedupe"> Remove duplicates</label>
        <label class="check"><input type="checkbox" id="tc-simplified"> Simplified decision tables</label>
      </div>
    </div>
    <label class="field" style="width:190px"><span>How many test cases</span>
      <input type="number" id="tc-max" min="1" step="1" placeholder="All"></label>
    <button class="btn primary" type="button" id="tc-generate">Generate Test Cases</button>
  </div>
  <p class="atg-caption" style="margin:12px 0 0">Leave "How many test cases" empty to get all of them.
    With a number you get the most important ones first. You cannot ask for more than your
    requirements can give: every test case checks a different value or rule.</p>
  <div id="tc-generate-messages"></div>
</div>

<div id="tc-empty"></div>

<div id="tc-body" hidden>
  <div id="tc-chips"></div>

  <!-- First the equivalence groups of every field, then the test cases made from them -->
  <details class="fold" id="tc-groups-box" open>
    <summary>Equivalence groups (EP): which values are valid and which are not</summary>
    <div class="fold-body">
      <p class="atg-caption" style="margin-top:0">Every field is split into groups of values that
        behave the same. One group must be accepted (valid); the others must be rejected (invalid).
        The test cases below take one value from each group.</p>
      <div id="tc-groups"></div>
    </div>
  </details>

  <details class="fold" id="tc-filters">
    <summary>Filters and search</summary>
    <div class="fold-body grid3">
      <label class="field"><span>Requirement</span><select data-filter="requirement_id"></select></label>
      <label class="field"><span>Field</span><select data-filter="field"></select></label>
      <label class="field"><span>Type</span><select data-filter="type"></select></label>
      <label class="field"><span>Priority</span><select data-filter="priority"></select></label>
      <label class="field"><span>Search</span>
        <input type="search" id="tc-search" placeholder="e.g. 61"></label>
    </div>
  </details>

  <div class="tabs" id="tc-techniques" style="margin:14px 0 0" aria-label="Show one technique"></div>

  <div class="row between" style="margin:10px 0">
    <span class="atg-caption" id="tc-count"></span>
    <button class="btn small danger" type="button" id="tc-delete" disabled>Delete selected</button>
  </div>
  <div id="tc-delete-confirm"></div>
  <div id="tc-table"></div>

  <p class="atg-section-title">Test case details</p>
  <p class="atg-caption">Click a row in the table to see all its details.</p>
  <div id="tc-detail"></div>
</div>

<!-- Manual test case -->
<details class="fold" style="margin-top:18px">
  <summary>Add Manual Test Case</summary>
  <form class="fold-body stack" id="tc-manual">
    <p class="atg-caption" style="margin:0">Write a real test case in clear words. Random letters, an unknown field or test data that does not belong to the requirement are not accepted.</p>
    <div class="grid2">
      <label class="field"><span>Requirement</span><select name="requirement_id" id="m-requirement"></select></label>
      <label class="field"><span>Field</span><select name="field" id="m-field"></select></label>
    </div>
    <label class="field"><span>Scenario</span><input type="text" name="scenario" placeholder="e.g. Check that age 25 is accepted"></label>
    <label class="field"><span>Precondition <span class="hint">(optional)</span></span><input type="text" name="precondition" placeholder="e.g. The registration form is open"></label>
    <label class="field"><span>Steps <span class="hint">(one per line)</span></span>
      <textarea name="steps" style="min-height:100px" placeholder="Type 25 in the Age box&#10;Click Submit"></textarea></label>
    <label class="field"><span>Test data <span class="hint">(key=value, one per line)</span></span>
      <textarea name="test_data" id="m-data" style="min-height:80px" placeholder="Age=25"></textarea></label>
    <div class="grid2">
      <label class="field"><span>Expected</span><select name="expected" id="m-expected"></select></label>
      <label class="field"><span>Priority</span>
        <select name="priority"><option>High</option><option selected>Medium</option><option>Low</option></select>
      </label>
    </div>
    <label class="field"><span>Reason <span class="hint">(optional)</span></span><input type="text" name="reason"></label>
    <div id="tc-manual-messages"></div>
    <div class="row"><button class="btn primary" type="submit">Add Test Case</button></div>
  </form>
</details>

<div class="next-row"><a class="btn primary" href="/gap-checker?flow=1">Next: Gap Check →</a></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/test_cases.js') }}"></script>
{% endblock %}
```
