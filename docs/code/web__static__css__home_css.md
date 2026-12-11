# `web/static/css/home.css` (172 lines)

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

/* Clean White look on Home: four plain tool cards in a row, a plain closing panel */
.bento { grid-template-columns:repeat(4,1fr); gap:16px; }
.bento-card { min-height:0; padding:22px; border-radius:14px; }
.tool-icon { width:44px; height:44px; border-radius:12px; display:grid; place-items:center;
  margin-bottom:16px; color:var(--accent-text); background:rgba(var(--accent-rgb),.10); }
.tool-icon .atg-ico { font-size:24px; vertical-align:middle; }
.bento-card h3 { font-size:18px; }
.bento-card p { font-size:14.5px; }
.bento-card .open { margin-top:auto; padding-top:16px; }
.section-head { margin:88px auto 36px; }
.section-head h2 { font-size:34px; }
.step .num { width:60px; height:60px; border-radius:16px; font-size:22px;
  box-shadow:0 0 0 8px var(--bg); }
.steps::before { top:30px; background:var(--line2); }
.cta { margin-top:88px; padding:56px 32px; border-radius:18px; background:var(--card);
  border-color:var(--line); box-shadow:var(--glass-shadow); }
.cta::before { display:none; }
.cta h2 { font-size:34px; }
@media (max-width: 1300px) { .bento { grid-template-columns:repeat(2,1fr); } }
@media (max-width: 900px) { .bento { grid-template-columns:1fr; } }

/* ---- The three facts: a small 3D tile that floats over two fainter tiles, then a clean
   number and one line. No card and no reaction to the mouse, so they do not look like buttons. ---- */
.facts { border:0; background:none; box-shadow:none; border-radius:0; margin-top:24px;
  cursor:default; max-width:1080px; }
.facts div, .facts div:first-child { display:flex; align-items:center; justify-content:center;
  gap:26px; padding:14px 18px; text-align:left; border:0; border-left:1px solid var(--line); }
.facts div:first-child { border-left:0; }
.facts .plate { flex:none; position:relative; width:52px; height:52px; margin:8px 6px 8px 10px;
  border-radius:14px; display:grid; place-items:center; color:#FFFFFF; background:var(--accent-grad);
  transform-style:preserve-3d; transform:rotateX(56deg) rotateZ(-45deg);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);
  animation:plate-float 4.5s ease-in-out infinite alternate; }
.facts .plate::before, .facts .plate::after { content:""; position:absolute; inset:0;
  border-radius:inherit; }
.facts .plate::before { transform:translateZ(-15px); background:rgba(var(--accent-rgb),.34); }
.facts .plate::after { transform:translateZ(-30px); background:rgba(var(--accent-rgb),.16); }
.facts .plate .atg-ico { display:inline-block; margin:0; font-size:26px; color:#FFFFFF;
  vertical-align:middle; }
.facts div:nth-child(2) .plate { animation-delay:-1.5s; }
.facts div:nth-child(3) .plate { animation-delay:-3s; }
@keyframes plate-float { from { transform:rotateX(56deg) rotateZ(-45deg) translateZ(0); }
  to { transform:rotateX(56deg) rotateZ(-45deg) translateZ(9px); } }
.facts p { margin:0; min-width:0; }
.facts b { display:block; font-size:28px; line-height:1.15; letter-spacing:-.03em; white-space:nowrap;
  background:none; -webkit-background-clip:border-box; background-clip:border-box;
  color:var(--heading); }
.facts p span { display:block; margin-top:4px; font-size:14.5px; color:var(--muted); }
@media (max-width: 1150px) {
  .facts div, .facts div:first-child { flex-direction:column; gap:14px; text-align:center; }
}
@media (max-width: 900px) {
  .facts div, .facts div:first-child { flex-direction:row; justify-content:flex-start; gap:22px;
    text-align:left; border-left:0; border-top:1px solid var(--line); padding:16px 8px; }
  .facts div:first-child { border-top:0; }
}
```
