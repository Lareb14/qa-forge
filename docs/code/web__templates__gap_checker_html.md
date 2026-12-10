# `web/templates/gap_checker.html` (67 lines)

Gap Checker page: paste or upload your own tests, choose what to compare with, and see the result.

## Code

```html
{% extends "base.html" %}
<!-- Gap Checker page: paste or upload your own tests, choose what to compare with, and see the result. -->
{% block content %}
<div id="gap-empty"></div>

<div id="gap-body" hidden>
  <!-- 1. The tester's own test cases -->
  <div class="box">
    <p class="atg-card-title">1 · Your test cases</p>
    <div class="tabs">
      <button class="tab on" data-tab="gap-paste" type="button">Paste</button>
      <button class="tab" data-tab="gap-upload" type="button">Upload</button>
    </div>
    <section id="gap-paste">
      <label class="field"><span>Paste your test cases</span>
        <textarea id="gap-text" class="atg-mono" style="min-height:240px"
                  placeholder="{{ placeholder }}"></textarea>
      </label>
    </section>
    <section id="gap-upload" hidden>
      <label class="dropzone" id="gap-drop">
        <span id="gap-file-name">Drop your test cases here (.csv, .xlsx) or click to browse</span>
        <span class="atg-caption">Max 1 MB. The first sheet is read; the first non-empty row is the header.</span>
        <input type="file" id="gap-file" accept=".csv,.xlsx" hidden>
      </label>
      <div class="row" style="margin-top:10px">
        <button class="btn small" type="button" id="gap-file-clear" hidden>Remove file</button>
      </div>
    </section>
    <div class="row" style="margin-top:14px">
      <button class="btn" type="button" id="gap-read">Read test cases</button>
      <button class="btn" type="button" id="gap-sample">Try sample file</button>
      <a class="btn" href="/api/gap/template" download>Download template</a>
    </div>
    <details class="fold" style="margin-top:14px">
      <summary>Accepted formats</summary>
      <div class="fold-body md">{{ formats_help | safe }}</div>
    </details>
  </div>

  <!-- What the tool understood from the pasted or uploaded test cases -->
  <div id="gap-read-messages"></div>
  <div id="gap-preview"></div>

  <!-- 2. What to compare with -->
  <div class="box">
    <p class="atg-card-title">2 · Compare with</p>
    <div class="grid2">
      <div class="field"><span>Requirements</span><div id="gap-requirements" class="row"></div></div>
      <div class="field"><span>BVA mode</span><div id="gap-modes" class="row"></div></div>
    </div>
  </div>

  <div class="row">
    <button class="btn primary big" type="button" id="gap-check">Check for Gaps</button>
  </div>
  <div id="gap-messages"></div>
  <div id="gap-result"></div>
</div>

<div class="next-row"><a class="btn primary" href="/export">Next: Export →</a></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/gap_checker.js') }}"></script>
{% endblock %}
```
