# `web/static/js/gap_checker.js` (185 lines)

Gap Checker page: read the tester's own tests and show what is missing.

## Code

```javascript
/* Gap Checker page: read the tester's own tests and show what is missing. */

let sourceName = "";     // "sample file name" when the sample is in the box, else ""
let gapResult = null;    // the last result from the backend
let onlyMissing = false; // "All items" tab: hide the covered items

async function loadGapPage() {
  const answer = await api("GET", "/api/gap");
  if (!answer.requirements.length) {
    $("#gap-empty").innerHTML = UI.empty("Nothing to compare with yet", answer.empty_message,
      { href: "/requirements", label: "Go to Requirements" });
    return;
  }
  $("#gap-body").hidden = false;
  $("#gap-requirements").innerHTML = answer.requirements.map((item) => (
    `<label class="check"><input type="checkbox" value="${esc(item.id)}" checked> ${esc(item.label)}</label>`)).join("");
  $("#gap-modes").innerHTML = answer.modes.map((mode) => (
    `<label class="check"><input type="radio" name="gap-mode" value="${esc(mode.id)}"
      ${mode.id === answer.mode ? "checked" : ""}> ${esc(mode.label)}</label>`)).join("");
  if (answer.result) showResult(answer.result);
}

/** Everything the backend needs: the text or file, the ticked requirements and the mode. */
function inputForm() {
  const form = new FormData();
  const file = $("#gap-file").files[0];
  if (file) form.append("file", file);
  form.append("text", $("#gap-text").value);
  form.append("source", sourceName);
  form.append("requirements", JSON.stringify(
    $$("#gap-requirements input:checked").map((box) => box.value)));
  form.append("mode", $('input[name="gap-mode"]:checked').value);
  return form;
}

function showPreview(preview) {
  $("#gap-preview").innerHTML = '<div class="box"><p class="atg-card-title">Preview of your test cases</p>'
    + UI.table(preview.table, { scroll: true, wide: ["Values"] })
    + `<p class="atg-caption" style="margin-top:12px">${esc(preview.caption)}</p>`
    + preview.warnings.map((text) => UI.alert("warning", text)).join("") + "</div>";
}

async function readTests() {
  const answer = await api("POST", "/api/gap/read", inputForm());
  if (!UI.showErrors("#gap-read-messages", answer)) { $("#gap-preview").innerHTML = ""; return; }
  showPreview(answer.preview);
  // The preview is below the buttons: say what happened and bring it into view.
  UI.toast(`Read ${answer.preview.table.rows.length} test cases`);
  $("#gap-preview").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------------------------------------------------------------------- result
/** Donut chart drawn with SVG: green = covered, red = missing. */
function donut(result) {
  const total = result.covered + result.missing || 1;
  const round = 2 * Math.PI * 42;
  const green = (result.covered / total) * round;
  return `<div class="donut"><svg viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="42" fill="none" stroke="#EF4444" stroke-width="13"></circle>
      <circle cx="50" cy="50" r="42" fill="none" stroke="#22C55E" stroke-width="13"
        stroke-dasharray="${green} ${round}"></circle></svg>
    <div class="mid"><b>${esc(result.coverage_pct)}%</b><span>covered</span></div></div>
    <div class="legend"><span><i style="background:#22C55E"></i>Covered ${result.covered}</span>
    <span><i style="background:#EF4444"></i>Missing ${result.missing}</span></div>`;
}

/** Missing-item sentences grouped by field; the first group is open. */
function missingList(groups) {
  if (!groups.length) return UI.alert("success", "Nothing is missing here. Well done!");
  return groups.map((group, index) => `<details class="fold" ${index === 0 ? "open" : ""}>
    <summary>${esc(group.label)}</summary><div class="fold-body">
    ${group.note ? `<div class="atg-list-item"><b>${esc(group.note)}</b></div>` : ""}
    ${group.items.map((item) => (
    `<div class="atg-list-item">${UI.badge(item.technique, item.kind)} ${esc(item.message)}</div>`)).join("")}
    </div></details>`).join("");
}

function allItemsTable() {
  const data = gapResult.items;
  const statusColumn = data.columns.indexOf("Status");
  const rows = onlyMissing ? data.rows.filter((row) => row[statusColumn] === "Missing") : data.rows;
  return UI.table({ ...data, rows }, { scroll: true, wide: ["Message"] })
    || UI.alert("success", "Nothing is missing.");
}

function showResult(result) {
  gapResult = result;
  const cards = result.cards.map((card) => `<div class="atg-card">
      <p class="atg-card-title">${esc(card.title)}</p>
      <div class="atg-caption">${esc(card.requirement)}</div>${UI.progress(card.percent)}
      <div><b>${card.percent}%</b> <span class="atg-caption">· ${esc(card.detail)}</span></div></div>`).join("");
  $("#gap-result").innerHTML = `
    <p class="atg-section-title">Result</p>
    <p class="atg-caption">${esc(result.caption)}</p>
    ${UI.banner(result.verdict, result.banner)}
    <div class="download-bar">
      <div><b>Gap results as Excel</b><div class="atg-caption">Summary and Gap Check sheets.</div></div>
      <a class="btn primary" href="/api/gap/download" download>${UI.icon("download")} Download Excel</a>
    </div>
    <div class="cols">
      <div class="box"><p class="atg-card-title">Coverage</p>${donut(result)}</div>
      <div>${UI.chips(result.chips)}</div>
    </div>
    <p class="atg-section-title">Coverage per field</p>
    <div class="atg-grid cols-3">${cards}</div>
    <div class="tabs" style="margin-top:22px">
      <button class="tab on" data-tab="g-missing" type="button">Missing values</button>
      <button class="tab" data-tab="g-groups" type="button">Untested groups</button>
      <button class="tab" data-tab="g-wrong" type="button">Wrong expected results</button>
      <button class="tab" data-tab="g-unmatched" type="button">Not matched</button>
      <button class="tab" data-tab="g-all" type="button">All items</button>
    </div>
    <section id="g-missing">${missingList(result.missing_all)}</section>
    <section id="g-groups" hidden>${missingList(result.missing_groups)}</section>
    <section id="g-wrong" hidden>${UI.table(result.wrong, { wide: ["Reason"] })
      || UI.alert("success", "All of your expected results agree with the rules.")}</section>
    <section id="g-unmatched" hidden>${UI.table(result.unmatched, { wide: ["Message"] })
      || UI.alert("success", "Every test was matched to a rule.")}
      ${result.warnings.map((text) => UI.alert("warning", text)).join("")}</section>
    <section id="g-all" hidden>
      <label class="check" style="margin-bottom:10px"><input type="checkbox" id="g-only-missing"> Show only missing</label>
      <div id="g-all-table">${allItemsTable()}</div></section>`;
  setupTabs($("#gap-result"));
}

// ---------------------------------------------------------------------- events
$("#gap-read").addEventListener("click", readTests);

$("#gap-sample").addEventListener("click", async () => {
  const answer = await api("GET", "/api/gap/sample");
  if (!UI.showErrors("#gap-read-messages", answer)) return;
  $("#gap-file").value = "";
  showFileName();
  $("#gap-text").value = answer.text;
  sourceName = answer.name;
  openTab("gap-paste");
  readTests();
});

// Typing in the box means the text is no longer the sample file.
$("#gap-text").addEventListener("input", () => { sourceName = ""; });

function showFileName() {
  const file = $("#gap-file").files[0];
  $("#gap-file-name").textContent = file
    ? `Chosen file: ${file.name}` : "Drop your test cases here (.csv, .xlsx) or click to browse";
  $("#gap-file-clear").hidden = !file;
}
$("#gap-file").addEventListener("change", showFileName);
$("#gap-file-clear").addEventListener("click", () => { $("#gap-file").value = ""; showFileName(); });

// Drag a file onto the dashed box.
const dropZone = $("#gap-drop");
["dragenter", "dragover"].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault();
  dropZone.classList.add("over");
}));
["dragleave", "drop"].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault();
  dropZone.classList.remove("over");
}));
dropZone.addEventListener("drop", (event) => {
  if (!event.dataTransfer.files.length) return;
  $("#gap-file").files = event.dataTransfer.files;
  showFileName();
});

$("#gap-check").addEventListener("click", async () => {
  $("#gap-messages").innerHTML = UI.busy("Checking for gaps…");
  const answer = await api("POST", "/api/gap/check", inputForm());
  if (!UI.showErrors("#gap-messages", answer)) return;
  showPreview(answer.preview);
  showResult(answer.result);
  UI.toast(answer.message);
  $("#gap-result").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("#gap-result").addEventListener("change", (event) => {
  if (event.target.id !== "g-only-missing") return;
  onlyMissing = event.target.checked;
  $("#g-all-table").innerHTML = allItemsTable();
});

loadGapPage();
```
