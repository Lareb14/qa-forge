/* Website Checker page: start a check, show its progress and the result. */

const initialReport = new URLSearchParams(location.search).get("report");
let viewIndex = Number(initialReport) || 0;     // which check of the history is shown (0 = latest)
let webResult = null;  // result of the shown check
let showSkipped = false;

const SLIDERS = { "o-max": "max_links", "o-timeout": "timeout_s", "o-runs": "load_runs" };
const CHECKS = { "o-links": "check_links", "o-images": "check_images",
  "o-external": "include_external", "o-quality": "check_quality" };

/** Load the option defaults (first time only), the history and the shown result. */
async function loadWebsitePage(first = false) {
  const answer = await api("GET", `/api/website?index=${viewIndex}`);
  if (!answer.ok) return;
  if (first) {
    Object.entries(CHECKS).forEach(([id, key]) => { $(`#${id}`).checked = answer.defaults[key]; });
    Object.entries(SLIDERS).forEach(([id, key]) => {
      const slider = $(`#${id}`);
      [slider.min, slider.max] = answer.ranges[key];
      slider.value = answer.defaults[key];
      $(`#${id}-value`).textContent = slider.value;
      slider.addEventListener("input", () => { $(`#${id}-value`).textContent = slider.value; });
    });
  }
  viewIndex = answer.index;
  webResult = answer.result;
  // Keep the first visit focused on entering a URL. Previous reports stay in history.
  showHistory(answer.history);
  if ((!first || initialReport !== null) && webResult) {
    showResult();
    if (first) $("#web-result").scrollIntoView({ block: "start" });
  }
  else $("#web-result").replaceChildren();
}

function readOptions() {
  const options = {};
  Object.entries(CHECKS).forEach(([id, key]) => { options[key] = $(`#${id}`).checked; });
  Object.entries(SLIDERS).forEach(([id, key]) => { options[key] = Number($(`#${id}`).value); });
  return options;
}

// ------------------------------------------------------------- running a check
async function startCheck(testPage = false) {
  const messages = $("#web-messages");
  // Show at once that the check has started (on the hosted site the answer comes only
  // when the whole check is finished), and take away any older message.
  setButtons(true);
  $(".site-settings").open = false;
  messages.innerHTML = '<div class="box"><div class="busy"><div class="spinner"></div>'
    + "<span>Checking the page. This can take up to a minute…</span></div></div>";
  const answer = await api("POST", "/api/website/check", {
    url: $("#web-url").value, test_page: testPage, options: readOptions() });
  if (!UI.showErrors(messages, answer)) { setButtons(false); return; }
  watchProgress(answer.info);
}

function setButtons(disabled) {
  $$("#web-check, #web-test, [data-sample], [data-view]").forEach((button) => { button.disabled = disabled; });
}

/** Ask the backend every half second how far the check is, until it is finished. */
async function watchProgress(info = "") {
  const messages = $("#web-messages");
  const job = await api("GET", "/api/website/progress");
  if (job.state === "running") {
    const percent = job.total ? Math.round((job.done / job.total) * 100) : 3;
    messages.innerHTML = (info ? UI.alert("info", info) : "")
      + `<div class="box"><div class="busy"><div class="spinner"></div><span>${esc(job.text)}</span></div>
         <div class="progress-line"><div style="width:${percent}%"></div></div></div>`;
    setTimeout(() => watchProgress(info), 500);
    return;
  }
  setButtons(false);
  if (job.state === "error") {
    messages.innerHTML = UI.alert("error", job.error);
    return;
  }
  messages.innerHTML = "";
  if (job.state === "done") UI.toast(job.message);
  viewIndex = 0;
  const current = new URL(location.href);
  current.searchParams.delete("report");
  history.replaceState(null, "", current);
  await loadWebsitePage();
  $("#web-result").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------------------------------------------------------------------- result
/** One issue: what is wrong, exactly where it is on the page, and how to fix it. */
function issueLine(item) {
  const where = [];
  if (item.target) where.push(`<span class="atg-pill">${esc(item.target)}</span>`);
  if (item.text) where.push(esc(item.text));
  if (item.line) where.push(`line ${item.line} of the page's HTML`);
  const part = (label, html) => (html ? `<div class="issue-part"><span>${label}</span><div>${html}</div></div>` : "");
  return `<details class="finding">
    <summary>${UI.badge(item.badge, item.kind)}
      <span class="finding-text">${esc(item.detail)}</span>
      <span class="finding-area">${esc(item.area)}</span>
    </summary>
    <div class="finding-body">
      ${part("How to fix", esc(item.fix))}
      ${part("Where", where.join(" · "))}
      ${part("Element", item.snippet ? `<code class="snippet">${esc(item.snippet)}</code>` : "")}
    </div>
  </details>`;
}

// The same groups drive the chart, its controls and the expandable issue list.
function findingGroups(issues) {
  return [
    { key: "problems", title: "Problems", count: issues.problems_total, items: issues.problems },
    { key: "warnings", title: "Warnings", count: issues.warnings_total, items: issues.warnings },
    { key: "tips", title: "Suggestions", count: issues.tips.length, items: issues.tips }
  ];
}

function findingsChart(groups) {
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  let offset = 0;
  const arcs = groups.filter(group => group.count).map(({ key, count }) => {
    const size = 100 * count / total;
    const arc = `<circle class="chart-${key}" cx="60" cy="60" r="51" pathLength="100"
      stroke-dasharray="${size} ${100 - size}" stroke-dashoffset="${-offset}" />`;
    offset += size;
    return arc;
  }).join("");
  const legend = groups.map(({ key, title, count, items }) =>
    `<button class="chart-row chart-${key}" type="button" data-issue="${key}" ${items.length ? "" : "disabled"}>
      <i aria-hidden="true"></i><span>${title}</span><b>${count}</b>${UI.icon("chevron_right")}
    </button>`).join("");
  return `<section class="findings-chart">
    <h3>Findings by severity</h3>
    <div class="findings-body">
      <div class="finding-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke-width="14">
          <circle cx="60" cy="60" r="51" stroke="var(--card2)" />${arcs}
        </svg>
        <div><strong>${total}</strong><span>Total</span></div>
      </div>
      <div class="finding-legend">${legend}</div>
    </div></section>`;
}

// Keep the API category as the filter value, even when the label is friendlier.
const linkLabels = {
  OK: "OK", REDIRECT: "Redirected", BROKEN_4XX: "Broken link", BROKEN_5XX: "Server error",
  BLOCKED: "Blocked", UNREACHABLE: "Unreachable", SKIPPED: "Skipped"
};

function linkChart(links) {
  const counts = new Map();
  links.rows.forEach(({ category }) => counts.set(category, (counts.get(category) || 0) + 1));
  const skipped = counts.get(links.skipped) || 0;
  const checked = links.rows.length - skipped;
  const tones = { OK: "ok", REDIRECT: "tips", BLOCKED: "warnings",
    BROKEN_4XX: "problems", BROKEN_5XX: "problems", UNREACHABLE: "problems" };
  const bars = links.categories.filter(name => name !== links.skipped && counts.has(name)).map(name => {
    const count = counts.get(name);
    return `<button type="button" class="chart-row chart-${tones[name] || "other"}" data-category="${esc(name)}">
      <span>${esc(linkLabels[name] || name)}</span><span class="status-track" aria-hidden="true"><i style="width:${100 * count / checked}%"></i></span>
      <b>${count}</b>${UI.icon("chevron_right")}</button>`;
  }).join("");
  return `<section class="link-chart">
    <div class="chart-heading"><h3>Link status</h3>
      <span>${checked} checked${skipped ? ` · <button type="button" data-category="${esc(links.skipped)}">${skipped} skipped</button>` : ""}</span>
    </div>
    <div class="status-bars">${bars || '<p class="atg-caption">No links were checked in this report.</p>'}</div>
  </section>`;
}

function issuesTab(issues, groups) {
  const list = groups.filter(group => group.items.length).map(({ key, title, count, items }, index) =>
    `<details class="issue-group" id="group-${key}" ${index === 0 ? "open" : ""}>
      <summary>${title} <span>${count}</span></summary>
      ${items.map(issueLine).join("")}
    </details>`).join("");
  const status = issues.problems.length ? "" : UI.alert("success", "No problems were found on this page.");
  return status + list + issues.notes.map(text => UI.alert("warning", text)).join("");
}

/** Links table, filtered in the browser by category, search text and "Show skipped". */
function linksTable() {
  const links = webResult.links;
  const category = $("#l-category") ? $("#l-category").value : "";
  const search = $("#l-search") ? $("#l-search").value.trim().toLowerCase() : "";
  const rows = links.rows.filter((row) => {
    if (row.category === links.skipped && !showSkipped && category !== links.skipped) return false;
    if (category && row.category !== category) return false;
    return !search || row.url.toLowerCase().includes(search) || row.text.toLowerCase().includes(search);
  });
  const table = rows.length ? UI.table({
    columns: ["URL", "Text", "Line", "External", "Status", "Category", "Time ms"],
    rows: rows.map((row) => [row.url, row.text, row.line, row.external, row.status, row.detail, row.ms]),
    status: ["Category"] }, { scroll: true, wide: ["URL"] })
    : UI.alert("info", "No links match the filters.");
  return `${table}<p class="atg-caption" style="margin-top:8px">${rows.length} of ${links.rows.length} links shown.</p>`;
}

/** One bar per speed-test run plus the average. */
function loadTab(load) {
  const longest = Math.max(...load.runs, load.average, 1);
  const rating = (ms) => (ms <= load.fast_ms ? "valid" : ms <= load.ok_ms ? "accent" : "invalid");
  const bars = load.runs.map((ms, index) => `<div class="timing-row">
    <span>Run ${index + 1}</span>
    <span class="status-track" aria-hidden="true"><i class="${rating(ms)}" style="width:${(ms / longest) * 100}%"></i></span>
    <b>${ms} ms</b></div>`).join("");
  const repeats = load.runs.length === 1
    ? "The page download was timed once."
    : `The page download was timed ${load.runs.length} times to get a fair average. The website itself was checked once.`;
  return UI.chips(load.chips)
    + `<div class="box"><p class="atg-card-title">Page download time</p><div class="timing-chart">${bars}</div>
       <p class="atg-caption" style="margin-top:12px">${repeats} Fast up to 1 s · OK up to 3 s · Slow above 3 s.</p></div>
       <p class="atg-caption">This is the time to download the page's HTML. It does not include images,
       styles or scripts, so a browser may take longer.</p>`;
}

function showResult() {
  const result = webResult;
  const images = result.images.table.rows.length
    ? UI.table(result.images.table, { wide: ["Src"] })
      + result.images.notes.map((text) => `<p class="atg-caption">${esc(text)}</p>`).join("")
    : UI.alert("info", "This page has no images.");
  const groups = findingGroups(result.issues);
  $("#web-result").innerHTML = `
    <div class="report-summary">
      <div class="report-head">
        <div>
          <h2><span class="verdict-mark" data-verdict="${esc(result.verdict)}" aria-hidden="true"></span>${esc(result.banner)}</h2>
          <p class="url">${esc(result.caption)}</p>
        </div>
        <a class="btn" href="/api/website/download?index=${viewIndex}" download>${UI.icon("download")} Download Excel</a>
      </div>
      <div class="report-charts">${findingsChart(groups)}${linkChart(result.links)}</div>
      <details class="report-notes"><summary>Full summary</summary><p>${esc(result.summary)}</p></details>
    </div>
    <div class="tabs">
      <button class="tab on" data-tab="w-issues" type="button">All issues</button>
      <button class="tab" data-tab="w-links" type="button">Links</button>
      <button class="tab" data-tab="w-images" type="button">Images</button>
      <button class="tab" data-tab="w-load" type="button">Load time<span class="load-avg">Avg ${esc(result.load.average)} ms</span></button>
    </div>
    <section id="w-issues">${issuesTab(result.issues, groups)}</section>
    <section id="w-links" hidden>
      <div class="grid3" style="margin-bottom:12px">
        <label class="field"><span>Category</span><select id="l-category"><option value="">All</option>
          ${result.links.categories.map((name) => `<option value="${esc(name)}">${esc(linkLabels[name] || name)}</option>`).join("")}</select></label>
        <label class="field"><span>Search</span>
          <input type="search" id="l-search" placeholder="part of a URL or text"></label>
        <label class="check" style="align-self:end;min-height:44px">
          <input type="checkbox" id="l-skipped" ${showSkipped ? "checked" : ""}> Show skipped</label>
      </div>
      <div id="l-table"></div>
    </section>
    <section id="w-images" hidden>${images}</section>
    <section id="w-load" hidden>${loadTab(result.load)}</section>`;
  $("#l-table").innerHTML = linksTable();
  setupTabs($("#web-result"));
}

function showHistory(history) {
  if (!history.length) { $("#web-history").replaceChildren(); return; }
  $("#web-history").innerHTML = `<details class="site-history">
    <summary>${UI.icon("history")} Recent checks (${history.length})</summary><div class="recent-list">
    ${history.map((item) => `<div class="history-row"><div>
        ${UI.badge(item.verdict.text, item.verdict.kind)} <b class="url">${esc(item.url)}</b><br>
        <span class="atg-caption">${esc(item.caption)}${item.index === 0 ? " · latest" : ""}</span></div>
      <button class="btn small" type="button" data-view="${item.index}">View report</button></div>`).join("")}
    </div></details>`;
}

// ---------------------------------------------------------------------- events
$("#web-form").addEventListener("submit", (event) => { event.preventDefault(); startCheck(); });
$("#web-test").addEventListener("click", () => startCheck(true));
// A sample page: show its address in the box, then check it like any other address.
$$("[data-sample]").forEach((button) => button.addEventListener("click", () => {
  $("#web-url").value = button.dataset.sample;
  startCheck();
}));

// Chart controls navigate the existing results without running another check.
$("#web-result").addEventListener("click", event => {
  const button = event.target.closest("[data-issue], [data-category]");
  if (!button) return;
  const { issue, category } = button.dataset;
  let target;
  if (issue) {
    openTab("w-issues");
    const group = document.getElementById(`group-${issue}`);
    group.open = true;
    target = $("summary", group);
  } else {
    openTab("w-links");
    target = $("#l-category");
    target.value = category;
    $("#l-search").value = "";
    $("#l-skipped").checked = category === webResult.links.skipped;
    target.dispatchEvent(new Event("input", { bubbles: true }));
  }
  target.focus({ preventScroll: true });
  (issue ? target : $("#web-result .tabs")).scrollIntoView({ block: "start", behavior: "instant" });
});

$("#web-result").addEventListener("input", (event) => {
  if (!["l-category", "l-search", "l-skipped"].includes(event.target.id)) return;
  showSkipped = $("#l-skipped").checked;
  $("#l-table").innerHTML = linksTable();
});

$("#web-history").addEventListener("click", async (event) => {
  const index = event.target.closest("[data-view]")?.dataset.view;
  if (index === undefined) return;
  viewIndex = Number(index);
  const current = new URL(location.href);
  current.searchParams.set("report", String(viewIndex));
  history.replaceState(null, "", current);
  setButtons(true);
  try { await loadWebsitePage(); } finally { setButtons(false); }
  $("#web-result").scrollIntoView({ behavior: "smooth", block: "start" });
});

// If a check was already running (page was refreshed), keep showing its progress.
loadWebsitePage(true).then(async () => {
  const job = await api("GET", "/api/website/progress");
  if (job.state === "running") { setButtons(true); watchProgress(); }
});
