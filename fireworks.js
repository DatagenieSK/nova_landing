(() => {
  const hero = document.querySelector('.hero');
  const toggle = document.querySelector('.holiday-toggle');
  if (!hero || !toggle) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 991px)');
  const layer = document.createElement('div');
  layer.className = 'new-year-fireworks';
  layer.setAttribute('aria-hidden', 'true');
  hero.prepend(layer);
  let visible = false, running = false, timer = 0, cleanup = 0, count = 0;

  function burst() {
    if (!running) return;
    const small = mobile.matches;
    const firework = document.createElement('div');
    firework.className = 'new-year-firework';
    firework.style.left = `${small ? (count % 2 ? 86 : 14) : (count % 2 ? 88 : 68)}%`;
    firework.style.top = `${small ? (count % 2 ? 330 : 160) : (count % 2 ? 190 : 155)}px`;
    firework.style.color = count % 3 === 2 ? '#9b4960' : '#bc963e';
    const rays = small ? 10 : 18;
    const radius = small ? 42 : 76;
    for (let i = 0; i < rays; i++) {
      const spark = document.createElement('i');
      const angle = (i / rays) * Math.PI * 2;
      const reach = radius * (.78 + Math.random() * .22);
      const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach;
      spark.style.setProperty('--x', `${x}px`);
      spark.style.setProperty('--y', `${y}px`);
      spark.style.setProperty('--fall-x', `${x * 1.12}px`);
      spark.style.setProperty('--fall-y', `${y + (small ? 22 : 36)}px`);
      spark.style.setProperty('--angle', `${angle}rad`);
      firework.append(spark);
    }
    layer.replaceChildren(firework);
    count++;
    cleanup = window.setTimeout(() => { layer.replaceChildren(); cleanup = 0; }, 2100);
    // One quiet burst, then several seconds with no animation or frame loop.
    timer = window.setTimeout(burst, small ? 10000 : 8000);
  }

  function sync() {
    const next = visible && !document.hidden && !motion.matches && toggle.getAttribute('aria-pressed') === 'true';
    if (next === running) return;
    running = next;
    if (running) {
      timer = window.setTimeout(burst, 2200);
    } else {
      clearTimeout(timer);
      clearTimeout(cleanup);
      timer = cleanup = 0;
      layer.replaceChildren();
    }
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .1 }).observe(hero);
  new MutationObserver(sync).observe(toggle, { attributes: true, attributeFilter: ['aria-pressed'] });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
})();
