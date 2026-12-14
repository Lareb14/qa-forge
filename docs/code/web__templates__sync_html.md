# `web/templates/sync.html` (17 lines)

Shown for a moment when this server copy must get the project back from the browser.

## Code

```html
<!DOCTYPE html>
<!-- Shown for a moment when this server copy must get the project back from the browser. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>QA Forge</title>
<meta name="description" content="QA Forge turns your rules into test cases with boundary value analysis, equivalence partitioning and decision tables, checks your tests for gaps and checks web pages for problems.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="{{ url_for('static', filename='css/sync.css') }}">
</head>
<body>
<h1>Loading your project…</h1>
<script src="{{ url_for('static', filename='js/sync.js') }}"></script>
</body>
</html>
```
