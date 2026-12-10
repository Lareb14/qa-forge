# `web/static/css/effects.css` (244 lines)

QA Forge premium effects: glowing background, glass cards, glowing buttons, the Home page hero, and the animations (page open, table rows, the round Home graphic), and the scroll-in animation.

## Code

```css
/* QA Forge premium effects: glowing background, glass cards, glowing buttons,
   the Home page hero, and the animations (page open, table rows, the round Home graphic), and the scroll-in animation.
   Loaded after theme.css and app.css, so these rules win. */

:root {
  --glass:linear-gradient(180deg, rgba(190,210,255,.07), rgba(190,210,255,.025));
  --glass-shadow:0 1px 0 rgba(255,255,255,.07) inset, 0 40px 80px -48px rgba(0,0,0,.9);
  --glow-1:rgba(99,102,241,.34);
  --glow-2:rgba(59,130,246,.26);
  --glow-3:rgba(168,85,247,.20);
  --dots:rgba(190,210,255,.11);
}
html[data-theme="light"] {
  --glass:linear-gradient(180deg, #FFFFFF, #FFFFFF);
  --glass-shadow:0 1px 2px rgba(20,30,70,.05), 0 30px 60px -40px rgba(40,50,120,.28);
  --glow-1:rgba(99,102,241,.20);
  --glow-2:rgba(59,130,246,.16);
  --glow-3:rgba(168,85,247,.14);
  --dots:rgba(40,55,110,.10);
}

/* ---- Background: three soft lights that drift slowly, and a fading dot pattern ---- */
body::before { inset:-10%; background:
    radial-gradient(34% 30% at 78% 4%, var(--glow-1), rgba(0,0,0,0) 70%),
    radial-gradient(30% 28% at 12% 10%, var(--glow-2), rgba(0,0,0,0) 70%),
    radial-gradient(26% 24% at 50% 46%, var(--glow-3), rgba(0,0,0,0) 72%);
  filter:blur(20px); animation:glow-drift 26s ease-in-out infinite alternate; }
body::after { content:""; position:fixed; inset:0; z-index:0; pointer-events:none;
  background-image:radial-gradient(var(--dots) 1px, rgba(0,0,0,0) 1px); background-size:26px 26px;
  -webkit-mask-image:linear-gradient(180deg, #000, rgba(0,0,0,0) 62%);
  mask-image:linear-gradient(180deg, #000, rgba(0,0,0,0) 62%); }
@keyframes glow-drift { from { transform:translate3d(0,0,0) scale(1); }
  to { transform:translate3d(-3%,3%,0) scale(1.08); } }

/* ---- Glass surfaces ---- */
.box, .atg-card, .atg-stepper, .atg-table-wrap, details.fold, .tabs, .download-bar, .atg-banner {
  background:var(--glass); box-shadow:var(--glass-shadow);
  -webkit-backdrop-filter:blur(16px) saturate(140%); backdrop-filter:blur(16px) saturate(140%); }
.box, .atg-card { position:relative; border-radius:20px; }
/* light that follows the mouse (common.js sets --mx and --my) */
.box::before, .atg-card::before { content:""; position:absolute; inset:0; border-radius:inherit;
  pointer-events:none; opacity:0; transition:opacity .35s ease;
  background:radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%),
    rgba(var(--accent-rgb),.13), rgba(0,0,0,0) 62%); }
.box:hover::before, .atg-card:hover::before { opacity:1; }
.box > *, .atg-card > * { position:relative; }
.atg-grid .atg-card:hover { transform:translateY(-6px);
  box-shadow:var(--glass-shadow), 0 30px 70px -36px rgba(var(--accent-rgb),.75); }

/* ---- Top bar ---- */
.topbar { -webkit-backdrop-filter:blur(22px) saturate(160%); backdrop-filter:blur(22px) saturate(160%); }
.atg-logo .mark { box-shadow:0 0 0 1px rgba(255,255,255,.14) inset, 0 10px 30px -8px rgba(var(--accent-rgb),.9); }
.nav a { position:relative; }
.nav a.on { background:transparent; color:var(--ink); }
.nav a.on::after { box-shadow:0 0 14px rgba(var(--accent-rgb),.9); }

/* ---- Buttons: pills with a glow and a light sweep ---- */
.btn { border-radius:999px; position:relative; overflow:hidden; }
.btn.small { border-radius:999px; }
.btn.primary { box-shadow:0 0 0 1px rgba(255,255,255,.16) inset, 0 16px 36px -12px rgba(var(--accent-rgb),.85); }
.btn.primary::after { content:""; position:absolute; top:0; left:-70%; width:45%; height:100%;
  transform:skewX(-20deg); pointer-events:none; transition:left .7s ease;
  background:linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,.35), rgba(255,255,255,0)); }
.btn.primary:hover::after { left:130%; }
.btn.primary:hover { transform:translateY(-2px);
  box-shadow:0 0 0 1px rgba(255,255,255,.2) inset, 0 22px 48px -12px rgba(var(--accent-rgb),1); }

/* ---- Headings ---- */
.atg-page-title, .atg-section-title { background:linear-gradient(180deg, var(--heading) 30%,
    color-mix(in srgb, var(--heading) 62%, var(--accent)) 100%);
  -webkit-background-clip:text; background-clip:text; color:transparent; }
.atg-section-title { display:block; font-size:30px; margin:88px 0 28px; }
.atg-page-icon { box-shadow:0 0 0 1px rgba(255,255,255,.16) inset, 0 18px 40px -12px rgba(var(--accent-rgb),.9); }

/* ---- Home: hero ---- */
.hero { display:grid; grid-template-columns:1.25fr 1fr; gap:48px; align-items:center;
  padding:88px 0 72px; }
.atg-hero .eyebrow { display:inline-flex; align-items:center; gap:10px; padding:8px 16px;
  border-radius:999px; border:1px solid var(--line2); background:var(--glass); color:var(--ink2);
  font-size:13.5px; font-weight:500; text-transform:none; letter-spacing:0; margin-bottom:30px;
  animation:atg-rise .6s ease both; }
.atg-hero .eyebrow i { width:8px; height:8px; border-radius:50%; background:var(--accent-grad);
  box-shadow:0 0 12px rgba(var(--accent-rgb),1); }
.atg-hero h1 { font-size:62px; line-height:1.06; letter-spacing:-.035em;
  animation:atg-rise .7s .08s ease both; }
.atg-hero h1 span.hl { background:linear-gradient(100deg, #60A5FA, #A78BFA, #F0ABFC, #60A5FA);
  background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; }
html[data-theme="light"] .atg-hero h1 span.hl {
  background-image:linear-gradient(100deg, #2563EB, #7C3AED, #C026D3, #2563EB); }
.atg-hero p { max-width:540px; margin:26px 0 38px; font-size:19px;
  animation:atg-rise .7s .16s ease both; }
.hero-buttons { display:flex; flex-wrap:wrap; gap:16px;
  animation:atg-rise .7s .24s ease both; }

/* ---- Home: three facts ---- */
.facts { display:grid; grid-template-columns:repeat(3,1fr); max-width:1040px; margin:16px auto 0;
  border:1px solid var(--line); border-radius:20px; background:var(--glass); }
.facts div { padding:34px 24px; text-align:center; border-left:1px solid var(--line); }
.facts div:first-child { border-left:0; }
.facts b { display:block; font-family:'Plus Jakarta Sans',sans-serif; font-size:34px; font-weight:800;
  letter-spacing:-.03em; background:var(--accent-grad); -webkit-background-clip:text;
  background-clip:text; color:transparent; }
.facts span { display:block; margin-top:6px; font-size:15px; color:var(--muted); }

/* ---- Scroll-in animation (common.js adds "shown") ---- */
.reveal { opacity:0; transform:translateY(28px);
  transition:opacity .8s ease, transform .8s cubic-bezier(.2,.8,.2,1); }
.reveal.shown { opacity:1; transform:none; }

/* ---- Page opens: the parts come in one after another ---- */
main > :nth-child(2) { animation-delay:.07s; }
main > :nth-child(3) { animation-delay:.14s; }
main > :nth-child(4) { animation-delay:.21s; }
main > :nth-child(5) { animation-delay:.28s; }
main > :nth-child(n+6) { animation-delay:.35s; }
section:not([hidden]):not(.hero) { animation:atg-rise .35s ease both; }

/* ---- Table rows slide in one after another ---- */
.atg-table tbody tr { animation:row-in .45s cubic-bezier(.2,.8,.2,1) both; }
.atg-table tbody tr:nth-child(2) { animation-delay:.04s; }
.atg-table tbody tr:nth-child(3) { animation-delay:.08s; }
.atg-table tbody tr:nth-child(4) { animation-delay:.12s; }
.atg-table tbody tr:nth-child(5) { animation-delay:.16s; }
.atg-table tbody tr:nth-child(6) { animation-delay:.20s; }
.atg-table tbody tr:nth-child(7) { animation-delay:.24s; }
.atg-table tbody tr:nth-child(n+8) { animation-delay:.28s; }
@keyframes row-in { from { opacity:0; transform:translateX(-14px); } to { opacity:1; transform:none; } }

/* ---- Scroll line at the top of the window ---- */
.scroll-line { position:fixed; left:0; top:0; z-index:60; width:100%; height:3px;
  transform:scaleX(0); transform-origin:left; background:var(--accent-grad);
  box-shadow:0 0 12px rgba(var(--accent-rgb),.9); }

/* ---- Top bar links: a line grows under the link on hover ---- */
.nav a::after { content:""; position:absolute; left:16px; right:16px; bottom:-17px; height:2px;
  border-radius:2px; background:var(--accent-grad); transform:scaleX(0);
  transition:transform .3s cubic-bezier(.2,.8,.2,1); }
.nav a:hover::after, .nav a.on::after { transform:scaleX(1); }
.atg-logo .mark { transition:transform .5s cubic-bezier(.2,.8,.2,1); }
.atg-logo:hover .mark { transform:rotate(-8deg) scale(1.08); }

/* ---- Buttons press in when clicked ---- */
.btn:active { transform:scale(.96); transition-duration:.08s; }

/* ---- Home: headline comes into focus, a light runs round the small label ---- */
.atg-hero h1 { animation:focus-in .9s .08s cubic-bezier(.2,.8,.2,1) both, atg-shine 6s linear infinite; }
.atg-hero h1 span.hl { animation:atg-shine 6s linear infinite; }
@keyframes focus-in { from { opacity:0; filter:blur(14px); transform:translateY(18px) scale(.97); }
  to { opacity:1; filter:none; transform:none; } }
@property --turn { syntax:"<angle>"; initial-value:0deg; inherits:false; }
.atg-hero .eyebrow { position:relative; border-color:rgba(0,0,0,0); }
.atg-hero .eyebrow::before { content:""; display:block; position:absolute; inset:0; width:auto;
  height:auto; border-radius:inherit; padding:1px; box-shadow:none;
  background:conic-gradient(from var(--turn), rgba(var(--accent-rgb),.15), #A78BFA, #60A5FA,
    rgba(var(--accent-rgb),.15) 40%);
  -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite:xor; mask-composite:exclude; animation:turn 4s linear infinite; }
@keyframes turn { to { --turn:360deg; } }

/* ---- Home: round graphic. Three rings turn around a glowing tick; it moves a little
   against the mouse (effects.js sets --px and --py) ---- */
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
  background:var(--accent-grad);
  box-shadow:inset 0 2px 0 rgba(255,255,255,.3),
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
  color:var(--heading); white-space:nowrap; animation:atg-float 5s ease-in-out infinite alternate;
  -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px); }
.atg-art .tag .atg-ico { color:var(--ok); font-size:19px; vertical-align:middle; }
.atg-art .t1 { top:7%; left:0; }
.atg-art .t2 { top:64%; right:-6%; animation-delay:-1.6s; }
.atg-art .t3 { bottom:3%; left:4%; animation-delay:-3.2s; }
@keyframes atg-orbit { to { transform:rotate(360deg); } }
@keyframes atg-breathe { from { transform:scale(.9); opacity:.65; } to { transform:scale(1.08); opacity:1; } }
.atg-art { translate:calc(var(--px, 0) * -26px) calc(var(--py, 0) * -26px);
  transition:translate .6s cubic-bezier(.2,.8,.2,1); animation:floater-in 1s .2s cubic-bezier(.2,.8,.2,1) both; }
@keyframes floater-in { from { opacity:0; scale:.8; } to { opacity:1; scale:1; } }

/* ---- Home: feature cards lean towards the mouse (effects.js sets --rx and --ry) ---- */
.feature-link { perspective:900px; }
.atg-grid .atg-feature, .atg-grid .atg-feature:hover {
  transform:rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition:transform .25s ease,
    box-shadow .3s ease, border-color .3s ease, background .3s ease; }
.atg-feature .tile { animation:atg-float 4s ease-in-out infinite alternate; }
.feature-link:nth-child(2) .tile { animation-delay:-1s; }
.feature-link:nth-child(3) .tile { animation-delay:-2s; }
.feature-link:nth-child(4) .tile { animation-delay:-3s; }

/* ---- Page icon: a soft ring pulses once the page is open ---- */
.atg-page-icon { position:relative; }
.atg-page-icon::after { content:""; position:absolute; inset:0; border-radius:inherit;
  border:2px solid rgba(var(--accent-rgb),.6); animation:ring 2.6s ease-out infinite; }
@keyframes ring { from { transform:scale(1); opacity:.7; } to { transform:scale(1.55); opacity:0; } }

/* ---- Small screens ---- */
@media (max-width: 1150px) {
  .atg-art { height:330px; }
  .atg-art .r3 { display:none; }
  .atg-art .t2 { right:0; }
  .atg-hero h1 { font-size:50px; }
}
@media (max-width: 900px) {
  .hero { grid-template-columns:1fr; padding:56px 0 40px; }
  .atg-art { display:none; }
  .atg-hero h1 { font-size:42px; }
  .atg-hero p { font-size:17px; }
  .facts { grid-template-columns:1fr; }
  .facts div { border-left:0; border-top:1px solid var(--line); }
  .facts div:first-child { border-top:0; }
  .atg-section-title { font-size:24px; margin:56px 0 20px; }
  .nav a::after { bottom:-4px; }
}
@media (prefers-reduced-motion: reduce) {
  .reveal { opacity:1; transform:none; }
}
```
