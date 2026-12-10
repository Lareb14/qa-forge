# `web/static/css/theme.css` (415 lines)

QA Forge theme: colours, cards, badges, hero graphic and animations.

## Code

```css
/* QA Forge theme: colours, cards, badges, hero graphic and animations.
   Dark mode is the default; <html data-theme="light"> switches to light mode. */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&display=block');

:root {
  --heading:#F1F3F9;
  --bg:#0A1128;
  --bar:rgba(10,17,40,.82);
  --card:#111A36;
  --card2:#0D1530;
  --line:#1E2A4D;
  --line2:#2E3C66;
  --ink:#F1F3F9;
  --on-ink:#0A1128;
  --ink2:#CBD2E3;
  --muted:#98A2BD;
  --faint:#66708C;
  --tint:200,215,255;
  --shadow:rgba(2,6,20,.75);
  --accent:#FF6B2C;
  --accent-rgb:255,107,44;
  --accent-text:#FF7A3D;
  --accent-soft:#FFB58C;
  --accent-deep:#FF5A1F;
  --accent-light:#FFAA66;
  --on-accent:#0A1128;
  --accent-grad:linear-gradient(135deg,#FF9A4D 0%,#FF6524 55%,#F2451F 100%);
  --ok:#4ADE80;
  --ok-text:#86EFAC;
  --bad:#F87171;
  --bad-text:#FCA5A5;
  --warn:#FBBF24;
  --warn-text:#FCD34D;
}
html[data-theme="light"] {
  --heading:#1B2F73;
  --bg:#F6F2EA;
  --bar:rgba(246,242,234,.86);
  --card:#FFFFFF;
  --card2:#FBF9F5;
  --line:#E6E0D6;
  --line2:#D3CCC0;
  --ink:#0F1B3D;
  --on-ink:#FFFFFF;
  --ink2:#33405F;
  --muted:#5F6A85;
  --faint:#939BB0;
  --tint:30,45,90;
  --shadow:rgba(20,30,70,.16);
  --accent:#F4581C;
  --accent-rgb:244,88,28;
  --accent-text:#DD4A10;
  --accent-soft:#B93E0D;
  --accent-deep:#EE4E16;
  --accent-light:#FF9A4D;
  --on-accent:#FFFFFF;
  --accent-grad:linear-gradient(135deg,#FF9447 0%,#F9601F 55%,#EA4417 100%);
  --ok:#16A34A;
  --ok-text:#166534;
  --bad:#DC2626;
  --bad-text:#991B1B;
  --warn:#D97706;
  --warn-text:#92400E;
}

html, body {
  font-family:'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif; }
@keyframes atg-drift { from { transform:translate3d(0,0,0) scale(1); }
  to { transform:translate3d(2.5%,-2%,0) scale(1.06); } }
@keyframes atg-rise { from { opacity:0; transform:translateY(10px); }
  to { opacity:1; transform:none; } }
@keyframes atg-float { from { transform:translateY(0); } to { transform:translateY(-8px); } }
body { font-size:16px; color:var(--ink); }
textarea, .atg-mono { font-family:'JetBrains Mono',Consolas,monospace !important;
  font-size:13.5px !important; }
.atg-ico { font-family:'Material Symbols Rounded'; font-weight:400; font-style:normal;
  font-size:18px; line-height:1; display:inline-block; vertical-align:-4px;
  letter-spacing:normal; text-transform:none; white-space:nowrap; direction:ltr;
  -webkit-font-feature-settings:'liga'; font-feature-settings:'liga';
  -webkit-font-smoothing:antialiased; }
.atg-page-head { display:flex; align-items:center; gap:18px; margin:26px 0 26px; }
.atg-page-icon { flex:none; width:58px; height:58px; border-radius:18px; display:flex;
  align-items:center; justify-content:center; color:var(--on-accent);
  background:var(--accent-grad);
  box-shadow:0 14px 34px -10px rgba(var(--accent-rgb),.35); }
.atg-page-icon .atg-ico { font-size:30px; vertical-align:middle; }
.atg-card, .atg-banner, .atg-stepper, .atg-table-wrap, .atg-preview {
  background:var(--card);
  border:1px solid var(--line) !important;
  -webkit-backdrop-filter:blur(18px) saturate(140%); backdrop-filter:blur(18px) saturate(140%);
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 24px 48px -28px var(--shadow); }
.atg-card { border-radius:18px; padding:20px 22px; margin-bottom:14px;
  animation:atg-rise .45s ease both; }
.atg-card.valid { border-left:4px solid var(--ok) !important; }
.atg-card.invalid { border-left:4px solid var(--bad) !important; }
.atg-card.warn { border-left:4px solid var(--warn) !important; }
.atg-card.primary { border-left:4px solid var(--accent) !important; }
.atg-grid .atg-card { transition:transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.atg-grid .atg-card:hover { transform:translateY(-4px);
  border-color:rgba(var(--accent-rgb),.55) !important;
  box-shadow:0 1px 0 rgba(var(--tint),.04) inset, 0 28px 54px -26px rgba(var(--accent-rgb),.55); }
.atg-logo { display:flex; align-items:center; gap:11px; padding:0 6px 0 2px; }
.atg-logo .mark { flex:none; width:38px; height:38px; border-radius:12px; display:flex;
  align-items:center; justify-content:center; font-family:'Bricolage Grotesque',sans-serif;
  font-size:16px; font-weight:700; color:var(--on-accent); letter-spacing:-.04em;
  background:var(--accent-grad);
  box-shadow:0 10px 24px -8px rgba(var(--accent-rgb),.35); }
.atg-logo .name { font-family:'Bricolage Grotesque',sans-serif; font-size:19px; font-weight:700;
  color:var(--ink); line-height:1.1; white-space:nowrap; }
.atg-logo .tag { display:none; }
.atg-hero { background:none; padding:0; }
.atg-hero .eyebrow { display:inline-flex; align-items:center; gap:8px; font-size:12px;
  font-weight:600; letter-spacing:.09em; text-transform:uppercase; color:var(--accent-text);
  background:rgba(var(--accent-rgb),.14); border:1px solid rgba(var(--accent-rgb),.4);
  padding:6px 13px; border-radius:999px; margin-bottom:20px; }
.atg-hero .eyebrow::before { content:""; width:7px; height:7px; border-radius:50%;
  background:var(--accent-grad); box-shadow:0 0 12px var(--accent); }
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
.atg-empty { text-align:center; padding:64px 20px 16px; }
.atg-empty .icon { width:84px; height:84px; margin:0 auto 20px; border-radius:26px;
  display:flex; align-items:center; justify-content:center; color:var(--accent-text);
  background:linear-gradient(135deg, rgba(var(--accent-rgb),.30), rgba(var(--accent-rgb),.10));
  border:1px solid rgba(var(--accent-rgb),.45); box-shadow:0 24px 50px -20px rgba(var(--accent-rgb),.9); }
.atg-empty .icon .atg-ico { font-size:42px; vertical-align:middle; }
.atg-empty .title { font-family:'Bricolage Grotesque',sans-serif; font-size:24px; font-weight:600;
  color:var(--ink); }
.atg-empty .text { font-size:16px; color:var(--muted); margin-top:6px; }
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
.atg-req { padding:2px 0 10px; }
.atg-req .chips { margin-top:8px; display:flex; flex-wrap:wrap; gap:6px; }
.atg-req .atg-badge { white-space:normal; }
.atg-tile { display:none; }
.atg-card, .atg-banner, .atg-stepper, .atg-table-wrap, .atg-preview { -webkit-backdrop-filter:none; backdrop-filter:none; }
.atg-logo .mark { border-radius:10px; box-shadow:none; }
.atg-logo .name { font-weight:800; letter-spacing:-.03em; font-size:21px; }
.atg-hero .eyebrow, .atg-banner .word, .atg-metric .label, .atg-table th {
  font-family:'JetBrains Mono',Consolas,monospace; text-transform:uppercase; letter-spacing:.1em; }
.atg-hero .eyebrow { background:transparent; border-color:var(--line2); color:var(--ink2); font-size:11.5px;
  font-weight:500; }
.atg-metric .label { font-size:11.5px; }
.atg-table th { font-size:12px; }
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
.atg-try-head { display:flex; align-items:baseline; justify-content:space-between; gap:16px;
  flex-wrap:wrap; margin-bottom:4px; }
.atg-try-head .atg-card-title { font-family:'Bricolage Grotesque','Inter',sans-serif;
  font-size:20px; font-weight:700; margin:0; letter-spacing:-.02em; }
.atg-try-label { font-family:'JetBrains Mono',Consolas,monospace; font-size:11px;
  text-transform:uppercase; letter-spacing:.1em; color:var(--faint); white-space:nowrap; }
.atg-feature .atg-card-title { font-size:21px; font-weight:700; letter-spacing:-.02em; }
.atg-step.active .dot { color:var(--on-accent); }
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
@keyframes atg-spin { from { transform:rotate(-90deg) scale(.6); } to { transform:none; } }
.atg-card {
  transition:background-color .35s ease, border-color .35s ease; }
.atg-page-icon, .atg-logo .mark { box-shadow:0 12px 26px -12px rgba(var(--accent-rgb),.7); }
.atg-empty .title, .atg-logo .name, .atg-marquee span.solid, h1, h2, h3, h4 { color:var(--heading); }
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
.atg-feature .go { position:absolute; top:22px; right:22px; color:var(--faint);
  transition:transform .3s cubic-bezier(.2,.8,.2,1), color .3s ease; }
.atg-feature .go .atg-ico { font-size:22px; }
@media (max-width: 900px) {
  .atg-art { display:none; }
  .atg-marquee span { font-size:26px; }
}
@keyframes atg-drop { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:none; } }
@keyframes atg-pop { 0% { opacity:0; transform:scale(.7) rotate(-8deg); }
  70% { transform:scale(1.06) rotate(0); } 100% { opacity:1; transform:none; } }
@keyframes atg-shine { to { background-position:200% center; } }
@keyframes atg-pulse { 0% { box-shadow:0 0 0 0 rgba(var(--accent-rgb),.45); }
  100% { box-shadow:0 0 0 12px rgba(var(--accent-rgb),0); } }
@keyframes atg-slide { from { opacity:0; transform:translateX(14px); } to { opacity:1; transform:none; } }
@keyframes atg-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
.atg-page-head { animation:atg-rise .45s ease both; }
.atg-page-icon, .atg-empty .icon, .atg-banner .emoji { animation:atg-pop .55s cubic-bezier(.2,.8,.2,1) both; }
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
.atg-badge, .atg-chip { transition:transform .15s ease; }
.atg-badge:hover, .atg-chip:hover { transform:translateY(-1px); }
@media (max-width: 1150px) {
  .atg-art { height:330px; }
  .atg-art .r3 { display:none; }
  .atg-art .t2 { right:0; }
  .atg-marquee span { font-size:32px; }
  .atg-grid.cols-4 { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .atg-preview .val { min-width:0; }
  .atg-preview .row { gap:8px; padding:11px 12px; }
  .atg-step { font-size:13px; }
}
@media (max-width: 900px) {
  .atg-grid.cols-2, .atg-grid.cols-3, .atg-grid.cols-4 { grid-template-columns:1fr; }
  .atg-grid.atg-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .atg-step::after { display:none; }
  .atg-summary .k { min-width:120px; }
}
```
