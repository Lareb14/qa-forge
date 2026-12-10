# `web/templates/export.html` (36 lines)

Export page: tick the sections and download the Excel workbook.

## Code

```html
{% extends "base.html" %}
<!-- Export page: tick the sections and download the Excel workbook. -->
{% block content %}
<div id="export-empty"></div>

<div class="box" id="export-box" hidden>
  <p class="atg-section-title" style="margin-top:0">Excel workbook (.xlsx)</p>
  <p class="atg-caption">One formatted workbook with a Summary sheet and one sheet per result:
    styled headers, frozen header rows, filters and colored status cells. With everything
    selected it has 10 sheets.</p>

  <div class="grid3" id="export-sections" style="margin:18px 0"></div>
  <label class="field" id="export-website-row" hidden style="margin-bottom:18px">
    <span>Website check to include</span><select id="export-website"></select>
  </label>

  <form class="row" id="export-name-form" style="align-items:flex-end; margin-bottom:18px">
    <label class="field" style="flex:1; min-width:220px"><span>Project name (used for the file name)</span>
      <input type="text" id="export-name" maxlength="60"></label>
    <button class="btn" type="submit">Save name</button>
  </form>

  <div id="export-messages"></div>
  <div class="download-bar">
    <div><b>Your Excel file</b><div class="atg-caption" id="export-file"></div></div>
    <button class="btn primary big" type="button" id="export-download">
      <span class="atg-ico" aria-hidden="true">download</span> Download Excel workbook</button>
  </div>
  <div id="export-done"></div>
</div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/export.js') }}"></script>
{% endblock %}
```
