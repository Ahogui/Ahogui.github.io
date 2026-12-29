/* Fond animé : un flux de lignes lumineuses qui traverse tout le site */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'flux-bg';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  if (ctx) {
    document.documentElement.classList.add('flux');
    const small = matchMedia('(max-width: 700px)').matches;
    const DPR = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
    const N = small ? 18 : 30;
    let W = 0, H = 0, grad = null;
    const size = () => {
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#2f80ff');
      grad.addColorStop(0.55, '#7aa8ff');
      grad.addColorStop(1, '#e0303d');
    };
    size();
    addEventListener('resize', size);

    /* sections sombres : le flux y brille un peu plus fort */
    const dark = [...document.querySelectorAll('.hero, .band, .contact, footer')];
    let glow = 0;
    const darkness = y => {
      for (const el of dark) {
        const r = el.getBoundingClientRect();
        if (y >= r.top && y <= r.bottom) return 1;
      }
      return 0;
    };

    const draw = t => {
      const sy = scrollY;
      ctx.clearRect(0, 0, W, H);
      /* le flux ondule au fil du défilement */
      const cy = H * (0.52 + 0.22 * Math.sin(sy * 0.0016));
      glow += (darkness(cy) - glow) * 0.08;
      const amp = H * (small ? 0.08 : 0.1);
      const base = 0.16 + 0.34 * glow;
      ctx.strokeStyle = grad;
      ctx.lineWidth = small ? 1 : 1.1;
      const step = small ? 14 : 16;
      const ph = t * 0.00035 + sy * 0.0012;
      for (let i = 0; i < N; i++) {
        const f = i / (N - 1) - 0.5;
        ctx.globalAlpha = base * (1 - Math.abs(f) * 1.3);
        ctx.beginPath();
        for (let x = -step; x <= W + step; x += step) {
          const u = x / W;
          /* les lignes se resserrent puis s'écartent le long de l'écran */
          const spread = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * 3.2 + ph * 0.7))) * H * (small ? 0.16 : 0.2);
          const y = cy
            + Math.sin(u * 5.1 + ph + i * 0.045) * amp
            + Math.sin(u * 2.3 - ph * 0.6) * amp * 0.8
            + f * spread;
          x <= -step ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    if (reduce) {
      draw(0);
      let tk = false;
      addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; draw(0); }); } }, { passive: true });
      addEventListener('resize', () => draw(0));
    } else {
      let last = 0;
      const frame = t => {
        requestAnimationFrame(frame);
        if (document.hidden) return;
        if (small && t - last < 32) return; /* environ 30 images/s sur téléphone */
        last = t;
        draw(t);
      };
      requestAnimationFrame(frame);
    }
  }
}
