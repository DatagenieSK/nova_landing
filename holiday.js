(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const snow = document.createElement('div');
  snow.className = 'holiday-snow';
  snow.setAttribute('aria-hidden', 'true');

  // A small fixed particle budget avoids a per-frame JavaScript loop.
  for (let i = 0; i < 28; i++) {
    const flake = document.createElement('span');
    flake.className = 'holiday-flake';
    flake.textContent = i % 3 === 0 ? '❄' : '•';
    flake.style.setProperty('--left', `${Math.random() * 100}%`);
    flake.style.setProperty('--size', `${8 + Math.random() * 10}px`);
    flake.style.setProperty('--opacity', `${.3 + Math.random() * .4}`);
    flake.style.setProperty('--duration', `${14 + Math.random() * 14}s`);
    flake.style.setProperty('--delay', `${-Math.random() * 28}s`);
    flake.style.setProperty('--drift', `${Math.random() * 100 - 50}px`);
    snow.append(flake);
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'holiday-toggle';
  toggle.setAttribute('aria-label', 'New Year effects');
  let enabled = true;
  try { enabled = sessionStorage.getItem('novaSnow') !== 'off'; } catch (_) {}

  function update() {
    const active = enabled && !motion.matches;
    snow.classList.toggle('is-paused', !active || document.hidden);
    toggle.setAttribute('aria-pressed', String(active));
    toggle.textContent = active ? '✦ Effects on' : '✦ Effects off';
    toggle.hidden = motion.matches;
  }
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    try { sessionStorage.setItem('novaSnow', enabled ? 'on' : 'off'); } catch (_) {}
    update();
  });
  motion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  document.body.append(snow, toggle);
  update();
})();
