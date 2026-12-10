# `ui/styles.py` (845 lines)

Global CSS of the app, injected once in app.py.

| Name | Kind | What it does |
|---|---|---|
| `css_block` | function | Return the global CSS of one mode (dark or light) wrapped in a <style> tag. |

## Code

```python
"""Global CSS of the app, injected once in app.py.

"Forge" theme in two modes (dark and light): a faint grid, one warm orange
accent, flat cards, a heavy display font, monospace labels, pill buttons and
gentle motion.  Every colour of the CSS is a variable; ``css_block(mode)``
fills them in.  The ``COLOR_*`` constants are used by charts and tables and
are chosen to read well in both modes.  The class names of the specification
(Section 12.6) are kept.  After changing this file, restart
``streamlit run app.py``.
"""
from __future__ import annotations

COLOR_PRIMARY = "#FF6B2C"
COLOR_PRIMARY_DARK = "#F2451F"
COLOR_ACCENT = "#FF9447"
COLOR_SUCCESS = "#22C55E"
COLOR_SUCCESS_BG = "rgba(34,197,94,.16)"
COLOR_DANGER = "#EF4444"
COLOR_DANGER_BG = "rgba(239,68,68,.16)"
COLOR_WARNING = "#F59E0B"
COLOR_WARNING_BG = "rgba(245,158,11,.16)"
COLOR_NEUTRAL = "#8F8C86"
COLOR_NEUTRAL_BG = "rgba(128,128,128,.12)"
COLOR_BACKGROUND = "#0A1128"
COLOR_CARD = "#111A36"
COLOR_BORDER = "rgba(128,128,128,.25)"
COLOR_TEXT = "#8F8C86"
COLOR_MUTED = "#8F8C86"
COLOR_SUCCESS_TEXT = "#16A34A"
COLOR_DANGER_TEXT = "#E5484D"
COLOR_WARNING_TEXT = "#D97706"
MODE_DARK = "dark"
MODE_LIGHT = "light"
THEME_VARS: dict[str, dict[str, str]] = {
    MODE_DARK: {
        "heading": "#F1F3F9", "bg": "#0A1128", "bar": "rgba(10,17,40,.82)",
        "card": "#111A36", "card2": "#0D1530",
        "line": "#1E2A4D", "line2": "#2E3C66", "ink": "#F1F3F9", "on-ink": "#0A1128",
        "ink2": "#CBD2E3", "muted": "#98A2BD", "faint": "#66708C", "tint": "200,215,255",
        "shadow": "rgba(2,6,20,.75)", "accent": "#FF6B2C", "accent-rgb": "255,107,44",
        "accent-text": "#FF7A3D", "accent-soft": "#FFB58C", "accent-deep": "#FF5A1F",
        "accent-light": "#FFAA66", "on-accent": "#0A1128",
        "accent-grad": "linear-gradient(135deg,#FF9A4D 0%,#FF6524 55%,#F2451F 100%)",
        "ok": "#4ADE80", "ok-text": "#86EFAC", "bad": "#F87171", "bad-text": "#FCA5A5",
        "warn": "#FBBF24", "warn-text": "#FCD34D",
    },
    MODE_LIGHT: {
        "heading": "#1B2F73", "bg": "#F6F2EA", "bar": "rgba(246,242,234,.86)",
        "card": "#FFFFFF", "card2": "#FBF9F5",
        "line": "#E6E0D6", "line2": "#D3CCC0", "ink": "#0F1B3D", "on-ink": "#FFFFFF",
        "ink2": "#33405F", "muted": "#5F6A85", "faint": "#939BB0", "tint": "30,45,90",
        "shadow": "rgba(20,30,70,.16)", "accent": "#F4581C", "accent-rgb": "244,88,28",
        "accent-text": "#DD4A10", "accent-soft": "#B93E0D", "accent-deep": "#EE4E16",
        "accent-light": "#FF9A4D", "on-accent": "#FFFFFF",
        "accent-grad": "linear-gradient(135deg,#FF9447 0%,#F9601F 55%,#EA4417 100%)",
        "ok": "#16A34A", "ok-text": "#166534", "bad": "#DC2626", "bad-text": "#991B1B",
        "warn": "#D97706", "warn-text": "#92400E",
    },
}
STREAMLIT_THEME: dict[str, dict[str, str]] = {
    MODE_DARK: {"base": "dark", "primaryColor": "#FF6B2C", "backgroundColor": "#0A1128",
                "secondaryBackgroundColor": "#111A36", "textColor": "#F1F3F9"},
    MODE_LIGHT: {"base": "light", "primaryColor": "#F4581C", "backgroundColor": "#F6F2EA",
                 "secondaryBackgroundColor": "#FFFFFF", "textColor": "#0F1B3D"},
}

GLOBAL_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600&display=swap');

/* ---- Base ---- */
html, body, .stApp, [data-testid="stMarkdownContainer"], [data-testid="stWidgetLabel"],
[data-testid="stCaptionContainer"], [data-baseweb="select"], [role="tab"],
[data-testid="stExpander"] summary, [data-testid="stAlert"], [data-testid="stToast"],
.stApp button, .stApp input, .stApp select {
  font-family:'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif; }
.stApp { background-color:var(--bg);
  background-image:linear-gradient(rgba(var(--tint),.028) 1px, rgba(0,0,0,0) 1px),
    linear-gradient(90deg, rgba(var(--tint),.028) 1px, rgba(0,0,0,0) 1px);
  background-size:80px 80px; }
.stApp::before { content:""; position:fixed; inset:-20%; z-index:0; pointer-events:none;
  background:
    radial-gradient(30% 28% at 78% 30%, rgba(var(--accent-rgb),.17), rgba(var(--accent-rgb),0) 70%),
    radial-gradient(26% 24% at 12% 88%, rgba(var(--accent-rgb),.07), rgba(var(--accent-rgb),0) 70%);
  animation:atg-drift 22s ease-in-out infinite alternate; }
@keyframes atg-drift { from { transform:translate3d(0,0,0) scale(1); }
  to { transform:translate3d(2.5%,-2%,0) scale(1.06); } }
@keyframes atg-rise { from { opacity:0; transform:translateY(10px); }
  to { opacity:1; transform:none; } }
@keyframes atg-float { from { transform:translateY(0); } to { transform:translateY(-8px); } }
[data-testid="stAppViewContainer"], [data-testid="stMain"] { position:relative; z-index:1;
  background:transparent; }
[data-testid="stHeader"] { display:none; }
footer, [data-testid="stDeployButton"], [data-testid="stSidebar"],
[data-testid="stSidebarCollapsedControl"] { display:none !important; }
[data-testid="stMainBlockContainer"] { max-width:1200px; padding:1.1rem 2rem 5rem !important; }
body, [data-testid="stMarkdownContainer"] { font-size:16px; color:var(--ink); }
[data-testid="stCaptionContainer"], [data-testid="stCaptionContainer"] [data-testid="stMarkdownContainer"] {
  font-size:13.5px; color:var(--muted); }
[data-testid="stWidgetLabel"] p { font-weight:500; font-size:14px; color:var(--ink2); }
.stButton [data-testid="stMarkdownContainer"], .stDownloadButton [data-testid="stMarkdownContainer"],
[role="tab"] [data-testid="stMarkdownContainer"],
[data-testid="stAlert"] [data-testid="stMarkdownContainer"] { color:inherit; }
textarea, .atg-mono { font-family:'JetBrains Mono',Consolas,monospace !important;
  font-size:13.5px !important; }
.atg-ico { font-family:'Material Symbols Rounded'; font-weight:400; font-style:normal;
  font-size:18px; line-height:1; display:inline-block; vertical-align:-4px;
  letter-spacing:normal; text-transform:none; white-space:nowrap; direction:ltr;
  -webkit-font-feature-settings:'liga'; font-feature-settings:'liga';
  -webkit-font-smoothing:antialiased; }

/* ---- Text ---- */
.atg-page-head { display:flex; align-items:center; gap:18px; margin:26px 0 26px; }
.atg-page-icon { flex:none; width:58px; height:58px; border-radius:18px; display:flex;
  align-items:center; justify-content:center; color:var(--on-accent);
  background:var(--accent-grad);
  box-shadow:0 14px 34px -10px rgba(var(--accent-rgb),.35); }
.atg-page-icon .atg-ico { font-size:30px; vertical-align:middle; }
.stApp p.atg-page-title { font-family:'Bricolage Grotesque','Inter',sans-serif; font-size:38px;
  font-weight:700; color:var(--ink); margin:0; line-height:1.15; letter-spacing:-.02em; }
.stApp p.atg-page-subtitle { font-size:16.5px; color:var(--muted); margin:6px 0 0; }
.stApp p.atg-section-title { display:flex; align-items:center; gap:12px;
  font-family:'Bricolage Grotesque','Inter',sans-serif; font-size:21px; font-weight:600;
  color:var(--ink); margin:38px 0 14px; }
.stApp p.atg-section-title::before { content:""; width:5px; height:22px; border-radius:5px;
  flex:none; background:var(--accent-grad);
  box-shadow:0 0 14px rgba(var(--accent-rgb),.8); }
.stApp p.atg-card-title, .stApp .atg-card-title { font-size:16.5px; font-weight:600;
  color:var(--ink); margin:0 0 8px; }
.stApp .atg-caption { font-size:13.5px; color:var(--muted); }

/* ---- Glass cards ---- */
.atg-card, [class*="st-key-atgcard"], [data-testid="stExpander"] details, .atg-banner,
.atg-stepper, .atg-table-wrap, .atg-preview {
  background:var(--card);
  border:1px solid var(--line) !important;
  -webkit-backdrop-filter:blur(18px) saturate(140%); backdrop-filter:blur(18px) saturate(140%);
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 24px 48px -28px var(--shadow); }
.atg-card { border-radius:18px; padding:20px 22px; margin-bottom:14px;
  animation:atg-rise .45s ease both; }
[class*="st-key-atgcard"] { border-radius:20px !important; padding:24px 26px;
  animation:atg-rise .45s ease both; }
.stApp .atg-card p { margin:0 0 6px; }
.atg-card.valid { border-left:4px solid var(--ok) !important; }
.atg-card.invalid { border-left:4px solid var(--bad) !important; }
.atg-card.warn { border-left:4px solid var(--warn) !important; }
.atg-card.primary { border-left:4px solid var(--accent) !important; }
[data-testid="stExpander"] details { border-radius:16px; }
[data-testid="stExpander"] summary { font-weight:500; color:var(--ink2); padding:.8rem 1rem; }
[data-testid="stExpander"] summary:hover, [data-testid="stExpander"] summary:hover p {
  color:var(--accent-text); }
.atg-grid .atg-card { transition:transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.atg-grid .atg-card:hover { transform:translateY(-4px);
  border-color:rgba(var(--accent-rgb),.55) !important;
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 28px 54px -26px rgba(var(--accent-rgb),.55); }

/* ---- Buttons ---- */
.stButton button, .stDownloadButton button, [data-testid="stPopover"] button {
  border-radius:12px; font-weight:600; min-height:42px;
  transition:transform .15s ease, box-shadow .15s ease, background .15s ease,
    border-color .15s ease; }
.stApp button [data-testid="stMarkdownContainer"] p { white-space:nowrap; font-size:15px; }
.stButton button[kind="primary"], .stDownloadButton button {
  background:var(--accent-grad) !important; border:0 !important;
  color:var(--on-accent) !important;
  box-shadow:0 12px 28px -10px rgba(var(--accent-rgb),.35); }
.stButton button[kind="primary"] p, .stDownloadButton button p { color:var(--on-accent) !important;
  font-weight:700; }
.stButton button[kind="primary"]:hover, .stDownloadButton button:hover {
  transform:translateY(-2px); filter:brightness(1.07);
  box-shadow:0 18px 36px -10px rgba(var(--accent-rgb),.95); }
.stButton button[kind="secondary"], [data-testid="stPopover"] button {
  background:transparent !important; border:1px solid var(--line2) !important;
  color:var(--ink) !important; }
.stButton button[kind="secondary"]:hover, [data-testid="stPopover"] button:hover {
  background:rgba(var(--accent-rgb),.14) !important; border-color:rgba(var(--accent-rgb),.6) !important;
  color:var(--accent-text) !important; transform:translateY(-1px); }
.stDownloadButton button { background:rgba(var(--accent-rgb),.10) !important;
  border:1px solid rgba(var(--accent-rgb),.5) !important; box-shadow:none; }
.stDownloadButton button p { color:var(--accent-text) !important; font-weight:600; }
.stDownloadButton button:hover { background:rgba(var(--accent-rgb),.2) !important; filter:none;
  box-shadow:none; }
.st-key-draft_export_download button {
  background:var(--accent-grad) !important; border:0 !important;
  box-shadow:0 12px 28px -10px rgba(var(--accent-rgb),.35); }
.st-key-draft_export_download button p { color:var(--on-accent) !important; font-weight:700; }
.stButton button:disabled { opacity:.45; }
.stButton button:focus-visible, .stDownloadButton button:focus-visible {
  outline:2px solid var(--accent); outline-offset:2px; }
[class*="st-key-req_edit_"] button, [class*="st-key-req_del_"] button {
  padding:.25rem .2rem; min-height:36px; border-color:transparent !important;
  background:transparent !important; }

/* ---- Top navigation bar ---- */
.st-key-atg_topbar { position:sticky; top:10px; z-index:50; align-items:center; gap:14px;
  padding:10px 16px; border-radius:20px; flex-wrap:wrap;
  background:var(--card); border:1px solid var(--line);
  -webkit-backdrop-filter:blur(22px) saturate(150%); backdrop-filter:blur(22px) saturate(150%);
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 22px 44px -26px var(--shadow); }
.atg-logo { display:flex; align-items:center; gap:11px; padding:0 6px 0 2px; }
.atg-logo .mark { flex:none; width:38px; height:38px; border-radius:12px; display:flex;
  align-items:center; justify-content:center; font-family:'Bricolage Grotesque',sans-serif;
  font-size:16px; font-weight:700; color:var(--on-accent); letter-spacing:-.04em;
  background:var(--accent-grad);
  box-shadow:0 10px 24px -8px rgba(var(--accent-rgb),.35); }
.atg-logo .name { font-family:'Bricolage Grotesque',sans-serif; font-size:19px; font-weight:700;
  color:var(--ink); line-height:1.1; white-space:nowrap; }
.atg-logo .tag { display:none; }
.st-key-atg_nav { gap:2px !important; flex:1 1 auto; flex-wrap:wrap; justify-content:center; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] { border-radius:11px; padding:8px 13px;
  transition:background .15s ease; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] p { font-weight:500; color:var(--ink2);
  font-size:14.5px; white-space:nowrap; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"]:hover { background:rgba(var(--tint),.08); }
.st-key-atg_nav [data-testid="stPageLink-NavLink"]:hover p { color:var(--ink); }
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"],
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"]:hover {
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.30), rgba(var(--accent-rgb),.18));
  box-shadow:inset 0 0 0 1px rgba(var(--accent-rgb),.55), 0 10px 24px -14px rgba(var(--accent-rgb),.9); }
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"] p { color:var(--accent-text) !important;
  font-weight:600 !important; }
.st-key-atg_project [data-testid="stPopover"] button { min-height:40px; }
.st-key-atg_topbar { flex-wrap:nowrap !important; }
.st-key-atg_topbar > [data-testid="stElementContainer"],
.st-key-atg_topbar > [data-testid="stLayoutWrapper"] { flex:0 0 auto !important;
  width:auto !important; min-width:0; }
.st-key-atg_topbar > [data-testid="stLayoutWrapper"]:has(.st-key-atg_nav) {
  flex:1 1 auto !important; }
.st-key-atg_nav > [data-testid="stLayoutWrapper"],
.st-key-atg_nav > [data-testid="stLayoutWrapper"] > [data-testid="stVerticalBlock"],
.st-key-atg_project { flex:0 0 auto !important; width:auto !important; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] > span:first-child { display:none; }
.atg-footer { font-size:12.5px; color:var(--faint); margin-top:8px; }

/* ---- Home ---- */
.st-key-atg_hero { margin-top:26px; padding:56px 54px; border-radius:30px; overflow:hidden;
  border:1px solid var(--line);
  background:
    radial-gradient(60% 90% at 100% 0%, rgba(var(--accent-rgb),.22), rgba(var(--accent-rgb),0) 62%),
    radial-gradient(50% 80% at 0% 100%, rgba(var(--accent-rgb),.14), rgba(var(--accent-rgb),0) 60%),
    linear-gradient(180deg, rgba(var(--tint),.85), rgba(var(--tint),.6));
  -webkit-backdrop-filter:blur(20px); backdrop-filter:blur(20px);
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 40px 80px -40px rgba(var(--accent-rgb),.55);
  animation:atg-rise .5s ease both; }
.atg-hero { background:none; padding:0; }
.atg-hero .eyebrow { display:inline-flex; align-items:center; gap:8px; font-size:12px;
  font-weight:600; letter-spacing:.09em; text-transform:uppercase; color:var(--accent-text);
  background:rgba(var(--accent-rgb),.14); border:1px solid rgba(var(--accent-rgb),.4);
  padding:6px 13px; border-radius:999px; margin-bottom:20px; }
.atg-hero .eyebrow::before { content:""; width:7px; height:7px; border-radius:50%;
  background:var(--accent-grad); box-shadow:0 0 12px var(--accent); }
.stApp .atg-hero h1, .stApp .atg-hero h1 span { font-family:'Bricolage Grotesque','Inter',sans-serif;
  font-size:62px; font-weight:700; color:var(--ink); margin:0; padding:0; letter-spacing:-.035em;
  line-height:1.04; }
.stApp .atg-hero h1 span.hl { background:linear-gradient(100deg,var(--accent-deep),var(--accent-light),var(--accent-deep));
  -webkit-background-clip:text; background-clip:text; color:transparent; }
.stApp .atg-hero p { font-size:18.5px; color:var(--ink2); margin:20px 0 10px; max-width:560px;
  line-height:1.65; }
.st-key-atg_hero_buttons { gap:12px; margin-top:14px; }
.st-key-atg_hero_buttons button { padding:.7rem 1.4rem; min-height:50px; border-radius:14px; }
.st-key-atg_hero_buttons button p { font-size:16px !important; }
.atg-preview { border-radius:20px; overflow:hidden; animation:atg-float 5s ease-in-out infinite
  alternate; box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 40px 70px -30px var(--shadow),
  0 0 0 1px rgba(var(--accent-rgb),.18); }
.atg-preview .bar { display:flex; align-items:center; gap:7px; padding:13px 16px;
  background:var(--card2); color:var(--muted); font-size:13px;
  border-bottom:1px solid rgba(var(--tint),.08); }
.atg-preview .bar i { width:10px; height:10px; border-radius:50%; background:var(--bad); }
.atg-preview .bar i:nth-child(2) { background:var(--warn); }
.atg-preview .bar i:nth-child(3) { background:var(--ok); }
.atg-preview .bar span { margin-left:10px; }
.atg-preview .bar b { color:var(--accent-text); font-weight:600;
  font-family:'JetBrains Mono',Consolas,monospace; }
.atg-preview .row { display:flex; align-items:center; gap:12px; padding:12px 16px;
  border-bottom:1px solid rgba(var(--tint),.06); font-size:14px; }
.atg-preview .val { font-family:'JetBrains Mono',Consolas,monospace; color:var(--ink);
  min-width:92px; }
.atg-preview .why { flex:1; color:var(--muted); white-space:nowrap; }
.atg-preview .atg-badge { flex:none; }
.atg-preview .foot { padding:12px 16px; font-size:13px; color:var(--muted);
  background:var(--card2); }
.atg-grid { display:grid; gap:18px; margin-bottom:8px; }
.atg-grid.cols-1 { grid-template-columns:1fr; }
.atg-grid.cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
.atg-grid.cols-3 { grid-template-columns:repeat(3,minmax(0,1fr)); }
.atg-grid.cols-4 { grid-template-columns:repeat(4,minmax(0,1fr)); }
.atg-grid .atg-card { margin-bottom:0; height:100%; }
.atg-grid .atg-card:nth-child(2) { animation-delay:.06s; }
.atg-grid .atg-card:nth-child(3) { animation-delay:.12s; }
.atg-grid .atg-card:nth-child(4) { animation-delay:.18s; }
.atg-grid.atg-metrics { gap:16px; margin-bottom:14px; }
.atg-feature { padding:26px 24px; }
.atg-feature .tile { width:52px; height:52px; border-radius:16px; display:flex;
  align-items:center; justify-content:center; color:var(--accent-text); margin-bottom:18px;
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.30), rgba(var(--accent-rgb),.12));
  border:1px solid rgba(var(--accent-rgb),.45); box-shadow:0 14px 30px -14px rgba(var(--accent-rgb),.35); }
.atg-feature .tile .atg-ico { font-size:27px; vertical-align:middle; }
.atg-feature .atg-card-title { font-family:'Bricolage Grotesque',sans-serif; font-size:18px; }
.atg-feature .atg-caption { font-size:14.5px; line-height:1.55; }
.atg-num { display:inline-flex; align-items:center; justify-content:center; width:28px;
  height:28px; border-radius:50%; background:rgba(var(--accent-rgb),.2); color:var(--accent-text);
  font-weight:600; font-size:13px; margin-bottom:10px; }

/* ---- Stepper ---- */
.atg-stepper { display:flex; gap:0; margin:0 0 26px; padding:14px 22px; border-radius:18px; }
.atg-step, .atg-step.done, .atg-step.active { position:relative; flex:1; display:flex;
  align-items:center; gap:10px; background:transparent; padding:0; border-radius:0;
  font-size:14.5px; font-weight:500; color:var(--faint); text-align:left; }
.atg-step::after { content:""; flex:1; height:2px; border-radius:2px;
  background:rgba(var(--tint),.12); margin:0 14px 0 4px; }
.atg-step:last-child { flex:none; }
.atg-step:last-child::after { display:none; }
.atg-step .dot { flex:none; display:flex; align-items:center; justify-content:center;
  width:28px; height:28px; border-radius:50%; background:rgba(var(--tint),.05);
  color:var(--muted); border:1px solid rgba(var(--tint),.18); font-size:12.5px; font-weight:600; }
.atg-step.done { color:var(--ink2); }
.atg-step.done .dot { background:rgba(52,211,153,.18); border-color:var(--ok); color:var(--ok-text); }
.atg-step.done::after { background:linear-gradient(90deg,var(--ok),rgba(52,211,153,.35)); }
.atg-step.active { color:var(--accent-text); font-weight:600; }
.atg-step.active .dot { background:var(--accent-grad); border:0;
  color:var(--on-accent); box-shadow:0 0 0 5px rgba(var(--accent-rgb),.22), 0 0 22px rgba(var(--accent-rgb),.8); }

/* ---- Metric cards ---- */
.atg-metric { display:flex; align-items:center; gap:16px; padding:22px 22px; }
.atg-metric .tile { flex:none; width:54px; height:54px; border-radius:16px; display:flex;
  align-items:center; justify-content:center; color:var(--accent);
  background:color-mix(in srgb, currentColor 18%, transparent);
  border:1px solid color-mix(in srgb, currentColor 45%, transparent);
  box-shadow:0 14px 30px -16px currentColor; }
.atg-metric .tile .atg-ico { font-size:28px; vertical-align:middle; }
.atg-metric .body { min-width:0; }
.atg-metric .label { font-size:13.5px; font-weight:500; color:var(--muted); }
.atg-metric .value { font-family:'Bricolage Grotesque','Inter',sans-serif; font-size:36px;
  font-weight:700; color:var(--ink); line-height:1.15; letter-spacing:-.02em; white-space:nowrap;
  overflow:hidden; text-overflow:ellipsis; }
.atg-metric .sub { font-size:12.5px; color:var(--muted); }

/* ---- Badges, chips, pills ---- */
.atg-badge { display:inline-flex; align-items:center; gap:6px; padding:2px 10px;
  border-radius:999px; font-size:12.5px; font-weight:500; white-space:nowrap;
  border:1px solid rgba(var(--tint),.16); background:rgba(var(--tint),.05); color:var(--ink2); }
.atg-badge::before { content:""; width:7px; height:7px; border-radius:50%; background:var(--muted); }
.atg-valid::before { background:var(--ok); box-shadow:0 0 8px var(--ok); }
.atg-invalid::before { background:var(--bad); box-shadow:0 0 8px var(--bad); }
.atg-warn::before { background:var(--warn); box-shadow:0 0 8px var(--warn); }
.atg-primary::before { display:none; }
.atg-badge.atg-valid { color:var(--ok-text); border-color:rgba(52,211,153,.4);
  background:rgba(52,211,153,.10); }
.atg-badge.atg-invalid { color:var(--bad-text); border-color:rgba(248,113,113,.4);
  background:rgba(248,113,113,.10); }
.atg-badge.atg-warn { color:var(--warn-text); border-color:rgba(251,191,36,.4);
  background:rgba(var(--accent-rgb),.10); }
.atg-badge.atg-muted { color:var(--muted); }
.atg-badge.atg-primary { color:var(--accent-text); border-color:rgba(var(--accent-rgb),.4);
  background:rgba(var(--accent-rgb),.12); font-family:'JetBrains Mono',Consolas,monospace; }
.atg-chips { display:flex; flex-wrap:wrap; gap:8px; margin:6px 0 16px; }
.atg-chip { display:inline-block; padding:5px 13px; border-radius:999px; font-size:13.5px;
  font-weight:500; background:rgba(var(--tint),.06); color:var(--ink2);
  border:1px solid rgba(var(--tint),.14); }
.atg-chip.valid { background:rgba(52,211,153,.12); color:var(--ok-text);
  border-color:rgba(52,211,153,.4); }
.atg-chip.invalid { background:rgba(248,113,113,.12); color:var(--bad-text);
  border-color:rgba(248,113,113,.4); }
.atg-chip.warn { background:rgba(251,191,36,.12); color:var(--warn-text);
  border-color:rgba(var(--accent-rgb),.4); }
.atg-chip.muted { color:var(--muted); }
.atg-pill { font-family:'JetBrains Mono',Consolas,monospace; font-size:13px;
  background:var(--card2); color:var(--accent-soft); padding:2px 8px; border-radius:7px;
  border:1px solid rgba(var(--tint),.10); word-break:break-all; }

/* ---- Verdict banners ---- */
.atg-banner { display:flex; align-items:center; gap:16px; border-radius:18px;
  padding:18px 22px; margin:6px 0 18px; border-left-width:4px !important; color:var(--ink);
  animation:atg-rise .45s ease both; }
.atg-banner .emoji { flex:none; line-height:1; }
.atg-banner .emoji .atg-ico { font-size:34px; vertical-align:middle; }
.atg-banner .word { font-size:12px; font-weight:700; letter-spacing:.1em;
  text-transform:uppercase; }
.atg-banner .text { font-size:18px; font-weight:600; }
.atg-banner.good { border-left-color:var(--ok) !important;
  background:linear-gradient(90deg, rgba(52,211,153,.16), rgba(var(--tint),.03)); }
.atg-banner.good .word, .atg-banner.good .emoji { color:var(--ok); }
.atg-banner.warning { border-left-color:var(--warn) !important;
  background:linear-gradient(90deg, rgba(var(--accent-rgb),.16), rgba(var(--tint),.03)); }
.atg-banner.warning .word, .atg-banner.warning .emoji { color:var(--warn); }
.atg-banner.bad { border-left-color:var(--bad) !important;
  background:linear-gradient(90deg, rgba(248,113,113,.18), rgba(var(--tint),.03)); }
.atg-banner.bad .word, .atg-banner.bad .emoji { color:var(--bad); }
.atg-banner.none { border-left-color:var(--muted) !important; }
.atg-banner.none .word, .atg-banner.none .emoji { color:var(--muted); }

/* ---- Empty states ---- */
.atg-empty { text-align:center; padding:64px 20px 16px; }
.atg-empty .icon { width:84px; height:84px; margin:0 auto 20px; border-radius:26px;
  display:flex; align-items:center; justify-content:center; color:var(--accent-text);
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.30), rgba(var(--accent-rgb),.10));
  border:1px solid rgba(var(--accent-rgb),.45); box-shadow:0 24px 50px -20px rgba(var(--accent-rgb),.9); }
.atg-empty .icon .atg-ico { font-size:42px; vertical-align:middle; }
.atg-empty .title { font-family:'Bricolage Grotesque',sans-serif; font-size:24px; font-weight:600;
  color:var(--ink); }
.atg-empty .text { font-size:16px; color:var(--muted); margin-top:6px; }

/* ---- Summary, progress, lists, tables ---- */
.atg-summary { font-size:15px; line-height:2; }
.atg-summary .k { display:inline-block; min-width:180px; color:var(--muted); }
.atg-summary .v { color:var(--accent-soft); font-weight:500;
  font-family:'JetBrains Mono',Consolas,monospace; font-size:14px; }
.atg-progress { background:rgba(var(--tint),.10); border-radius:999px; height:8px;
  overflow:hidden; margin:10px 0 8px; }
.atg-progress > div { height:100%; border-radius:999px; }
.atg-table-wrap { border-radius:16px; overflow:auto; }
.atg-table { width:100%; border-collapse:collapse; font-size:14.5px; color:var(--ink); }
.atg-table th { background:rgba(var(--tint),.07); color:var(--ink2); padding:11px 14px;
  text-align:center; font-weight:600; border-bottom:1px solid rgba(var(--tint),.12); }
.atg-table th:first-child, .atg-table td:first-child { text-align:left; font-weight:500; }
.atg-table td { padding:10px 14px; border-bottom:1px solid rgba(var(--tint),.07);
  text-align:center; }
.atg-table tr:last-child td { border-bottom:0; }
.atg-list-item { padding:12px 0; border-bottom:1px solid rgba(var(--tint),.08);
  font-size:15px; line-height:1.7; }
.atg-list-item:last-child { border-bottom:0; }
[data-testid="stDataFrame"] { border:1px solid rgba(var(--tint),.12); border-radius:16px;
  overflow:hidden; box-shadow:0 24px 48px -28px var(--shadow); }
.atg-req { padding:2px 0 10px; }
.atg-req .chips { margin-top:8px; display:flex; flex-wrap:wrap; gap:6px; }
.atg-req .atg-badge { white-space:normal; }
[class*="st-key-reqrow_"] [data-testid="stHorizontalBlock"] { flex-wrap:nowrap; gap:4px; }
[class*="st-key-reqrow_"] [data-testid="stColumn"] { flex:0 0 38px; min-width:38px; width:38px; }
[class*="st-key-reqrow_"] [data-testid="stColumn"]:first-child { flex:1 1 0; min-width:0;
  width:auto; }
[class*="st-key-atgcard"]:has([class*="st-key-reqrow_"]) { padding:14px 14px 12px 18px; }
.atg-tile { display:none; }

/* ---- Tabs ---- */
.stTabs [role="tablist"] { gap:4px; flex-wrap:wrap; padding:5px; border:0 !important;
  box-shadow:none !important; background:rgba(var(--tint),.06); border-radius:14px;
  width:fit-content; outline:1px solid rgba(var(--tint),.10); }
.stTabs [role="tablist"]::before, .stTabs [role="tablist"]::after,
.stTabs [role="tab"]::before, .stTabs [role="tab"]::after { display:none !important; }
.stTabs [data-orientation="horizontal"] { border-bottom:0 !important; box-shadow:none !important; }
.stTabs [role="tablist"] > :not([role="tab"]),
.stTabs [role="tab"] > div:empty, .stTabs [role="tab"] > span:empty { display:none !important; }
.stTabs [role="tab"] { height:auto; padding:9px 18px; border-radius:10px;
  background:transparent; color:var(--muted); border:0 !important; cursor:pointer; }
.stTabs [role="tab"] p { font-weight:500; font-size:15px; color:inherit; }
.stTabs [role="tab"]:hover { color:var(--ink); }
.stTabs [role="tab"][aria-selected="true"] {
  background:var(--accent-grad); color:var(--on-accent);
  box-shadow:0 10px 22px -10px rgba(var(--accent-rgb),.35); }
.stTabs [role="tab"][aria-selected="true"] p { font-weight:700; }
.stTabs [role="tab"]:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.stTabs [data-testid="stTabPanel"] { padding-top:18px; }

/* ---- Inputs ---- */
[data-baseweb="input"], [data-baseweb="textarea"], [data-baseweb="base-input"],
[data-baseweb="select"] > div, [data-testid="stNumberInputContainer"] {
  border-radius:12px !important; }
[data-baseweb="input"], [data-baseweb="textarea"], [data-baseweb="select"] > div,
[data-testid="stNumberInputContainer"] { border-color:rgba(var(--tint),.16) !important;
  background:var(--card2) !important; }
[data-baseweb="base-input"], [data-baseweb="base-input"] input,
[data-baseweb="textarea"] textarea { background:transparent !important; color:var(--ink); }
.stApp input, .stApp textarea { font-size:15.5px !important; }
[data-baseweb="input"]:focus-within, [data-baseweb="textarea"]:focus-within,
[data-baseweb="select"] > div:focus-within, [data-testid="stNumberInputContainer"]:focus-within {
  border-color:var(--accent) !important; box-shadow:0 0 0 4px rgba(var(--accent-rgb),.22); }
[data-testid="stFileUploaderDropzone"] { border:1px dashed rgba(var(--tint),.25);
  background:var(--card2); border-radius:16px; }
.st-key-draft_gap_file [data-testid="stFileUploaderDropzone"] { flex-direction:column;
  align-items:center; gap:10px; padding:28px 16px; text-align:center; }
.st-key-draft_gap_file [data-testid="stFileUploaderDropzoneInstructions"] { display:none; }
.st-key-draft_gap_file [data-testid="stFileUploaderDropzone"]::before {
  content:"Drop your test cases here (.csv, .xlsx) or click to browse"; order:-1;
  font-size:15px; font-weight:500; color:var(--ink2); }
[data-testid="stAlert"] { border-radius:14px; }
[data-testid="stToast"] { border-radius:14px; }
[data-testid="stPopoverBody"] { border-radius:18px; border:1px solid rgba(var(--tint),.14);
  background:var(--card); }

/* ---- Forge look ---- */
.atg-card, [class*="st-key-atgcard"], [data-testid="stExpander"] details, .atg-banner,
.atg-stepper, .atg-table-wrap, .atg-preview { -webkit-backdrop-filter:none; backdrop-filter:none; }
.st-key-atg_topbar { top:12px; border-radius:999px; padding:9px 12px 9px 18px;
  background:var(--bar); border:1px solid var(--line2);
  box-shadow:0 18px 40px -24px var(--shadow); }
.atg-logo .mark { border-radius:10px; box-shadow:none; }
.st-key-atg_topbar > [data-testid="stElementContainer"]:has(.atg-logo),
.st-key-atg_topbar > [data-testid="stElementContainer"]:has(.atg-logo) > div,
.st-key-atg_topbar [data-testid="stMarkdownContainer"]:has(.atg-logo) { height:38px;
  min-height:38px; display:flex; align-items:center; margin:0; }
.atg-logo .name { font-weight:800; letter-spacing:-.03em; font-size:21px; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] { border-radius:999px; background:transparent; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] p { color:var(--muted); }
.st-key-atg_nav [data-testid="stPageLink-NavLink"]:hover { background:transparent; }
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"],
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"]:hover {
  background:rgba(var(--accent-rgb),.12); box-shadow:inset 0 0 0 1px rgba(var(--accent-rgb),.5); }
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"] p { color:var(--accent-text) !important; }
.stButton button, .stDownloadButton button, [data-testid="stPopover"] button {
  border-radius:999px; padding-left:1.2rem; padding-right:1.2rem; }
.stButton button[kind="primary"] p, .st-key-draft_export_download button p { color:var(--on-accent) !important; }
.stButton button[kind="secondary"]:hover, [data-testid="stPopover"] button:hover {
  background:rgba(242,238,230,.06) !important; border-color:var(--ink) !important;
  color:var(--ink) !important; }
.st-key-atg_project [data-testid="stPopover"] button { background:var(--ink) !important;
  border-color:var(--ink) !important; color:var(--on-ink) !important; }
.st-key-atg_project [data-testid="stPopover"] button p,
.st-key-atg_project [data-testid="stPopover"] button span { color:var(--on-ink) !important; }
.st-key-atg_project [data-testid="stPopover"] button:hover { opacity:.86; }
[class*="st-key-req_edit_"] button, [class*="st-key-req_del_"] button { padding:.25rem .2rem; }
.st-key-atg_hero { background:none; border:0; box-shadow:none; padding:64px 0 46px;
  border-radius:0; border-bottom:1px solid var(--line); margin-bottom:34px; overflow:visible;
  -webkit-backdrop-filter:none; backdrop-filter:none; }
.stApp .atg-hero h1, .stApp .atg-hero h1 span { font-weight:800; font-size:72px; line-height:1;
  letter-spacing:-.045em; }
.atg-hero .eyebrow, .atg-banner .word, .atg-metric .label, .atg-table th {
  font-family:'JetBrains Mono',Consolas,monospace; text-transform:uppercase; letter-spacing:.1em; }
.atg-hero .eyebrow { background:transparent; border-color:var(--line2); color:var(--ink2); font-size:11.5px;
  font-weight:500; }
.atg-metric .label { font-size:11.5px; }
.atg-table th { font-size:12px; }
.stApp p.atg-page-title { font-weight:800; font-size:46px; letter-spacing:-.04em; }
.stApp p.atg-section-title { font-weight:700; font-size:25px; letter-spacing:-.03em; }
.stApp p.atg-section-title::before { width:9px; height:9px; border-radius:50%; box-shadow:none; }
.atg-page-icon { border-radius:16px; box-shadow:none; }
.atg-metric .value { font-weight:800; letter-spacing:-.04em; }
.atg-metric .tile, .atg-feature .tile, .atg-empty .icon { box-shadow:none; }
.atg-preview { background:var(--card2); border-color:var(--line) !important;
  box-shadow:0 60px 120px -40px rgba(var(--accent-rgb),.38); }
.atg-preview .bar { font-family:'JetBrains Mono',Consolas,monospace; font-size:12px; }
.atg-preview .bar i, .atg-preview .bar i:nth-child(2), .atg-preview .bar i:nth-child(3) {
  width:8px; height:8px; background:var(--line2); }
.atg-preview .bar b { color:var(--accent-text); }
.atg-badge { font-family:'JetBrains Mono',Consolas,monospace; font-size:11.5px; border-radius:6px;
  padding:3px 9px; }
.atg-badge::before { display:none; }
.atg-preview .atg-badge { text-transform:uppercase; letter-spacing:.06em; font-size:10.5px; }
.atg-feature { transition:background .3s ease, transform .3s cubic-bezier(.2,.8,.2,1),
  border-color .3s ease, box-shadow .3s ease; }
.atg-feature { position:relative; overflow:hidden; }
.atg-grid .atg-feature:hover {
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.11), rgba(var(--accent-rgb),.02)),
    var(--card);
  border-color:rgba(var(--accent-rgb),.45) !important;
  box-shadow:0 26px 50px -30px rgba(var(--accent-rgb),.45); }
.atg-feature::after { content:""; position:absolute; top:0; left:-80%; width:50%; height:100%;
  pointer-events:none; transform:skewX(-20deg); transition:left .9s ease;
  background:linear-gradient(100deg, rgba(var(--accent-rgb),0), rgba(var(--accent-rgb),.14),
    rgba(var(--accent-rgb),0)); }
.atg-feature:hover::after { left:140%; }
.st-key-atg_try_row { gap:12px; flex-wrap:nowrap; }
.st-key-atg_try_row [data-baseweb="input"] { min-height:52px; border-radius:14px !important; }
.st-key-atg_try_row [data-baseweb="base-input"] input { font-size:17px !important;
  font-family:'JetBrains Mono',Consolas,monospace; }
.st-key-atg_try_row button { min-height:52px; padding-left:1.7rem; padding-right:1.7rem; }
.st-key-atg_try_examples { gap:8px; align-items:center; margin-top:2px; }
.st-key-atg_try_examples button { min-height:32px; padding:.1rem .85rem;
  background:rgba(var(--tint),.05) !important; border-color:var(--line) !important; }
.st-key-atg_try_examples button p { font-size:12.5px !important;
  font-family:'JetBrains Mono',Consolas,monospace; color:var(--ink2); }
.st-key-atg_try_examples button:hover { border-color:rgba(var(--accent-rgb),.6) !important;
  background:rgba(var(--accent-rgb),.10) !important; }
.st-key-atg_try_examples button:hover p { color:var(--accent-text); }
.atg-try-head { display:flex; align-items:baseline; justify-content:space-between; gap:16px;
  flex-wrap:wrap; margin-bottom:4px; }
.atg-try-head .atg-card-title { font-family:'Bricolage Grotesque','Inter',sans-serif;
  font-size:20px; font-weight:700; margin:0; letter-spacing:-.02em; }
.atg-try-label { font-family:'JetBrains Mono',Consolas,monospace; font-size:11px;
  text-transform:uppercase; letter-spacing:.1em; color:var(--faint); white-space:nowrap; }
.atg-feature .atg-card-title { font-size:21px; font-weight:700; letter-spacing:-.02em; }
.stTabs [role="tablist"] { border-radius:999px; background:var(--card); outline-color:var(--line); }
.stTabs [role="tab"] { border-radius:999px; }
.stTabs [role="tab"][aria-selected="true"] { background:var(--ink); color:var(--on-ink); box-shadow:none; }
.atg-step.active .dot { color:var(--on-accent); }
.atg-footer { font-family:'JetBrains Mono',Consolas,monospace; font-size:11.5px;
  border-top:1px solid var(--line); padding-top:18px; margin-top:40px; }
.atg-marquee { overflow:hidden; border-bottom:1px solid var(--line); padding:6px 0 30px;
  margin:0 0 34px; -webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);
  mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent); }
.atg-marquee .track { display:flex; gap:44px; width:max-content; align-items:center;
  animation:atg-marquee 30s linear infinite; }
.atg-marquee:hover .track { animation-play-state:paused; }
.atg-marquee span { font-family:'Bricolage Grotesque','Inter',sans-serif; font-size:44px;
  font-weight:800; letter-spacing:-.04em; color:var(--ink); white-space:nowrap; line-height:1.2; }
.atg-marquee span.ghost { color:var(--accent); }
.atg-marquee span.star { color:var(--ink); }
@keyframes atg-marquee { to { transform:translateX(-50%); } }

.st-key-atg_mode { flex:0 0 auto !important; width:auto !important; }
.st-key-atg_topbar { gap:10px; }
.st-key-atg_nav { gap:0 !important; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] { padding:8px 10px; }
.st-key-atg_nav [data-testid="stPageLink-NavLink"] p { font-size:14px; }
.st-key-atg_mode button { width:40px; min-width:40px; min-height:40px; padding:0 !important;
  border-radius:50% !important; }
.st-key-atg_mode button:hover span { animation:atg-spin .6s cubic-bezier(.2,.8,.2,1); }
@keyframes atg-spin { from { transform:rotate(-90deg) scale(.6); } to { transform:none; } }
.stApp, .atg-card, [class*="st-key-atgcard"], .st-key-atg_topbar {
  transition:background-color .35s ease, border-color .35s ease; }
.stButton button[kind="primary"], .st-key-draft_export_download button {
  box-shadow:0 14px 30px -12px rgba(var(--accent-rgb),.6); }
.stButton button[kind="primary"]:hover, .st-key-draft_export_download button:hover {
  box-shadow:0 20px 40px -12px rgba(var(--accent-rgb),.75); }
.atg-page-icon, .atg-logo .mark { box-shadow:0 12px 26px -12px rgba(var(--accent-rgb),.7); }

.stApp p.atg-page-title, .stApp p.atg-section-title, .stApp p.atg-card-title,
.stApp .atg-card-title, .stApp .atg-hero h1, .stApp .atg-hero h1 span:not(.hl),
.atg-empty .title, .atg-logo .name, .atg-marquee span.solid,
.stApp [data-testid="stMarkdownContainer"] :is(h1, h2, h3, h4) { color:var(--heading); }

[data-baseweb="input"] > div, [data-baseweb="base-input"], [data-baseweb="textarea"] > div,
[data-testid="stNumberInputContainer"] > div { background:transparent !important; }
.stApp input, .stApp textarea { color:var(--ink) !important; -webkit-text-fill-color:var(--ink); }
.stApp input::placeholder, .stApp textarea::placeholder { color:var(--faint) !important;
  -webkit-text-fill-color:var(--faint); }

.atg-art { position:relative; height:400px; max-width:440px; margin:0 auto; }
.atg-art .glow { position:absolute; inset:10%; border-radius:50%; filter:blur(12px);
  background:radial-gradient(circle, rgba(var(--accent-rgb),.40), rgba(var(--accent-rgb),0) 68%);
  animation:atg-breathe 5s ease-in-out infinite alternate; }
.atg-art .ring { position:absolute; left:50%; top:50%; border-radius:50%;
  border:1px solid var(--line2); }
.atg-art .ring::before { content:""; position:absolute; top:-6px; left:50%; width:12px;
  height:12px; margin-left:-6px; border-radius:50%; background:var(--accent-grad);
  box-shadow:0 0 16px rgba(var(--accent-rgb),.8); }
.atg-art .r1 { width:190px; height:190px; margin:-95px 0 0 -95px;
  animation:atg-orbit 14s linear infinite; }
.atg-art .r2 { width:290px; height:290px; margin:-145px 0 0 -145px; border-style:dashed;
  animation:atg-orbit 26s linear infinite reverse; }
.atg-art .r2::before { background:var(--heading); box-shadow:none; width:10px; height:10px;
  margin-left:-5px; top:-5px; }
.atg-art .r3 { width:390px; height:390px; margin:-195px 0 0 -195px;
  animation:atg-orbit 40s linear infinite; }
.atg-art .core { position:absolute; left:50%; top:50%; width:104px; height:104px;
  margin:-52px 0 0 -52px; }
.atg-art .core b { position:absolute; inset:0; border-radius:50%; display:flex;
  align-items:center; justify-content:center; color:#FFFFFF;
  background:radial-gradient(circle at 32% 26%, #FFC38A 0%, #FF7A2E 42%, #E8431A 100%);
  box-shadow:inset 0 2px 0 rgba(255,255,255,.45), inset 0 -10px 18px rgba(120,30,0,.28),
    0 0 0 10px rgba(var(--accent-rgb),.14), 0 0 0 22px rgba(var(--accent-rgb),.07),
    0 26px 60px -14px rgba(var(--accent-rgb),.85); }
.atg-art .core b .atg-ico { font-size:56px; font-weight:700; vertical-align:middle; }
.atg-art .core i { position:absolute; inset:0; border-radius:50%;
  border:2px solid rgba(var(--accent-rgb),.55); animation:atg-ripple 3.2s ease-out infinite; }
.atg-art .core i:nth-child(2) { animation-delay:1.6s; }
@keyframes atg-ripple { from { transform:scale(1); opacity:.7; } to { transform:scale(2.5); opacity:0; } }
.atg-art .tag { position:absolute; display:flex; align-items:center; gap:8px; padding:10px 15px;
  border-radius:14px; background:var(--card); border:1px solid var(--line);
  box-shadow:0 18px 36px -20px var(--shadow); font-size:13.5px; font-weight:600;
  color:var(--heading); white-space:nowrap; animation:atg-float 5s ease-in-out infinite alternate; }
.atg-art .tag .atg-ico { color:var(--ok); font-size:19px; vertical-align:middle; }
.atg-art .t1 { top:7%; left:0; }
.atg-art .t2 { top:64%; right:-6%; animation-delay:-1.6s; }
.atg-art .t3 { bottom:3%; left:4%; animation-delay:-3.2s; }
@keyframes atg-orbit { to { transform:rotate(360deg); } }
@keyframes atg-breathe { from { transform:scale(.9); opacity:.65; } to { transform:scale(1.08); opacity:1; } }

/* ---- Premium buttons ---- */
.stButton button, .stDownloadButton button, [data-testid="stPopover"] button {
  min-height:44px; font-weight:600; letter-spacing:-.005em;
  transition:transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease,
    border-color .25s ease, background .25s ease, filter .25s ease; }
.stButton button[kind="primary"], .st-key-draft_export_download button {
  background:var(--accent-grad) !important; border:0 !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.38), inset 0 -2px 0 rgba(0,0,0,.12),
    0 14px 30px -12px rgba(var(--accent-rgb),.65); }
.stButton button[kind="primary"]:hover, .st-key-draft_export_download button:hover {
  transform:translateY(-2px); filter:brightness(1.06) saturate(1.05);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.45), inset 0 -2px 0 rgba(0,0,0,.12),
    0 22px 42px -14px rgba(var(--accent-rgb),.8); }
.stButton button[kind="secondary"] {
  background:linear-gradient(180deg, rgba(var(--tint),.08), rgba(var(--tint),.02)), var(--card)
    !important;
  border:1px solid var(--line2) !important; color:var(--ink) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.10), 0 10px 22px -16px var(--shadow); }
.stButton button[kind="secondary"]:hover {
  transform:translateY(-2px); color:var(--accent-text) !important;
  background:linear-gradient(180deg, rgba(var(--accent-rgb),.14), rgba(var(--accent-rgb),.04)),
    var(--card) !important;
  border-color:rgba(var(--accent-rgb),.6) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.12), 0 16px 32px -16px rgba(var(--accent-rgb),.55); }
.stDownloadButton button {
  background:linear-gradient(180deg, rgba(var(--accent-rgb),.18), rgba(var(--accent-rgb),.07)),
    var(--card) !important;
  border:1px solid rgba(var(--accent-rgb),.5) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.12), 0 10px 22px -16px rgba(var(--accent-rgb),.6); }
.stDownloadButton button:hover { transform:translateY(-2px);
  border-color:var(--accent) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.14), 0 18px 34px -16px rgba(var(--accent-rgb),.7); }
.stButton button:focus-visible, .stDownloadButton button:focus-visible {
  outline:2px solid var(--accent); outline-offset:3px; }
.stButton button:disabled { opacity:.45; transform:none !important; box-shadow:none !important; }
.stApp .st-key-atg_try_examples .stButton button { min-height:32px; box-shadow:none;
  background:rgba(var(--tint),.05) !important; border-color:var(--line) !important; }
.stApp .st-key-atg_try_examples .stButton button:hover { transform:none;
  border-color:rgba(var(--accent-rgb),.6) !important;
  background:rgba(var(--accent-rgb),.10) !important; box-shadow:none; }
.stApp .st-key-atg_mode .stButton button { min-height:40px; }

/* ---- Compact buttons ---- */
.stApp .stButton button, .stApp .stDownloadButton button { width:auto !important;
  padding-left:1.5rem; padding-right:1.5rem; }
.stApp [data-testid="stPopoverBody"] .stButton button,
.stApp [data-testid="stPopoverBody"] .stDownloadButton button { width:100% !important; }
.stApp [class*="st-key-req_edit_"] button, .stApp [class*="st-key-req_del_"] button {
  width:36px !important; min-width:36px; padding:0 !important; border-radius:50%; min-height:36px; }
.stApp .st-key-atg_mode .stButton button { width:40px !important; padding:0 !important; }
[class*="st-key-atg_next_"] { margin-top:18px; }
.stApp .stButton [data-testid="stTooltipHoverTarget"],
.stApp .stDownloadButton [data-testid="stTooltipHoverTarget"] {
  justify-content:flex-start !important; }

/* ---- Clickable feature cards ---- */
[class*="st-key-atg_feat_"] { position:relative; height:100%; }
[class*="st-key-atg_feat_"] .atg-feature { min-height:244px; margin-bottom:0; }
[class*="st-key-atg_feat_"] [data-testid="stElementContainer"]:has(.stButton) {
  position:absolute; inset:0; z-index:3; width:100% !important; height:100%; }
[class*="st-key-atg_feat_"] .stButton, [class*="st-key-atg_feat_"] .stButton > div {
  width:100%; height:100%; }
.stApp [class*="st-key-atg_feat_"] .stButton button { width:100% !important; height:100%;
  opacity:0; cursor:pointer; transform:none !important; }
[class*="st-key-atg_feat_"]:hover .atg-feature {
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.11), rgba(var(--accent-rgb),.02)),
    var(--card);
  border-color:rgba(var(--accent-rgb),.45) !important; transform:translateY(-4px);
  box-shadow:0 26px 50px -30px rgba(var(--accent-rgb),.45); }
[class*="st-key-atg_feat_"]:hover .atg-feature::after { left:140%; }
[class*="st-key-atg_feat_"]:hover .atg-feature .tile { transform:scale(1.1) rotate(-6deg); }
[class*="st-key-atg_feat_"]:has(button:focus-visible) .atg-feature {
  outline:2px solid var(--accent); outline-offset:3px; }
.atg-feature .go { position:absolute; top:22px; right:22px; color:var(--faint);
  transition:transform .3s cubic-bezier(.2,.8,.2,1), color .3s ease; }
.atg-feature .go .atg-ico { font-size:22px; }
[class*="st-key-atg_feat_"]:hover .atg-feature .go { color:var(--accent);
  transform:translate(3px,-3px); }

/* ---- Bug fixes ---- */
[class*="st-key-atg_navon_"] [data-testid="stPageLink-NavLink"] p { font-weight:500 !important; }
.stApp .stFormSubmitButton button { width:auto !important; min-height:44px; border-radius:999px;
  font-weight:600; padding-left:1.5rem; padding-right:1.5rem;
  transition:transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease, filter .25s ease; }
.stApp .stFormSubmitButton button[kind="primaryFormSubmit"] {
  background:var(--accent-grad) !important; border:0 !important; color:var(--on-accent) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.38), inset 0 -2px 0 rgba(0,0,0,.12),
    0 14px 30px -12px rgba(var(--accent-rgb),.65); }
.stApp .stFormSubmitButton button[kind="primaryFormSubmit"] p { color:var(--on-accent) !important;
  font-weight:700; }
.stApp .stFormSubmitButton button[kind="secondaryFormSubmit"] {
  background:linear-gradient(180deg, rgba(var(--tint),.08), rgba(var(--tint),.02)), var(--card)
    !important;
  border:1px solid var(--line2) !important; color:var(--ink) !important; }
.stApp .stFormSubmitButton button:hover { transform:translateY(-2px); filter:brightness(1.06); }
[data-testid="stNumberInputStepDown"], [data-testid="stNumberInputStepUp"] {
  width:24px !important; min-width:24px !important; padding:0 !important; }
[data-testid="stNumberInputContainer"] input { padding-left:10px !important;
  padding-right:4px !important; min-width:0; }
@media (max-width: 900px) {
  .st-key-atg_topbar { flex-wrap:wrap !important; border-radius:22px; padding:10px 12px;
    row-gap:8px; position:static; }
  .st-key-atg_topbar > [data-testid="stLayoutWrapper"]:has(.st-key-atg_nav) {
    order:5; flex:1 1 100% !important; width:100% !important; }
  .st-key-atg_nav { flex-wrap:nowrap !important; justify-content:flex-start; overflow-x:auto;
    width:100%; padding-bottom:2px; scrollbar-width:none; }
  .st-key-atg_nav::-webkit-scrollbar { display:none; }
  .st-key-atg_topbar > [data-testid="stElementContainer"]:has(.atg-logo) { margin-right:auto; }
  .stApp .atg-hero h1, .stApp .atg-hero h1 span { font-size:40px; }
  .atg-art { display:none; }
  .atg-marquee span { font-size:26px; }
}

/* ---- Motion ---- */
@keyframes atg-drop { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:none; } }
@keyframes atg-pop { 0% { opacity:0; transform:scale(.7) rotate(-8deg); }
  70% { transform:scale(1.06) rotate(0); } 100% { opacity:1; transform:none; } }
@keyframes atg-shine { to { background-position:200% center; } }
@keyframes atg-pulse { 0% { box-shadow:0 0 0 0 rgba(var(--accent-rgb),.45); }
  100% { box-shadow:0 0 0 12px rgba(var(--accent-rgb),0); } }
@keyframes atg-slide { from { opacity:0; transform:translateX(14px); } to { opacity:1; transform:none; } }
@keyframes atg-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
.st-key-atg_topbar { animation:atg-drop .5s cubic-bezier(.2,.8,.2,1) both; }
.atg-page-head { animation:atg-rise .45s ease both; }
.atg-page-icon, .atg-empty .icon, .atg-banner .emoji { animation:atg-pop .55s cubic-bezier(.2,.8,.2,1) both; }
.stApp .atg-hero h1 span.hl { background-size:200% auto; animation:atg-shine 6s linear infinite;
  padding:0 .14em .1em 0; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
.atg-hero .eyebrow::before, .atg-step.active .dot { animation:atg-pulse 1.8s ease-out infinite; }
.atg-preview .row { animation:atg-slide .5s ease both; }
.atg-preview .row:nth-child(2) { animation-delay:.25s; }
.atg-preview .row:nth-child(3) { animation-delay:.4s; }
.atg-preview .row:nth-child(4) { animation-delay:.55s; }
.atg-preview .row:nth-child(5) { animation-delay:.7s; }
.atg-preview .row:nth-child(6) { animation-delay:.85s; }
.atg-progress > div { transform-origin:left; animation:atg-grow .9s cubic-bezier(.2,.8,.2,1) both; }
.atg-metric .tile, .atg-feature .tile { transition:transform .3s cubic-bezier(.2,.8,.2,1); }
.atg-card:hover .tile { transform:scale(1.1) rotate(-6deg); }
[class*="st-key-atgcard"] { transition:box-shadow .25s ease, transform .25s ease; }
[class*="st-key-atgcard"]:hover {
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 30px 56px -28px rgba(var(--accent-rgb),.45); }
.stButton button[kind="primary"], .st-key-draft_export_download button { position:relative;
  overflow:hidden; }
.stButton button[kind="primary"]::after, .st-key-draft_export_download button::after {
  content:""; position:absolute; top:0; left:-70%; width:45%; height:100%; pointer-events:none;
  background:linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,.5), rgba(255,255,255,0));
  transform:skewX(-20deg); transition:left .7s ease; }
.stButton button[kind="primary"]:hover::after, .st-key-draft_export_download button:hover::after {
  left:130%; }
.stButton button:active, .stDownloadButton button:active { transform:scale(.97) !important; }
.stTabs [role="tab"] { transition:background .2s ease, color .2s ease, box-shadow .2s ease; }
.stTabs [data-testid="stTabPanel"] { animation:atg-rise .35s ease both; }
.atg-badge, .atg-chip { transition:transform .15s ease; }
.atg-badge:hover, .atg-chip:hover { transform:translateY(-1px); }

/* ---- Responsive ---- */
@media (max-width: 1150px) {
  .atg-art { height:330px; }
  .atg-art .r3 { display:none; }
  .atg-art .t2 { right:0; }
  .atg-marquee span { font-size:32px; }
  .atg-grid.cols-4 { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .stApp .atg-hero h1, .stApp .atg-hero h1 span { font-size:50px; }
  .st-key-atg_hero { padding:40px 0 34px; }
  .atg-preview .val { min-width:0; }
  .atg-preview .row { gap:8px; padding:11px 12px; }
  .atg-step { font-size:13px; }
  .stApp p.atg-page-title { font-size:32px; }
}
@media (max-width: 900px) {
  .atg-grid.cols-2, .atg-grid.cols-3, .atg-grid.cols-4 { grid-template-columns:1fr; }
  .atg-grid.atg-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .stApp .atg-hero h1, .stApp .atg-hero h1 span { font-size:36px; }
  .atg-step::after { display:none; }
  .atg-summary .k { min-width:120px; }
  [data-testid="stMainBlockContainer"] { padding:1rem 1rem 4rem !important; }
}
@media (prefers-reduced-motion: reduce) {
  .stApp::before, .stApp *, .stApp *::before, .stApp *::after { animation:none !important;
    transition:none !important; }
}
"""


def css_block(mode: str = MODE_DARK) -> str:
    """Return the global CSS of one mode (dark or light) wrapped in a <style> tag."""
    values = THEME_VARS.get(mode, THEME_VARS[MODE_DARK])
    variables = "".join(f"--{name}:{value};" for name, value in values.items())
    return f"<style>{GLOBAL_CSS}:root {{ {variables} }}</style>"
```
