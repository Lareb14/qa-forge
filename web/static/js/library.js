/* IndexedDB is the durable library. Flask runs QA operations on a per-project cache. */
const Projects = (() => {
  const lastKey = "qa-forge-last-project";
  const tabKey = "qa-forge-tab-project";
  const legacyKey = "qa-forge-state";
  const library = "qa-forge-library";
  const makeId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,"0")).join("");
  const locked = (name, task) => navigator.locks ? navigator.locks.request(library + name, task) : task();
  let db, active;
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(library) : null;

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(library, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("projects", { keyPath: "id" });
        request.result.createObjectStore("meta");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function transaction(action, write = false, name = "projects") {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(name, write ? "readwrite" : "readonly");
      const request = action(tx.objectStore(name));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || new Error("Project save failed."));
    });
  }

  const read = id => transaction(store => store.get(id));
  const all = async () => (await transaction(store => store.getAll()))
    .filter(record => !record.draft).sort((a,b) => b.updated - a.updated);

  function reportError(error) {
    const text = error.name === "QuotaExceededError"
      ? "Browser storage is full. Download a backup before clearing any data."
      : error.message || "Could not open browser storage.";
    const notice = $("#project-notice");
    notice.hidden = false;
    notice.textContent = text;
  }

  async function put(record) {
    try { await transaction(store => store.put(record), true); }
    catch (error) { reportError(error); throw error; }
    channel?.postMessage({ id: record.id });
  }

  async function prepare(body) {
    const response = await fetch("/api/project/prepare", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.errors?.[0] || "Could not prepare this project.");
    return JSON.parse(result.project);
  }

  function recordFor(data, label, events = []) {
    const now = Date.now();
    // Older files predate the activity feed. Recover the dated rules they still contain.
    if (!events.length) {
      events = data.requirements.map(rule => ({
        time: Date.parse(rule.created_at) || now, label: "Added " + rule.title, rule
      }));
    }
    return { id: makeId(), rev: String(now), updated: now, data, exported: false,
      events: [{ time: now, label }, ...events] };
  }

  async function migrate() {
    if (await transaction(store => store.get("migrated"), false, "meta")) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(legacyKey)); } catch { /* try the session file */ }
    const response = await fetch("/api/project/legacy");
    if (!response.ok) throw new Error("Unable to recover the existing session. Refresh to try again.");
    const { saved: server } = await response.json();
    const revision = value => /^\d+$/.test(value) ? BigInt(value) : 0n;
    if (!saved?.project || revision(server?.rev) > revision(saved.rev)) saved = server;
    if (saved?.project) {
      let data;
      try { data = await prepare({ project: saved.project }); }
      catch (error) {
        if (!server?.project || server === saved) throw error;
        data = await prepare({ project: server.project });
        saved = server;
      }
      const record = recordFor(data, "Imported existing workspace");
      record.exported = !!saved.exported;
      await put(record);
      localStorage.setItem(lastKey, record.id);
    }
    await transaction(store => store.put(true, "migrated"), true, "meta");
    // Keep the original data until the IndexedDB transaction has committed.
    if (saved?.project) localStorage.removeItem(legacyKey);
    document.cookie = "qf_rev=; Max-Age=0; path=/; SameSite=Lax";
  }

  function select(record) {
    active = record;
    sessionStorage.setItem(tabKey, record.id);
    localStorage.setItem(lastKey, record.id);
    paint();
  }

  function paint() {
    const data = active.data;
    const label = active.draft ? "Projects" : data.name;
    $("#project-picker-label").textContent = label;
    $("#project-picker").title = active.draft ? "My projects" : "Switch project · " + label;
    const steps = $$(".flow-link");
    const current = steps.findIndex(el => el.classList.contains("active"));
    const done = [data.requirements.length, data.requirements.length, data.test_cases.length,
      data.gap_result || data.website_checks.length, active.exported];
    steps.forEach((el, index) => {
      const complete = index < current && !!done[index];
      el.classList.toggle("done", complete);
      $(".flow-node", el).textContent = complete ? "✓" : String(index + 1);
    });
    if ($("#project-title")) {
      $("#project-title").textContent = active.draft ? "Your workspace" : label;
      const stats = [["Requirements", data.requirements.length], ["Test cases", data.test_cases.length],
        ["Gap checks", data.gap_history.length], ["Website checks", data.website_checks.length]];
      $("#home-stats").hidden = active.draft;
      $("#home-stats").innerHTML = stats.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join("");
    }
  }

  async function initialize() {
    db = await openDB();
    await locked("init", async () => {
      await migrate();
      const query = new URL(location.href);
      const requested = query.searchParams.get("project");
      const id = requested || sessionStorage.getItem(tabKey) || localStorage.getItem(lastKey);
      let record = id && await read(id);
      if (requested && !record) {
        reportError(new Error("This project is unavailable in this browser. Open My projects to choose another."));
        if (!document.body.classList.contains("page-projects")) location.replace("/projects");
      }
      if (!record) record = (await all())[0];
      if (!record) {
        record = recordFor(await prepare({}), "Project started");
        record.draft = true;
        await put(record);
      }
      select(record);
      if (requested) {
        query.searchParams.delete("project");
        history.replaceState(null, "", query);
      }
    });
    // A scan can finish while its tab is on another page or another project.
    const pending = await transaction(store => store.getAll());
    for (const entry of pending.filter(item => item.scanning)) {
      if (entry.id !== active.id || !document.body.classList.contains("page-website_checker")) {
        monitor(entry.id).catch(reportError);
      }
    }
    channel?.addEventListener("message", event => {
      if (event.data.deleted && active.id === event.data.id) location.replace("/projects");
      else document.dispatchEvent(new Event("library-changed"));
    });
    window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
  }

  function changes(before, next, url) {
    const events = [];
    const note = (label, details = {}) => events.push({ time: Date.now(), label, ...details });
    if (url === "/api/project/new") {
      note("Cleared project contents");
      return events;
    }
    if (before.name !== next.name) note("Renamed from " + before.name + " to " + next.name);
    const old = new Map(before.requirements.map(r => [r.id, r]));
    for (const rule of next.requirements) {
      const previous = old.get(rule.id);
      if (JSON.stringify(previous) !== JSON.stringify(rule)) {
        note((previous ? "Edited " : "Added ") + rule.title, { rule, previous });
      }
      old.delete(rule.id);
    }
    for (const rule of old.values()) note("Removed " + rule.title, { rule });
    if (url === "/api/test-cases/generate") note("Generated " + next.test_cases.length + " test cases", { cases: next.test_cases });
    else if (url === "/api/test-cases/manual") note("Added a manual test case");
    else if (url === "/api/test-cases/delete") note("Deleted " + (before.test_cases.length - next.test_cases.length) + " test cases");
    else if (url.startsWith("/api/test-cases/")) note("Edited " + url.split("/").pop());
    return events;
  }

  function headers(record) {
    return { "X-QA-Project": record.id, "X-QA-Revision": record.rev };
  }

  async function send(record, url, options) {
    const request = () => fetch(url, { ...options, headers: { ...options.headers, ...headers(record) } });
    let response = await request();
    for (let n = 0; n < 4 && response.status === 409 && response.headers.has("X-Need-Project"); n++) {
      const restored = await fetch("/api/project/sync", {
        method: "POST", headers: { ...headers(record), "Content-Type": "application/json" },
        body: JSON.stringify({ project: JSON.stringify(record.data), rev: record.rev, exported: record.exported })
      });
      if (!restored.ok) throw new Error("Could not restore this workspace. Your browser copy is unchanged.");
      response = await request();
    }
    if (response.status === 409) throw new Error("This project changed. Refresh to load the latest version.");
    return response;
  }

  function acceptState(record, result, url) {
    const next = JSON.parse(result._state.project);
    if (url === "/api/project/new") record.events = [];
    record.events.unshift(...changes(record.data, next, url));
    record.data = next;
    record.rev = result._state.rev;
    record.updated = Date.now();
    record.draft = false;
    record.exported = result._state.exported;
    delete result._state;
  }

  async function monitor(id) {
    const running = await locked(id, async () => {
      const record = await read(id);
      if (!record?.scanning) return false;
      const job = await (await send(record, "/api/website/progress", {})).json();
      if (!job.ok) throw new Error(job.errors?.[0] || "Unable to retrieve website check.");
      if (job.state === "running") return true;
      if (job._state) acceptState(record, job, "/api/website/progress");
      record.scanning = false;
      await put(record);
      if (id === active.id) { active = record; paint(); }
      document.dispatchEvent(new Event("library-changed"));
      return false;
    });
    if (running) setTimeout(() => monitor(id).catch(reportError), 1000);
  }

  async function request(url, options = {}, raw = false) {
    await ready;
    const id = active.id;
    return locked(id, async () => {
      const record = await read(id);
      if (!record) throw new Error("This project was deleted. Open My projects to continue.");
      if (record.rev !== active.rev && options.method && options.method !== "GET") {
        throw new Error("Another tab changed this project. Refresh before editing.");
      }
      const response = await send(record, url, options);
      if (raw) {
        if (response.ok && url.startsWith("/api/export/download")) {
          record.exported = true;
          record.updated = Date.now();
          record.events.unshift({ time: record.updated, label: "Exported Excel workbook" });
          await put(record);
          active = record;
        }
        return response;
      }
      const result = await response.json();
      const changed = !!result._state;
      if (changed) acceptState(record, result, url);
      const scanning = record.scanning;
      if (url === "/api/website/check" && result.ok) record.scanning = true;
      if (url === "/api/website/progress" && result.ok) record.scanning = result.state === "running";
      if (changed || !!scanning !== !!record.scanning) await put(record);
      active = record;
      paint();
      return result;
    });
  }

  async function create(options, action, events = []) {
    const data = await prepare(options);
    if (options.demo) {
      const names = new Set((await all()).map(item => item.data.name));
      const base = data.name;
      for (let number = 2; names.has(data.name); number++) data.name = base + " (" + number + ")";
    }
    const record = recordFor(data, action, events);
    await put(record);
    return record;
  }

  async function rename(id, name) {
    return locked(id, async () => {
      const record = await read(id);
      const response = await send(record, "/api/project/name", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name })
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.errors[0]);
      if (result._state) {
        const data = JSON.parse(result._state.project);
        record.events.unshift(...changes(record.data, data, "/api/project/name"));
        record.rev = result._state.rev;
        record.data = data;
        record.updated = Date.now();
        await put(record);
      }
      if (id === active.id) select(record);
      return record;
    });
  }

  async function remove(id) {
    await locked(id, async () => {
      const result = await (await fetch("/api/project/discard", {
        method: "POST", headers: { "X-QA-Project": id }
      })).json();
      if (!result.ok) throw new Error(result.errors[0]);
      await transaction(store => store.delete(id), true);
      if (localStorage.getItem(lastKey) === id) localStorage.removeItem(lastKey);
      if (sessionStorage.getItem(tabKey) === id) sessionStorage.removeItem(tabKey);
      channel?.postMessage({ id, deleted: true });
    });
  }

  const ready = initialize();
  ready.catch(reportError);
  return { ready, all, read, create, rename, remove, request, reportError,
    get active() { return active; } };
})();
