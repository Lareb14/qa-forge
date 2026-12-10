# `web/static/js/export.js` (82 lines)

Export page: choose the sections and download the Excel workbook.

## Code

```javascript
/* Export page: choose the sections and download the Excel workbook. */

const DONE_TEXT = "Your Excel file was downloaded. You have finished all five steps!";

async function loadExportPage() {
  const answer = await api("GET", "/api/export");
  if (!answer.any) {
    // Nothing to export yet: show where the data comes from.
    const links = [["Add requirements", "/requirements"], ["Generate test cases", "/test-cases"],
      ["Run a gap check", "/gap-checker"], ["Check a website", "/website-checker"]];
    $("#export-empty").innerHTML = UI.alert("error", answer.empty_message)
      + `<div class="row" style="margin-top:14px">${links.map(([label, href]) => (
        `<a class="btn" href="${href}">${label}</a>`)).join("")}</div>`;
    return;
  }
  $("#export-box").hidden = false;
  $("#export-file").textContent = `File name: ${answer.file_name}`;
  $("#export-name").value = answer.project_name;

  // One tick box per section; a section without data cannot be ticked.
  $("#export-sections").innerHTML = answer.sections.map((section) => `
    <div><label class="check ${section.available ? "" : "off"}">
      <input type="checkbox" value="${esc(section.id)}" ${section.available ? "checked" : "disabled"}>
      ${esc(section.label)}</label>
      <p class="atg-caption" style="margin-top:6px">${esc(section.caption)}</p></div>`).join("");

  $("#export-website").innerHTML = answer.checks.map((check) => (
    `<option value="${check.index}">${esc(check.label)}</option>`)).join("");
  showWebsiteChoice();
  if (answer.exported) $("#export-done").innerHTML = UI.alert("success", DONE_TEXT);
}

// Save button or the Enter key: keep the typed project name and show the new file name.
$("#export-name-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const answer = await api("POST", "/api/project/name", { name: $("#export-name").value });
  if (!answer.ok) { UI.toast(answer.errors[0], "error"); return; }
  UI.toast(answer.message);
  const info = await api("GET", "/api/export");
  $("#export-file").textContent = `File name: ${info.file_name}`;
});

function tickedSections() {
  return $$("#export-sections input:checked").map((box) => box.value);
}

/** The website dropdown is only needed when "Website results" is ticked. */
function showWebsiteChoice() {
  $("#export-website-row").hidden = !tickedSections().includes("website");
}
$("#export-sections").addEventListener("change", showWebsiteChoice);

$("#export-download").addEventListener("click", async () => {
  const sections = tickedSections();
  const messages = $("#export-messages");
  if (!sections.length) {
    messages.innerHTML = UI.alert("warning", "Tick at least one section to export.");
    return;
  }
  messages.innerHTML = UI.busy("Building the Excel workbook…");
  const query = new URLSearchParams({ sections: sections.join(","), website: $("#export-website").value || 0 });
  const response = await apiFetch(`/api/export/download?${query}`);
  if (!response.ok) {
    const answer = await response.json();
    messages.innerHTML = UI.errors(answer.errors);
    return;
  }
  // Turn the answer into a file and let the browser save it.
  const blob = await response.blob();
  const name = (response.headers.get("Content-Disposition") || "").match(/filename="(.+)"/);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name ? name[1] : "qa_forge.xlsx";
  link.click();
  URL.revokeObjectURL(link.href);
  messages.innerHTML = "";
  $("#export-done").innerHTML = UI.alert("success", DONE_TEXT);
  UI.toast("Excel workbook ready");
});

loadExportPage();
```
