/* Analysis page: edge values (BVA), groups (EP) and decision tables. */

let transposed = false;   // decision table: rules as rows instead of columns
let lastTable = null;     // decision-table data of the last answer

async function loadAnalysis() {
  const query = new URLSearchParams({
    requirement: $("#a-requirement").value || "",
    field: $("#a-field").value || "",
    mode: $("#a-mode").value || "",
  });
  const answer = await api("GET", `/api/analysis?${query}`);
  if (answer.empty) {
    $("#analysis-empty").innerHTML = UI.empty("Nothing to analyse yet",
      "Add a requirement first, then come back to see its analysis.",
      { href: "/requirements", label: "Go to Requirements" });
    return;
  }
  $("#analysis-body").hidden = false;

  // Fill the three dropdowns.
  const chosen = answer.requirements.find((item) => item.id === answer.requirement);
  $("#a-requirement").innerHTML = UI.options(answer.requirements, answer.requirement);
  $("#a-mode").innerHTML = UI.options(answer.modes, answer.mode);
  if (chosen.table) {
    $("#a-field-label").textContent = "Decision table";
    $("#a-field").innerHTML = `<option>${esc(chosen.table)}</option>`;
    $("#a-field").disabled = true;
  } else {
    $("#a-field-label").textContent = "Field";
    $("#a-field").innerHTML = UI.options(chosen.fields, answer.field);
    $("#a-field").disabled = false;
  }

  $("#a-summary").innerHTML = UI.summary(answer.summary.title, answer.summary.lines);
  showBva(answer.bva);
  showEp(answer.ep);
  lastTable = answer.table;
  showDecisionTable();

  // Show the methods that apply to the chosen requirement.
  const methods = { "tab-bva": answer.bva, "tab-ep": answer.ep, "tab-dt": answer.table };
  const buttons = $$("#analysis-body [data-tab]");
  const available = buttons.filter(button => !methods[button.dataset.tab].message);
  const choices = available.length ? available : buttons;
  buttons.forEach(button => { button.hidden = !choices.includes(button); });
  if (!choices.some(button => button.classList.contains("on"))) choices[0].click();
  $("#a-field").closest("label").hidden = !!chosen.table || chosen.fields.length < 2;
  $("#a-mode").closest("label").hidden = !!chosen.table || !!answer.bva.message;
}

// ------------------------------------------------------------------------ BVA
function showBva(data) {
  if (data.message) { $("#tab-bva").innerHTML = UI.alert("info", data.message); return; }
  $("#tab-bva").innerHTML = UI.chips(data.chips)
    + `<div class="box" style="margin-top:14px"><p class="atg-card-title">Number line</p>
       <div class="numline">${numberLine(data.line)}</div></div>
       <p class="atg-caption">Circles mark valid values. Crosses mark invalid values.
       Hover over a marker to see why it is tested.</p>`
    + UI.table(data.table, { wide: ["Reason"] });
}

/** Keep the original scale when labels fit. For close neighbours, reserve a
 * readable interval and distribute the remaining width by numeric distance. */
function numberLine(line) {
  const points = [...line.points].sort((a, b) => a.x - b.x);
  const labelWidth = Math.max(64, ...points.map(point => point.text.length * 9 + 18));
  const width = Math.max(900, labelWidth * (points.length + 2));
  const left = labelWidth / 2, right = width - left;
  const middle = 78, half = 25;
  const span = line.end - line.start;
  const project = x => left + (x - line.start) / span * (right - left);
  const adjusted = points.some((point, i) =>
    i > 0 && project(point.x) - project(points[i - 1].x) < labelWidth);
  const gap = adjusted ? Math.max(labelWidth, 86) : 0;
  const remaining = right - left - gap * Math.max(0, points.length - 1);
  // A boundary and its marker must move together, including one-sided limits.
  const toX = (x, index) => {
    if (x === line.start) return left;
    if (x === line.end) return right;
    const rank = index ?? points.filter(p => p.x < x).length;
    return left + remaining * ((x - line.start) / span) + gap * Math.min(rank, points.length - 1);
  };
  const zone = (from, to, kind, label) => {
    const x = toX(from), length = toX(to) - x;
    if (length <= 0) return "";
    return `<rect class="zone ${kind}" x="${x}" y="${middle - half}" width="${length}" height="${2 * half}" rx="7"/>
      ${length >= 60 ? `<text class="${kind}" x="${x + length / 2}" y="34" text-anchor="middle">${label}</text>` : ""}`;
  };
  let svg = zone(line.start, line.valid_from, "outside", "Invalid")
    + zone(line.valid_from, line.valid_to, "inside", "Valid")
    + zone(line.valid_to, line.end, "outside", "Invalid")
    + `<path d="M${left} ${middle}H${right}" stroke="currentColor" opacity=".45" stroke-width="2"/>`;
  points.forEach((point, index) => {
    const x = toX(point.x, index);
    const title = `${point.title} — ${point.reason}`;
    const mark = point.valid
      ? '<circle r="8" fill="currentColor"/>'
      : '<path d="M-6 -6 6 6M-6 6 6 -6" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
    svg += `<g class="dot ${point.valid ? "inside" : "outside"}" transform="translate(${x} ${middle})">
      <title>${esc(title)}</title>${mark}
      <text class="edge-value" text-anchor="middle" y="47">${esc(point.text)}</text></g>`;
  });
  return `<div class="boundary-scroll" role="region" tabindex="0" aria-label="Boundary values for ${esc(line.axis)}">
    <svg viewBox="0 0 ${width} 142" style="min-width:${Math.ceil(width * .78)}px" role="img"
      aria-label="${esc(line.axis)} — ${esc(points.map(p => p.text).join(", "))}">${svg}</svg>
    </div><div class="axis-name">${esc(line.axis)}${adjusted ? " · Spacing adjusted to show close values" : ""}</div>`;
}

// ------------------------------------------------------------------------- EP
function showEp(data) {
  if (data.message) { $("#tab-ep").innerHTML = UI.alert("info", data.message); return; }
  const cards = data.cards.map((card) => `
    <div class="atg-card ${esc(card.kind)}">
      <p class="atg-card-title">${esc(card.title)}</p>
      <p>${UI.badge(card.expected.text, card.expected.kind)} <span class="atg-caption">${esc(card.range)}</span></p>
      <p>Try: ${UI.pill(card.value)}</p>
      <p class="atg-caption">${esc(card.reason)}</p>
    </div>`).join("");
  const most = Math.max(data.valid, data.invalid, 1);
  const bar = (label, count, kind) => `<div class="bar-row"><span>${label}</span>
    <div class="bar-track"><div class="bar-fill ${kind}" style="width:${(count / most) * 100}%">${count}</div></div></div>`;
  $("#tab-ep").innerHTML = UI.chips(data.chips)
    + `<details class="fold"><summary>Examples for each group</summary><div class="fold-body atg-grid cols-3">${cards}</div></details>`
    + `<div style="margin-top:16px">${UI.table(data.table, { wide: ["Reason"] })}</div>`
    + `<div class="box" style="margin-top:14px"><p class="atg-card-title">Valid vs invalid groups</p>
       <div class="bars">${bar("Valid", data.valid, "valid")}${bar("Invalid", data.invalid, "invalid")}</div></div>`;
}

// ------------------------------------------------------------- Decision Table
function showDecisionTable() {
  const data = lastTable;
  const box = $("#tab-dt");
  if (data.message) { box.innerHTML = UI.alert("info", data.message); return; }
  const layout = transposed ? "transposed" : "classic";
  const matrix = (title, table) => `<section>
    <h3 class="atg-card-title">${esc(title)}</h3>${UI.gridTable(table[layout])}</section>`;
  let html = `<div class="row between matrix-tools">
    <span class="atg-caption">${esc(data.legend)}</span>
    <label class="check"><input type="checkbox" id="a-transposed" ${transposed ? "checked" : ""}>
      Show rules as rows</label></div>
    <div class="matrix-compare">
      ${matrix(data.full_title, data.full)}
      ${data.simplified ? matrix(data.simplified_title, data.simplified) : ""}
    </div>`;
  if (data.simplified) html += UI.alert("success", data.banner);
  html += '<details class="fold"><summary>Why each rule is tested</summary><div class="fold-body">'
    + data.reasons.map((rule) => (
      `<div class="atg-list-item">${UI.badge(rule.id, "primary")} ${esc(rule.text)}</div>`)).join("");
  box.innerHTML = html + "</div></details>";
}

$("#tab-dt").addEventListener("change", (event) => {
  if (event.target.id !== "a-transposed") return;
  transposed = event.target.checked;
  showDecisionTable();
  $("#a-transposed").focus({ preventScroll: true });
});

// A new requirement means a new field list, so forget the old field first.
$("#a-requirement").addEventListener("change", () => { $("#a-field").value = ""; loadAnalysis(); });
$("#a-field").addEventListener("change", loadAnalysis);
$("#a-mode").addEventListener("change", loadAnalysis);

loadAnalysis();
