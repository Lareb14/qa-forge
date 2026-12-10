# `web/templates/home.html` (82 lines)

Home page: hero, the live demo box, three facts and the feature cards.

## Code

```html
{% extends "base.html" %}
<!-- Home page: hero, the live demo box, three facts and the feature cards. -->
{% block content %}

<!-- Hero: centred headline with the two main buttons -->
<section class="hero atg-hero">
  <span class="eyebrow"><i></i>BVA, EP and decision tables in one place</span>
  <h1>Type a rule.<br><span class="hl">Get your test cases.</span></h1>
  <p>Write a rule like "Age: 18 to 60" and get edge values, groups and ready-to-use test cases.
    Then check your own tests and your website.</p>
  <div class="hero-buttons">
    <a class="btn primary big" href="/requirements">Start New Project</a>
    <a class="btn big" href="#try">See how it works</a>
  </div>
</section>

<!-- Live demo: one rule in, test cases out -->
<div class="showcase reveal" id="try">
  <div class="showcase-bar"><i></i><i></i><i></i><span>Try it: type a rule and press Generate</span></div>
  <div class="showcase-body">
    <form class="try-row" id="try-form">
      <input type="text" id="try-text" value="Age: 18 to 60" aria-label="Rule"
             placeholder="For example: Age: 18 to 60">
      <button class="btn primary" type="submit">Generate</button>
    </form>
    <div class="try-examples">
      <span class="atg-try-label">Try an example</span>
      {% for example in ["Age: 18 to 60", "Password must be 8 to 16 characters",
                         "CGPA: 0.00 to 4.00", "Email must be a valid email"] %}
      <button class="btn chip" type="button" data-example="{{ example }}">{{ example }}</button>
      {% endfor %}
    </div>
    <div id="try-result" style="margin-top:22px"></div>
  </div>
</div>

<!-- Three short facts -->
<div class="facts reveal">
  {% for number, text in [("3", "test design techniques"), ("1 click", "to a formatted Excel file"),
                          ("Every value", "comes with a plain reason")] %}
  <div><b>{{ number }}</b><span>{{ text }}</span></div>
  {% endfor %}
</div>

{% if glance %}
<p class="atg-section-title">Your project at a glance</p>
<div class="atg-grid cols-4 atg-metrics reveal">
  {% for card in glance %}
  <div class="atg-card atg-metric">
    <div class="tile {{ 'metric-' ~ card.kind if card.kind }}"><span class="atg-ico">{{ card.icon }}</span></div>
    <div class="body">
      <div class="label">{{ card.label }}</div>
      <div class="value {{ 'metric-' ~ card.kind if card.kind }}">{{ card.value }}</div>
    </div>
  </div>
  {% endfor %}
</div>
{% endif %}

<!-- Feature cards: the whole card is a link -->
<p class="atg-section-title">What you can do</p>
<div class="atg-grid cols-4 reveal">
  {% for icon, name, text, address in [
      ("bolt", "Test case generator", "Edge values, groups and decision-table rules from one rule.", "/requirements"),
      ("troubleshoot", "Gap checker", "Compare your own tests and see which values you missed.", "/gap-checker"),
      ("language", "Website checker", "Broken links, accessibility, security and HTML mistakes.", "/website-checker"),
      ("download", "Excel export", "One formatted workbook with every result.", "/export")] %}
  <a class="feature-link" href="{{ address }}">
    <div class="atg-card atg-feature">
      <div class="tile"><span class="atg-ico">{{ icon }}</span></div>
      <div class="atg-card-title">{{ name }}</div>
      <div class="atg-caption">{{ text }}</div>
    </div>
  </a>
  {% endfor %}
</div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/home.js') }}"></script>
{% endblock %}
```
