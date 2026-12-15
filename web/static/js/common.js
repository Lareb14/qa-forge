/* Shared JavaScript of every page:
   - api():   talk to the Flask backend (JSON in, JSON out)
   - UI.*:    small helpers that build HTML (tables, badges, messages ...)
   - top bar: light / dark mode; buttons that load the demo or clear everything */

// ---------------------------------------------------------------- helpers
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Escape text so it can be put safely inside HTML. */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

// All project reads, changes and downloads use the project selected in this tab.
async function apiFetch(url, options = {}) {
  try { return await Projects.request(url, options, true); }
  catch (error) {
    Projects.reportError(error);
    return Response.json({ok: false, errors: [error.message]}, {status: 503});
  }
}

async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body instanceof FormData) options.body = body;
  else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  try { return await Projects.request(url, options); }
  catch (error) {
    Projects.reportError(error);
    return { ok: false, errors: [error.message] };
  }
}

function downloadFile(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

document.addEventListener("click", async event => {
  const link = event.target.closest("a[download][href^='/api/']");
  if (!link || !link.pathname.endsWith("/download")) return;
  event.preventDefault();
  const response = await apiFetch(link.pathname + link.search);
  if (!response.ok) { UI.toast("Could not download this report.", "error"); return; }
  const name = response.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1];
  downloadFile(await response.blob(), name || "QA-Forge.xlsx");
});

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
    const marks = new Map([["T", "true"], ["F", "false"], ["–", "either"]]);
    const body = data.rows.map(row => {
      const cells = row.map((cell, index) => {
        if (index === 0) return `<td class="matrix-key">${esc(cell)}</td>`;
        const mark = marks.get(cell);
        return mark
          ? `<td><span class="matrix-mark ${mark}">${esc(cell)}</span></td>`
          : `<td>${esc(cell)}</td>`;
      });
      return `<tr>${cells.join("")}</tr>`;
    }).join("");
    return `<div class="atg-table-wrap"><table class="atg-table rule-matrix"><thead><tr>${head}</tr></thead>`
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
function setupNavigation() {
  const nav = document.querySelector('.topbar .nav');
  const menu = document.createElement('button');
  menu.className = 'nav-menu-button';
  menu.type = 'button';
  menu.innerHTML = '<span class="atg-ico" aria-hidden="true">menu</span>Menu';
  nav.id = 'main-navigation';
  menu.setAttribute('aria-controls', nav.id);
  menu.setAttribute('aria-expanded', 'false');
  nav.before(menu);
  menu.addEventListener('click', () => {
    const expanded = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!expanded));
  });
  nav.closest('header').addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      menu.setAttribute('aria-expanded', 'false');
      menu.focus();
    }
  });
}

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
    localStorage.setItem("qa-forge-mode", next);
    paint();
  });
  paint();
}

function setupProjectButtons() {
  $$("[data-project]").forEach(button => button.addEventListener("click", async () => {
    await Projects.ready;
    if (button.dataset.project === "demo") {
      button.disabled = true;
      try {
        const demo = await Projects.create({ demo: true }, "Loaded demo project");
        location.assign("/requirements?project=" + demo.id);
      } catch (error) { Projects.reportError(error); button.disabled = false; }
      return;
    }
    const question = "Clear all requirements, cases and reports in “" + Projects.active.data.name
      + "”? Other projects will be kept.";
    if (!await UI.confirm($("#project-messages"), question)) return;
    const answer = await api("POST", "/api/project/new");
    if (!answer.ok) { UI.toast(answer.errors[0], "error"); return; }
    toastAfterReload("Project cleared");
    location.reload();
  }));
}

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupTheme();
  setupProjectButtons();
  setupTabs();
  const waiting = sessionStorage.getItem("qa-forge-toast");
  if (waiting) {
    sessionStorage.removeItem("qa-forge-toast");
    UI.toast(waiting);
  }
});
