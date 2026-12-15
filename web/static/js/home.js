(() => {
  // Draw two sets of contour lines at the edges of the hero.
  const canvas = document.getElementById('hero-lines');
  const context = canvas.getContext('2d');

  function drawContours() {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.scale(scale, scale);

    const reach = Math.min(width * 0.36, 610);
    for (const side of ['left', 'right']) {
      context.save();
      if (side === 'right') {
        context.translate(width, 0);
        context.scale(-1, 1);
      }
      const glow = context.createLinearGradient(0, 0, reach, 0);
      glow.addColorStop(0, '#d9f87590');
      glow.addColorStop(0.48, '#d9f87560');
      glow.addColorStop(1, '#d9f87500');
      context.strokeStyle = glow;
      context.globalAlpha = width < 720 ? 0.35 : 0.9;
      const rise = side === 'left' ? 0.36 : 0.22;
      for (let index = 0; index < 38; index++) {
        const fraction = index / 37;
        context.beginPath();
        context.moveTo(-2, height * (rise + fraction * 0.66));
        context.bezierCurveTo(
          reach * 0.44, height * (rise - 0.44 + fraction * 0.98),
          reach * (0.28 + fraction * 0.23), height * (0.92 - fraction * 0.38),
          reach, height * (0.86 - fraction * 0.14)
        );
        context.lineWidth = index === 12 ? 1.8 : 0.8;
        context.stroke();
      }
      context.restore();
    }
  }

  if (context) new ResizeObserver(drawContours).observe(canvas);

  const form = document.getElementById('generator');
  const rule = document.getElementById('rule');
  const results = document.getElementById('results');
  const diagram = document.getElementById('diagram');
  const summary = document.getElementById('summary');
  function generate() {
    const match = rule.value.trim().match(/^[^:]+:\s*(-?\d+)\s+to\s+(-?\d+)$/i);
    const min = match ? Number(match[1]) : NaN;
    const max = match ? Number(match[2]) : NaN;
    results.replaceChildren();
    diagram.replaceChildren();
    if (!Number.isSafeInteger(min - 1) || !Number.isSafeInteger(max + 1) || min >= max) {
      rule.setAttribute('aria-invalid', 'true');
      summary.textContent = 'Enter a rule like Quantity: 1 to 25, with the smaller number first.';
      return;
    }
    rule.removeAttribute('aria-invalid');
    const cases = [
      [min - 1, 'Just below minimum', false],
      [min, 'At minimum', true],
      [max, 'At maximum', true],
      [max + 1, 'Just above maximum', false]
    ];
    for (const [value, boundary, accepted] of cases) {
      const row = results.insertRow();
      row.insertCell().textContent = value;
      row.insertCell().textContent = boundary;
      const outcome = row.insertCell();
      outcome.textContent = accepted ? 'Accept' : 'Reject';
      outcome.className = accepted ? 'ok' : 'bad';
      const point = document.createElement('span');
      point.className = accepted ? 'point ok' : 'point';
      point.textContent = value;
      diagram.append(point);
    }
    summary.textContent = '4 boundary cases · 2 accepted · 2 rejected';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    generate();
  });
  generate();
})();
