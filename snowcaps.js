(() => {
  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  const toggle = document.querySelector('.holiday-toggle');
  if (!headings.length || !toggle) return;
  const hint = document.createElement('small');
  hint.className = 'holiday-brush-hint';
  hint.textContent = 'Brush the snowy letters with your cursor or finger';
  document.querySelector('.holiday-greeting span')?.append(hint);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const effects = new Map();
  // A viewport layer lets dislodged snow fall past the heading and card edges.
  const debris = document.createElement('canvas');
  debris.className = 'holiday-snow-debris';
  debris.setAttribute('aria-hidden', 'true');
  document.body.append(debris);
  const debrisCtx = debris.getContext('2d');
  let particles = [], debrisFrame = 0, debrisLast = 0;
  function resizeDebris() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    debris.width = Math.ceil(innerWidth * dpr);
    debris.height = Math.ceil(innerHeight * dpr);
    debrisCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function clearDebris() {
    cancelAnimationFrame(debrisFrame);
    debrisFrame = 0;
    particles = [];
    debrisCtx?.clearRect(0, 0, innerWidth, innerHeight);
  }
  function dropClump(particle) {
    if (!debrisCtx || particles.length >= (innerWidth < 600 ? 90 : 180)) return;
    particles.push(particle);
    if (!debrisFrame) {
      debrisLast = performance.now();
      debrisFrame = requestAnimationFrame(paintDebris);
    }
  }
  function paintDebris(now) {
    debrisFrame = 0;
    const dt = Math.min((now - debrisLast) / 1000, .05);
    debrisLast = now;
    debrisCtx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter(p => p.life > 0 && p.y - scrollY < innerHeight + 30);
    for (const p of particles) {
      p.vx *= Math.exp(-.8 * dt);
      p.vy += 430 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.life -= dt;
      debrisCtx.save();
      debrisCtx.translate(p.x - scrollX, p.y - scrollY);
      debrisCtx.rotate(p.angle);
      debrisCtx.globalAlpha = Math.min(1, Math.max(0, p.life / .45));
      debrisCtx.fillStyle = '#fff';
      debrisCtx.strokeStyle = 'rgba(115, 151, 174, .65)';
      debrisCtx.lineWidth = .7;
      debrisCtx.beginPath();
      debrisCtx.ellipse(0, 0, p.radius, p.radius * .65, 0, 0, Math.PI * 2);
      debrisCtx.fill();
      debrisCtx.stroke();
      debrisCtx.restore();
    }
    if (particles.length) debrisFrame = requestAnimationFrame(paintDebris);
  }
  resizeDebris();
  window.addEventListener('resize', resizeDebris, { passive: true });
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) effects.get(entry.target)?.setVisible(entry.isIntersecting);
  });
  const sizes = new ResizeObserver(entries => {
    for (const entry of entries) effects.get(entry.target)?.invalidate();
  });
  function syncAll() {
    hint.hidden = toggle.getAttribute('aria-pressed') !== 'true' || motion.matches;
    if (hint.hidden || document.hidden) clearDebris();
    effects.forEach(effect => effect.sync());
  }
  function invalidateAll() { effects.forEach(effect => effect.invalidate()); }
  function createEffect(heading) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'holiday-snowcap';
    canvas.setAttribute('aria-hidden', 'true');
    heading.append(canvas);
    heading.classList.add('holiday-snow-heading');
    let caps = [], frame = 0, visible = false, active = false;
    let width = 0, height = 0, last = 0, previous = null, dirty = true, scale = 1;
    const pad = 12;

    // Rasterize the actual font at DOM Range positions so caps follow each
    // letter's upper contour without wrapping or changing accessible text.
    function measure() {
      const box = heading.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const style = getComputedStyle(heading);
      scale = Math.max(.65, Math.min(1.15, parseFloat(style.fontSize) / 64));
      width = Math.ceil(box.width + pad * 2);
      height = Math.ceil(box.height + pad * 2);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mask = document.createElement('canvas');
      mask.width = width;
      mask.height = height;
      const ink = mask.getContext('2d', { willReadFrequently: true });
      if (!ink) return;
      ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.fillStyle = '#000';
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const letters = [];
      let node;
      while ((node = walker.nextNode())) {
        for (let i = 0; i < node.length; i++) {
          const char = node.textContent[i];
          if (/\s/.test(char)) continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          const metrics = ink.measureText(char);
          const x = r.left - box.left + pad;
          const baseline = r.bottom - box.top + pad - (metrics.fontBoundingBoxDescent || parseFloat(style.fontSize) * .22);
          ink.fillText(char, x, baseline);
          const ascent = metrics.actualBoundingBoxAscent;
          letters.push({ x, top: r.top - box.top + pad, right: x + r.width,
            bottom: baseline - ascent + Math.max(4, ascent * .28) });
        }
      }
      const pixels = ink.getImageData(0, 0, width, height).data;
      caps = [];
      for (const letter of letters) {
        const surface = [];
        for (let x = Math.max(0, Math.ceil(letter.x)); x < Math.min(width, letter.right); x += 3) {
          for (let y = Math.max(0, Math.floor(letter.top)); y < Math.min(height, letter.bottom); y++) {
            if (pixels[(y * width + x) * 4 + 3] > 120) {
              surface.push({ x, y: y + .5, depth: (4.5 + Math.random() * 3) * scale, amount: .9, cleared: 0 });
              break;
            }
          }
        }
        // Snow rests on the upper shoulders, not the feet or vertical stems.
        const top = Math.min(...surface.map(p => p.y));
        const bottom = Math.max(...surface.map(p => p.y));
        caps.push(...surface.filter(p => p.y <= top + Math.max(4, (bottom - top) * .3)));
      }
      dirty = false;
    }

    function paint(now) {
      frame = 0;
      if (!active) return;
      if (now - last < 40) { frame = requestAnimationFrame(paint); return; }
      const dt = Math.min((now - last) / 1000, .08);
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.shadowColor = 'rgba(64, 104, 133, .6)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(139, 172, 195, .7)';
      ctx.lineWidth = .8;
      ctx.beginPath();
      for (const p of caps) {
        if (now - p.cleared > 7000) p.amount = Math.min(1, p.amount + dt * .045);
        if (p.amount < .02) continue;
        const depth = p.depth * p.amount;
        ctx.moveTo(p.x + 3, p.y - depth * .65);
        ctx.ellipse(p.x, p.y - depth * .65, 3, depth, 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      frame = requestAnimationFrame(paint);
    }

    function sync() {
      const enabled = toggle.getAttribute('aria-pressed') === 'true' && !motion.matches;
      canvas.hidden = !enabled;
      active = enabled && visible && !document.hidden;
      if (active && dirty) measure();
      if (active && !frame) { last = performance.now(); frame = requestAnimationFrame(paint); }
      if (!active && frame) { cancelAnimationFrame(frame); frame = 0; }
    }

    heading.addEventListener('pointermove', brush, { passive: true });
    heading.addEventListener('pointerdown', brush, { passive: true });
    heading.addEventListener('pointerleave', () => { previous = null; });
    heading.addEventListener('pointercancel', () => { previous = null; });
    function brush(event) {
      if (!active) return;
      const r = canvas.getBoundingClientRect();
      const point = { x: event.clientX - r.left, y: event.clientY - r.top, time: performance.now() };
      const from = previous || point;
      const dx = point.x - from.x, dy = point.y - from.y;
      const length = dx * dx + dy * dy;
      const elapsed = Math.max(.016, (point.time - from.time) / 1000);
      const push = Math.max(-220, Math.min(220, dx / elapsed * .18));
      const radius = event.pointerType === 'touch' ? 30 : 23;
      const now = performance.now();
      for (const p of caps) {
        const t = length ? Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.y - from.y) * dy) / length)) : 0;
        if (Math.hypot(p.x - from.x - t * dx, p.y - from.y - t * dy) > radius) continue;
        if (p.amount > .1) {
          const depth = p.depth * p.amount;
          dropClump({ x: r.left + scrollX + p.x, y: r.top + scrollY + p.y - depth * .65,
            vx: push + (Math.random() - .5) * 32,
            vy: 12 + Math.random() * 28 + Math.max(-35, Math.min(40, dy / elapsed * .08)),
            radius: Math.max(1.8, depth * .65), angle: Math.random() * Math.PI,
            spin: (Math.random() - .5) * 6, life: 1.15 + Math.random() * .55 });
        }
        p.amount = 0; p.cleared = now;
      }
      previous = point;
    }

    return {
      sync,
      setVisible(value) { visible = value; previous = null; sync(); },
      invalidate() { dirty = true; sync(); }
    };
  }

  for (const heading of headings) {
    const effect = createEffect(heading);
    if (!effect) continue;
    effects.set(heading, effect);
    visibility.observe(heading);
    sizes.observe(heading);
  }
  new MutationObserver(syncAll).observe(toggle, { attributes: true, attributeFilter: ['aria-pressed'] });
  document.fonts.ready.then(invalidateAll);
  document.fonts.addEventListener('loadingdone', invalidateAll);
  document.addEventListener('visibilitychange', syncAll);
  motion.addEventListener('change', syncAll);
  syncAll();
})();
