# `web/templates/sync.html` (20 lines)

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
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#F7F8FA;
    color:#5F6775; font:16px/1.5 system-ui, sans-serif; }
</style>
</head>
<body>
<h1 style="font:inherit; margin:0">Loading your project…</h1>
<script src="{{ url_for('static', filename='js/sync.js') }}"></script>
</body>
</html>
```
