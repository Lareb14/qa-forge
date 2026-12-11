# `web/templates/website_checker.html` (59 lines)

Website Checker page: address box, options and the result of the check (filled by website_checker.js).

## Code

```html
{% extends "base.html" %}
<!-- Website Checker page: address box, options and the result of the check (filled by website_checker.js). -->
{% block content %}
<div class="box">
  <form id="web-form" class="stack">
    <label class="field"><span>Address of the web page to check</span>
      <div class="address-row">
        <input type="text" id="web-url" placeholder="https://example.com" autocomplete="url">
        <button class="btn primary" type="submit" id="web-check">
          <span class="atg-ico" aria-hidden="true">travel_explore</span> Check Website</button>
      </div>
    </label>
    <p class="atg-caption" style="margin:0">The checker sends a request to every link on the page.
      Only check sites you are allowed to test.</p>
    <!-- Well-known public pages to try: a click puts the address in the box and checks it live -->
    <div class="samples">
      <span>No website of your own? Try a well-known page:</span>
      <button class="btn small" type="button" data-sample="https://en.wikipedia.org/wiki/Software_testing">
        <span class="atg-ico" aria-hidden="true">public</span> Wikipedia: Software testing</button>
      <button class="btn small" type="button" data-sample="https://www.who.int/">
        <span class="atg-ico" aria-hidden="true">public</span> WHO (who.int)</button>
      <button class="btn small" type="button" data-sample="https://www.w3.org/">
        <span class="atg-ico" aria-hidden="true">public</span> W3C (w3.org)</button>
    </div>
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
