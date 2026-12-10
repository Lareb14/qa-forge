# `web/templates/website_checker.html` (52 lines)

Website Checker page: address box, options and the result of the check (filled by website_checker.js).

## Code

```html
{% extends "base.html" %}
<!-- Website Checker page: address box, options and the result of the check (filled by website_checker.js). -->
{% block content %}
<div class="atg-chips"><span class="atg-chip muted">Standalone tool</span></div>

<div class="box">
  <p class="atg-card-title">Website address</p>
  <form id="web-form" class="stack">
    <label class="field"><span>Website address</span>
      <input type="text" id="web-url" placeholder="https://example.com" autocomplete="url">
    </label>
    <div class="row">
      <button class="btn primary" type="submit" id="web-check">Check Website</button>
      <button class="btn" type="button" id="web-test">Try the built-in test page</button>
    </div>
    <p class="atg-caption">The checker sends a request to every link on the page. Only check sites
      you are allowed to test.</p>
  </form>
</div>

<details class="fold">
  <summary>Options</summary>
  <div class="fold-body stack">
    <div class="row">
      <label class="check"><input type="checkbox" id="o-links"> Check links</label>
      <label class="check"><input type="checkbox" id="o-images"> Check images</label>
      <label class="check"><input type="checkbox" id="o-external"> Include external links</label>
    </div>
    <label class="check"><input type="checkbox" id="o-quality">
      Check page quality (accessibility, SEO, security, HTML mistakes)</label>
    <div class="grid3">
      <label class="field"><span>Max links: <b id="o-max-value"></b></span>
        <input type="range" id="o-max" step="10"></label>
      <label class="field"><span>Timeout: <b id="o-timeout-value"></b> s</span>
        <input type="range" id="o-timeout" step="1"></label>
      <label class="field"><span>Speed test repeats: <b id="o-runs-value"></b></span>
        <input type="range" id="o-runs" step="1">
        <span class="hint">The website is checked once. Only the page download is repeated this
          many times, to measure the average speed.</span></label>
    </div>
  </div>
</details>

<div id="web-messages"></div>
<div id="web-result"></div>
<div id="web-history"></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/website_checker.js') }}"></script>
{% endblock %}
```
