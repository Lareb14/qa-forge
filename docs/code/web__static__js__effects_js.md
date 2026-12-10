# `web/static/js/effects.js` (92 lines)

Small visual effects used on every page.

## Code

```javascript
/* Small visual effects used on every page. None of them changes data:
   if this file is removed the app still works, it only looks plainer. */

/** Soft light that follows the mouse over a card (CSS reads --mx and --my). */
function setupSpotlight() {
  document.addEventListener("pointermove", (event) => {
    const card = event.target.closest(".box, .atg-card");
    if (!card) return;
    const edge = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - edge.left}px`);
    card.style.setProperty("--my", `${event.clientY - edge.top}px`);
  });
}

/** Fade parts with class "reveal" in when they scroll into view. */
function setupReveal() {
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("shown");
      countUp(entry.target);
      watcher.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((part) => watcher.observe(part));
}

/** Count numbers up from 0 (elements with class "count"), e.g. 57 or 30.5%. */
function countUp(root) {
  $$(".count", root).forEach((item) => {
    const match = item.textContent.trim().match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const target = Number(match[1]);
    const decimals = (match[1].split(".")[1] || "").length;
    const started = performance.now();
    const step = (now) => {
      const part = Math.min((now - started) / 900, 1);
      const eased = 1 - (1 - part) ** 3;
      item.textContent = (target * eased).toFixed(decimals) + match[2];
      if (part < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/** Cards lean in 3D towards the mouse (CSS reads --rx and --ry). Wide cards lean less. */
function setupTilt() {
  $$(".bento-card, .atg-metric").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const edge = card.getBoundingClientRect();
      const x = (event.clientX - edge.left) / edge.width - 0.5;
      const y = (event.clientY - edge.top) / edge.height - 0.5;
      const most = edge.width > 600 ? 6 : 11;
      card.style.setProperty("--ry", `${x * most}deg`);
      card.style.setProperty("--rx", `${-y * most}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  });
}

/** Thin line at the very top that grows as the page is scrolled. */
function setupScrollLine() {
  const line = $("#scroll-line");
  const update = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    line.style.transform = `scaleX(${room > 0 ? window.scrollY / room : 0})`;
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

/** Home page: the 3D scene leans towards the mouse (CSS reads --px and --py). */
function setupHeroDrift() {
  const hero = $(".hero");
  if (!hero) return;
  window.addEventListener("pointermove", (event) => {
    hero.style.setProperty("--px", (event.clientX / window.innerWidth - 0.5).toFixed(3));
    hero.style.setProperty("--py", (event.clientY / window.innerHeight - 0.5).toFixed(3));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupSpotlight();
  setupReveal();
  setupTilt();
  setupScrollLine();
  setupHeroDrift();
});
```
