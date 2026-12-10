# `web/templates/requirements.html` (158 lines)

Requirements page: Form Builder, Plain English and Decision Table on the left, the requirement list on the right.

## Code

```html
{% extends "base.html" %}
<!-- Requirements page: Form Builder, Plain English and Decision Table on the left, the requirement list on the right. -->
{% block content %}
<div class="cols">

  <!-- Left: three ways to add a requirement -->
  <div>
    <div class="tabs">
      <button class="tab on" data-tab="tab-form" type="button">Form Builder</button>
      <button class="tab" data-tab="tab-english" type="button">Plain English</button>
      <button class="tab" data-tab="tab-table" type="button">Decision Table</button>
    </div>

    <!-- 1. Form Builder -->
    <section id="tab-form">
      <form class="box stack" id="req-form" novalidate>
        <p class="atg-card-title" id="form-heading">New requirement</p>
        <label class="field"><span>Requirement title</span>
          <input type="text" id="f-title" placeholder="e.g. Age validation">
        </label>
        <div class="grid2">
          <label class="field"><span>Field name</span>
            <input type="text" id="f-name" placeholder="e.g. Age">
          </label>
          <label class="field"><span>Data type</span>
            <select id="f-type">
              <option value="INTEGER">Integer</option>
              <option value="DECIMAL">Decimal</option>
              <option value="STRING">String</option>
              <option value="EMAIL">Email</option>
              <option value="ENUM">Enum (list of options)</option>
            </select>
          </label>
        </div>

        <!-- Shown for Integer and Decimal -->
        <div class="grid3" data-for="INTEGER DECIMAL">
          <label class="field"><span>Minimum value</span>
            <input type="number" id="f-min" placeholder="(none)" step="any">
          </label>
          <label class="field"><span>Maximum value</span>
            <input type="number" id="f-max" placeholder="(none)" step="any">
          </label>
          <label class="field" data-for="DECIMAL"><span>Decimal places (1–4)</span>
            <input type="number" id="f-places" value="2" min="1" max="4" step="1">
          </label>
        </div>

        <!-- Shown for Email -->
        <label class="check" data-for="EMAIL">
          <input type="checkbox" id="f-limits"> Add length limits
        </label>

        <!-- Shown for String, and for Email when "Add length limits" is ticked -->
        <div class="grid3" data-for="STRING EMAIL" id="length-row">
          <label class="field"><span>Minimum length</span>
            <input type="number" id="f-minlen" placeholder="(none)" step="1" min="0">
          </label>
          <label class="field"><span>Maximum length</span>
            <input type="number" id="f-maxlen" placeholder="(none)" step="1" min="0">
          </label>
        </div>

        <!-- Shown for Enum -->
        <label class="field" data-for="ENUM"><span>Allowed values <span class="hint">(one per line, 2 to 20 values)</span></span>
          <textarea id="f-options" placeholder="BSCS&#10;BSSE&#10;BSIT"></textarea>
        </label>

        <label class="check"><input type="checkbox" id="f-required" checked> Required field</label>
        <label class="field"><span>Description (optional)</span>
          <input type="text" id="f-description">
        </label>

        <div id="form-meaning"></div>
        <div id="form-errors"></div>
        <div class="row">
          <button class="btn primary" type="submit" id="form-submit">Add Requirement</button>
          <button class="btn" type="button" id="form-cancel" hidden>Cancel</button>
        </div>
      </form>
    </section>

    <!-- 2. Plain English -->
    <section id="tab-english" hidden>
      <div class="box stack">
        <p class="atg-card-title">Type your rules</p>
        <label class="field"><span>Requirements <span class="hint">(one per line or sentence)</span></span>
          <textarea id="english-text" class="atg-mono" style="min-height:170px"
                    placeholder="Age: 18 to 60"></textarea>
        </label>
        <div class="row">
          <button class="btn primary" type="button" id="english-understand">Understand Requirements</button>
          <button class="btn" type="button" id="english-example">Try example</button>
        </div>
        <details class="fold">
          <summary>Supported formats</summary>
          <div class="fold-body md">
            <p><strong>Short form</strong></p>{{ short_help | safe }}
            <p><strong>Sentence form</strong></p>{{ sentence_help | safe }}
          </div>
        </details>
      </div>
      <div id="english-errors"></div>
      <div id="english-preview"></div>
    </section>

    <!-- 3. Decision Table -->
    <section id="tab-table" hidden>
      <div class="box stack">
        <p class="atg-card-title" id="dt-heading">New decision table</p>
        <label class="field"><span>Decision table name</span>
          <input type="text" id="dt-name" placeholder="e.g. Login">
        </label>
        <div>
          <p><strong>Conditions (yes/no questions)</strong></p>
          <div id="dt-conditions"></div>
          <button class="btn small" type="button" id="dt-add-condition">Add condition</button>
        </div>
        <div>
          <p><strong>Actions</strong></p>
          <div id="dt-actions"></div>
          <button class="btn small" type="button" id="dt-add-action">Add action</button>
        </div>
        <div class="row">
          <button class="btn" type="button" id="dt-generate">Generate Rules</button>
        </div>
        <div id="dt-rules"></div>
        <div id="dt-preview"></div>
        <div id="dt-errors"></div>
        <div class="row">
          <button class="btn primary" type="button" id="dt-save">Save Decision Table</button>
          <button class="btn" type="button" id="dt-clear">Clear</button>
        </div>
      </div>
    </section>
  </div>

  <!-- Right: the requirements of the project -->
  <div>
    <div class="list-head">
      <p class="atg-section-title" id="list-title">Requirements (0)</p>
      <div class="row">
        <button class="btn small" type="button" data-project="demo">Load demo</button>
        <button class="btn small" type="button" data-project="new" id="clear-all" hidden>Clear all</button>
      </div>
    </div>
    <div id="project-messages"></div>
    <div id="req-list"></div>
  </div>
</div>

<div class="next-row"><a class="btn primary" href="/analysis">Next: Analysis →</a></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/requirements.js') }}"></script>
{% endblock %}
```
