# `web/static/css/app.css` (415 lines)

QA Forge layout and controls: page frame, top bar, buttons, forms, tabs, tables, messages and the small charts.

## Code

```css
/* QA Forge layout and controls: page frame, top bar, buttons, forms, tabs,
   tables, messages and the small charts.  Colours come from theme.css. */

/* ---- Page frame ---- */
* { box-sizing:border-box; }
html { scroll-behavior:smooth; }
body { margin:0; min-height:100vh; background-color:var(--bg); line-height:1.6;
  transition:background-color .35s ease, color .35s ease; }
body::before { content:""; position:fixed; inset:0; z-index:0; pointer-events:none;
  background:radial-gradient(40% 34% at 82% 0%, rgba(var(--accent-rgb),.13), rgba(var(--accent-rgb),0) 70%); }
.wrap { position:relative; z-index:1; max-width:1240px; margin:0 auto; padding:0 40px 96px; }
a { color:var(--accent-text); }
p { margin:0 0 10px; }
h1, h2, h3, h4 { font-family:'Plus Jakarta Sans','Inter',sans-serif; }
[hidden] { display:none !important; }

/* ---- Top bar ---- */
.topbar { position:sticky; top:0; z-index:50; background:var(--bar);
  border-bottom:1px solid var(--line);
  -webkit-backdrop-filter:blur(18px); backdrop-filter:blur(18px); }
.topbar-in { display:flex; align-items:center; gap:32px; max-width:1240px; margin:0 auto;
  padding:16px 40px; }
.topbar .atg-logo { text-decoration:none; flex:none; }
.nav { flex:1 1 auto; display:flex; flex-wrap:nowrap; gap:6px; }
.nav a { padding:9px 16px; border-radius:10px; font-size:15px; font-weight:500;
  color:var(--muted); text-decoration:none; white-space:nowrap;
  transition:color .2s ease, background-color .2s ease; }
.nav a:hover { color:var(--ink); background:rgba(var(--tint),.06); }
.nav a.on { color:var(--accent-text); background:rgba(var(--accent-rgb),.13); font-weight:600; }
.mode-btn { flex:none; width:40px; height:40px; border-radius:10px; cursor:pointer;
  display:flex; align-items:center; justify-content:center; color:var(--ink);
  background:transparent; border:1px solid var(--line2); transition:border-color .2s ease; }
.mode-btn:hover { border-color:var(--accent); color:var(--accent-text); }
.mode-btn:hover .atg-ico { animation:atg-spin .6s cubic-bezier(.2,.8,.2,1); }

/* ---- Headings ---- */
.atg-page-title { font-family:'Plus Jakarta Sans','Inter',sans-serif; font-size:40px;
  font-weight:800; color:var(--heading); margin:0; line-height:1.15; letter-spacing:-.025em; }
.atg-page-subtitle { font-size:17px; color:var(--muted); margin:8px 0 0; }
.atg-section-title { display:flex; align-items:center; gap:12px; color:var(--heading);
  font-family:'Plus Jakarta Sans','Inter',sans-serif; font-size:24px; font-weight:700;
  letter-spacing:-.02em; margin:64px 0 22px; }
.atg-card-title { font-size:17.5px; font-weight:600; color:var(--heading); margin:0 0 10px; }
.atg-caption { font-size:14.5px; color:var(--muted); line-height:1.6; }

/* ---- Boxes (cards that hold forms) ---- */
.box { background:var(--card); border:1px solid var(--line); border-radius:16px;
  padding:32px 34px; margin-bottom:24px; box-shadow:0 24px 48px -32px var(--shadow);
  transition:box-shadow .25s ease, background-color .35s ease, border-color .35s ease;
  animation:atg-rise .45s ease both; }
.box > .atg-card-title { margin-bottom:20px; }
.cols { display:grid; grid-template-columns:1fr 1fr; gap:28px; align-items:start; }
.grid2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; }
.grid3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; }
.row { display:flex; flex-wrap:wrap; align-items:center; gap:14px; }
.row.end { justify-content:flex-end; }
.row.between { justify-content:space-between; }
.next-row { display:flex; justify-content:flex-end; margin-top:40px; }
.stack > * + * { margin-top:20px; }
/* A select, a group of tick boxes and a button on one line, all lined up at the bottom */
.option-row { display:flex; flex-wrap:wrap; align-items:flex-end; gap:24px 32px; }
.option-row > .btn { margin-left:auto; }
.checks { display:flex; flex-wrap:wrap; align-items:center; gap:10px 24px; min-height:48px; }

/* ---- Buttons ---- */
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px;
  min-height:46px; padding:0 1.4rem; border-radius:12px; cursor:pointer; font:inherit;
  font-size:15px; font-weight:600; letter-spacing:-.005em; text-decoration:none;
  white-space:nowrap; color:var(--ink);
  background:var(--card);
  border:1px solid var(--line2);
  transition:transform .2s ease, box-shadow .2s ease, border-color .2s ease, color .2s ease,
    filter .2s ease; }
.btn:hover { color:var(--accent-text);
  border-color:rgba(var(--accent-rgb),.6); }
.btn.primary { background:var(--accent-grad); border:0; color:var(--on-accent);
  box-shadow:0 14px 30px -12px rgba(var(--accent-rgb),.6); }
.btn.primary:hover { color:var(--on-accent); filter:brightness(1.06) saturate(1.05);
  box-shadow:0 20px 40px -12px rgba(var(--accent-rgb),.75); }
.btn.big { min-height:54px; padding:0 1.8rem; font-size:16px; }
.btn.small { min-height:38px; padding:0 1rem; font-size:14px; border-radius:10px; }
.btn.round { width:36px; min-height:36px; padding:0; }
.btn.danger:hover { color:var(--bad-text); border-color:var(--bad); }
.btn:disabled { opacity:.45; cursor:not-allowed; transform:none; box-shadow:none; }
.btn:focus-visible, .nav a:focus-visible, .tab:focus-visible, .feature-link:focus-visible {
  outline:2px solid var(--accent); outline-offset:3px; }
.btn.chip { min-height:36px; padding:0 1rem; font-size:13.5px; font-weight:500;
  border-radius:999px; box-shadow:none; }
.btn.chip:hover { transform:none; }

/* ---- Form controls ---- */
.field { display:flex; flex-direction:column; gap:8px; min-width:0; }
.field > span, .field > label { font-size:14px; font-weight:500; color:var(--ink2); }
.field .hint { font-size:12.5px; font-weight:400; color:var(--faint); }
input[type="text"], input[type="number"], input[type="url"], input[type="search"], select,
textarea { width:100%; min-height:48px; padding:11px 16px; border-radius:12px; font:inherit;
  font-size:15.5px; color:var(--ink); background:var(--card2);
  border:1px solid rgba(var(--tint),.16); outline:0;
  transition:border-color .2s ease, box-shadow .2s ease; }
textarea { min-height:120px; resize:vertical; line-height:1.55; }
select { appearance:auto; }
select[multiple] { min-height:110px; padding:6px; }
input::placeholder, textarea::placeholder { color:var(--faint); }
input:focus, select:focus, textarea:focus { border-color:var(--accent);
  box-shadow:0 0 0 4px rgba(var(--accent-rgb),.22); }
input:disabled, select:disabled { opacity:.6; }
.check { display:inline-flex; align-items:center; gap:10px; font-size:15px; color:var(--ink);
  cursor:pointer; }
.check input { width:18px; height:18px; accent-color:var(--accent); cursor:pointer; }
.check.off { opacity:.55; cursor:not-allowed; }
input[type="range"] { width:100%; accent-color:var(--accent); }
.dropzone { display:flex; flex-direction:column; align-items:center; gap:10px;
  padding:40px 20px; text-align:center; border-radius:16px; background:var(--card2);
  border:1px dashed rgba(var(--tint),.25); color:var(--ink2); font-weight:500; }
.dropzone.over { border-color:var(--accent); }

/* ---- Tabs ---- */
.tabs { display:inline-flex; flex-wrap:wrap; gap:6px; padding:6px; border-radius:14px;
  background:var(--card); border:1px solid var(--line); margin-bottom:28px; }
.tab { padding:10px 20px; border-radius:10px; border:0; background:transparent; cursor:pointer;
  font:inherit; font-size:15px; font-weight:500; color:var(--muted);
  transition:color .2s ease, background-color .2s ease; }
.tab:hover { color:var(--ink); }
.tab.on { background:rgba(var(--accent-rgb),.16); color:var(--accent-text); font-weight:600; }

/* ---- Fold (details / summary) ---- */
details.fold { background:var(--card); border:1px solid var(--line); border-radius:16px;
  margin-bottom:20px; }
details.fold > summary { cursor:pointer; padding:1.15rem 1.6rem; font-weight:500;
  color:var(--ink2); list-style-position:inside; }
details.fold > summary:hover { color:var(--accent-text); }
details.fold > .fold-body { padding:6px 1.6rem 1.6rem; }

/* ---- Messages ---- */
.alert { display:flex; gap:10px; align-items:flex-start; padding:16px 20px; border-radius:12px;
  font-size:15px; margin:14px 0; border:1px solid; animation:atg-rise .3s ease both; }
.alert .atg-ico { flex:none; font-size:20px; vertical-align:middle; margin-top:1px; }
.alert.error { color:var(--bad-text); background:rgba(248,113,113,.10);
  border-color:rgba(248,113,113,.4); }
.alert.success { color:var(--ok-text); background:rgba(52,211,153,.10);
  border-color:rgba(52,211,153,.4); }
.alert.warning { color:var(--warn-text); background:rgba(250,204,21,.10);
  border-color:rgba(250,204,21,.4); }
.alert.info { color:var(--ink2); background:rgba(var(--tint),.05);
  border-color:rgba(var(--tint),.16); }
.toasts { position:fixed; right:22px; bottom:22px; z-index:100; display:flex;
  flex-direction:column; gap:10px; }
.toast { display:flex; align-items:center; gap:10px; padding:13px 18px; border-radius:14px;
  background:var(--card); color:var(--ink); border:1px solid var(--line2); font-size:15px;
  box-shadow:0 24px 50px -20px var(--shadow); animation:atg-slide .3s ease both; }
.toast .atg-ico { color:var(--ok); font-size:20px; }
.toast.error .atg-ico { color:var(--bad); }
.spinner { width:18px; height:18px; border-radius:50%; border:2px solid rgba(var(--tint),.25);
  border-top-color:var(--accent); animation:atg-orbit .8s linear infinite; flex:none; }
.busy { display:flex; align-items:center; gap:10px; color:var(--muted); padding:10px 0; }
.confirm { padding:12px 16px; border-radius:14px; margin:8px 0; color:var(--warn-text);
  background:rgba(250,204,21,.10); border:1px solid rgba(250,204,21,.4); }
.confirm .row { margin-top:10px; }

/* ---- Data tables ---- */
.atg-table-wrap.scroll { max-height:max(560px, 82vh); }
.atg-table.data th, .atg-table.data td { text-align:left; vertical-align:top; }
.atg-table.data td { font-size:14.5px; white-space:nowrap; padding:15px 12px; line-height:1.55; }
.atg-table.data th { padding:14px 12px; white-space:nowrap; }
.atg-table.data thead th { position:sticky; top:0; background:var(--card2); z-index:1; }
.atg-table.data tbody tr:hover td { background:rgba(var(--tint),.04); }
.atg-table.data tr.picked td { background:rgba(var(--accent-rgb),.10); }
.atg-table.data tr.clickable { cursor:pointer; }
.atg-table .cell { display:inline-block; padding:3px 11px; border-radius:999px; font-weight:600;
  font-size:13px; }
.cell.valid { background:rgba(34,197,94,.16); color:var(--ok-text); }
.cell.invalid { background:rgba(239,68,68,.16); color:var(--bad-text); }
.cell.warn { background:rgba(250,204,21,.16); color:var(--warn-text); }
.cell.muted { background:rgba(128,128,128,.14); color:var(--muted); }
.atg-table td input, .atg-table td select { min-height:36px; padding:5px 9px; font-size:14px; }
/* decision table: the Action dropdown stays wide enough to read; the condition columns give way */
#dt-rules .atg-table td:last-child, #dt-rules .atg-table th:last-child { width:46%; text-align:left; }
#dt-rules .atg-table td select { width:100%; min-width:130px; text-overflow:ellipsis; }
#dt-rules .atg-table th, #dt-rules .atg-table td { padding-left:12px; padding-right:12px; }
/* a wide table scrolls inside its card instead of making the page wider */
.cols > *, .cols > * > section, .box { min-width:0; }
.atg-table.data td.wide { min-width:160px; white-space:normal; }
.atg-table.data td.mid { min-width:110px; white-space:normal; }
.atg-table.data td.reason { min-width:200px; }
.atg-table td[contenteditable] { outline:0; border-radius:6px; cursor:text;
  box-shadow:inset 0 0 0 1px transparent; }
.atg-table td[contenteditable]:hover { box-shadow:inset 0 0 0 1px var(--line2); }
.atg-table td[contenteditable]:focus { box-shadow:inset 0 0 0 2px var(--accent); }
.url { word-break:break-all; }
/* leave room for the fixed top bar when the page scrolls to a result */
#gap-preview, #gap-result { scroll-margin-top:96px; }

/* ---- Rendered Markdown (help texts) ---- */
.md { font-size:15px; color:var(--ink2); line-height:1.65; }
.md table { width:100%; border-collapse:collapse; margin:10px 0 14px; font-size:14px; }
.md th, .md td { text-align:left; padding:8px 12px; border-bottom:1px solid rgba(var(--tint),.10); }
.md th { color:var(--ink); background:rgba(var(--tint),.06); }
.md code { font-family:'JetBrains Mono',Consolas,monospace; font-size:13px; background:var(--card2);
  color:var(--accent-soft); padding:1px 6px; border-radius:6px; }
.md pre { background:var(--card2); border:1px solid var(--line); border-radius:12px;
  padding:12px 14px; overflow:auto; }
.md pre code { background:none; padding:0; }
.md strong { color:var(--ink); }

/* ---- Home ---- */
.hero { display:grid; grid-template-columns:1.4fr 1fr; gap:56px; align-items:center;
  padding:96px 0 72px; }
.atg-hero h1 { font-family:'Plus Jakarta Sans','Inter',sans-serif; font-weight:800;
  font-size:58px; line-height:1.08; letter-spacing:-.03em; color:var(--heading); margin:0; }
.atg-hero h1 span.hl { white-space:nowrap; }
.atg-hero h1 span.hl { background:linear-gradient(100deg,var(--accent-deep),var(--accent-light),
    var(--accent-deep)); background-size:200% auto; -webkit-background-clip:text;
  background-clip:text; color:transparent; animation:atg-shine 6s linear infinite;
  padding:0 .14em .1em 0; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
.atg-hero p { font-size:19px; color:var(--muted); margin:24px 0 34px; max-width:540px;
  line-height:1.65; }
.try-row { display:flex; gap:14px; }
.try-row input { min-height:52px; border-radius:14px; font-size:17px;
  font-family:'JetBrains Mono',Consolas,monospace; }
.try-row .btn { min-height:52px; padding:0 1.7rem; }
.try-examples { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:18px; }
.feature-link { display:block; text-decoration:none; color:inherit; height:100%;
  border-radius:18px; }
.feature-link .atg-feature { min-height:244px; }

/* ---- Requirement list ---- */
.req-card { display:flex; align-items:center; gap:12px; padding:20px 20px 18px 24px; }
.req-card .atg-req { flex:1; min-width:0; padding:0; }
.list-row { display:grid; grid-template-columns:1fr auto; gap:8px; align-items:end;
  margin-bottom:10px; }

/* ---- Small charts (pure HTML / SVG) ---- */
.numline svg { width:100%; height:auto; display:block; }
.numline text { font-family:'Inter',sans-serif; fill:var(--muted); font-size:13px; }
.numline .dot { cursor:help; }
.bars { display:grid; gap:12px; }
.bar-row { display:grid; grid-template-columns:110px 1fr; align-items:center; gap:12px;
  font-size:14px; color:var(--ink2); }
.bar-track { position:relative; height:26px; border-radius:8px; background:rgba(var(--tint),.06);
  overflow:hidden; }
.bar-fill { height:100%; border-radius:8px; min-width:34px; display:flex; align-items:center;
  justify-content:flex-end; padding:0 9px; font-weight:700; font-size:13px; color:#fff;
  transform-origin:left; animation:atg-grow .9s cubic-bezier(.2,.8,.2,1) both; }
.bar-fill.valid { background:#22C55E; }
.bar-fill.invalid { background:#EF4444; }
.bar-fill.accent { background:var(--accent-grad); color:var(--on-accent); }
.donut { position:relative; width:220px; margin:0 auto; }
.donut svg { width:100%; height:auto; display:block; transform:rotate(-90deg); }
.donut .mid { position:absolute; inset:0; display:flex; flex-direction:column;
  align-items:center; justify-content:center; }
.donut .mid b { font-family:'Plus Jakarta Sans',sans-serif; font-size:34px; font-weight:800;
  color:var(--accent); line-height:1; }
.donut .mid span { font-size:12.5px; color:var(--muted); margin-top:4px; }
.legend { display:flex; justify-content:center; gap:18px; margin-top:12px; font-size:13.5px;
  color:var(--ink2); }
.legend i { display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:6px; }
.progress-line { height:8px; border-radius:999px; background:rgba(var(--tint),.10);
  overflow:hidden; margin:10px 0; }
.progress-line > div { height:100%; background:var(--accent-grad); border-radius:999px;
  transition:width .3s ease; }
.metric-valid { color:var(--ok) !important; }
.metric-invalid { color:var(--bad) !important; }
.metric-warn { color:var(--warn) !important; }
.metric-primary { color:var(--accent) !important; }
.download-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between;
  gap:16px; padding:22px 28px; border-radius:16px; margin:8px 0 28px; background:var(--card);
  border:1px solid rgba(var(--accent-rgb),.45); }
.download-bar > div { min-width:0; }
#export-file { overflow-wrap:anywhere; }
.history-row { display:flex; align-items:center; justify-content:space-between; gap:12px;
  padding:10px 0; border-bottom:1px solid rgba(var(--tint),.08); }
.history-row:last-child { border-bottom:0; }

/* ---- Small screens ---- */
@media (max-width: 1150px) {
  .atg-hero h1 { font-size:46px; }
  .topbar-in { gap:18px; padding:14px 24px; }
  .nav a { padding:8px 11px; font-size:14.5px; }
  .wrap { padding:0 24px 80px; }
}
@media (max-width: 900px) {
  .wrap { padding:0 16px 64px; }
  .topbar-in { flex-wrap:wrap; gap:10px; padding:12px 16px; }
  .box { padding:22px 20px; }
  .atg-page-head { margin:32px 0 24px; }
  .topbar .atg-logo { margin-right:auto; }
  .nav { order:5; flex:1 1 100%; justify-content:flex-start; overflow-x:auto;
    scrollbar-width:none; }
  .nav::-webkit-scrollbar { display:none; }
  .hero { grid-template-columns:1fr; padding:48px 0 32px; }
  .atg-hero h1 { font-size:38px; }
  .atg-hero h1 span.hl { white-space:normal; }
  .atg-page-title { font-size:32px; }
  .cols, .grid2, .grid3 { grid-template-columns:1fr; }
  .try-row { flex-wrap:wrap; }
  .popover { width:min(300px, 86vw); }
  .atg-stepper { overflow-x:auto; gap:14px; }
  .bar-row { grid-template-columns:80px 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation:none !important; transition:none !important; }
}

/* ---- Title of a list with small buttons at its right ---- */
.list-head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
.list-head .atg-section-title { margin:6px 0; }

/* ---- Website Checker: one issue = what, where (with the HTML element) and how to fix ---- */
.issue { padding:18px 0; border-bottom:1px solid rgba(var(--tint),.08); }
.issue:last-child { border-bottom:0; padding-bottom:4px; }
.issue-head { display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
.issue-what { margin:10px 0 12px; font-size:15.5px; font-weight:500; color:var(--ink); line-height:1.55; }
.issue-part { display:grid; grid-template-columns:96px 1fr; gap:12px; margin-top:8px;
  font-size:14.5px; line-height:1.6; color:var(--ink2); }
.issue-part > span { color:var(--faint); font-size:12.5px; font-weight:600; letter-spacing:.06em;
  text-transform:uppercase; padding-top:3px; }
.issue-part > div { min-width:0; overflow-wrap:anywhere; }
.snippet { display:block; padding:10px 14px; border-radius:10px; background:rgba(var(--tint),.06);
  border:1px solid rgba(var(--tint),.09); font-family:'JetBrains Mono',Consolas,monospace;
  font-size:13px; color:var(--ink); white-space:pre-wrap; overflow-wrap:anywhere; }
@media (max-width: 700px) { .issue-part { grid-template-columns:1fr; gap:2px; } }

/* ---- Test Cases: equivalence groups of every field (valid / invalid) ---- */
.group-row { display:grid; grid-template-columns:200px 240px 1fr; gap:18px 26px; padding:18px 0;
  border-top:1px solid rgba(var(--tint),.08); align-items:start; }
.group-field { display:flex; flex-direction:column; align-items:flex-start; gap:8px; font-size:15px; }
.group-label { margin:0 0 8px; font-size:12.5px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; }
.group-label.valid { color:var(--ok-text); }
.group-label.invalid { color:var(--bad-text); }
.group-list { display:flex; flex-wrap:wrap; gap:8px; }
.group { display:inline-flex; flex-direction:column; gap:2px; padding:9px 14px; border-radius:12px;
  font-size:13.5px; line-height:1.4; border:1px solid; }
.group span { font-family:'JetBrains Mono',Consolas,monospace; font-size:12.5px; color:var(--ink2); }
.group.valid { border-color:rgba(52,211,153,.4); background:rgba(52,211,153,.09); }
.group.invalid { border-color:rgba(248,113,113,.4); background:rgba(248,113,113,.08); }
@media (max-width: 900px) { .group-row { grid-template-columns:1fr; } }

/* ---- "How to use this page" strip (Analysis) ---- */
.how { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; margin-bottom:22px; }
.how > div { display:flex; gap:14px; align-items:flex-start; padding:16px 18px; border-radius:16px;
  background:rgba(var(--accent-rgb),.07); border:1px solid rgba(var(--accent-rgb),.2); }
.how b { flex:none; width:30px; height:30px; border-radius:10px; display:grid; place-items:center;
  font-size:14px; color:var(--on-accent); background:var(--accent-grad); }
.how p { margin:3px 0 0; font-size:14.5px; line-height:1.55; color:var(--ink2); }
.how strong { color:var(--ink); }

/* ---- Help page: the guide ---- */
.guide-nav { display:flex; flex-wrap:wrap; gap:10px; margin-bottom:26px; }
.guide-nav a { display:inline-flex; align-items:center; gap:10px; padding:9px 16px 9px 9px;
  border-radius:999px; font-size:14.5px; font-weight:500; color:var(--ink2); text-decoration:none;
  background:var(--card); border:1px solid var(--line2); transition:border-color .2s ease, color .2s ease; }
.guide-nav a:hover { border-color:var(--accent); color:var(--ink); }
.guide-nav b, .guide-num { display:grid; place-items:center; color:var(--on-accent);
  background:var(--accent-grad); font-weight:700; }
.guide-nav b { width:26px; height:26px; border-radius:50%; font-size:13px; }
.guide { scroll-margin-top:96px; }
.guide-head { display:flex; flex-wrap:wrap; align-items:center; gap:16px; margin-bottom:6px; }
.guide-num { flex:none; width:44px; height:44px; border-radius:14px; font-size:19px; }
.guide-head h2 { flex:1; margin:0; font-size:23px; letter-spacing:-.02em; color:var(--heading); }
.guide-steps { margin:14px 0 0; padding-left:22px; }
.guide-steps li { padding:7px 0 7px 6px; }
.guide-steps li::marker { color:var(--accent-text); font-weight:700; }
.guide-steps p, .guide-tip p { margin:0; }
.guide-tip { display:flex; gap:12px; align-items:flex-start; margin-top:16px; padding:13px 16px;
  border-radius:12px; background:rgba(var(--tint),.05); }
.guide-tip .atg-ico { color:var(--warn); font-size:20px; }
@media (max-width: 900px) { .how { grid-template-columns:1fr; } }

/* ---- Website Checker: address box with its button on the same line ---- */
.address-row { display:flex; gap:12px; align-items:stretch; }
.address-row input { flex:1; min-width:0; }
.address-row .btn { flex:none; }
@media (max-width: 700px) { .address-row { flex-direction:column; } }

/* ---- Plain English: one card per understood rule ---- */
.understood { border:1px solid var(--line); border-radius:14px; background:var(--card);
  padding:18px 20px; margin-top:12px; }
.understood-top { display:flex; gap:14px; align-items:flex-start; padding-bottom:14px;
  margin-bottom:16px; border-bottom:1px solid var(--line); }
.understood-top b { flex:none; width:30px; height:30px; border-radius:9px; display:grid;
  place-items:center; font-size:14px; color:var(--on-accent); background:var(--accent-grad); }
.understood-top span { font-size:12.5px; font-weight:600; letter-spacing:.06em;
  text-transform:uppercase; color:var(--muted); }
.understood-top p { margin:2px 0 0; font-size:15.5px; font-weight:500; color:var(--ink);
  overflow-wrap:anywhere; }
.understood-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px 16px; }
.understood-grid .span2 { grid-column:1 / -1; }
@media (max-width: 700px) { .understood-grid { grid-template-columns:1fr; } }

/* ---- Website Checker: well-known pages to try ---- */
.samples { display:flex; flex-wrap:wrap; align-items:center; gap:10px; padding-top:16px;
  border-top:1px solid var(--line); }
.samples > span { font-size:14.5px; font-weight:500; color:var(--ink2); margin-right:4px; }

/* ---- Small helper classes: spacing and sizes used by single elements in the HTML.
   They replace style="..." in the HTML, so all CSS stays in the CSS files. ---- */
.u-m-0 { margin:0 !important; }
.u-mt-0 { margin-top:0 !important; }
.u-mt-10 { margin-top:10px !important; }
.u-mt-12 { margin-top:12px !important; }
.u-mt-14 { margin-top:14px !important; }
.u-mt-18 { margin-top:18px !important; }
.u-mb-0 { margin-bottom:0 !important; }
.u-mb-18 { margin-bottom:18px !important; }
.u-my-10 { margin:10px 0 !important; }
.u-my-18 { margin:18px 0 !important; }
.u-align-end { align-items:flex-end !important; }
.u-grow { flex:1 !important; min-width:220px !important; }
.u-w-190 { width:190px !important; }
.u-w-230 { width:230px !important; }
.u-h-80 { min-height:80px !important; }
.u-h-100 { min-height:100px !important; }
.u-h-170 { min-height:170px !important; }
.u-h-240 { min-height:240px !important; }
```
