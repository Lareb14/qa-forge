# `web/templates/sync.html` (19 lines)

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
<link rel="icon" href="data:,">
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#07060A;
    color:#948CA6; font:16px/1.5 system-ui, sans-serif; }
</style>
</head>
<body>
<p>Loading your project…</p>
<script src="{{ url_for('static', filename='js/sync.js') }}"></script>
</body>
</html>
```
