# `web/static/js/home.js` (46 lines)

Home page: the live demo box.

## Code

```javascript
/* Home page: the live demo box. */

const tryText = $("#try-text");
const tryResult = $("#try-result");

/** Ask the backend for the test cases of the typed rule and show them. */
async function showTestCases() {
  tryResult.innerHTML = UI.busy("Generating...");
  const answer = await api("POST", "/api/try", { text: tryText.value });
  if (!answer.ok) {
    tryResult.innerHTML = UI.errors(answer.errors);
    return;
  }
  const parts = answer.results.map((result) => (
    UI.summary(result.title, result.summary)
    + `<p class="atg-caption">${result.count} test cases, each with its expected result and reason:</p>`
    + UI.table(result.table, { wide: ["Reason"] })));
  tryResult.innerHTML = UI.errors(answer.warnings) + parts.join("")
    + '<div class="row" style="margin-top:14px">'
    + '<button class="btn" id="try-add" type="button">Add to my project</button></div>';
}

$("#try-form").addEventListener("submit", (event) => {
  event.preventDefault();
  showTestCases();
});

// Example chips: put the rule into the box and generate straight away.
$$("[data-example]").forEach((button) => {
  button.addEventListener("click", () => {
    tryText.value = button.dataset.example;
    showTestCases();
  });
});

// "Add to my project" appears after Generate, so listen on the result box.
tryResult.addEventListener("click", async (event) => {
  if (event.target.id !== "try-add") return;
  const answer = await api("POST", "/api/try/add", { text: tryText.value });
  if (answer.ok) UI.toast(answer.message);
  else UI.toast(answer.errors[0], "error");
});

// Show the result of the first example straight away, so the demo box is never empty.
showTestCases();
```
