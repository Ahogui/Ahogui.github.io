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

  /* Position d'une section, sous l'en-tête fixe */
  const header = document.querySelector('header');
  const want = el => el ? Math.max(0, el.getBoundingClientRect().top + scrollY - (header ? header.offsetHeight : 60)) : 0;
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
  /* l'image du rideau se charge en avance, pour être prête au premier clic */
  addEventListener('load', () => { const im = new Image(); im.src = matchMedia('(min-width:900px)').matches ? 'images/rideau.webp' : 'images/rideau-s.webp'; });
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
