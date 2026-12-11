# `web/templates/base.html` (73 lines)

Shared frame of every page: top bar, page title and workflow bar.

## Code

```html
<!DOCTYPE html>
<!-- Shared frame of every page: top bar, page title and workflow bar. -->
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{ title }} · QA Forge</title>
  <meta name="description" content="QA Forge turns your rules into test cases with boundary value analysis, equivalence partitioning and decision tables, checks your tests for gaps and checks web pages for problems.">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%232563EB%27/%3E%3Ctext x=%2716%27 y=%2722%27 font-size=%2715%27 font-weight=%27700%27 font-family=%27Arial%27 text-anchor=%27middle%27 fill=%27%23FFFFFF%27%3EQA%3C/text%3E%3C/svg%3E">
  <!-- Use the saved colour mode before the page is drawn (no flash). -->
  <script>
    document.documentElement.dataset.theme = localStorage.getItem("qa-forge-mode") || "light";
  </script>
  <link rel="stylesheet" href="{{ url_for('static', filename='css/theme.css') }}">
  <link rel="stylesheet" href="{{ url_for('static', filename='css/app.css') }}">
  <link rel="stylesheet" href="{{ url_for('static', filename='css/effects.css') }}">
  {% block styles %}{% endblock %}
</head>
<body class="page-{{ page }}">
<div class="scroll-line" id="scroll-line" aria-hidden="true"></div>
  <!-- Top bar: logo, page links, Project menu, light / dark button -->
<header class="topbar">
  <div class="topbar-in">
    <a class="atg-logo" href="/">
      <div class="mark">QA</div>
      <div class="name">QA Forge</div>
    </a>
    <nav class="nav" aria-label="Pages">
      {% set icons = {"Home": "home", "Test Generator": "rule", "Gap Checker": "fact_check",
                      "Website Checker": "language", "Export": "download", "Help": "help"} %}
      {% for label, address, pages in nav %}
      <a href="{{ address }}" class="{{ 'on' if page in pages else '' }}"><span class="atg-ico" aria-hidden="true">{{ icons[label] }}</span>{{ label }}</a>
      {% endfor %}
    </nav>
    <button class="mode-btn" id="mode-toggle" type="button" aria-label="Switch colour mode"></button>
  </div>
</header>

<div class="wrap">

  <main>
    {% if page != "home" %}
    <div class="atg-page-head">
      <div class="atg-page-icon"><span class="atg-ico" aria-hidden="true">{{ icon }}</span></div>
      <div>
        <h1 class="atg-page-title">{{ title }}</h1>
        <p class="atg-page-subtitle">{{ subtitle }}</p>
      </div>
    </div>
    {% endif %}

    {% if steps %}
    <!-- Workflow bar: Requirements > Analysis > Test Cases > Gap Check > Export -->
    <div class="atg-stepper">
      {% for step in steps %}
      <a class="atg-step {{ step.state }}" href="{{ step.address }}">
        <span class="dot">{{ "✓" if step.state == "done" else step.number }}</span>{{ step.name }}
      </a>
      {% endfor %}
    </div>
    {% endif %}

    {% block content %}{% endblock %}
  </main>
</div>

<div class="toasts" id="toasts" aria-live="polite"></div>
<script src="{{ url_for('static', filename='js/common.js') }}"></script>
<script src="{{ url_for('static', filename='js/effects.js') }}"></script>
{% block scripts %}{% endblock %}
</body>
</html>
```
