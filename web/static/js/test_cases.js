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
  $("#tc-heading").textContent = cases.length
    ? `${cases.length} test case${cases.length === 1 ? "" : "s"}` : "Generate test cases";
  $("#tc-overview-toggle").hidden = !cases.length;
  $("#tc-source").textContent = state.requirements.length
    ? `${state.requirements.length} saved requirement${state.requirements.length === 1 ? "" : "s"}`
    : "Add a requirement to get started.";
  $("#tc-generate").textContent = cases.length ? "Regenerate cases" : "Generate Test Cases";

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
  if (!cases.some(item => usesTechnique(item, pickedTechnique))) pickedTechnique = "";
  showGroups(state.groups);

  // Fill every filter dropdown with the values that exist (keep what was chosen).
  FILTERS.forEach((key) => {
    const select = $(`[data-filter="${key}"]`);
    const before = select.value;
    const values = [...new Set(cases.map((item) => item[key]))].sort();
    select.innerHTML = '<option value="">All</option>'
      + values.map((value) => `<option ${value === before ? "selected" : ""}>${esc(value)}</option>`).join("");
  });
  resetCaseView();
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

const selectedCases = new Set();
const pageSize = 6;
let casePage = 0;

function renderCaseCharts(items) {
  const chart = (title, key, labels) => {
    const groups = labels.map(label => ({
      label,
      count: items.filter(item => item[key] === label).length
    }));
    const segments = groups.map(({ label, count }) =>
      `<span class="tone-${label}" style="flex-grow:${count}"></span>`).join("");
    const select = $(`[data-filter="${key}"]`);
    const legend = groups.map(({ label, count }) => {
      const available = Array.from(select.options).some(option => option.value === label);
      return `<button type="button" data-key="${key}" data-value="${label}" ${available ? "" : "disabled"}
        aria-pressed="${select.value === label}"><i class="tone-${label}"></i>${label} <b>${count}</b></button>`;
    }).join("");
    return `<div><h3>${title}</h3><div class="mix-bar" aria-hidden="true">${segments}</div>
      <div class="mix-legend">${legend}</div></div>`;
  };
  $("#tc-chips").innerHTML = `<div class="case-total"><strong>${items.length}</strong>Matching cases</div>`
    + chart("Test type", "type", ["Positive", "Negative"])
    + chart("Priority", "priority", ["High", "Medium", "Low"]);
}

$("#tc-chips").addEventListener("click", event => {
  const button = event.target.closest("button[data-key]");
  if (!button) return;
  const { key, value } = button.dataset;
  const select = $(`[data-filter="${key}"]`);
  select.value = select.value === value ? "" : value;
  resetCaseView();
  $(`#tc-chips [data-key="${key}"][data-value="${value}"]`).focus({ preventScroll: true });
});

function changeCasePage(offset) {
  casePage += offset;
  showTable();
}

$("#case-prev").addEventListener("click", () => changeCasePage(-1));
$("#case-next").addEventListener("click", () => changeCasePage(1));

function resetCaseView() {
  casePage = 0;
  selectedCases.clear();
  showTable();
}

function showTable() {
  showTechniqueTabs();
  const shown = filteredCases();
  renderCaseCharts(shown);
  const count = FILTERS.filter(key => $(`[data-filter="${key}"]`).value).length + Number(!!pickedTechnique);
  $("#tc-filter-label").textContent = count ? `Filters (${count})` : "Filters";
  $("#tc-reset").hidden = !count && !$("#tc-search").value;
  const pages = Math.ceil(shown.length / pageSize);
  casePage = Math.max(0, Math.min(casePage, pages - 1));
  const start = casePage * pageSize;
  const visible = shown.slice(start, start + pageSize);
  $("#case-pages").hidden = pages < 2;
  $("#case-prev").disabled = casePage === 0;
  $("#case-next").disabled = casePage + 1 >= pages;
  $("#case-page").textContent = `Page ${casePage + 1} of ${pages}`;
  updateDeleteButton();
  $("#tc-count").textContent = shown.length
    ? `${start + 1}–${start + visible.length} of ${shown.length} cases` : "";
  if (!shown.length) {
    $("#tc-table").innerHTML = UI.alert("info", "No test case matches the filters.");
    $("#tc-detail").innerHTML = "";
    return;
  }
  const cell = (text) => {
    const kind = UI.cellKind(text);
    return `<td><span class="cell ${kind}">${esc(text)}</span></td>`;
  };
  const rows = visible.map((item) => `<tr class="clickable ${item.id === pickedId ? "picked" : ""}" data-id="${esc(item.id)}">
    <td><input type="checkbox" class="tc-pick" ${selectedCases.has(item.id) ? "checked" : ""} aria-label="Select ${esc(item.id)}"></td>
    <td class="case-key"><button type="button" class="case-link" aria-label="View ${esc(item.id)}">${esc(item.id)}</button><small>${esc(item.requirement_id)}</small></td>
    <td><span class="method-label">${esc(techniqueLabel(item.technique))}</span></td>
    <td class="wide" contenteditable="true" data-edit="scenario">${esc(item.scenario)}</td>
    <td class="mid">${esc(item.test_data)}</td>
    <td contenteditable="true" data-edit="expected" data-tone="${UI.cellKind(item.expected)}">${esc(item.expected)}</td>
    <td class="wide reason" contenteditable="true" data-edit="reason">${esc(item.reason)}</td>
    ${cell(item.priority)}<td class="case-arrow" aria-hidden="true">${UI.icon("chevron_right")}</td></tr>`).join("");
  $("#tc-table").innerHTML = `<div class="atg-table-wrap scroll"><table class="atg-table data"><thead><tr>
    <th aria-label="Select"></th><th>Case</th><th>Technique</th><th>Scenario</th><th>Test Data</th>
    <th>Expected</th><th>Reason</th><th>Priority</th><th aria-label="Details"></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  if (!visible.some(item => item.id === pickedId)) pickedId = visible[0].id;
  showDetail();
}

/** Card with every detail of the picked test case, including the numbered steps. */
function showDetail() {
  const item = cases.find((entry) => entry.id === pickedId);
  if (!item) { $("#tc-detail").innerHTML = ""; return; }
  $("#case-inspector-title").textContent = `Test case details · ${item.id}`;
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
  return [...selectedCases];
}

function updateDeleteButton() {
  const count = pickedForDelete().length;
  $("#tc-delete").hidden = count === 0;
  $("#tc-delete").disabled = count === 0;
  $("#tc-delete").textContent = count ? `Delete selected (${count})` : "Delete selected";
}

// ---------------------------------------------------------------------- events
$("#tc-table").addEventListener("click", (event) => {
  if (event.target.classList.contains("tc-pick")) {
    const id = event.target.closest("tr").dataset.id;
    if (event.target.checked) selectedCases.add(id);
    else selectedCases.delete(id);
    updateDeleteButton();
    return;
  }
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  pickedId = row.dataset.id;
  showDetail();
  if (!event.target.closest("[contenteditable]")) {
    $(".case-inspector").showModal();
    $(".case-inspector").scrollTop = 0;
  }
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
  if (!answer.ok) {
    event.target.textContent = item[key];
    UI.toast(answer.errors[0], "error");
    return;
  }
  Object.assign(item, answer.case);
  if (key === "expected") event.target.dataset.tone = UI.cellKind(item.expected);
  UI.toast(`${id} saved`);
  showDetail();
});
// Enter finishes the edit instead of adding a new line.
$("#tc-table").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.dataset.edit) { event.preventDefault(); event.target.blur(); }
});

$$("[data-reveal]").forEach(button => button.addEventListener("click", () => {
  const panel = document.getElementById(button.dataset.reveal);
  panel.hidden = !panel.hidden;
  button.setAttribute("aria-expanded", String(!panel.hidden));
}));
$("#tc-columns").addEventListener("click", event => {
  const expanded = $("#tc-table").classList.toggle("all-columns");
  event.currentTarget.setAttribute("aria-pressed", String(expanded));
  event.currentTarget.lastElementChild.textContent = expanded ? "Fewer columns" : "All columns";
});
$("#tc-search").addEventListener("input", resetCaseView);
$("#tc-reset").addEventListener("click", () => {
  $("#tc-search").value = "";
  $$("[data-filter]").forEach(select => { select.value = ""; });
  pickedTechnique = "";
  resetCaseView();
});
$("#tc-filters").addEventListener("input", resetCaseView);
$("#tc-techniques").addEventListener("click", (event) => {
  const button = event.target.closest("[data-technique]");
  if (!button) return;
  pickedTechnique = button.dataset.technique;
  resetCaseView();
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
