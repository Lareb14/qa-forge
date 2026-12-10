# `web/templates/base.html` (100 lines)

Shared frame of every page: top bar, Project menu, page title and workflow bar.

## Code

```html
<!DOCTYPE html>
<!-- Shared frame of every page: top bar, Project menu, page title and workflow bar. -->
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{ title }} · QA Forge</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%234F6BF6%27/%3E%3Ctext x=%2716%27 y=%2722%27 font-size=%2715%27 font-weight=%27700%27 font-family=%27Arial%27 text-anchor=%27middle%27 fill=%27%23FFFFFF%27%3EQA%3C/text%3E%3C/svg%3E">
  <!-- Use the saved colour mode before the page is drawn (no flash). -->
  <script>
    document.documentElement.dataset.theme = localStorage.getItem("qa-forge-theme") || "dark";
  </script>
  <link rel="stylesheet" href="{{ url_for('static', filename='css/theme.css') }}">
  <link rel="stylesheet" href="{{ url_for('static', filename='css/app.css') }}">
  <link rel="stylesheet" href="{{ url_for('static', filename='css/effects.css') }}">
  {% block styles %}{% endblock %}
</head>
<body>
<div class="scroll-line" id="scroll-line" aria-hidden="true"></div>
  <!-- Top bar: logo, page links, Project menu, light / dark button -->
<header class="topbar">
  <div class="topbar-in">
    <a class="atg-logo" href="/">
      <div class="mark">QA</div>
      <div class="name">QA Forge</div>
    </a>
    <nav class="nav" aria-label="Pages">
      {% for label, address, pages in nav %}
      <a href="{{ address }}" class="{{ 'on' if page in pages else '' }}">{{ label }}</a>
      {% endfor %}
    </nav>
    <div class="project-menu">
      <button class="project-btn" id="project-button" type="button">
        <span class="atg-ico" aria-hidden="true">folder</span>
        <span class="project-label" id="project-label">{{ project_name }}</span>
        <span class="atg-ico" aria-hidden="true">expand_more</span>
      </button>
      <div class="popover" id="project-popover" hidden>
        <form id="project-form">
          <label class="field"><span>Project name</span>
            <input type="text" id="project-name" value="{{ project_name }}" maxlength="60">
          </label>
          <button class="btn primary" type="submit">Save</button>
        </form>
        <p class="hint">Your work is saved automatically as you go.</p>
        <button class="btn" id="project-new" type="button">New project</button>
        <button class="btn" id="project-demo" type="button">Load Demo</button>
        <div id="project-messages"></div>
      </div>
    </div>
    <button class="mode-btn" id="mode-toggle" type="button" aria-label="Switch colour mode"></button>
  </div>
</header>

<div class="wrap">

  <main>
    {% if page != "home" %}
    <div class="atg-page-head">
      <div class="atg-page-icon"><span class="atg-ico" aria-hidden="true">{{ icon }}</span></div>
      <div>
        <p class="atg-page-title">{{ title }}</p>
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

<!-- Footer: the same on every page -->
<footer class="footer">
  <div class="footer-in">
    <a class="atg-logo" href="/"><div class="mark">QA</div><div class="name">QA Forge</div></a>
    <nav aria-label="Footer">
      {% for label, address, pages in nav %}<a href="{{ address }}">{{ label }}</a>{% endfor %}
    </nav>
    <span>Software Verification &amp; Validation project</span>
  </div>
</footer>

<div class="toasts" id="toasts" aria-live="polite"></div>
<script src="{{ url_for('static', filename='js/common.js') }}"></script>
<script src="{{ url_for('static', filename='js/effects.js') }}"></script>
{% block scripts %}{% endblock %}
</body>
</html>
```
