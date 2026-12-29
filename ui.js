{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Entrées discrètes au défilement */
  const items = document.querySelectorAll('.rv');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => {
      /* décalage en cascade dans chaque grille */
      const grid = el.classList.contains('card') || el.classList.contains('tool') || el.classList.contains('gal-item') || el.classList.contains('step');
      const idx = grid ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.transitionDelay = (grid ? (idx % 3) * 110 : 0) + 'ms';
      io.observe(el);
    });
    document.querySelectorAll('.chips li').forEach((li, i) => { li.style.transitionDelay = (i * 45) + 'ms'; });
  }

  /* Cartes qui s'inclinent au survol (souris seulement) */
  if (finePointer && !reduce) {
    for (const el of document.querySelectorAll('.tilt')) {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transitionDelay = '0ms';
        el.style.transform = `rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateZ(8px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    }
  }

  /* Captures d'écran : montrées seulement quand l'image existe */
  for (const img of document.querySelectorAll('.shot img')) {
    const box = img.parentElement;
    /* L'image reste visible (une image cachée en chargement différé ne se charge jamais) ; on retire seulement celles qui manquent */
    if (img.complete && !img.naturalWidth) box.remove();
    else img.addEventListener('error', () => box.remove());
  }

  /* Sections empilées */
  const main = document.querySelector('main');
  const secs = main ? [...main.querySelectorAll(':scope > section')] : [];
  if (!reduce && secs.length > 1 && CSS.supports('position', 'sticky')) {
    document.documentElement.classList.add('stacked');
    secs.forEach((s, i) => { s.style.zIndex = i + 1; });
    const tops = () => {
      const H = innerHeight;
      secs.forEach(s => { s.style.top = Math.min(60, H - s.offsetHeight) + 'px'; });
    };
    tops();
    addEventListener('resize', tops);
    if ('ResizeObserver' in window) new ResizeObserver(tops).observe(main);
    let ticking = false;
    const dim = () => {
      ticking = false;
      const H = innerHeight;
      for (let i = 0; i < secs.length - 1; i++) {
        const t = secs[i + 1].getBoundingClientRect().top;
        const k = Math.min(1, Math.max(0, (H - t) / H));
        secs[i].style.setProperty('--dim', (k * 0.4).toFixed(3));
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(dim); } }, { passive: true });
    dim();
  }

  /* Galerie : les captures défilent à l'horizontale pendant qu'on descend */
  const gallery = document.querySelector('.gallery');
  const gal = gallery && gallery.querySelector('.gal');
  if (gal && !reduce && CSS.supports('position', 'sticky')) {
    const pin = document.createElement('div');
    pin.className = 'hz-pin';
    const bar = document.createElement('div');
    bar.className = 'hz-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.append(document.createElement('i'));
    while (gallery.firstChild) pin.append(gallery.firstChild);
    pin.append(bar);
    gallery.append(pin);
    gallery.classList.add('hz');
    gal.querySelectorAll('.gal-item').forEach(f => { f.style.transitionDelay = '0ms'; });
    let T = 60, dist = 0;
    const size = () => {
      const H = innerHeight;
      gal.style.transform = 'none';
      dist = Math.max(0, gal.scrollWidth - pin.clientWidth);
      const ph = pin.offsetHeight;
      T = Math.max(60, Math.round((H + 60 - ph) / 2));
      pin.style.top = T + 'px';
      gallery.style.height = (ph + Math.round(dist * 0.65)) + 'px';
      move();
    };
    const move = () => {
      const r = gallery.getBoundingClientRect();
      const span = r.height - pin.offsetHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (T - r.top) / span)) : 0;
      gal.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      bar.style.setProperty('--p', p.toFixed(3));
    };
    let tick = false;
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; move(); }); } }, { passive: true });
    addEventListener('resize', size);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(gal);
    /* charger les captures avant qu'elles n'entrent par le côté */
    if ('IntersectionObserver' in window) {
      const pre = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) { gal.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); pre.disconnect(); }
      }, { rootMargin: '100% 0px' });
      pre.observe(gallery);
    }
    size();
  }

  /* Position d'une section dans la page, sans tenir compte de l'empilement :
     un repère invisible est posé juste avant chaque section */
  const marks = new Map();
  secs.forEach(sec => {
    const m = document.createElement('i');
    m.className = 'mark';
    m.setAttribute('aria-hidden', 'true');
    sec.before(m);
    marks.set(sec, m);
  });
  const naturalTop = el => {
    const m = marks.get(el);
    if (m) return m.getBoundingClientRect().top + scrollY - (el === secs[0] ? 0 : 28);
    return el.getBoundingClientRect().top + scrollY;
  };
  const want = el => el ? Math.max(0, naturalTop(el) - (el === secs[0] ? 0 : 60)) : 0;
  let hold = null, holdUntil = 0;
  const go = (el, smooth) => {
    scrollTo({ top: want(el), behavior: smooth ? 'smooth' : 'instant' });
    /* la page peut encore bouger un instant (images, polices) : on garde la cible en place 1,5 s */
    hold = el; holdUntil = performance.now() + 1500;
    const keep = () => {
      if (hold !== el || performance.now() > holdUntil) return;
      const y = want(el);
      if (Math.abs(y - scrollY) > 2) scrollTo({ top: y, behavior: 'instant' });
      requestAnimationFrame(keep);
    };
    requestAnimationFrame(keep);
  };
  const release = () => { hold = null; };
  addEventListener('wheel', release, { passive: true });
  addEventListener('touchstart', release, { passive: true });
  addEventListener('keydown', release);

  /* Rideau au clic du menu */
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  const word = document.createElement('span');
  curtain.append(word);
  document.body.append(curtain);
  let busy = false;
  for (const a of document.querySelectorAll('a[href^="#"]')) {
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const id = a.getAttribute('href').slice(1);
      const el = id === 'top' ? null : document.getElementById(id);
      if (id !== 'top' && !el) return;
      e.preventDefault();
      history.pushState(null, '', '#' + id);
      if (reduce || busy) { go(el, false); return; }
      busy = true;
      const nav = document.querySelector('header nav a[href="#' + id + '"]');
      word.textContent = id === 'top' ? 'Accueil' : (nav ? nav.textContent : (el.querySelector('h2') || a).textContent.trim().split(' ').slice(0, 3).join(' '));
      curtain.classList.remove('leave');
      void curtain.offsetWidth;
      curtain.classList.add('cover');
      setTimeout(() => {
        go(el, false);

        if (el) { const f = el.querySelector('h2'); if (f) f.setAttribute('tabindex', '-1'), f.focus({ preventScroll: true }); }
        setTimeout(() => {
          curtain.classList.add('leave');
          curtain.classList.remove('cover');
          setTimeout(() => { curtain.classList.remove('leave'); busy = false; }, 650);
        }, 260);
      }, 520);
    });
  }
}
