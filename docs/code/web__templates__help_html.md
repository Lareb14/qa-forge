# `web/templates/help.html` (38 lines)

Help page: a step-by-step guide to the app (texts come from web/texts.py).

## Code

```html
{% extends "base.html" %}
<!-- Help page: a step-by-step guide to the app (texts come from web/texts.py). -->
{% block content %}

<nav class="guide-nav" aria-label="Parts of the guide">
  {% for title, icon, address, button, steps, tip in guide %}
  <a href="#part-{{ loop.index }}"><b>{{ loop.index }}</b>{{ title }}</a>
  {% endfor %}
</nav>

{% for title, icon, address, button, steps, tip in guide %}
<section class="box guide" id="part-{{ loop.index }}">
  <div class="guide-head">
    <div class="guide-num">{{ loop.index }}</div>
    <h2>{{ title }}</h2>
    <a class="btn small" href="{{ address }}"><span class="atg-ico" aria-hidden="true">{{ icon }}</span> {{ button }}</a>
  </div>
  <ol class="guide-steps md">
    {% for step in steps %}<li>{{ step | safe }}</li>{% endfor %}
  </ol>
  <div class="guide-tip md"><span class="atg-ico" aria-hidden="true">lightbulb</span>{{ tip | safe }}</div>
</section>
{% endfor %}

<p class="atg-section-title">More details</p>
{% for heading, body in sections %}
<details class="fold">
  <summary>{{ heading }}</summary>
  <div class="fold-body md">{{ body | safe }}</div>
</details>
{% endfor %}

<details class="fold">
  <summary>About</summary>
  <div class="fold-body md">{{ about | safe }}</div>
</details>
{% endblock %}
```
