# `web/static/js/common.js` (296 lines)

Shared JavaScript of every page: - api(): talk to the Flask backend (JSON in, JSON out) - UI.*: small helpers that build HTML (tables, badges, messages ...) - top bar: light / dark mode and the Project menu.

## Code

```javascript
/* Shared JavaScript of every page:
   - api():   talk to the Flask backend (JSON in, JSON out)
   - UI.*:    small helpers that build HTML (tables, badges, messages ...)
   - top bar: light / dark mode and the Project menu */

// ---------------------------------------------------------------- helpers
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Escape text so it can be put safely inside HTML. */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

// The browser keeps a copy of the project (see web/store.py). A server copy that fell
// behind answers 409 "need project": give it the copy and ask again.
const STATE_KEY = "qa-forge-state";
sessionStorage.removeItem("qf-sync");

async function apiFetch(url, options = {}) {
  for (let turn = 0; turn < 12; turn += 1) {
    const response = await fetch(url, options);
    if (response.status !== 409 || !response.headers.get("X-Need-Project")) return response;
    const newest = (document.cookie.match(/(?:^|; )qf_rev=([^;]*)/) || [])[1] || "";
    const saved = localStorage.getItem(STATE_KEY);
    let kept = null;
    try { kept = JSON.parse(saved); } catch (error) { kept = null; }
    if (kept && kept.rev === newest && turn < 11) {
      await fetch("/api/project/sync", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: saved });
    } else {
      document.cookie = "qf_rev=; Max-Age=0; path=/";   // nothing to give: use the server's
    }
  }
  return fetch(url, options);
}

/**
 * Call the backend. `body` may be a plain object (sent as JSON) or FormData
 * (used for file uploads). Returns the JSON answer; on an error the answer
 * has ok = false and a list of messages in `errors`.
 */
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  try {
    const response = await apiFetch(url, options);
    const answer = await response.json();
    if (answer && answer._state) {      // the project changed: keep the new copy
      try { localStorage.setItem(STATE_KEY, JSON.stringify(answer._state)); } catch (error) { /* full */ }
      delete answer._state;
    }
    return answer;
  } catch (error) {
    return { ok: false, errors: ["Could not reach the server. Is it still running?"] };
  }
}

// ---------------------------------------------------------------- UI builders
const CELL_WORDS = [
  ["invalid", ["invalid", "missing", "broken", "server error", "could not reach", "no alt",
    "unreachable", "negative", "high"]],
  ["warn", ["blocked", "empty", "medium"]],
  ["muted", ["skipped", "low"]],
  ["valid", ["valid", "covered", "ok", "redirected", "positive"]],
];

const UI = {
  icon: (name) => `<span class="atg-ico" aria-hidden="true">${esc(name)}</span>`,

  badge: (text, kind = "primary") => `<span class="atg-badge atg-${esc(kind)}">${esc(text)}</span>`,

  pill: (text) => `<span class="atg-pill">${esc(text)}</span>`,

  /** Row of chips; every item is [text, kind]. */
  chips: (items) => `<div class="atg-chips">${items.map(([text, kind]) => (
    `<span class="atg-chip ${esc(kind || "")}">${esc(text)}</span>`)).join("")}</div>`,

  /** Coloured message box: kind is error, success, warning or info. */
  alert(kind, text) {
    const icons = { error: "error", success: "check_circle", warning: "warning", info: "info" };
    return `<div class="alert ${kind}">${UI.icon(icons[kind])}<div>${esc(text)}</div></div>`;
  },

  errors: (messages) => (messages || []).map((text) => UI.alert("error", text)).join(""),

  /** Show the error messages of an API answer inside `target` (or clear it). */
  showErrors(target, answer) {
    const box = typeof target === "string" ? $(target) : target;
    if (box) box.innerHTML = answer && !answer.ok ? UI.errors(answer.errors) : "";
    return !(answer && !answer.ok);
  },

  /** Small message that slides in at the bottom right and disappears. */
  toast(text, kind = "ok") {
    const toast = document.createElement("div");
    toast.className = `toast ${kind === "error" ? "error" : ""}`;
    toast.innerHTML = `${UI.icon(kind === "error" ? "error" : "check_circle")}<span>${esc(text)}</span>`;
    $("#toasts").append(toast);
    setTimeout(() => toast.remove(), 3500);
  },

  /** Which colour a status cell gets (green / red / amber / grey), or "" for none. */
  cellKind(text) {
    const value = String(text).toLowerCase();
    for (const [kind, words] of CELL_WORDS) {
      if (words.some((word) => new RegExp(`\\b${word}\\b`).test(value))) return kind;
    }
    return "";
  },

  /** Table from { columns, rows, status } as sent by the backend. */
  table(data, { scroll = false, wide = [] } = {}) {
    if (!data.rows.length) return "";
    const status = new Set(data.status || []);
    const head = data.columns.map((name) => `<th>${esc(name)}</th>`).join("");
    const body = data.rows.map((row) => `<tr>${row.map((cell, index) => {
      const name = data.columns[index];
      const kind = status.has(name) ? UI.cellKind(cell) : "";
      const text = kind ? `<span class="cell ${kind}">${esc(cell)}</span>` : esc(cell);
      return `<td class="${wide.includes(name) ? "wide" : ""}">${text}</td>`;
    }).join("")}</tr>`).join("");
    return `<div class="atg-table-wrap ${scroll ? "scroll" : ""}"><table class="atg-table data">`
      + `<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  },

  /** Decision-table layout: centred cells, first column left. */
  gridTable(data) {
    const head = data.columns.map((name) => `<th>${esc(name)}</th>`).join("");
    const body = data.rows.map((row) => (
      `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`)).join("");
    return `<div class="atg-table-wrap"><table class="atg-table"><thead><tr>${head}</tr></thead>`
      + `<tbody>${body}</tbody></table></div>`;
  },

  /** Big coloured banner for GOOD / WARNING / BAD. */
  banner(verdict, text) {
    const look = { GOOD: ["good", "check_circle", "Good"], WARNING: ["warning", "warning", "Warning"],
      BAD: ["bad", "cancel", "Bad"] }[verdict] || ["none", "info", "No result"];
    return `<div class="atg-banner ${look[0]}" role="status"><div class="emoji">${UI.icon(look[1])}</div>`
      + `<div><div class="word">${look[2]}</div><div class="text">${esc(text)}</div></div></div>`;
  },

  /** Row of number cards; every card is { icon, label, value, kind }. */
  metrics(cards) {
    return `<div class="atg-grid cols-${Math.min(cards.length, 4)} atg-metrics">${cards.map((card) => {
      const tone = card.kind ? `metric-${card.kind}` : "";
      return `<div class="atg-card atg-metric"><div class="tile ${tone}">${UI.icon(card.icon)}</div>`
        + `<div class="body"><div class="label">${esc(card.label)}</div>`
        + `<div class="value ${tone}">${esc(card.value)}</div></div></div>`;
    }).join("")}</div>`;
  },

  summary(title, lines) {
    const rows = lines.map(([label, text]) => (
      `<div><span class="k">${esc(label)}:</span><span class="v">${esc(text)}</span></div>`)).join("");
    return `<div class="atg-card primary"><p class="atg-card-title">${esc(title)}</p>`
      + `<div class="atg-summary">${rows}</div></div>`;
  },

  empty(title, text, button) {
    const link = button
      ? `<div class="row" style="justify-content:center;margin-top:18px"><a class="btn primary" href="${button.href}">${esc(button.label)}</a></div>` : "";
    return `<div class="atg-empty"><div class="icon">${UI.icon("inbox")}</div>`
      + `<div class="title">${esc(title)}</div><div class="text">${esc(text)}</div>${link}</div>`;
  },

  busy: (text) => `<div class="busy"><div class="spinner"></div><span>${esc(text)}</span></div>`,

  progress(percent) {
    const color = percent >= 90 ? "#22C55E" : percent >= 60 ? "#F59E0B" : "#EF4444";
    const width = Math.max(0, Math.min(100, percent));
    return `<div class="atg-progress"><div style="width:${width}%;background:${color}"></div></div>`;
  },

  options: (items, selected) => items.map((item) => (
    `<option value="${esc(item.id)}" ${item.id === selected ? "selected" : ""}>${esc(item.label)}</option>`)).join(""),

  /**
   * Ask "are you sure?" inside `target`. Resolves to true (Yes) or false (Cancel).
   */
  confirm(target, text) {
    const box = typeof target === "string" ? $(target) : target;
    return new Promise((resolve) => {
      box.innerHTML = `<div class="confirm">${esc(text)}<div class="row">`
        + '<button class="btn small primary" data-answer="yes">Yes, continue</button>'
        + '<button class="btn small" data-answer="no">Cancel</button></div></div>';
      box.onclick = (event) => {
        const answer = event.target.dataset.answer;
        if (!answer) return;
        box.innerHTML = "";
        box.onclick = null;
        resolve(answer === "yes");
      };
    });
  },
};

/** Make a group of tab buttons switch between panels: <button class="tab" data-tab="id">. */
function setupTabs(root = document) {
  $$(".tabs", root).forEach((bar) => {
    bar.addEventListener("click", (event) => {
      const button = event.target.closest(".tab");
      if (!button) return;
      $$(".tab", bar).forEach((tab) => {
        tab.classList.toggle("on", tab === button);
        const panel = document.getElementById(tab.dataset.tab);
        if (panel) panel.hidden = tab !== button;
      });
    });
  });
}

/** Open a tab from code (used when Edit jumps to the right form). */
function openTab(panelId) {
  const button = $(`.tab[data-tab="${panelId}"]`);
  if (button) button.click();
}

/** Remember a message and show it after the page reloads. */
function toastAfterReload(text) {
  sessionStorage.setItem("qa-forge-toast", text);
}

// ---------------------------------------------------------------- top bar
function setupTheme() {
  const button = $("#mode-toggle");
  const paint = () => {
    const light = document.documentElement.dataset.theme === "light";
    button.innerHTML = UI.icon(light ? "dark_mode" : "light_mode");
    button.title = light ? "Switch to dark mode" : "Switch to light mode";
  };
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("qa-forge-theme", next);
    paint();
  });
  paint();
}

function setupProjectMenu() {
  const menu = $("#project-popover");
  const messages = $("#project-messages");
  $("#project-button").addEventListener("click", (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
  });
  document.addEventListener("click", (event) => {
    if (!menu.hidden && !menu.contains(event.target)) menu.hidden = true;
  });

  /** Run New / Load Demo and reload the page so every part shows the new project. */
  async function replaceProject(question, request) {
    const info = await api("GET", "/api/project");
    if (info.has_data && !(await UI.confirm(messages, question))) return;
    const answer = await request();
    if (!UI.showErrors(messages, answer)) return;
    toastAfterReload(answer.message);
    window.location.reload();
  }

  // Save button or the Enter key: keep the typed project name.
  $("#project-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const answer = await api("POST", "/api/project/name", { name: $("#project-name").value });
    if (!UI.showErrors(messages, answer)) return;
    $("#project-label").textContent = answer.name;
    menu.hidden = true;
    UI.toast(answer.message);
  });
  $("#project-new").addEventListener("click", () => replaceProject(
    "Start a new project? Unsaved changes will be lost.",
    () => api("POST", "/api/project/new")));
  $("#project-demo").addEventListener("click", () => replaceProject(
    "Load the demo project? It replaces the current project.",
    () => api("POST", "/api/project/demo")));
}

document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  setupProjectMenu();
  setupTabs();
  const waiting = sessionStorage.getItem("qa-forge-toast");
  if (waiting) {
    sessionStorage.removeItem("qa-forge-toast");
    UI.toast(waiting);
  }
});
```
