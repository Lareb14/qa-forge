# `web/static/css/effects.css` (370 lines)

QA Forge premium effects: glowing background, glass cards, glowing buttons, the Home page hero, and the animations (page open, table rows, the 3D scene on Home, 3D cards on every page), and the scroll-in animation.

## Code

```css
/* QA Forge premium effects: glowing background, glass cards, glowing buttons,
   the Home page hero, and the animations (page open, table rows, the 3D scene on Home, 3D cards on every page), and the scroll-in animation.
   Loaded after theme.css and app.css, so these rules win. */

:root {
  --glass:linear-gradient(180deg, #13244A, #0F1C3A);
  --glass-shadow:0 1px 0 rgba(255,255,255,.05) inset, 0 40px 80px -48px rgba(2,6,18,.9);
  --glow-1:rgba(234,88,12,.20);
  --glow-2:rgba(70,110,230,.24);
  --glow-3:rgba(234,88,12,.06);
  --dots:rgba(150,180,255,.10);
}
html[data-theme="light"] {
  --glass:linear-gradient(180deg, #FFFFFF, #FFFFFF);
  --glass-shadow:0 1px 2px rgba(15,31,69,.05), 0 30px 60px -40px rgba(15,31,69,.3);
  --glow-1:rgba(255,170,90,.30);
  --glow-2:rgba(255,200,140,.28);
  --glow-3:rgba(0,0,0,0);
  --dots:rgba(15,31,69,.07);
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
.atg-card:hover { box-shadow:var(--glass-shadow), 0 34px 70px -38px rgba(var(--accent-rgb),.8); }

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
.btn.primary:hover { transform:none;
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
.atg-hero h1 span.hl { background:linear-gradient(100deg, #EA580C, #FF9A52, #F26A1B, #EA580C);
  background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; }
html[data-theme="light"] .atg-hero h1 span.hl {
  background-image:linear-gradient(100deg, #C2410C, #F26A1B, #EA580C, #C2410C); }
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
  background:conic-gradient(from var(--turn), rgba(var(--accent-rgb),.15), #FFD0A1, #7FA6FF,
    rgba(var(--accent-rgb),.15) 40%);
  -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite:xor; mask-composite:exclude; animation:turn 4s linear infinite; }
@keyframes turn { to { --turn:360deg; } }

/* ---- Home: 3D scene. A cube turns in the middle, three rings orbit it at different
   angles, and the whole scene leans towards the mouse (effects.js sets --px and --py) ---- */
.scene3d { position:relative; height:440px; max-width:460px; margin:0 auto; perspective:1100px;
  animation:floater-in 1s .2s cubic-bezier(.2,.8,.2,1) both; }
.scene3d .glow { position:absolute; inset:8%; border-radius:50%; filter:blur(16px);
  background:radial-gradient(circle, rgba(var(--accent-rgb),.45), rgba(var(--accent-rgb),0) 68%);
  animation:atg-breathe 5s ease-in-out infinite alternate; }
.space { position:absolute; inset:0; transform-style:preserve-3d;
  transform:rotateX(calc(-10deg - var(--py, 0) * 26deg)) rotateY(calc(var(--px, 0) * 38deg));
  transition:transform .5s cubic-bezier(.2,.8,.2,1); }
/* orbits: each ring lies at its own angle and spins around its own centre */
.orbit { position:absolute; left:50%; top:50%; transform-style:preserve-3d; }
.orbit span { display:block; width:100%; height:100%; border-radius:50%;
  border:2px solid rgba(var(--accent-rgb),.6); box-shadow:0 0 22px rgba(var(--accent-rgb),.35);
  animation:atg-orbit 9s linear infinite; }
.orbit span::before { content:""; position:absolute; top:-7px; left:50%; width:14px; height:14px;
  margin-left:-7px; border-radius:50%; background:var(--accent-grad);
  box-shadow:0 0 18px rgba(var(--accent-rgb),1); }
.o1 { width:270px; height:270px; margin:-135px 0 0 -135px; transform:rotateX(68deg); }
.o2 { width:340px; height:340px; margin:-170px 0 0 -170px; transform:rotateZ(58deg) rotateX(68deg); }
.o2 span { animation-duration:13s; animation-direction:reverse; border-color:var(--orbit2); }
.o3 { width:410px; height:410px; margin:-205px 0 0 -205px; transform:rotateZ(-58deg) rotateX(68deg); }
.o3 span { animation-duration:18s; border-style:dashed; }
/* cube: six glass faces, each pushed out from the centre */
.cube { position:absolute; left:50%; top:50%; width:136px; height:136px; margin:-68px 0 0 -68px;
  transform-style:preserve-3d; animation:cube-turn 16s linear infinite; }
.cube b { position:absolute; inset:0; display:grid; place-items:center; border-radius:18px;
  font-family:'Plus Jakarta Sans',sans-serif; font-size:30px; font-weight:700; color:#FFFFFF;
  letter-spacing:-.02em; background:linear-gradient(135deg, #C2410C, #EA580C 55%, #F97316);
  -webkit-backface-visibility:hidden; backface-visibility:hidden;
  border:1px solid rgba(255,255,255,.45);
  box-shadow:inset 0 0 30px rgba(255,255,255,.22), 0 0 40px rgba(var(--accent-rgb),.55); }
.cube b .atg-ico { font-size:58px; font-weight:700; vertical-align:middle; }
.cube .front { transform:translateZ(68px); }
.cube .back { transform:rotateY(180deg) translateZ(68px); }
.cube .right { transform:rotateY(90deg) translateZ(68px); }
.cube .left { transform:rotateY(-90deg) translateZ(68px); }
.cube .top { transform:rotateX(90deg) translateZ(68px); }
.cube .bottom { transform:rotateX(-90deg) translateZ(68px); }
@keyframes cube-turn { from { transform:rotateX(-18deg) rotateY(0deg); }
  to { transform:rotateX(-18deg) rotateY(360deg); } }
/* labels float in front of and behind the cube */
.scene3d .tag { position:absolute; display:flex; align-items:center; gap:8px; padding:10px 15px;
  border-radius:14px; background:var(--card); border:1px solid var(--line2);
  box-shadow:0 18px 36px -20px var(--shadow); font-size:13.5px; font-weight:600;
  color:var(--heading); white-space:nowrap; animation:tag-bob 5s ease-in-out infinite alternate; }
.scene3d .tag .atg-ico { color:var(--ok); font-size:19px; vertical-align:middle; }
.scene3d .t1 { top:6%; left:-2%; --z:130px; }
.scene3d .t2 { top:60%; right:-8%; --z:170px; animation-delay:-1.6s; }
.scene3d .t3 { bottom:2%; left:2%; --z:-60px; animation-delay:-3.2s; }
@keyframes tag-bob { from { transform:translateZ(var(--z)) translateY(0); }
  to { transform:translateZ(var(--z)) translateY(-10px); } }
@keyframes atg-orbit { to { transform:rotate(360deg); } }
@keyframes atg-breathe { from { transform:scale(.9); opacity:.65; } to { transform:scale(1.08); opacity:1; } }
@keyframes floater-in { from { opacity:0; scale:.8; } to { opacity:1; scale:1; } }

/* ---- Every card is a 3D object ----
   It flips in when it appears, and leans towards the mouse while the mouse is on it
   (effects.js sets --rx and --ry; --lift raises it a little on hover). */
.atg-card, .atg-grid .atg-card, .atg-grid .atg-card:hover, .box.req-card, .box.req-card:hover {
  transform:perspective(1100px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))
    translateY(var(--lift, 0px));
  transform-style:preserve-3d; -webkit-backdrop-filter:none; backdrop-filter:none;
  /* "backwards": the flip-in lets go of 'transform' when it ends, so the card can lean */
  animation:card-flip .7s cubic-bezier(.2,.8,.2,1) backwards;
  transition:transform .25s ease, box-shadow .3s ease, border-color .3s ease, background-color .35s ease; }
.atg-card:hover { --lift:-4px; }
.req-card:nth-child(2) { animation-delay:.06s; }
.req-card:nth-child(3) { animation-delay:.12s; }
.req-card:nth-child(n+4) { animation-delay:.18s; }
@keyframes card-flip {
  from { opacity:0; transform:perspective(1100px) rotateX(-28deg) translateY(34px) scale(.96); }
  to { opacity:1; transform:perspective(1100px) rotateX(0deg) translateY(0) scale(1); } }
.atg-grid .atg-card:nth-child(5) { animation-delay:.24s; }
.atg-grid .atg-card:nth-child(n+6) { animation-delay:.3s; }
.bento-card:nth-child(2) { animation-delay:.08s; }
.bento-card:nth-child(3) { animation-delay:.16s; }
.bento-card:nth-child(4) { animation-delay:.24s; }
/* on hover the parts of a card lift off its surface */
.atg-card > * { transition:transform .35s cubic-bezier(.2,.8,.2,1); }
.bento-card:hover > h3, .bento-card:hover > p, .bento-card:hover > .open { transform:translateZ(22px); }
.bento-card:hover > .sample { transform:translateZ(36px); }
.atg-metric:hover > .tile { transform:translateZ(34px); }
.atg-metric:hover > .body { transform:translateZ(20px); }
.atg-card:hover > .atg-card-title { transform:translateZ(18px); }
.step .num { transform-style:preserve-3d; }
.step:hover .num { transform:translateY(-8px) rotateY(360deg); transition-duration:.8s; }

/* ---- Page icon: a soft ring pulses once the page is open ---- */
.atg-page-icon { position:relative; }
.atg-page-icon::after { content:""; position:absolute; inset:0; border-radius:inherit;
  border:2px solid rgba(var(--accent-rgb),.6); animation:ring 2.6s ease-out infinite; }
@keyframes ring { from { transform:scale(1); opacity:.7; } to { transform:scale(1.55); opacity:0; } }

/* ---- Small screens ---- */
@media (max-width: 1150px) {
  .scene3d { height:360px; scale:.82; }
  .scene3d .t2 { right:0; }
  .atg-hero h1 { font-size:50px; }
}
@media (max-width: 900px) {
  .hero { grid-template-columns:1fr; padding:56px 0 40px; }
  .scene3d { display:none; }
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

/* ============================ Navy and Orange look ============================
   Dark mode: navy blue with deep orange. Light mode: white and a very light orange tint with navy
   (navy top bar, navy page banner, navy table headings). These rules come last, so they win. */
.btn, .btn.small { border-radius:12px; }
.btn.round { border-radius:50%; }
.atg-card:hover, .box.req-card:hover { border-color:rgba(var(--accent-rgb),.55) !important; }
.nav a.on { background:transparent; color:var(--accent-text); }

/* light mode: the top bar is navy, so the colours inside it are the dark-mode ones */
html[data-theme="light"] .topbar { --ink:#FFFFFF; --ink2:#C5CFE6; --heading:#FFFFFF; --muted:#AEBAD6;
  --line:rgba(255,255,255,.12); --line2:rgba(255,255,255,.26); --tint:190,205,255;
  --accent-text:#FFB866; border-bottom-color:rgba(var(--accent-rgb),.55); }

/* every page (not Home) opens with a navy banner: icon, title and one line of help */
.atg-page-head { position:relative; overflow:hidden; margin:36px 0 28px; padding:30px 34px;
  border-radius:22px; border:1px solid var(--line); background:var(--head-bg);
  box-shadow:var(--glass-shadow); }
html[data-theme="light"] .atg-page-head { --heading:#FFFFFF; --muted:#C5CFE6; border-color:var(--navy); }
.atg-page-head::before { content:""; position:absolute; right:-70px; top:-110px; width:340px;
  height:340px; border-radius:50%; pointer-events:none;
  background:radial-gradient(circle, rgba(var(--accent-rgb),.42), rgba(var(--accent-rgb),0) 68%); }
.atg-page-head::after { content:""; position:absolute; left:0; top:0; bottom:0; width:6px;
  background:var(--accent-grad); }
.atg-page-head > * { position:relative; }
.atg-page-head .atg-page-title { background:none; -webkit-background-clip:border-box;
  background-clip:border-box; color:var(--heading); }

/* section headings carry a short orange bar */
.atg-section-title { position:relative; padding-left:20px; }
.atg-section-title::before { content:""; position:absolute; left:0; top:.22em; bottom:.22em;
  width:6px; border-radius:3px; background:var(--accent-grad); }

/* tables: a navy heading row with an orange line under it, and striped rows */
.atg-table th, .atg-table.data thead th { background:var(--th-bg); color:var(--th-ink);
  border-bottom:2px solid rgba(var(--accent-rgb),.8); }
.atg-table tbody tr:nth-child(even) td { background-color:rgba(var(--tint),.035); }
.atg-table tbody tr:hover td { background-color:rgba(var(--accent-rgb),.08); }

/* tabs: the open tab is solid orange */
.tab.on { background:var(--accent-grad); color:var(--on-accent);
  box-shadow:0 10px 22px -12px rgba(var(--accent-rgb),.9); }

/* the download bar and the file drop area are tinted orange */
.download-bar { border-color:rgba(var(--accent-rgb),.45);
  background:linear-gradient(120deg, rgba(var(--accent-rgb),.18), rgba(var(--accent-rgb),.04)), var(--card); }
.dropzone { border-color:rgba(var(--accent-rgb),.55); background:rgba(var(--accent-rgb),.06); }

@media (max-width: 900px) {
  .atg-page-head { margin:24px 0 20px; padding:22px 20px 22px 24px; border-radius:18px; }
}

/* ============================ Deep orange look, part 2 ============================
   The tool pages: cards with a navy heading strip, a workflow bar made of pills,
   clearer form fields. Home: tool cards, step cards, navy facts strip and closing panel. */

/* cards that hold forms: the title is a navy strip across the top of the card */
.box { overflow:hidden; }
.box > .atg-card-title:first-child { display:flex; align-items:center; gap:12px;
  margin:-32px -34px 28px; padding:16px 34px; font-size:16px; font-weight:700; letter-spacing:.01em;
  color:#FFFFFF; background:var(--th-bg); border-bottom:3px solid var(--accent); }
.box > .atg-card-title:first-child::before { content:""; flex:none; width:10px; height:10px;
  border-radius:3px; background:var(--accent-grad); transform:rotate(45deg); }
.box.req-card { border-left:5px solid var(--accent); }

/* workflow bar: every step is a pill; the open step is solid orange */
.atg-stepper { gap:8px; padding:8px; border-radius:18px; }
.atg-step, .atg-step.done, .atg-step.active { flex:1; justify-content:center; padding:12px 10px;
  border-radius:12px; background:rgba(var(--tint),.05); white-space:nowrap; }
.atg-step:last-child { flex:1; }
.atg-step::after { display:none; }
.atg-step.done { background:rgba(52,211,153,.12); }
.atg-step.active { background:var(--accent-grad); color:var(--on-accent);
  box-shadow:0 12px 26px -14px rgba(var(--accent-rgb),.95); }
.atg-step.active .dot { background:#FFFFFF; color:var(--accent-deep); box-shadow:none; }
a.atg-step.active:hover { color:var(--on-accent); }

/* form fields: a clearer edge and an orange ring when you type in them */
input[type="text"], input[type="number"], input[type="url"], input[type="search"], select, textarea {
  border-width:1.5px; }
html[data-theme="light"] input[type="text"], html[data-theme="light"] input[type="number"],
html[data-theme="light"] input[type="url"], html[data-theme="light"] input[type="search"],
html[data-theme="light"] select, html[data-theme="light"] textarea { background:#FFFFFF;
  border-color:var(--line2); }
input:focus, select:focus, textarea:focus { box-shadow:0 0 0 4px rgba(var(--accent-rgb),.22); }

/* folds open with an orange edge */
details.fold[open] { border-left:5px solid var(--accent); }

/* number cards: the icon sits on solid orange */
.atg-metric .tile:not([class*="metric-"]) { color:#FFFFFF; background:var(--accent-grad); border:0; }

@media (max-width: 900px) {
  .box > .atg-card-title:first-child { margin:-22px -20px 20px; padding:14px 20px; }
  .atg-step, .atg-step.done, .atg-step.active { flex:none; padding:10px 14px; }
  .atg-step:last-child { flex:none; }
}
```
