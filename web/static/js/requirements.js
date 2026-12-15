/* Requirements page: Form Builder, Plain English, Decision Table and the list. */

let requirements = [];      // list from the backend
let limits = {};            // min / max number of conditions and actions
let exampleText = "";       // text of the "Try example" button
let editingId = "";         // requirement open in the Form Builder ("" = new)
let editingFieldId = "";    // id of the field being edited (kept when saving)

// =========================================================== requirement list
async function loadRequirements() {
  const answer = await api("GET", "/api/requirements");
  requirements = answer.requirements;
  limits = answer.limits;
  exampleText = answer.example;
  $("#list-title").textContent = "Saved rules";
  $("#clear-all").hidden = requirements.length === 0;
  $("#rules-next").hidden = requirements.length === 0;
  showRuleMix();
  $("#req-list").innerHTML = requirements.length
    ? requirements.map(requirementCard).join("")
    : UI.empty("No requirements yet", "Add a requirement or load the demo to explore a sample project.");
}

function showRuleMix() {
  const chart = $("#rule-mix");
  chart.hidden = requirements.length === 0;
  if (chart.hidden) return;
  const tables = requirements.filter(item => item.is_table).length;
  const fields = requirements.length - tables;
  chart.innerHTML = `
    <div class="rule-ring" aria-hidden="true"><strong>${requirements.length}</strong></div>
    <div><h3>Rule types</h3>
      <div class="mix-legend">
        <button type="button" data-rule-type="field" aria-pressed="false" ${fields ? "" : "disabled"}><i class="tone-field"></i>Field rules <b>${fields}</b></button>
        <button type="button" data-rule-type="table" aria-pressed="false" ${tables ? "" : "disabled"}><i class="tone-table"></i>Decision tables <b>${tables}</b></button>
      </div>
    </div>`;
  chart.style.setProperty("--fields", `${100 * fields / requirements.length}%`);
}

const fieldIcons = {
  INTEGER: "numbers", DECIMAL: "calculate", EMAIL: "alternate_email",
  STRING: "text_fields", ENUM: "list_alt"
};

function requirementCard(item) {
  const type = item.is_table ? "TABLE" : item.field?.data_type;
  const icon = item.is_table ? "grid_on" : fieldIcons[type] || "rule";
  return `<div class="req-card" data-rule-type="${item.is_table ? "table" : "field"}" data-id="${esc(item.id)}">
    <span class="rule-symbol" data-type="${esc(type || "")}" aria-hidden="true">${UI.icon(icon)}</span>
    <div class="atg-req">
      <div><span class="rule-id">${esc(item.id)}</span> <span class="atg-card-title">${esc(item.title)}</span></div>
      <div class="chips"><span>${esc(item.chip)}</span>${item.is_table ? "" : " · " + esc(item.source)}</div>
      <div class="confirm-slot"></div>
    </div>
    <button class="btn round" data-action="edit" title="Edit ${esc(item.id)}" type="button">${UI.icon("edit")}</button>
    <button class="btn round danger" data-action="delete" title="Delete ${esc(item.id)}" type="button">${UI.icon("delete")}</button>
  </div>`;
}

$("#req-list").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = button.closest(".req-card");
  const item = requirements.find((entry) => entry.id === card.dataset.id);
  if (button.dataset.action === "edit") {
    if (item.is_table) editTable(item); else editField(item);
    return;
  }
  const sure = await UI.confirm($(".confirm-slot", card),
    `This will also delete ${item.cases} test cases and clear the last gap check.`);
  if (!sure) return;
  const answer = await api("DELETE", `/api/requirements/${item.id}`);
  if (answer.ok) UI.toast(answer.message); else UI.toast(answer.errors[0], "error");
  if (editingId === item.id) resetForm();
  loadRequirements();
});

// =============================================================== Form Builder
// Test the four edge inputs without changing the saved rule.
const preview = $("#range-preview");
let selectedEdge = 1;
function previewRange() {
  const type = $("#f-type").value;
  const low = $("#f-min").valueAsNumber;
  const high = $("#f-max").valueAsNumber;
  const decimals = type === "DECIMAL" ? $("#f-places").valueAsNumber : 0;
  const scale = 10 ** decimals;
  const min = Math.round(low * scale);
  const max = Math.round(high * scale);
  preview.hidden = !["INTEGER", "DECIMAL"].includes(type) ||
    !Number.isInteger(decimals) || decimals < 0 || decimals > 4 ||
    !Number.isSafeInteger(min - 1) || !Number.isSafeInteger(max + 1) ||
    min >= max || min / scale !== low || max / scale !== high;
  if (preview.hidden) return;

  const values = [min - 1, min, max, max + 1].map(value => (value / scale).toFixed(decimals));
  const labels = ["Below minimum", "Minimum", "Maximum", "Above maximum"];
  const accepted = selectedEdge === 1 || selectedEdge === 2;
  preview.innerHTML = `
    <div class="edge-title">
      <strong>Boundary preview</strong>
      <output>${values[selectedEdge]} · ${accepted ? "In range" : "Outside range"}</output>
    </div>
    <div class="edge-axis">${values.map((value, index) =>
      `<button type="button" data-edge="${index}" aria-pressed="${selectedEdge === index}"
          aria-label="${labels[index]} ${value}" title="${labels[index]}">${value}</button>`).join("")}</div>`;
}

preview.addEventListener("click", event => {
  const button = event.target.closest("[data-edge]");
  if (!button) return;
  selectedEdge = Number(button.dataset.edge);
  previewRange();
  preview.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});

$("#rule-mix").addEventListener("click", event => {
  const button = event.target.closest("[data-rule-type]");
  if (!button) return;
  const active = button.getAttribute("aria-pressed") !== "true";
  for (const option of $("#rule-mix").querySelectorAll("button")) {
    option.setAttribute("aria-pressed", String(option === button && active));
  }
  for (const card of $("#req-list").children) {
    card.hidden = active && card.dataset.ruleType !== button.dataset.ruleType;
  }
  $("#req-list").scrollTop = 0;
});

const formIds = ["f-title", "f-name", "f-type", "f-min", "f-max", "f-places", "f-minlen",
  "f-maxlen", "f-options", "f-required", "f-description", "f-limits"];

/** Show only the inputs that belong to the chosen data type. */
function showTypeInputs() {
  previewRange();
  const type = $("#f-type").value;
  $$("#req-form [data-for]").forEach((block) => {
    block.hidden = !block.dataset.for.split(" ").includes(type);
  });
  if (type === "EMAIL" && !$("#f-limits").checked) $("#length-row").hidden = true;
}

/** Collect the form values in the shape the backend expects. */
function readField() {
  const type = $("#f-type").value;
  const useLength = type === "STRING" || (type === "EMAIL" && $("#f-limits").checked);
  return {
    id: editingFieldId,
    name: $("#f-name").value,
    data_type: type,
    min_value: $("#f-min").value,
    max_value: $("#f-max").value,
    decimal_places: $("#f-places").value,
    min_length: useLength ? $("#f-minlen").value : "",
    max_length: useLength ? $("#f-maxlen").value : "",
    allowed_values: $("#f-options").value.split("\n"),
    required: $("#f-required").checked,
    description: $("#f-description").value,
  };
}

/** The blue sentence under the form that says what the rule means. */
async function showMeaning() {
  const answer = await api("POST", "/api/requirements/describe", readField());
  $("#form-meaning").innerHTML = answer.text ? UI.alert("info", answer.text) : "";
}

function resetForm() {
  editingId = "";
  editingFieldId = "";
  $("#req-form").reset();
  $("#field-options").open = false;
  $("#form-heading").textContent = "New requirement";
  $("#form-submit").textContent = "Add Requirement";
  $("#form-cancel").hidden = true;
  $("#form-errors").innerHTML = "";
  showTypeInputs();
  showMeaning();
}

/** Open a field requirement in the Form Builder. */
function editField(item) {
  const field = item.field || {};
  editingId = item.id;
  editingFieldId = field.id || "";
  $("#f-title").value = item.title;
  $("#f-name").value = field.name || "";
  $("#f-type").value = field.data_type || "INTEGER";
  $("#f-min").value = field.min_value ?? "";
  $("#f-max").value = field.max_value ?? "";
  $("#f-places").value = field.decimal_places ?? 2;
  $("#f-minlen").value = field.min_length ?? "";
  $("#f-maxlen").value = field.max_length ?? "";
  $("#f-limits").checked = field.min_length != null || field.max_length != null;
  $("#f-options").value = (field.allowed_values || []).join("\n");
  $("#f-required").checked = field.required !== false;
  $("#f-description").value = field.description || "";
  $("#form-heading").textContent = `Edit ${item.id}`;
  $("#form-submit").textContent = "Save Changes";
  $("#form-cancel").hidden = false;
  $("#form-errors").innerHTML = "";
  showTypeInputs();
  showMeaning();
  openTab("tab-form");
  $("#req-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

formIds.forEach((id) => {
  $(`#${id}`).addEventListener("input", () => { showTypeInputs(); showMeaning(); });
});
$("#form-cancel").addEventListener("click", resetForm);

$("#req-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const answer = await api("POST", "/api/requirements", {
    title: $("#f-title").value, field: readField(), edit_id: editingId });
  if (!UI.showErrors("#form-errors", answer)) return;
  UI.toast(answer.message);
  resetForm();
  if (answer.info) $("#form-errors").innerHTML = UI.alert("info", answer.info);
  loadRequirements();
});

// ============================================================== Plain English
let parsedRows = [];   // what the backend understood (one row per field)
let dataTypes = [];

$("#english-example").addEventListener("click", () => { $("#english-text").value = exampleText; });

$("#english-understand").addEventListener("click", async () => {
  const answer = await api("POST", "/api/requirements/parse", { text: $("#english-text").value });
  $("#english-preview").innerHTML = "";
  if (!UI.showErrors("#english-errors", answer)) return;
  $("#english-errors").innerHTML = UI.errors(answer.warnings);
  parsedRows = answer.rows;
  dataTypes = answer.types;
  if (parsedRows.length) showPreview();
});

const TYPE_NAMES = { INTEGER: "Whole number", DECIMAL: "Decimal number", STRING: "Text",
  EMAIL: "Email address", ENUM: "List of choices" };
// The boxes that make sense for each type: [key, label, kind of input]
const TYPE_BOXES = {
  INTEGER: [["min_value", "Smallest value allowed", "number"], ["max_value", "Largest value allowed", "number"]],
  DECIMAL: [["min_value", "Smallest value allowed", "number"], ["max_value", "Largest value allowed", "number"]],
  STRING: [["min_length", "Fewest characters", "number"], ["max_length", "Most characters", "number"]],
  EMAIL: [["min_length", "Fewest characters", "number"], ["max_length", "Most characters", "number"]],
  ENUM: [["allowed_values", "Allowed choices (separate with commas)", "text"]],
};

/** One card per understood rule: the sentence that was typed and the rule made from it.
    Only the boxes that fit the type are shown, and every box can be corrected. */
function showPreview() {
  const cards = parsedRows.map((row, index) => {
    const boxes = (TYPE_BOXES[row.data_type] || []).map(([key, label, kind]) => `
      <label class="field ${kind === "text" ? "span2" : ""}"><span>${label}</span>
        <input type="${kind}" step="any" data-row="${index}" data-key="${key}" value="${esc(row[key] ?? "")}"></label>`).join("");
    return `<div class="understood">
      <div class="understood-top"><b>${index + 1}</b>
        <div><span>You typed</span><p>${esc(row.sentence || row.name)}</p></div></div>
      <div class="understood-grid">
        <label class="field"><span>Field name</span>
          <input type="text" data-row="${index}" data-key="name" value="${esc(row.name)}"></label>
        <label class="field"><span>Type of value</span>
          <select data-row="${index}" data-key="data_type">${dataTypes.map((type) => (
    `<option value="${type}" ${type === row.data_type ? "selected" : ""}>${TYPE_NAMES[type] || type}</option>`)).join("")}</select></label>
        ${boxes}
        <label class="check span2"><input type="checkbox" data-row="${index}" data-key="required" ${row.required ? "checked" : ""}>
          Required (it cannot be left empty)</label>
      </div></div>`;
  }).join("");
  $("#english-preview").innerHTML = `
    <p class="atg-section-title">Check what was understood</p>
    <p class="atg-caption">QA Forge turned each sentence into a rule. Check every rule below, correct
      anything that is wrong, then click <strong>Confirm &amp; Add</strong> to save them as requirements.</p>
    <div class="parsed-list">${cards}</div>
    <div class="row" style="margin-top:14px">
      <button class="btn primary" type="button" id="english-confirm">Confirm &amp; Add</button></div>`;
}

// Keep parsedRows in step with what is typed into the preview table.
$("#english-preview").addEventListener("input", (event) => {
  const { row, key } = event.target.dataset;
  if (row === undefined) return;
  parsedRows[row][key] = event.target.type === "checkbox" ? event.target.checked : event.target.value;
  if (key === "data_type") showPreview();   // another type has other boxes
});

$("#english-preview").addEventListener("click", async (event) => {
  if (event.target.id !== "english-confirm") return;
  const answer = await api("POST", "/api/requirements/confirm", { rows: parsedRows });
  if (!UI.showErrors("#english-errors", answer)) return;
  UI.toast(answer.message);
  $("#english-preview").innerHTML = "";
  $("#english-text").value = "";
  loadRequirements();
});

// ============================================================= Decision Table
// The table being built: names, the generated rules and the action chosen for each rule.
let draft = newDraft();

function newDraft() {
  return { conditions: ["", ""], actions: ["", ""], rules: null, ruleConditions: [],
    ruleActions: [], editId: "" };
}

/** Draw the text boxes of the conditions or the actions, each with a remove button. */
function drawList(kind, label, minimum) {
  const items = draft[kind];
  $(`#dt-${kind}`).innerHTML = items.map((value, index) => `
    <div class="list-row">
      <label class="field"><span>${label} ${index + 1}</span>
        <input type="text" data-kind="${kind}" data-index="${index}" value="${esc(value)}"></label>
      <button class="btn round danger" type="button" data-remove="${kind}" data-index="${index}"
        title="Remove this ${label.toLowerCase()}" ${items.length <= minimum ? "disabled" : ""}>${UI.icon("delete")}</button>
    </div>`).join("");
}

function drawDraft() {
  drawList("conditions", "Condition", limits.min_conditions);
  drawList("actions", "Action", limits.min_actions);
  $("#dt-add-condition").disabled = draft.conditions.length >= limits.max_conditions;
  $("#dt-add-action").disabled = draft.actions.length >= limits.max_actions;
  $("#dt-heading").textContent = draft.editId ? `Edit ${draft.editId}` : "New decision table";
  drawRules();
}

/** Rule table: T / F per condition and a dropdown to pick the action of every rule. */
function drawRules() {
  const box = $("#dt-rules");
  $("#dt-preview").innerHTML = "";
  $("#dt-save").hidden = true;
  $("#dt-generate").classList.add("primary");
  if (!draft.rules) { box.innerHTML = ""; return; }
  const same = JSON.stringify(draft.ruleConditions) === JSON.stringify(draft.conditions.map((c) => c.trim()));
  if (!same) {
    box.innerHTML = UI.alert("info", "The conditions changed. Click Generate Rules again.");
    return;
  }
  $("#dt-save").hidden = false;
  $("#dt-generate").classList.remove("primary");
  const actions = draft.actions.map((action) => action.trim()).filter(Boolean);
  const head = ["Rule", ...draft.ruleConditions, "Action"].map((name) => `<th scope="col">${esc(name)}</th>`).join("");
  const body = draft.rules.map((rule, index) => `<tr><td>${esc(rule.id)}</td>
    ${rule.marks.map((mark) => `<td><span class="rule-mark" data-mark="${esc(mark)}">${mark === "T" ? "Yes" : mark === "F" ? "No" : esc(mark)}</span></td>`).join("")}
    <td><select aria-label="Action for ${esc(rule.id)}" data-rule="${index}"><option value="">(choose)</option>${actions.map((action) => (
    `<option ${draft.ruleActions[index] === action ? "selected" : ""}>${esc(action)}</option>`)).join("")}
    </select></td></tr>`).join("");
  box.innerHTML = `<div class="atg-table-wrap" tabindex="0" role="region" aria-label="Generated rules"><table class="atg-table"><thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody></table></div><p class="atg-caption">${draft.rules.length} rules · Choose an action for each row.</p>`;
  showSimplified();
}

function tableBody() {
  return { name: $("#dt-name").value, conditions: draft.conditions, actions: draft.actions,
    rule_actions: draft.ruleActions, edit_id: draft.editId };
}

/** Once every rule has an action, show how the table can be simplified. */
async function showSimplified() {
  const answer = await api("POST", "/api/decision-table/preview", tableBody());
  $("#dt-preview").innerHTML = answer.ok && answer.ready
    ? `<details class="fold"><summary>${esc(answer.banner)} · View preview</summary>
        <div class="fold-body">${UI.gridTable(answer.table)}</div></details>` : "";
}

$("#tab-table").addEventListener("input", (event) => {
  const { kind, index, rule } = event.target.dataset;
  if (kind) draft[kind][index] = event.target.value;
  if (rule !== undefined) { draft.ruleActions[rule] = event.target.value; showSimplified(); }
});
// When a condition name changes, the old rules no longer match: say so.
$("#tab-table").addEventListener("change", (event) => {
  if (event.target.dataset.kind) drawRules();
});

$("#tab-table").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  draft[button.dataset.remove].splice(Number(button.dataset.index), 1);
  drawDraft();
});
$("#dt-add-condition").addEventListener("click", () => { draft.conditions.push(""); drawDraft(); });
$("#dt-add-action").addEventListener("click", () => { draft.actions.push(""); drawDraft(); });

$("#dt-generate").addEventListener("click", async () => {
  const answer = await api("POST", "/api/decision-table/rules", tableBody());
  if (!UI.showErrors("#dt-errors", answer)) return;
  const unchanged = JSON.stringify(answer.conditions) === JSON.stringify(draft.ruleConditions);
  draft.rules = answer.rules;
  draft.ruleConditions = answer.conditions;
  if (!unchanged || draft.ruleActions.length !== answer.rules.length) {
    draft.ruleActions = answer.rules.map(() => "");
  }
  drawRules();
});

function clearTable() {
  draft = newDraft();
  $("#dt-name").value = "";
  $("#dt-errors").innerHTML = "";
  drawDraft();
}
$("#dt-clear").addEventListener("click", clearTable);

$("#dt-save").addEventListener("click", async () => {
  const answer = await api("POST", "/api/decision-table", tableBody());
  if (!UI.showErrors("#dt-errors", answer)) return;
  UI.toast(answer.message);
  clearTable();
  loadRequirements();
});

/** Open a decision-table requirement in the Decision Table tab. */
async function editTable(item) {
  draft = { conditions: [...item.table.conditions], actions: [...item.table.actions], rules: null,
    ruleConditions: [], ruleActions: [], editId: item.id };
  $("#dt-name").value = item.table.name;
  const answer = await api("POST", "/api/decision-table/rules", tableBody());
  if (answer.ok) {
    draft.rules = answer.rules;
    draft.ruleConditions = answer.conditions;
    draft.ruleActions = item.table.rule_actions.map((action) => action || "");
  }
  drawDraft();
  openTab("tab-table");
  $("#tab-table").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ====================================================================== start
loadRequirements().then(() => { drawDraft(); showTypeInputs(); showMeaning(); });
