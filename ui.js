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
    items.forEach((el, i) => {
      el.style.transitionDelay = (el.classList.contains('card') || el.classList.contains('tool') ? (i % 3) * 90 : 0) + 'ms';
      io.observe(el);
    });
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
}
