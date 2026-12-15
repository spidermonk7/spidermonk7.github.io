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
  const links = [...menu.querySelectorAll('[data-section],[data-spy]')];
  const sections = links.map(link => document.getElementById(link.dataset.section || link.dataset.spy));
  const header = document.querySelector('.pf-header');
  let offsets = [], end = 0, current = 0;
  const update = () => {
    const y = Math.max(0, scrollY);
    const hash = location.hash === '#selected-research' ? '#publications' : location.hash;
    const target = sections.findIndex(section => '#' + section.id === hash);
    let active = 0;
    for (let i = 1; i < offsets.length; i++) {
      if (y + 16 >= offsets[i] && offsets[i] !== offsets[i - 1]) active = i;
    }
    // Short final sections may share a scroll position, particularly on wide screens.
    if (target >= 0 && Math.abs(y - Math.min(end, offsets[target])) < 3) active = target;
    else if (y > 0 && y >= end - 2) active = offsets.at(-1) === offsets.at(-2) ? links.length - 2 : links.length - 1;
    if (current === active) return;
    links[current].removeAttribute('aria-current');
    sections[current].classList.remove('is-current');
    sections[active].classList.add('is-current');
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
  const figures = [...document.querySelectorAll('[data-figure-src]')];
  const position = dialog.querySelector('.pf-figure-count');
  const original = dialog.querySelector('.pf-figure-link');
  let opener, index = 0;
  const display = actual => {
    const current = figures[index];
    heading.textContent = current.dataset.figureCaption;
    image.alt = heading.textContent + ' research overview';
    original.href = current.dataset.figureSrc;
    position.textContent = (index + 1) + ' / ' + figures.length;
    dialog.classList.toggle('is-actual', actual);
    sizeButton.setAttribute('aria-pressed', String(actual));
    sizeButton.textContent = actual ? 'Fit to screen' : 'Actual size';
    scroller.scrollTo(0, 0);
    message.hidden = false;
    image.hidden = true;
    message.textContent = 'Loading figure…';
    image.src = actual ? current.dataset.figureSrc : current.dataset.preview;
  };
  image.addEventListener('load', () => { image.hidden = false; message.hidden = true; });
  image.addEventListener('error', () => {
    if (!dialog.open) return;
    if (image.src !== original.href) image.src = original.href;
    else message.textContent = 'The figure could not be loaded. Please try again.';
  });
  figures.forEach((link, i) => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener = link;
      index = i;
      display(false);
      dialog.showModal();
      document.body.classList.add('pf-viewing-figure');
      dialog.querySelector('.pf-figure-close').focus();
    });
  });
  const advance = direction => {
    index = (index + direction + figures.length) % figures.length;
    display(false);
  };
  if (figures.length < 2) dialog.classList.add('pf-single-figure');
  else {
    dialog.querySelector('.pf-previous').addEventListener('click', () => advance(-1));
    dialog.querySelector('.pf-next').addEventListener('click', () => advance(1));
    dialog.addEventListener('keydown', e => {
      if (dialog.classList.contains('is-actual') || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      advance(e.key === 'ArrowLeft' ? -1 : 1);
    });
    let start;
    scroller.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !dialog.classList.contains('is-actual') ? e.touches[0] : null;
    }, {passive:true});
    scroller.addEventListener('touchend', e => {
      if (!start || e.touches.length || window.visualViewport?.scale > 1) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
      start = null;
    }, {passive:true});
  }
  sizeButton.addEventListener('click', () => display(!dialog.classList.contains('is-actual')));
  dialog.querySelector('.pf-figure-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('pf-viewing-figure');
    image.removeAttribute('src');
    opener?.focus({preventScroll: true});
  });
})();

(() => {
  const hero = document.querySelector('.pf-amber-hero');
  if (!hero) return;
  const panel = hero.querySelector('.pf-specimen');
  if (!panel) return;
  const back = panel.querySelector('.pf-model-back');
  let active;
  function show(link) {
    if (active) active.hidden = true;
    panel.hidden = !link;
    if (link) {
      const name = link.dataset.organism;
      active = panel.querySelector('#specimen-' + name);
      const img = active.querySelector('img');
      if (!img.hasAttribute('src')) img.src = img.dataset.src;
      hero.dataset.specimen = name;
      active.hidden = false;
      back.focus({preventScroll:true});
    } else {
      const opener = hero.querySelector('[data-organism="' + hero.dataset.specimen + '"]');
      delete hero.dataset.specimen;
      active = null;
      opener?.focus({preventScroll:true});
    }
    window.dispatchEvent(new Event('pf:specimen'));
  }
  hero.querySelectorAll('[data-organism]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(link);
    });
  });
  back.addEventListener('click', () => show(null));
  hero.addEventListener('keydown', e => { if (e.key === 'Escape' && active) show(null); });
})();

(() => {
  const copy = async (value,element) => {
    try {
      await navigator.clipboard.writeText(value);
      return 'Copied';
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      return 'Text selected';
    }
  };
  const contact = document.querySelector('.pf-copy-email');
  if (contact) {
    const address = contact.previousElementSibling;
    const status = contact.querySelector('[role="status"]');
    let timer;
    contact.hidden = false;
    contact.addEventListener('click', async () => {
      clearTimeout(timer);
      status.textContent = await copy(address.textContent, address);
      timer = setTimeout(() => { status.textContent = ''; }, 2000);
    });
  }
  const dialog = document.querySelector('.pf-cite-dialog');
  if (!dialog?.showModal) return;
  const code = dialog.querySelector('code');
  const button = dialog.querySelector('.pf-copy-bib');
  const label = button.querySelector('span');
  let timer;
  document.querySelectorAll('.pf-cite').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      code.textContent = link.nextElementSibling.content.textContent.trim();
      dialog.querySelector('h2').textContent = 'Cite ' + link.dataset.paper;
      const download = dialog.querySelector('a');
      download.href = link.href;
      download.download = link.dataset.paper + '.bib';
      label.textContent = 'Copy BibTeX';
      dialog.showModal();
      document.body.classList.add('pf-viewing-figure');
      button.focus({preventScroll:true});
    });
  });
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    label.textContent = await copy(code.textContent,code);
    timer = setTimeout(() => { label.textContent = 'Copy BibTeX'; }, 2000);
  });
  dialog.querySelector('.pf-cite-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('pf-viewing-figure');
    clearTimeout(timer);
  });
})();

(() => {
  const filter = document.querySelector('.pf-filter');
  if (!filter) return;
  const entries = [...document.querySelectorAll('.pf-entry[data-kind]')];
  const buttons = [...filter.querySelectorAll('button')];
  const render = () => {
    const active = buttons.find(b => b.dataset.filter === location.hash.slice(1)) || buttons[0];
    buttons.forEach(button => button.setAttribute('aria-pressed',String(button === active)));
    entries.forEach(entry => { entry.hidden = active.dataset.filter !== 'all' && entry.dataset.kind !== active.dataset.filter; });
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    const next = b.dataset.filter === 'all' ? location.pathname + location.search : '#' + b.dataset.filter;
    if (b.getAttribute('aria-pressed') === 'true') return;
    history.pushState(null,'',next);
    render();
  }));
  window.addEventListener('popstate',render);
  window.addEventListener('hashchange',render);
  filter.hidden = false;
  render();
})();
