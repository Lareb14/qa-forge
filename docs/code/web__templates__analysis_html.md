# `web/templates/analysis.html` (42 lines)

Analysis page: dropdowns to choose a requirement, then the BVA, EP and Decision Table tabs (filled by analysis.js).

## Code

```html
{% extends "base.html" %}
<!-- Analysis page: dropdowns to choose a requirement, then the BVA, EP and Decision Table tabs (filled by analysis.js). -->
{% block content %}
<div id="analysis-empty"></div>

<div id="analysis-body" hidden>
  <!-- What this page is for -->
  <div class="how">
    <div><b>1</b><p><strong>Choose a requirement</strong> below. You do not fill in anything on this page.</p></div>
    <div><b>2</b><p><strong>Open the three tabs</strong> to see the edge values, the valid and invalid groups, and the decision table.</p></div>
    <div><b>3</b><p><strong>Click Next: Test Cases</strong> at the bottom to turn this analysis into test cases.</p></div>
  </div>

  <!-- What to analyse -->
  <div class="box">
    <p class="atg-card-title">What do you want to analyse?</p>
    <div class="grid3 pick-row">
      <label class="field"><span>Requirement</span><select id="a-requirement"></select></label>
      <label class="field"><span id="a-field-label">Field</span><select id="a-field"></select></label>
      <label class="field"><span>BVA mode</span><select id="a-mode"></select></label>
    </div>
  </div>

  <div id="a-summary"></div>

  <div class="tabs">
    <button class="tab on" data-tab="tab-bva" type="button">Boundary Value Analysis</button>
    <button class="tab" data-tab="tab-ep" type="button">Equivalence Partitioning</button>
    <button class="tab" data-tab="tab-dt" type="button">Decision Table</button>
  </div>
  <section id="tab-bva"></section>
  <section id="tab-ep" hidden></section>
  <section id="tab-dt" hidden></section>
</div>

<div class="next-row"><a class="btn primary" href="/test-cases">Next: Test Cases →</a></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/analysis.js') }}"></script>
{% endblock %}
```
