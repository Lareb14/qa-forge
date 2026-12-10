# `web/templates/home.html` (67 lines)

Home page: hero, three facts, the project numbers and the feature cards.

## Code

```html
{% extends "base.html" %}
<!-- Home page: hero, three facts, the project numbers and the feature cards. -->
{% block content %}

<!-- Hero: centred headline with the two main buttons -->
<section class="hero atg-hero">
  <!-- Floating sample results around the headline (decoration only) -->
  <div class="floaters" aria-hidden="true">
    <span class="floater f1"><b>17</b><span class="cell invalid">Invalid</span></span>
    <span class="floater f2"><b>18</b><span class="cell valid">Valid</span></span>
    <span class="floater f3"><span class="atg-ico">check_circle</span>Boundary values</span>
    <span class="floater f4"><span class="atg-ico">check_circle</span>Equivalence groups</span>
    <span class="floater f5"><b>61</b><span class="cell invalid">Invalid</span></span>
    <span class="floater f6"><span class="atg-ico">check_circle</span>Decision tables</span>
  </div>
  <span class="eyebrow"><i></i>BVA, EP and decision tables in one place</span>
  <h1>Type a rule.<br><span class="hl">Get your test cases.</span></h1>
  <p>Write a rule like "Age: 18 to 60" and get edge values, groups and ready-to-use test cases.
    Then check your own tests and your website.</p>
  <div class="hero-buttons">
    <a class="btn primary big" href="/requirements">Start New Project</a>
    <a class="btn big" href="/quick-try">Try a quick rule</a>
  </div>
</section>

<!-- Three short facts -->
<div class="facts reveal">
  {% for number, text in [("3", "test design techniques"), ("1 click", "to a formatted Excel file"),
                          ("Every value", "comes with a plain reason")] %}
  <div><b class="count">{{ number }}</b><span>{{ text }}</span></div>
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
      <div class="value count {{ 'metric-' ~ card.kind if card.kind }}">{{ card.value }}</div>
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
```
