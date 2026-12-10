# `web/static/css/home.css` (164 lines)

Home page only: "How it works" steps, the feature grid with small moving samples, and the closing call-to-action panel.

## Code

```css
/* Home page only: "How it works" steps, the feature grid with small moving
   samples, and the closing call-to-action panel. */

.section-head { text-align:center; margin:120px auto 48px; max-width:820px; }
.section-head .kicker { display:inline-block; font-size:13px; font-weight:600; letter-spacing:.12em;
  text-transform:uppercase; color:var(--accent-text); margin-bottom:14px; }
.section-head h2 { font-size:42px; line-height:1.12; letter-spacing:-.03em; margin:0; color:var(--heading); }
.section-head p { font-size:17.5px; color:var(--muted); margin:16px 0 0; }

/* ---- How it works: three numbered steps joined by a glowing line ---- */
.steps { position:relative; display:grid; grid-template-columns:repeat(3,1fr); gap:28px; }
.steps::before { content:""; position:absolute; left:16%; right:16%; top:38px; height:2px;
  background:linear-gradient(90deg, rgba(var(--accent-rgb),0), rgba(var(--accent-rgb),.8),
    rgba(110,150,255,.8), rgba(var(--accent-rgb),0)); }
.step { position:relative; text-align:center; padding:0 18px; }
.step .num { position:relative; width:76px; height:76px; margin:0 auto 26px; border-radius:24px;
  display:grid; place-items:center; font-family:'Plus Jakarta Sans',sans-serif; font-size:26px;
  font-weight:800; color:var(--on-accent); background:var(--accent-grad);
  box-shadow:0 0 0 8px var(--bg), 0 20px 44px -12px rgba(var(--accent-rgb),.9);
  transition:transform .4s cubic-bezier(.2,.8,.2,1); }
.step:hover .num { transform:translateY(-6px) rotate(-6deg); }
.step h3 { font-size:21px; margin:0 0 10px; color:var(--heading); letter-spacing:-.02em; }
.step p { font-size:15.5px; line-height:1.65; color:var(--muted); margin:0; }
.step code { font-family:'JetBrains Mono',Consolas,monospace; font-size:13.5px; padding:2px 8px;
  border-radius:7px; background:rgba(var(--accent-rgb),.14); color:var(--accent-text);
  white-space:nowrap; }

/* ---- Feature grid ("bento"): two wide and two narrow cards ---- */
.bento { display:grid; grid-template-columns:repeat(3,1fr); gap:24px; }
.bento-card { display:flex; flex-direction:column; min-height:330px; padding:32px; margin:0;
  text-decoration:none; color:inherit; }
.bento-card.wide { grid-column:span 2; }
.bento-card h3 { font-size:22px; margin:0 0 8px; color:var(--heading); letter-spacing:-.02em; }
.bento-card p { font-size:15.5px; line-height:1.6; color:var(--muted); margin:0; max-width:420px; }
.bento-card .open { margin-top:14px; font-size:14.5px; font-weight:600; color:var(--accent-text);
  display:inline-flex; align-items:center; gap:6px; }
.bento-card .open .atg-ico { transition:transform .3s ease; }
.bento-card:hover .open .atg-ico { transform:translateX(6px); }
.bento-card:hover { border-color:rgba(var(--accent-rgb),.5) !important; }
.sample { margin-top:auto; padding-top:30px; }

/* sample 1: number line with edge values that pop in one by one */
.mini-line { position:relative; height:54px; border-radius:14px; overflow:hidden; display:flex;
  border:1px solid var(--line); }
.mini-line span { display:block; height:100%; }
.mini-line .bad { flex:1; background:rgba(248,113,113,.16); }
.mini-line .good { flex:4; background:rgba(74,222,128,.14); }
.mini-dots { position:relative; height:44px; }
.mini-dots i { position:absolute; top:-33px; width:14px; height:14px; margin-left:-7px;
  border-radius:50%; background:var(--ok); box-shadow:0 0 14px var(--ok);
  animation:dot-pop 3.6s cubic-bezier(.2,.8,.2,1) infinite; }
.mini-dots i.out { background:var(--bad); box-shadow:0 0 14px var(--bad); }
.mini-dots b { position:absolute; top:2px; transform:translateX(-50%); font-size:12.5px;
  font-weight:500; font-family:'JetBrains Mono',Consolas,monospace; color:var(--muted); }
@keyframes dot-pop { 0%, 8% { transform:scale(0); } 18%, 86% { transform:scale(1); }
  100% { transform:scale(0); } }

/* sample 2: coverage ring that fills up */
@property --fill { syntax:"<number>"; initial-value:0; inherits:false; }
.mini-ring { width:150px; height:150px; margin:0 auto; border-radius:50%; display:grid;
  place-items:center; background:conic-gradient(var(--ok) calc(var(--fill) * 1%),
    rgba(var(--tint),.10) 0); animation:ring-fill 4.5s ease-in-out infinite alternate; }
.mini-ring div { width:112px; height:112px; border-radius:50%; background:var(--card);
  display:grid; place-items:center; font-family:'Plus Jakarta Sans',sans-serif; font-size:15px;
  font-weight:700; color:var(--heading); }
@keyframes ring-fill { from { --fill:22; } to { --fill:88; } }

/* sample 3: website check rows */
.mini-rows { display:grid; gap:10px; }
.mini-rows div { display:flex; align-items:center; gap:10px; padding:11px 14px; border-radius:12px;
  background:rgba(var(--tint),.05); border:1px solid var(--line); font-size:14px; color:var(--ink2);
  animation:row-in .6s cubic-bezier(.2,.8,.2,1) both; }
.mini-rows div:nth-child(2) { animation-delay:.15s; }
.mini-rows div:nth-child(3) { animation-delay:.3s; }
.mini-rows .atg-ico { font-size:19px; }
.mini-rows .ok { color:var(--ok); } .mini-rows .warn { color:var(--warn); } .mini-rows .bad { color:var(--bad); }

/* sample 4: workbook with sheet tabs and shimmering rows */
.mini-sheet { border-radius:14px; border:1px solid var(--line); overflow:hidden; }
.mini-sheet .tabs-row { display:flex; gap:6px; padding:10px 12px; background:rgba(var(--tint),.05);
  border-bottom:1px solid var(--line); }
.mini-sheet .tabs-row span { padding:5px 12px; border-radius:8px; font-size:12.5px; font-weight:600;
  color:var(--muted); }
.mini-sheet .tabs-row span.on { background:rgba(74,222,128,.16); color:var(--ok-text); }
.mini-sheet .cells { display:grid; grid-template-columns:1fr 1fr 2fr 1fr; gap:8px; padding:14px 12px; }
.mini-sheet .cells i { height:12px; border-radius:6px; background:linear-gradient(90deg,
    rgba(var(--tint),.08), rgba(var(--tint),.20), rgba(var(--tint),.08)); background-size:200% 100%;
  animation:shimmer 2.4s linear infinite; }
@keyframes shimmer { to { background-position:-200% 0; } }

/* ---- Closing panel ---- */
.cta { position:relative; margin-top:120px; padding:72px 32px; border-radius:28px; text-align:center;
  overflow:hidden; border:1px solid var(--line2);
  background:radial-gradient(80% 140% at 50% 0%, rgba(var(--accent-rgb),.38), rgba(0,0,0,0) 62%),
    var(--glass); box-shadow:var(--glass-shadow); }
.cta::before { content:""; position:absolute; left:50%; top:-60%; width:560px; height:560px;
  margin-left:-280px; border-radius:50%; pointer-events:none;
  background:radial-gradient(circle, rgba(167,139,250,.35), rgba(0,0,0,0) 65%);
  animation:atg-breathe 6s ease-in-out infinite alternate; }
.cta > * { position:relative; }
.cta h2 { font-size:44px; letter-spacing:-.03em; margin:0; color:var(--heading); }
.cta p { font-size:18px; color:var(--muted); margin:14px auto 34px; max-width:520px; }
.cta .hero-buttons { justify-content:center; }

@media (max-width: 900px) {
  .section-head { margin:72px auto 32px; }
  .section-head h2, .cta h2 { font-size:30px; }
  .steps { grid-template-columns:1fr; gap:40px; }
  .steps::before { display:none; }
  .bento { grid-template-columns:1fr; }
  .bento-card.wide { grid-column:auto; }
  .bento-card { min-height:0; padding:24px; }
  .cta { margin-top:72px; padding:48px 20px; }
}

/* ============================ Navy and deep orange look on Home ============================ */
/* ---- Home: three facts on a navy strip ---- */
.facts { background:var(--head-bg); border-color:rgba(var(--accent-rgb),.45); overflow:hidden;
  --muted:#C5CFE6; --line:rgba(255,255,255,.14); }
.facts b { background:none; -webkit-background-clip:border-box; background-clip:border-box;
  color:#FF9A52; }

/* ---- Home: the three steps are cards, with the number on the top edge ---- */
.steps::before { display:none; }
.step { text-align:left; padding:44px 28px 30px; margin-top:26px; border-radius:20px;
  background:var(--glass); border:1px solid var(--line); box-shadow:var(--glass-shadow);
  border-top:4px solid var(--accent); }
.step .num { position:absolute; left:26px; top:-30px; width:56px; height:56px; margin:0;
  border-radius:16px; font-size:22px; box-shadow:0 14px 30px -12px rgba(var(--accent-rgb),.9); }

/* ---- Home: the four tools. Icon and number on top, a sample in a sunk panel,
   and an orange button at the bottom ---- */
.bento { grid-template-columns:repeat(2,1fr); }
.bento-card, .bento-card.wide { grid-column:auto; min-height:0; padding:0; overflow:hidden;
  border-top:5px solid var(--accent) !important; }
.tool-top { display:flex; align-items:center; gap:14px; padding:22px 28px;
  background:var(--th-bg); color:#FFFFFF; }
.tool-icon { flex:none; width:50px; height:50px; border-radius:14px; display:grid; place-items:center;
  color:#FFFFFF; background:var(--accent-grad); box-shadow:0 12px 26px -12px rgba(var(--accent-rgb),.95); }
.tool-icon .atg-ico { font-size:27px; vertical-align:middle; }
.tool-top h3, .bento-card .tool-top h3 { margin:0; font-size:21px; color:#FFFFFF; }
.tool-no { margin-left:auto; font-family:'JetBrains Mono',Consolas,monospace; font-size:13px;
  font-weight:600; letter-spacing:.08em; color:#FF9A52; }
.bento-card > p { padding:22px 28px 0; max-width:none; }
.bento-card .sample { margin:22px 28px 0; padding:22px; border-radius:16px; flex:1; display:grid;
  align-content:center; background:var(--card2); border:1px solid var(--line); min-height:150px; }
.bento-card .mini-ring div { background:var(--card2); }
.bento-card .open { order:5; align-self:flex-start; margin:22px 28px 28px; padding:11px 20px;
  border-radius:12px; color:var(--on-accent); background:var(--accent-grad);
  box-shadow:0 12px 26px -14px rgba(var(--accent-rgb),.95); }

/* ---- Home: closing panel is navy in both modes ---- */
.cta { background:var(--head-bg); border-color:rgba(var(--accent-rgb),.5);
  --heading:#FFFFFF; --muted:#C5CFE6; }
.cta::before { background:radial-gradient(circle, rgba(var(--accent-rgb),.5), rgba(0,0,0,0) 65%); }
.cta .btn:not(.primary) { background:transparent; color:#FFFFFF; border-color:rgba(255,255,255,.45); }
.cta .btn:not(.primary):hover { border-color:#FFFFFF; }

@media (max-width: 900px) {
  .bento { grid-template-columns:1fr; }
  .steps { gap:48px; }
  .bento-card, .bento-card.wide { padding:0; }
}
```
