(() => {
  const hero = document.querySelector('.pf-amber-hero');
  const scene = hero?.querySelector('.pf-amber-scene');
  const canvas = scene?.querySelector('.pf-amber-canvas');
  const pauseButton = hero?.querySelector('.pf-amber-pause');
  const resetButton = hero?.querySelector('.pf-amber-reset');
  if (!canvas || !pauseButton || !resetButton || !window.PFAmber) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let storedPause = false;
  try { storedPause = localStorage.getItem('pf-amber-paused') === 'true'; } catch (_) {}
  let paused = reduced.matches || storedPause;
  let visible = false, printing = false, hiddenPage = false, drag = null;
  let model, pending = false, scrollTimer = 0;
  const canRender = () => visible && !document.hidden && !hiddenPage && !printing && !scrollTimer;

  function updatePause() {
    hero.dataset.amberPaused = String(paused);
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.title = paused ? 'Play automatic rotation' : 'Pause automatic rotation';
    pauseButton.setAttribute('aria-label', pauseButton.title);
    model?.setPaused(paused);
  }

  function initialize() {
    pending = false;
    if (!canRender() || model) return;
    model = window.PFAmber.create(canvas, () => {
      // Keep the still image in place until the first real frame is ready.
      canvas.tabIndex = 0;
      canvas.removeAttribute('aria-hidden');
      hero.classList.add('pf-amber-ready');
    });
    model.setPaused(paused);
    model.setActive(true);
  }

  function activate() {
    const active = canRender();
    hero.dataset.amberActive = String(active);
    if (model) model.setActive(active);
    else if (active && !pending) {
      // A visit to a deep link should not pay to build the hero geometry.
      pending = true;
      if (window.requestIdleCallback) requestIdleCallback(initialize, {timeout: 240});
      else requestAnimationFrame(initialize);
    }
  }

  function stopDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const id = drag.id;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.classList.remove('is-dragging');
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !model) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, engaged: event.pointerType !== 'touch'};
    canvas.setPointerCapture(event.pointerId);
    if (drag.engaged) canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const x = event.clientX - drag.x, y = event.clientY - drag.y;
    if (!drag.engaged) {
      if (Math.hypot(x, y) < 5) return;
      if (Math.abs(y) > Math.abs(x) * 1.1) { stopDrag(); return; }
      drag.engaged = true;
      canvas.classList.add('is-dragging');
    }
    const dx = Math.max(-60, Math.min(60, x));
    const dy = Math.max(-60, Math.min(60, y));
    model.rotate(dx * .006, dy * .005);
    drag.x = event.clientX; drag.y = event.clientY;
  });
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', stopDrag);
  canvas.addEventListener('keydown', event => {
    if (!model || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? .20 : .10;
    switch (event.key) {
      case 'ArrowLeft': model.rotate(-step, 0); break;
      case 'ArrowRight': model.rotate(step, 0); break;
      case 'ArrowUp': model.rotate(0, -step); break;
      case 'ArrowDown': model.rotate(0, step); break;
      case '+': case '=': model.zoom(.05); break;
      case '-': case '_': model.zoom(-.05); break;
      case 'Home': model.reset(); break;
      case ' ': pauseButton.click(); break;
      case 'Escape': stopDrag(); break;
      default: return;
    }
    event.preventDefault();
  });
  pauseButton.addEventListener('click', () => {
    storedPause = paused = !paused;
    try { localStorage.setItem('pf-amber-paused', String(paused)); } catch (_) {}
    updatePause();
  });
  resetButton.addEventListener('click', () => { stopDrag(); model?.reset(); });
  reduced.addEventListener('change', () => {
    paused = reduced.matches || storedPause;
    updatePause();
  });

  // Give scrolling and anchor navigation the full frame budget. The existing
  // canvas stays visible, and resumes in place when the viewport settles.
  window.addEventListener('scroll', () => {
    if (!visible || drag || (model && paused)) return;
    const wasScrolling = Boolean(scrollTimer);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrollTimer = 0; activate(); }, 140);
    if (!wasScrolling) activate();
  }, {passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopDrag(); activate(); });
  window.addEventListener('pagehide', () => { hiddenPage = true; stopDrag(); activate(); });
  window.addEventListener('pageshow', () => { hiddenPage = false; activate(); });
  window.addEventListener('beforeprint', () => { printing = true; activate(); });
  window.addEventListener('afterprint', () => { printing = false; activate(); });
  updatePause();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && entry.intersectionRatio >= .01;
      if (!visible) stopDrag();
      activate();
    }, {threshold: .01}).observe(canvas);
  } else {
    visible = true;
    activate();
  }
  const resize = () => model?.resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize, {passive: true});
})();
