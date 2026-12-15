(() => {
  const menu = document.getElementById('pf-menu');
  const toggle = document.querySelector('.pf-menu-toggle');
  if (!menu || !toggle) return;
  const close = () => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('a')?.focus({preventScroll: true});
  });
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const wasOpen = menu.classList.contains('is-open');
    close();
    if (wasOpen && link.target === '_blank') toggle.focus({preventScroll: true});
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !menu.classList.contains('is-open')) return;
    close();
    toggle.focus({preventScroll: true});
  });
  document.addEventListener('click', e => { if (!e.target.closest('.pf-nav')) close(); });
  document.addEventListener('focusin', e => { if (!e.target.closest('.pf-nav')) close(); });
  matchMedia('(min-width: 881px)').addEventListener('change', close);
  window.addEventListener('pageshow', close);

  // Use native anchors and history. Cache positions only when the layout changes.
  if (!document.body.classList.contains('pf-home')) return;
  const links = [...menu.querySelectorAll('[data-section]')];
  const sections = links.map(link => document.getElementById(link.dataset.section));
  const header = document.querySelector('.pf-header');
  let offsets = [], end = 0, current = 0;
  const update = () => {
    const y = Math.max(0, scrollY);
    const hash = location.hash === '#selected-research' ? '#publications' : location.hash;
    const target = links.findIndex(link => link.hash === hash);
    let active = 0;
    for (let i = 1; i < offsets.length; i++) {
      if (y + 16 >= offsets[i] && offsets[i] !== offsets[i - 1]) active = i;
    }
    // Short final sections may share a scroll position, particularly on wide screens.
    if (target >= 0 && Math.abs(y - Math.min(end, offsets[target])) < 3) active = target;
    else if (y > 0 && y >= end - 2) active = offsets.at(-1) === offsets.at(-2) ? links.length - 2 : links.length - 1;
    if (current === active) return;
    links[current].removeAttribute('aria-current');
    links[active].setAttribute('aria-current', 'location');
    current = active;
  };
  const measure = () => {
    const height = header.offsetHeight;
    offsets = sections.map((section, i) => i ? Math.round(section.getBoundingClientRect().top + scrollY - height) : 0);
    end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    update();
  };
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.querySelector('main'));
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', measure);
  measure();
})();

(() => {
  const dialog = document.querySelector('.pf-figure-dialog');
  if (!dialog?.showModal) return;
  const image = dialog.querySelector('img');
  const message = dialog.querySelector('[role="status"]');
  const heading = dialog.querySelector('h2');
  const sizeButton = dialog.querySelector('.pf-figure-size');
  const scroller = dialog.querySelector('.pf-figure-scroll');
  let opener;
  const display = actual => {
    dialog.classList.toggle('is-actual', actual);
    sizeButton.setAttribute('aria-pressed', String(actual));
    sizeButton.textContent = actual ? 'Fit to screen' : 'Actual size';
    scroller.scrollTo(0, 0);
    message.hidden = false;
    message.textContent = 'Loading figure…';
    image.src = actual ? opener.dataset.figureSrc : opener.dataset.preview;
  };
  image.addEventListener('load', () => { message.hidden = true; });
  image.addEventListener('error', () => {
    if (!dialog.open) return;
    if (image.getAttribute('src') !== opener.dataset.figureSrc) image.src = opener.dataset.figureSrc;
    else message.textContent = 'The figure could not be loaded. Please try again.';
  });
  document.querySelectorAll('[data-figure-src]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener = link;
      heading.textContent = link.dataset.figureCaption;
      image.alt = heading.textContent + ' research overview';
      display(false);
      dialog.showModal();
      document.body.classList.add('pf-viewing-figure');
      dialog.querySelector('.pf-figure-close').focus();
    });
  });
  sizeButton.addEventListener('click', () => display(!dialog.classList.contains('is-actual')));
  dialog.querySelector('.pf-figure-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('pf-viewing-figure');
    image.removeAttribute('src');
    opener?.focus({preventScroll: true});
  });
})();
