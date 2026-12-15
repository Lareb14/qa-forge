/* Project picker, management dialogs, searchable library and project history. */
(() => {
  const dialog = $("#project-dialog");
  const form = $("#pm-form");
  const query = new URLSearchParams(location.search);
  const date = value => {
    const time = new Date(value);
    return Number.isNaN(+time) ? "Date unavailable" : time.toLocaleString("en-GB",
      { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };
  const action = (key, icon, text) => `<button type="button" data-pm="${key}">${UI.icon(icon)}${text}</button>`;
  const path = id => "/projects?overview=1&project=" + id;
  const stats = data => [
    ["Requirements", data.requirements.length], ["Test cases", data.test_cases.length],
    ["Web checks", data.website_checks.length], ["Gap checks", data.gap_history.length]
  ].map(([label,count]) => `<div><dt>${label}</dt><dd>${count}</dd></div>`).join("");
  let pending, records = [];

  function openDialog(mode, record) {
    const names = {
      create: ["Create project", "Create project"], rename: ["Rename project", "Save name"],
      duplicate: ["Duplicate project", "Create copy"], delete: ["Delete project?", "Delete project"],
      switch: ["Switch project", ""], manage: ["Project options", ""], import: ["Restore backup", "Restore as new"]
    };
    const [title, submit] = names[mode];
    pending = { mode, record };
    $("#pm-title").textContent = title;
    $("#pm-error").textContent = "";
    $("#pm-save").textContent = submit;
    $("#pm-save").classList.toggle("is-danger", mode === "delete");
    $(".pm-buttons", form).hidden = !submit;
    let html;
    if (mode === "switch") {
      html = `<div class="project-switch-list">${records.map(item =>
        `<a href="${path(item.id)}">${UI.icon("folder")}<span>${esc(item.data.name)}</span>
         ${item.id === Projects.active.id ? UI.icon("check") : ""}</a>`).join("")}</div>
        <div class="picker-links"><a href="/projects">${UI.icon("grid_view")}My projects</a>
        ${action("create","add","Create project")}</div>`;
    } else if (mode === "manage") {
      html = `<p class="pm-caption">${esc(record.data.name)}</p><div class="picker-links" data-id="${record.id}">
        ${action("rename","edit","Rename")}${action("duplicate","content_copy","Duplicate")}
        ${action("backup","download","Download backup")}${action("delete","delete","Delete project")}</div>`;
    } else if (mode === "delete") {
      html = `<p>Delete <strong>${esc(record.data.name)}</strong> and its requirements, test cases and reports from this browser? This cannot be undone.</p>
        <div class="picker-links" data-id="${record.id}">${action("backup","download","Download a backup first")}</div>`;
    } else {
      const name = mode === "duplicate" ? record.data.name.slice(0,53) + " (copy)" : record?.data.name || "";
      html = `<label class="field"><span>Project name</span>
        <input id="pm-name" value="${esc(name.slice(0,60))}" required maxlength="60" placeholder="e.g. Student registration" autocomplete="off"></label>
        <p class="pm-caption">${mode === "duplicate" ? "Includes the saved requirements, test cases and check history."
          : mode === "import" ? "The backup will open as a separate project. Existing projects stay unchanged."
          : "Saved automatically in this browser on this device."}</p>`;
    }
    $("#pm-content").innerHTML = html;
    if (!dialog.open) dialog.showModal();
    $("#pm-name")?.select();
  }

  function renderList() {
    const needle = $("#project-search").value.trim().toLowerCase();
    const sort = $("#project-sort").value;
    const list = records.filter(({ data }) => data.name.toLowerCase().includes(needle));
    if (sort === "name") list.sort((a,b) => a.data.name.localeCompare(b.data.name));
    if (sort === "oldest") list.reverse();
    $("#project-list").innerHTML = list.length ? list.map(record => {
      const { data, id } = record;
      return `<article class="pm-card" data-id="${id}">
        <div class="pm-heading">
          <span class="pm-folder">${UI.icon("folder")}</span>
          ${id === Projects.active.id ? '<span class="current-label">Current</span>' : ""}
          <button class="btn round" type="button" data-pm="manage" aria-label="Options for ${esc(data.name)}">${UI.icon("more_horiz")}</button>
        </div>
        <h2><a href="${path(id)}">${esc(data.name)}</a></h2>
        <p class="pm-caption">Updated ${date(record.updated)}</p>
        <dl class="pm-stats">${stats(data)}</dl>
        <a class="btn" href="${path(id)}">Open project ${UI.icon("arrow_forward")}</a>
      </article>`;
    }).join("") : `<div class="library-empty">${UI.icon(needle ? "search_off" : "folder_open")}
      <h2>${needle ? "No matching projects" : "Start your first project"}</h2>
      <p>${needle ? "Try a different project name." : "Keep requirements, test cases and check reports together."}</p>
      ${needle ? "" : '<button class="btn primary" data-pm="create">Create project</button> <button class="btn" data-project-demo>Try the demo</button>'}
    </div>`;
  }

  function describe(rule) {
    if (!rule || typeof rule !== "object") return "";
    const lines = (Array.isArray(rule.fields) ? rule.fields : []).map(f => {
      const range = [f.min_value ?? f.min_length, f.max_value ?? f.max_length];
      return [f.name, f.data_type, range.some(v => v != null) ? (range[0] ?? "Any") + " – " + (range[1] ?? "Any") : "",
        f.allowed_values?.join?.(", "), f.required ? "Required" : "Optional", f.description].filter(Boolean).join(" · ");
    });
    const table = rule.decision_table;
    if (Array.isArray(table?.conditions) && Array.isArray(table.actions)) {
      lines.push("Conditions · " + table.conditions.join(", "), "Actions · " + table.actions.join(", "));
    }
    return [rule.text, ...lines].filter(Boolean).map(line => `<p>${esc(line)}</p>`).join("");
  }

  function timeline(record) {
    const { data } = record;
    const items = record.events.map(event => ({ ...event, type: "activity", icon: "history" }));
    data.website_checks.forEach((check,index) => items.push({
      time: check.checked_at, type: "web", icon: "language",
      label: check.is_test_page ? "Built-in test page" : check.url,
      detail: "Website check · " + check.verdict, url: "/website-checker?report=" + index
    }));
    data.gap_history.forEach((gap,index) => items.push({
      time: gap.checked_at, type: "gap", icon: "donut_large",
      label: gap.source_name, detail: "Gap check · " + gap.coverage_pct + "% covered",
      url: "/gap-checker?report=" + index
    }));
    data.requirements.forEach(rule => items.push({
      time: rule.created_at, type: "rules", icon: "rule", label: rule.title, detail: rule.id, rule
    }));
    const filter = $("#history-type").value;
    const needle = $("#history-search").value.trim().toLowerCase();
    const visible = items.filter(item => (filter ? item.type === filter : item.type !== "rules")
      && [item.label,item.detail,date(item.time)].join(" ").toLowerCase().includes(needle))
      .sort((a,b) => new Date(b.time) - new Date(a.time));
    $("#activity-list").innerHTML = visible.map(item => {
      let extra = "";
      if (item.rule) extra = `<details><summary>View rule</summary>${describe(item.rule)}
        ${item.previous ? "<b>Previous version</b>" + describe(item.previous) : ""}</details>`;
      if (item.cases) extra = `<details><summary>View saved cases</summary>
        ${UI.table({columns:["Case","Scenario","Expected"],rows:item.cases.map(c => [c.id,c.scenario,c.expected]),status:["Expected"]}, {scroll:true})}</details>`;
      return `<div class="activity-item">${UI.icon(item.icon)}
        <div><strong>${esc(item.label)}</strong><p class="pm-caption">${item.detail ? esc(item.detail) + " · " : ""}${date(item.time)}</p>${extra}</div>
        ${item.url ? `<a class="btn small" href="${item.url}&project=${record.id}">View report</a>` : ""}
      </div>`;
    }).join("") || '<p class="pm-caption">No matching activity in this project.</p>';
  }

  function showOverview(record) {
    $("#library-body").hidden = true;
    $("#library-title").textContent = record.data.name;
    $("#library-subtitle").textContent = "Saved in this browser · Updated " + date(record.updated);
    const box = $("#project-overview");
    box.hidden = false;
    box.innerHTML = `<div class="overview-top" data-id="${record.id}">
      <a href="/projects">← My projects</a><button class="btn" data-pm="manage">${UI.icon("more_horiz")} Project options</button>
    </div>
    <dl class="pm-stats">${stats(record.data)}</dl>
    <div class="project-destinations">
      <a class="btn primary" href="/requirements">Test generator ${UI.icon("arrow_forward")}</a>
      <a class="btn" href="/test-cases">Test cases</a><a class="btn" href="/gap-checker">Gap Checker</a>
      <a class="btn" href="/website-checker">Website Checker</a><a class="btn" href="/export">Export Excel</a>
    </div>
    <div class="activity-panel"><div class="library-tools">
      <h2>Project history</h2>
      <input id="history-search" type="search" placeholder="Search history" aria-label="Search history">
      <select id="history-type" aria-label="Filter history">
        <option value="">All activity</option><option value="rules">Current requirements</option>
        <option value="web">Website checks</option><option value="gap">Gap checks</option>
        <option value="activity">Project changes</option>
      </select>
    </div><div id="activity-list"></div></div>`;
    $("#history-type").onchange = $("#history-search").oninput = () => timeline(record);
    timeline(record);
  }

  async function refresh() {
    records = await Projects.all();
    if (!$("#library-body")) return;
    const current = records.find(item => item.id === Projects.active.id);
    if (query.has("overview") && current) showOverview(current);
    else renderList();
  }

  function backup(record) {
    const file = JSON.stringify({ format: "qa-forge-library-1", project: record.data, events: record.events });
    downloadFile(new Blob([file], { type: "application/json" }), record.data.name.replace(/[^a-z0-9_-]+/gi,"_") + ".qa-forge.json");
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-pm], [data-project-demo]");
    if (!button) return;
    event.preventDefault();
    const mode = button.dataset.pm;
    if (mode === "close") { dialog.close(); return; }
    try {
      await Projects.ready;
      if (button.hasAttribute("data-project-demo")) {
        const demo = await Projects.create({demo:true}, "Loaded demo project");
        location.assign(path(demo.id));
        return;
      }
      if (mode === "switch") records = await Projects.all();
      const id = button.closest("[data-id]")?.dataset.id;
      const record = id ? await Projects.read(id) : null;
      if (mode === "backup") { backup(record); return; }
      openDialog(mode, record);
    } catch (error) { Projects.reportError(error); }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const { mode, record } = pending;
    const name = $("#pm-name")?.value.trim();
    const save = $("#pm-save");
    save.disabled = true;
    try {
      if (mode === "delete") {
        await Projects.remove(record.id);
        location.replace("/projects");
        return;
      }
      if (!name) throw new Error("Enter a project name.");
      const others = await Projects.all();
      if (others.some(r => r.data.name.toLowerCase() === name.toLowerCase() && !(mode === "rename" && r.id === record.id))) {
        throw new Error("A project already has this name. Choose a different name.");
      }
      if (mode === "rename") {
        await Projects.rename(record.id, name);
        dialog.close();
        await refresh();
        UI.toast("Project renamed");
        return;
      }
      const label = mode === "import" ? "Restored from backup" : mode === "duplicate" ? "Duplicated from " + record.data.name : "Project created";
      const project = await Projects.create({ name, project: record ? JSON.stringify(record.data) : undefined }, label, record?.events);
      toastAfterReload(label);
      location.assign(path(project.id));
    } catch (error) { $("#pm-error").textContent = error.message; }
    finally { save.disabled = false; }
  });

  if ($("#library-body")) {
    $("#project-search").oninput = $("#project-sort").onchange = renderList;
    $("#project-import").onclick = () => $("#backup-file").click();
    $("#backup-file").onchange = async event => {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      try {
        const json = JSON.parse(await file.text());
        const bundle = json.format === "qa-forge-library-1";
        const data = bundle ? json.project : json;
        if (data?.app !== "AutoTestGen" || typeof data.name !== "string" || !Array.isArray(data.requirements)) throw new Error();
        const events = bundle && Array.isArray(json.events) ? json.events.filter(item =>
          typeof item?.label === "string" && Number.isFinite(item.time)
          && (!item.cases || (Array.isArray(item.cases) && item.cases.every(c => c && typeof c === "object")))) : [];
        if (records.some(r => r.data.name === data.name)) data.name = data.name.slice(0,49) + " (restored)";
        openDialog("import", { data, events });
      } catch { UI.toast("Choose a valid QA Forge JSON backup.", "error"); }
    };
    Projects.ready.then(refresh).catch(Projects.reportError);
    document.addEventListener("library-changed", () => refresh().catch(Projects.reportError));
  }
})();
