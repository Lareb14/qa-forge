(() => {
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
