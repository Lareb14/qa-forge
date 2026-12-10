# `web/static/css/effects.css` (142 lines)

QA Forge premium effects: glowing background, glass cards, glowing buttons, the Home page hero and demo box, and the scroll-in animation.

## Code

```css
/* QA Forge premium effects: glowing background, glass cards, glowing buttons,
   the Home page hero and demo box, and the scroll-in animation.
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
.nav a.on::after { content:""; position:absolute; left:16px; right:16px; bottom:-17px; height:2px;
  border-radius:2px; background:var(--accent-grad); box-shadow:0 0 14px rgba(var(--accent-rgb),.9); }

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
.hero { display:block; text-align:center; padding:104px 0 64px; }
.atg-hero .eyebrow { display:inline-flex; align-items:center; gap:10px; padding:8px 16px;
  border-radius:999px; border:1px solid var(--line2); background:var(--glass); color:var(--ink2);
  font-size:13.5px; font-weight:500; text-transform:none; letter-spacing:0; margin-bottom:30px;
  animation:atg-rise .6s ease both; }
.atg-hero .eyebrow i { width:8px; height:8px; border-radius:50%; background:var(--accent-grad);
  box-shadow:0 0 12px rgba(var(--accent-rgb),1); }
.atg-hero h1 { font-size:76px; line-height:1.04; letter-spacing:-.04em;
  animation:atg-rise .7s .08s ease both; }
.atg-hero h1 span.hl { background:linear-gradient(100deg, #60A5FA, #A78BFA, #F0ABFC, #60A5FA);
  background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; }
html[data-theme="light"] .atg-hero h1 span.hl {
  background-image:linear-gradient(100deg, #2563EB, #7C3AED, #C026D3, #2563EB); }
.atg-hero p { max-width:620px; margin:28px auto 40px; font-size:20px;
  animation:atg-rise .7s .16s ease both; }
.hero-buttons { display:flex; justify-content:center; flex-wrap:wrap; gap:16px;
  animation:atg-rise .7s .24s ease both; }

/* ---- Home: live demo box with a glowing frame ---- */
.showcase { position:relative; max-width:1040px; margin:0 auto; border-radius:24px;
  background:var(--glass); border:1px solid var(--line2);
  -webkit-backdrop-filter:blur(18px); backdrop-filter:blur(18px);
  box-shadow:var(--glass-shadow), 0 60px 140px -50px rgba(var(--accent-rgb),.75); }
.showcase::before { content:""; position:absolute; inset:-1px; border-radius:inherit; padding:1px;
  pointer-events:none; background:linear-gradient(135deg, rgba(96,165,250,.9), rgba(167,139,250,.15) 40%,
    rgba(167,139,250,.1) 60%, rgba(240,171,252,.7));
  -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite:xor; mask-composite:exclude; }
.showcase-bar { display:flex; align-items:center; gap:8px; padding:16px 24px;
  border-bottom:1px solid var(--line); font-size:13.5px; color:var(--muted); }
.showcase-bar i { width:11px; height:11px; border-radius:50%; background:var(--line2); }
.showcase-bar span { margin-left:10px; }
.showcase-body { padding:32px 36px 36px; text-align:left; }
.showcase .atg-card { background:transparent; box-shadow:none; }

/* ---- Home: three facts ---- */
.facts { display:grid; grid-template-columns:repeat(3,1fr); max-width:1040px; margin:72px auto 0;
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

/* ---- Small screens ---- */
@media (max-width: 900px) {
  .hero { padding:56px 0 40px; }
  .atg-hero h1 { font-size:42px; }
  .atg-hero p { font-size:17px; }
  .showcase-body { padding:22px 18px; }
  .facts { grid-template-columns:1fr; }
  .facts div { border-left:0; border-top:1px solid var(--line); }
  .facts div:first-child { border-top:0; }
  .atg-section-title { font-size:24px; margin:56px 0 20px; }
  .nav a.on::after { bottom:-4px; }
}
@media (prefers-reduced-motion: reduce) {
  .reveal { opacity:1; transform:none; }
}
```
