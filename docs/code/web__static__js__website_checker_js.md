# `web/static/js/website_checker.js` (227 lines)

Website Checker page: start a check, show its progress and the result.

## Code

```javascript
/* Website Checker page: start a check, show its progress and the result. */

let viewIndex = 0;     // which check of the history is shown (0 = latest)
let webResult = null;  // result of the shown check
let showSkipped = false;

const SLIDERS = { "o-max": "max_links", "o-timeout": "timeout_s", "o-runs": "load_runs" };
const CHECKS = { "o-links": "check_links", "o-images": "check_images",
  "o-external": "include_external", "o-quality": "check_quality" };

/** Load the option defaults (first time only), the history and the shown result. */
async function loadWebsitePage(first = false) {
  const answer = await api("GET", `/api/website?index=${viewIndex}`);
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
  if (!webResult) {
    $("#web-result").innerHTML = UI.empty("No website checked yet",
      "Enter an address above and click Check Website, or click one of the well-known pages "
      + "to see what a result looks like.");
    $("#web-history").innerHTML = "";
    return;
  }
  showResult();
  showHistory(answer.history);
}

function readOptions() {
  const options = {};
  Object.entries(CHECKS).forEach(([id, key]) => { options[key] = $(`#${id}`).checked; });
  Object.entries(SLIDERS).forEach(([id, key]) => { options[key] = Number($(`#${id}`).value); });
  return options;
}

// ------------------------------------------------------------- running a check
async function startCheck() {
  const messages = $("#web-messages");
  // Show at once that the check has started (on the hosted site the answer comes only
  // when the whole check is finished), and take away any older message.
  setButtons(true);
  messages.innerHTML = '<div class="box"><div class="busy"><div class="spinner"></div>'
    + "<span>Checking the page. This can take up to a minute…</span></div></div>";
  const answer = await api("POST", "/api/website/check", {
    url: $("#web-url").value, options: readOptions() });
  if (!UI.showErrors(messages, answer)) { setButtons(false); return; }
  watchProgress(answer.info);
}

function setButtons(disabled) {
  $("#web-check").disabled = disabled;
  $$("[data-sample]").forEach((button) => { button.disabled = disabled; });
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
  return `<div class="issue">
    <div class="issue-head">${UI.badge(item.badge, item.kind)}<span class="atg-caption">${esc(item.area)}</span></div>
    <p class="issue-what">${esc(item.detail)}</p>
    ${part("Where", where.join(" · "))}
    ${part("Element", item.snippet ? `<code class="snippet">${esc(item.snippet)}</code>` : "")}
    ${part("How to fix", esc(item.fix))}
  </div>`;
}

function issuesTab(issues) {
  const card = (title, items, kind) => (items.length
    ? `<div class="atg-card ${kind}"><p class="atg-card-title">${esc(title)}</p>${items.map(issueLine).join("")}</div>`
    : "");
  return (issues.problems.length
    ? card(`Problems (${issues.problems_total})`, issues.problems, "invalid")
    : UI.alert("success", "No problems were found on this page."))
    + card(`Warnings (${issues.warnings_total})`, issues.warnings, "warn")
    + card(`Suggestions (${issues.tips.length})`, issues.tips, "")
    + issues.notes.map((text) => UI.alert("warning", text)).join("");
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
  const bars = load.runs.map((ms, index) => `<div class="bar-row"><span>Speed test ${index + 1}</span>
    <div class="bar-track"><div class="bar-fill ${rating(ms)}" style="width:${(ms / longest) * 100}%">${ms} ms</div></div></div>`).join("");
  const repeats = load.runs.length === 1
    ? "The page download was timed once."
    : `The page download was timed ${load.runs.length} times to get a fair average. The website itself was checked once.`;
  return UI.chips(load.chips)
    + `<div class="box"><p class="atg-card-title">Page download time</p><div class="bars">${bars}</div>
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
  $("#web-result").innerHTML = `
    <p class="atg-section-title">Result</p>
    <p class="atg-caption url">${esc(result.caption)}</p>
    ${UI.banner(result.verdict, result.banner)}
    <div class="download-bar">
      <div><b>Website results as Excel</b>
        <div class="atg-caption">Summary, Website Links, Website Images and Website Issues sheets.</div></div>
      <a class="btn primary" href="/api/website/download?index=${viewIndex}" download>${UI.icon("download")} Download Excel</a>
    </div>
    ${UI.metrics(result.metrics)}
    <div class="atg-card primary"><p class="atg-card-title">Summary</p><p>${esc(result.summary)}</p></div>
    <div class="tabs">
      <button class="tab on" data-tab="w-issues" type="button">All issues</button>
      <button class="tab" data-tab="w-links" type="button">Links</button>
      <button class="tab" data-tab="w-images" type="button">Images</button>
      <button class="tab" data-tab="w-load" type="button">Load time</button>
    </div>
    <section id="w-issues">${issuesTab(result.issues)}</section>
    <section id="w-links" hidden>
      <div class="grid3" style="margin-bottom:12px">
        <label class="field"><span>Category</span><select id="l-category"><option value="">All</option>
          ${result.links.categories.map((name) => `<option>${esc(name)}</option>`).join("")}</select></label>
        <label class="field"><span>Search</span>
          <input type="search" id="l-search" placeholder="part of a URL or text"></label>
        <label class="check" style="align-self:end;min-height:44px">
          <input type="checkbox" id="l-skipped" ${showSkipped ? "checked" : ""}> Show skipped</label>
      </div>
      <div id="l-table">${linksTable()}</div>
    </section>
    <section id="w-images" hidden>${images}</section>
    <section id="w-load" hidden>${loadTab(result.load)}</section>`;
  setupTabs($("#web-result"));
}

function showHistory(history) {
  $("#web-history").innerHTML = `<details class="fold" style="margin-top:18px">
    <summary>History (last ${history.length} checks)</summary><div class="fold-body">
    ${history.map((item) => `<div class="history-row"><div>
        ${UI.badge(item.verdict.text, item.verdict.kind)} <b class="url">${esc(item.url)}</b><br>
        <span class="atg-caption">${esc(item.caption)}${item.index === viewIndex ? " · viewing" : ""}</span></div>
      <button class="btn small" type="button" data-view="${item.index}">View</button></div>`).join("")}
    </div></details>`;
}

// ---------------------------------------------------------------------- events
$("#web-form").addEventListener("submit", (event) => { event.preventDefault(); startCheck(); });
// A sample page: show its address in the box, then check it like any other address.
$$("[data-sample]").forEach((button) => button.addEventListener("click", () => {
  $("#web-url").value = button.dataset.sample;
  startCheck();
}));

$("#web-result").addEventListener("input", (event) => {
  if (!["l-category", "l-search", "l-skipped"].includes(event.target.id)) return;
  showSkipped = $("#l-skipped").checked;
  $("#l-table").innerHTML = linksTable();
});

$("#web-history").addEventListener("click", async (event) => {
  const index = event.target.dataset.view;
  if (index === undefined) return;
  viewIndex = Number(index);
  await loadWebsitePage();
  $("#web-result").scrollIntoView({ behavior: "smooth", block: "start" });
});

// If a check was already running (page was refreshed), keep showing its progress.
loadWebsitePage(true).then(async () => {
  const job = await api("GET", "/api/website/progress");
  if (job.state === "running") { setButtons(true); watchProgress(); }
});
```
