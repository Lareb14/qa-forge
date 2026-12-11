# `web/static/js/test_cases.js` (240 lines)

Test Cases page: generate, filter, edit, add by hand and delete.

## Code

```javascript
/* Test Cases page: generate, filter, edit, add by hand and delete. */

let cases = [];        // every test case of the project
let state = {};        // the last answer of GET /api/test-cases
let pickedId = "";     // test case shown in the detail card
const FILTERS = ["requirement_id", "field", "type", "priority"];

/** Equivalence groups of every field: the valid group and the invalid groups. */
function showGroups(groups) {
  $("#tc-groups-box").hidden = !groups.length;
  const list = (items, kind) => items.map((item) => `<div class="group ${kind}">
      <b>${esc(item.id)} · ${esc(item.name)}</b><span>${esc(item.range)}</span></div>`).join("");
  $("#tc-groups").innerHTML = groups.map((group) => `<div class="group-row">
      <div class="group-field"><b>${esc(group.title)}</b>${UI.badge(group.chip, "primary")}</div>
      <div><p class="group-label valid">Valid group</p><div class="group-list">${list(group.valid, "valid")}</div></div>
      <div><p class="group-label invalid">Invalid groups</p><div class="group-list">${list(group.invalid, "invalid")}</div></div>
    </div>`).join("");
}

async function loadCases() {
  state = await api("GET", "/api/test-cases");
  cases = state.cases;

  // Generation options.
  $("#tc-mode").innerHTML = UI.options(state.modes, state.options.bva_mode);
  $("#tc-ep").checked = state.options.include_ep;
  $("#tc-dedupe").checked = state.options.remove_duplicates;
  $("#tc-simplified").checked = state.options.dt_use_simplified;
  $("#tc-max").value = state.options.max_cases || "";
  $("#m-requirement").innerHTML = UI.options(state.requirements, "");
  showManualChoices();

  if (!cases.length) {
    $("#tc-body").hidden = true;
    $("#tc-empty").innerHTML = state.has_requirements
      ? UI.empty("No test cases yet", "No test cases yet. Click Generate Test Cases above.")
      : UI.empty("No test cases yet", "No test cases yet. Add requirements first, then click Generate.",
        { href: "/requirements", label: "Go to Requirements" });
    return;
  }
  $("#tc-empty").innerHTML = "";
  $("#tc-body").hidden = false;
  $("#tc-chips").innerHTML = UI.chips(state.chips);
  showGroups(state.groups);

  // Fill every filter dropdown with the values that exist (keep what was chosen).
  FILTERS.forEach((key) => {
    const select = $(`[data-filter="${key}"]`);
    const before = select.value;
    const values = [...new Set(cases.map((item) => item[key]))].sort();
    select.innerHTML = '<option value="">All</option>'
      + values.map((value) => `<option ${value === before ? "selected" : ""}>${esc(value)}</option>`).join("");
  });
  showTable();
}

/** The test cases that pass every filter and the search text. */
function filteredCases() {
  const needle = $("#tc-search").value.trim().toLowerCase();
  return cases.filter((item) => {
    const passes = FILTERS.every((key) => {
      const wanted = $(`[data-filter="${key}"]`).value;
      return !wanted || item[key] === wanted;
    });
    const text = [item.id, item.scenario, item.test_data, item.reason].join(" ").toLowerCase();
    return passes && usesTechnique(item, pickedTechnique) && (!needle || text.includes(needle));
  });
}

// Technique buttons above the table. A merged "BVA, EP" test case counts for both.
const TECHNIQUES = [["BVA", "Boundary values (BVA)"], ["EP", "Equivalence groups (EP)"],
  ["DECISION_TABLE", "Decision table"], ["MANUAL", "Manual"]];
let pickedTechnique = "";

function usesTechnique(item, name) {
  return !name || item.technique.split(",").map((part) => part.trim()).includes(name);
}

/** "DECISION_TABLE" reads better as "Decision table" on the page. */
function techniqueLabel(name) {
  return { DECISION_TABLE: "Decision table", MANUAL: "Manual" }[name] || name;
}

function showTechniqueTabs() {
  const button = (value, label) => {
    const total = cases.filter((item) => usesTechnique(item, value)).length;
    if (value && !total) return "";
    return `<button type="button" data-technique="${value}"
      class="tab ${value === pickedTechnique ? "on" : ""}">${label} · ${total}</button>`;
  };
  $("#tc-techniques").innerHTML = button("", "All")
    + TECHNIQUES.map(([value, label]) => button(value, label)).join("");
}

function showTable() {
  showTechniqueTabs();
  const shown = filteredCases();
  $("#tc-count").textContent = `Showing ${shown.length} of ${cases.length} test cases. `
    + "Click Scenario, Expected or Reason to edit it.";
  if (!shown.length) {
    $("#tc-table").innerHTML = UI.alert("info", "No test case matches the filters.");
    $("#tc-detail").innerHTML = "";
    return;
  }
  const cell = (text) => {
    const kind = UI.cellKind(text);
    return `<td><span class="cell ${kind}">${esc(text)}</span></td>`;
  };
  const rows = shown.map((item) => `<tr class="clickable ${item.id === pickedId ? "picked" : ""}" data-id="${esc(item.id)}">
    <td><input type="checkbox" class="tc-pick" aria-label="Select ${esc(item.id)}"></td>
    <td>${esc(item.id)}</td><td>${esc(item.requirement_id)}</td>
    <td>${esc(techniqueLabel(item.technique))}</td>
    <td class="wide" contenteditable="true" data-edit="scenario">${esc(item.scenario)}</td>
    <td class="mid">${esc(item.test_data)}</td>
    <td contenteditable="true" data-edit="expected">${esc(item.expected)}</td>
    <td class="wide reason" contenteditable="true" data-edit="reason">${esc(item.reason)}</td>
    ${cell(item.priority)}</tr>`).join("");
  $("#tc-table").innerHTML = `<div class="atg-table-wrap scroll"><table class="atg-table data"><thead><tr>
    <th></th><th>ID</th><th>Req</th><th>Technique</th><th>Scenario</th><th>Test Data</th>
    <th>Expected</th><th>Reason</th><th>Priority</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  if (!shown.some((item) => item.id === pickedId)) pickedId = shown[0].id;
  showDetail();
  updateDeleteButton();
}

/** Card with every detail of the picked test case, including the numbered steps. */
function showDetail() {
  const item = cases.find((entry) => entry.id === pickedId);
  if (!item) { $("#tc-detail").innerHTML = ""; return; }
  const positive = item.type === "Positive";
  const steps = item.steps.length
    ? item.steps.map((step) => `<li>${esc(step)}</li>`).join("") : "<li>(no steps)</li>";
  $("#tc-detail").innerHTML = `<div class="atg-card ${positive ? "valid" : "invalid"}">
    <p>${UI.badge(item.id, "primary")} ${UI.badge(item.requirement_id, "muted")}
       ${UI.badge(techniqueLabel(item.technique), "primary")} ${UI.badge(`${item.priority} priority`, "warn")}
       ${UI.badge(item.type, positive ? "valid" : "invalid")}</p>
    <p><b>Scenario:</b> ${esc(item.scenario)}</p>
    <p><b>Field:</b> ${esc(item.field)} · <b>Source:</b> ${esc(item.source || "–")}</p>
    <p><b>Precondition:</b> ${esc(item.precondition || "–")}</p>
    <p><b>Steps:</b></p><ol>${steps}</ol>
    <p><b>Test data:</b> ${UI.pill(item.test_data || "–")}</p>
    <p><b>Expected:</b> ${UI.badge(item.expected_badge.text, item.expected_badge.kind)} ${esc(item.expected_text)}</p>
    <p><b>Reason:</b> <span class="atg-caption">${esc(item.reason || "–")}</span></p></div>`;
  $$("#tc-table tr[data-id]").forEach((row) => row.classList.toggle("picked", row.dataset.id === pickedId));
}

function pickedForDelete() {
  return $$("#tc-table .tc-pick:checked").map((box) => box.closest("tr").dataset.id);
}

function updateDeleteButton() {
  const count = pickedForDelete().length;
  $("#tc-delete").disabled = count === 0;
  $("#tc-delete").textContent = count ? `Delete selected (${count})` : "Delete selected";
}

// ---------------------------------------------------------------------- events
$("#tc-table").addEventListener("click", (event) => {
  if (event.target.classList.contains("tc-pick")) { updateDeleteButton(); return; }
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  pickedId = row.dataset.id;
  showDetail();
});

// Save an edited cell when the cursor leaves it.
$("#tc-table").addEventListener("focusout", async (event) => {
  const key = event.target.dataset.edit;
  if (!key) return;
  const id = event.target.closest("tr").dataset.id;
  const item = cases.find((entry) => entry.id === id);
  const text = event.target.textContent.trim();
  if (!item || item[key] === text) return;
  const answer = await api("PATCH", `/api/test-cases/${id}`, { [key]: text });
  if (!answer.ok) { UI.toast(answer.errors[0], "error"); return; }
  Object.assign(item, answer.case);
  UI.toast(`${id} saved`);
  showDetail();
});
// Enter finishes the edit instead of adding a new line.
$("#tc-table").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.dataset.edit) { event.preventDefault(); event.target.blur(); }
});

$("#tc-filters").addEventListener("input", showTable);
$("#tc-techniques").addEventListener("click", (event) => {
  const button = event.target.closest("[data-technique]");
  if (!button) return;
  pickedTechnique = button.dataset.technique;
  showTable();
});

$("#tc-generate").addEventListener("click", async () => {
  const messages = $("#tc-generate-messages");
  if (state.has_gap && state.has_requirements
      && !(await UI.confirm(messages, "Regenerating will clear the last gap check. Continue?"))) return;
  messages.innerHTML = UI.busy("Generating test cases...");
  const answer = await api("POST", "/api/test-cases/generate", {
    bva_mode: $("#tc-mode").value, include_ep: $("#tc-ep").checked,
    remove_duplicates: $("#tc-dedupe").checked, dt_use_simplified: $("#tc-simplified").checked,
    max_cases: $("#tc-max").value });
  if (!UI.showErrors(messages, answer)) return;
  messages.innerHTML = UI.alert("success", `${answer.message}.`);
  UI.toast(answer.message);
  loadCases();
});

$("#tc-delete").addEventListener("click", async () => {
  const ids = pickedForDelete();
  const sure = await UI.confirm("#tc-delete-confirm",
    `Delete ${ids.length} test case${ids.length === 1 ? "" : "s"}? This cannot be undone.`);
  if (!sure) return;
  const answer = await api("POST", "/api/test-cases/delete", { ids });
  if (answer.ok) UI.toast(answer.message); else UI.toast(answer.errors[0], "error");
  loadCases();
});

/** The manual form offers only the fields and expected results of the chosen requirement. */
function showManualChoices() {
  const chosen = state.requirements.find((item) => item.id === $("#m-requirement").value);
  const list = (items) => (items || []).map((item) => `<option>${esc(item)}</option>`).join("");
  $("#m-field").innerHTML = list(chosen && chosen.fields);
  $("#m-expected").innerHTML = list(chosen && chosen.expected);
  $("#m-data").placeholder = (chosen && chosen.data_hint) || "Age=25";
}
$("#m-requirement").addEventListener("change", showManualChoices);

$("#tc-manual").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const answer = await api("POST", "/api/test-cases/manual", Object.fromEntries(new FormData(form)));
  if (!UI.showErrors("#tc-manual-messages", answer)) return;
  UI.toast(answer.message);
  form.reset();
  showManualChoices();
  loadCases();
});

loadCases();
```
