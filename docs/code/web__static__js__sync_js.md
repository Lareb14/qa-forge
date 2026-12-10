# `web/static/js/sync.js` (18 lines)

The server copy that answered has an older project than this browser.

## Code

```javascript
/* The server copy that answered has an older project than this browser.
   Send it the copy the browser kept and open the page again. */
(() => {
  const forget = () => {            // nothing usable here: go on with what the server has
    document.cookie = "qf_rev=; Max-Age=0; path=/";
    sessionStorage.removeItem("qf-sync");
    window.location.reload();
  };
  const tries = Number(sessionStorage.getItem("qf-sync") || 0);
  const newest = (document.cookie.match(/(?:^|; )qf_rev=([^;]*)/) || [])[1] || "";
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("qa-forge-state")); } catch (error) { saved = null; }
  if (!saved || saved.rev !== newest || tries >= 12) { forget(); return; }
  sessionStorage.setItem("qf-sync", String(tries + 1));
  fetch("/api/project/sync", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(saved) }).then(() => window.location.reload(), forget);
})();
```
