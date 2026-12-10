# `web/static/js/analysis.js` (135 lines)

Analysis page: edge values (BVA), groups (EP) and decision tables.

## Code

```javascript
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
}

// ------------------------------------------------------------------------ BVA
function showBva(data) {
  if (data.message) { $("#tab-bva").innerHTML = UI.alert("info", data.message); return; }
  $("#tab-bva").innerHTML = UI.chips(data.chips)
    + UI.table(data.table, { wide: ["Reason"] })
    + `<div class="box" style="margin-top:14px"><p class="atg-card-title">Number line</p>
       <div class="numline">${numberLine(data.line)}</div></div>
       <p class="atg-caption">green zone and circles = valid · red zone and crosses = invalid.
       Hover over a marker to see why it is tested.</p>`;
}

/** Draw the number line as an SVG picture: red / green / red zones and one marker per value. */
function numberLine(line) {
  const width = 1000, height = 190, left = 40, right = 960, middle = 90, half = 34;
  const toX = (value) => left + ((value - line.start) / (line.end - line.start)) * (right - left);
  const zone = (from, to, color, label, textColor) => (to <= from ? "" : `
    <rect x="${toX(from)}" y="${middle - half}" width="${toX(to) - toX(from)}" height="${half * 2}"
      fill="${color}" rx="6"></rect>
    <text x="${(toX(from) + toX(to)) / 2}" y="${middle - half - 10}" text-anchor="middle"
      style="fill:${textColor};font-size:12px">${label}</text>`);
  const red = "rgba(239,68,68,.16)", green = "rgba(34,197,94,.16)";
  let svg = zone(line.start, line.valid_from, red, "Invalid", "#EF4444")
    + zone(line.valid_from, line.valid_to, green, "Valid", "#22C55E")
    + zone(line.valid_to, line.end, red, "Invalid", "#EF4444")
    + `<line x1="${left}" y1="${middle}" x2="${right}" y2="${middle}" stroke="#8F8C86" stroke-width="2"></line>`;
  line.points.forEach((point, index) => {
    const x = toX(point.x);
    const labelY = index % 2 === 0 ? middle - 16 : middle + 28;
    const tip = `<title>${esc(point.title)}\n${esc(point.reason)}</title>`;
    svg += point.valid
      ? `<circle class="dot" cx="${x}" cy="${middle}" r="9" fill="#22C55E">${tip}</circle>`
      : `<g class="dot" stroke="#EF4444" stroke-width="4" stroke-linecap="round">${tip}
           <line x1="${x - 7}" y1="${middle - 7}" x2="${x + 7}" y2="${middle + 7}"></line>
           <line x1="${x - 7}" y1="${middle + 7}" x2="${x + 7}" y2="${middle - 7}"></line></g>`;
    svg += `<text x="${x}" y="${labelY}" text-anchor="middle">${esc(point.text)}</text>`;
  });
  svg += `<text x="${(left + right) / 2}" y="${height - 12}" text-anchor="middle">${esc(line.axis)}</text>`;
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="BVA number line">${svg}</svg>`;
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
    + `<div class="atg-grid cols-3">${cards}</div>`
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
  let html = `<label class="check"><input type="checkbox" id="a-transposed" ${transposed ? "checked" : ""}>
    Show transposed view (rules as rows)</label>
    <p class="atg-section-title">${esc(data.full_title)}</p>${UI.gridTable(data.full[layout])}
    <p class="atg-caption" style="margin-top:8px">${esc(data.legend)}</p>`;
  if (data.simplified) {
    html += UI.alert("success", data.banner)
      + `<p class="atg-section-title">${esc(data.simplified_title)}</p>${UI.gridTable(data.simplified[layout])}
         <p class="atg-caption" style="margin-top:8px">${esc(data.legend)}</p>`;
  }
  html += '<p class="atg-section-title">Why each rule is tested</p>'
    + data.reasons.map((rule) => (
      `<div class="atg-list-item">${UI.badge(rule.id, "primary")} ${esc(rule.text)}</div>`)).join("");
  box.innerHTML = html;
}

$("#tab-dt").addEventListener("change", (event) => {
  if (event.target.id !== "a-transposed") return;
  transposed = event.target.checked;
  showDecisionTable();
});

// A new requirement means a new field list, so forget the old field first.
$("#a-requirement").addEventListener("change", () => { $("#a-field").value = ""; loadAnalysis(); });
$("#a-field").addEventListener("change", loadAnalysis);
$("#a-mode").addEventListener("change", loadAnalysis);

loadAnalysis();
```
