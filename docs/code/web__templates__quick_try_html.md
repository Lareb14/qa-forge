# `web/templates/quick_try.html` (27 lines)

Quick Try page: type one rule, see its summary and test cases, add it to the project.

## Code

```html
{% extends "base.html" %}
<!-- Quick Try page: type one rule, see its summary and test cases, add it to the project. -->
{% block content %}

<div class="box">
  <p class="atg-card-title">Your rule</p>
  <form class="try-row" id="try-form">
    <input type="text" id="try-text" value="Age: 18 to 60" aria-label="Rule"
           placeholder="For example: Age: 18 to 60">
    <button class="btn primary" type="submit">Generate</button>
  </form>
  <div class="try-examples">
    <span class="atg-caption">Or pick an example:</span>
    {% for example in ["Age: 18 to 60", "Password must be 8 to 16 characters",
                       "CGPA: 0.00 to 4.00", "Email must be a valid email"] %}
    <button class="btn chip" type="button" data-example="{{ example }}">{{ example }}</button>
    {% endfor %}
  </div>
</div>

<div id="try-result"></div>
{% endblock %}

{% block scripts %}
<script src="{{ url_for('static', filename='js/quick_try.js') }}"></script>
{% endblock %}
```
