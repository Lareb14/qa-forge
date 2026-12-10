# `web/templates/help.html` (27 lines)

Help page: the help texts come from web/texts.py and are shown as folding sections.

## Code

```html
{% extends "base.html" %}
<!-- Help page: the help texts come from web/texts.py and are shown as folding sections. -->
{% block content %}

{% for heading, body in sections %}
<details class="fold" {{ "open" if loop.first }}>
  <summary>{{ heading }}</summary>
  <div class="fold-body md">{{ body | safe }}</div>
</details>
{% endfor %}

<details class="fold">
  <summary>FAQ</summary>
  <div class="fold-body md">
    {% for question, answer in faq %}
    <p><strong>{{ question }}</strong></p>
    <p>{{ answer }}</p>
    {% endfor %}
  </div>
</details>

<details class="fold">
  <summary>About</summary>
  <div class="fold-body md">{{ about | safe }}</div>
</details>
{% endblock %}
```
