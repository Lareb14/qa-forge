# `web/templates/home.html` (150 lines)

Home page: hero, three facts, the project numbers, how it works, the feature grid and the closing panel.

## Code

```html
{% extends "base.html" %}
<!-- Home page: hero, three facts, the project numbers, how it works, the feature grid and the closing panel. -->
{% block styles %}
<link rel="stylesheet" href="{{ url_for('static', filename='css/home.css') }}">
{% endblock %}
{% block content %}

<!-- Hero: headline and buttons on the left, the round animated graphic on the right -->
<section class="hero">
  <div class="atg-hero">
    <span class="eyebrow"><i></i>BVA, EP and decision tables in one place</span>
    <h1>Type a rule.<br><span class="hl">Get your test cases.</span></h1>
    <p>Write a rule like "Age: 18 to 60" and get edge values, groups and ready-to-use test cases.
      Then check your own tests and your website.</p>
    <div class="hero-buttons">
      <a class="btn primary big" href="/requirements">Get started</a>
      <button class="btn big" type="button" data-project="demo" data-go="/requirements">See the demo</button>
    </div>
    <div id="project-messages" style="margin-top:14px"></div>
  </div>
  <!-- 3D scene: a turning cube with three orbits around it (decoration only).
       It leans towards the mouse; see effects.css and effects.js. -->
  <div class="scene3d" aria-hidden="true">
    <div class="glow"></div>
    <div class="space">
      <div class="orbit o1"><span></span></div>
      <div class="orbit o2"><span></span></div>
      <div class="orbit o3"><span></span></div>
      <div class="cube">
        <b class="front"><span class="atg-ico">check</span></b>
        <b class="back">QA</b>
        <b class="right">BVA</b>
        <b class="left">EP</b>
        <b class="top"><span class="atg-ico">bolt</span></b>
        <b class="bottom">DT</b>
      </div>
      <div class="tag t1"><span class="atg-ico">check_circle</span>Boundary values</div>
      <div class="tag t2"><span class="atg-ico">check_circle</span>Equivalence groups</div>
      <div class="tag t3"><span class="atg-ico">check_circle</span>Decision tables</div>
    </div>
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

<!-- How it works: three steps -->
<div class="section-head reveal">
  <span class="kicker">How it works</span>
  <h2>From a rule to test cases in three steps</h2>
</div>
<div class="steps reveal">
  <div class="step">
    <div class="num">1</div>
    <h3>Write a rule</h3>
    <p>Use a form, a plain sentence like <code>Age: 18 to 60</code>, or a decision table.</p>
  </div>
  <div class="step">
    <div class="num">2</div>
    <h3>See the analysis</h3>
    <p>Edge values, valid and invalid groups and decision rules, each with a plain reason.</p>
  </div>
  <div class="step">
    <div class="num">3</div>
    <h3>Get your test cases</h3>
    <p>Ready-to-use test cases you can edit, check for gaps and download as Excel.</p>
  </div>
</div>

<!-- Feature grid: every card is a link and shows a small moving sample -->
<div class="section-head reveal">
  <span class="kicker">What you can do</span>
  <h2>Four tools in one place</h2>
</div>
<div class="bento reveal">
  <a class="atg-card bento-card wide" href="/requirements">
    <div class="tool-top"><span class="tool-icon"><span class="atg-ico">rule</span></span><h3>Test case generator</h3><span class="tool-no">TOOL 01</span></div>
    <p>Boundary values, equivalence groups and decision-table rules from one rule.</p>
    <span class="open">Open the generator <span class="atg-ico">arrow_forward</span></span>
    <div class="sample" aria-hidden="true">
      <div class="mini-line"><span class="bad"></span><span class="good"></span><span class="bad"></span></div>
      <div class="mini-dots">
        {% for place, label, out in [(11, "17", 1), (18.5, "18", 0), (25, "19", 0),
                                     (75, "59", 0), (81.5, "60", 0), (89, "61", 1)] %}
        <i class="{{ 'out' if out }}" style="left:{{ place }}%; animation-delay:{{ loop.index0 * 0.18 }}s"></i>
        <b style="left:{{ place }}%">{{ label }}</b>
        {% endfor %}
      </div>
    </div>
  </a>
  <a class="atg-card bento-card" href="/gap-checker">
    <div class="tool-top"><span class="tool-icon"><span class="atg-ico">fact_check</span></span><h3>Gap checker</h3><span class="tool-no">TOOL 02</span></div>
    <p>Compare your own tests and see which values you missed.</p>
    <span class="open">Check for gaps <span class="atg-ico">arrow_forward</span></span>
    <div class="sample" aria-hidden="true"><div class="mini-ring"><div>Coverage</div></div></div>
  </a>
  <a class="atg-card bento-card" href="/website-checker">
    <div class="tool-top"><span class="tool-icon"><span class="atg-ico">language</span></span><h3>Website checker</h3><span class="tool-no">TOOL 03</span></div>
    <p>Broken links, missing image text, page mistakes and load time.</p>
    <span class="open">Check a website <span class="atg-ico">arrow_forward</span></span>
    <div class="sample mini-rows" aria-hidden="true">
      <div><span class="atg-ico ok">check_circle</span>Links</div>
      <div><span class="atg-ico warn">warning</span>Images without text</div>
      <div><span class="atg-ico bad">cancel</span>Broken links</div>
    </div>
  </a>
  <a class="atg-card bento-card wide" href="/export">
    <div class="tool-top"><span class="tool-icon"><span class="atg-ico">download</span></span><h3>Excel export</h3><span class="tool-no">TOOL 04</span></div>
    <p>One formatted workbook with your test cases, gap results and website results.</p>
    <span class="open">Go to export <span class="atg-ico">arrow_forward</span></span>
    <div class="sample" aria-hidden="true">
      <div class="mini-sheet">
        <div class="tabs-row"><span class="on">Summary</span><span>Test Cases</span><span>Gap Check</span><span>Website</span></div>
        <div class="cells">{% for cell in range(12) %}<i style="animation-delay:{{ cell * 0.08 }}s"></i>{% endfor %}</div>
      </div>
    </div>
  </a>
</div>

<!-- Closing panel -->
<div class="cta reveal">
  <h2>Ready to build your test cases?</h2>
  <p>Start with your own rules, or load the demo project to see every page filled in.</p>
  <div class="hero-buttons">
    <a class="btn primary big" href="/requirements">Get started</a>
    <a class="btn big" href="/quick-try">Try a quick rule</a>
  </div>
</div>
{% endblock %}
```
