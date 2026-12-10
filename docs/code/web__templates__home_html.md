# `web/templates/home.html` (90 lines)

Home page: hero, moving word strip, the 'See it in action' box and the feature cards.

## Code

```html
{% extends "base.html" %}
<!-- Home page: hero, moving word strip, the 'See it in action' box and the feature cards. -->
{% block content %}

<!-- Hero: headline on the left, animated graphic on the right -->
<section class="hero">
  <div class="atg-hero">
    <h1>Type a rule.<br><span class="hl">Get your test cases.</span></h1>
    <p>Type a rule and get edge values, groups and ready-to-use test cases, then check your own
      tests and your website.</p>
    <a class="btn primary big" href="/requirements">Start New Project</a>
  </div>
  <div class="atg-art" aria-hidden="true">
    <div class="glow"></div>
    <div class="ring r3"></div><div class="ring r2"></div><div class="ring r1"></div>
    <div class="core"><i></i><i></i><b><span class="atg-ico">check</span></b></div>
    <div class="tag t1"><span class="atg-ico">check_circle</span>Boundary values</div>
    <div class="tag t2"><span class="atg-ico">check_circle</span>Equivalence classes</div>
    <div class="tag t3"><span class="atg-ico">check_circle</span>Decision tables</div>
  </div>
</section>

<!-- Moving strip with the techniques -->
{% set words = ["Boundary values", "Equivalence classes", "Decision tables", "Gap checker",
                "Website checker", "Excel export"] %}
<div class="atg-marquee" aria-hidden="true">
  <div class="track">
    {% for copy in range(2) %}{% for word in words %}
    <span class="{{ 'ghost' if loop.index0 % 2 else 'solid' }}">{{ word }}</span>
    {% if loop.index0 % 3 == 2 %}<span class="star">*</span>{% endif %}
    {% endfor %}{% endfor %}
  </div>
</div>

<!-- See it in action: one rule in, test cases out -->
<p class="atg-section-title">See it in action</p>
<div class="box">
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
  <div id="try-result" style="margin-top:16px"></div>
</div>

{% if glance %}
<p class="atg-section-title">Your project at a glance</p>
<div class="atg-grid cols-4 atg-metrics">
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
<div class="atg-grid cols-4">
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
