/* Fond animé : un flux de lignes lumineuses qui traverse tout le site.
   Deux toiles : une derrière le contenu pour les sections claires,
   une devant, en mode « screen », limitée aux sections sombres (elle y brille sans gêner le texte). */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = cls => { const c = document.createElement('canvas'); c.className = 'flux-bg ' + cls; c.setAttribute('aria-hidden', 'true'); return c; };
  const back = mk('back'), front = mk('front');
  const bx = back.getContext('2d'), fx = front.getContext('2d');
  if (bx && fx && typeof Path2D === 'function') {
    document.body.prepend(back);
    document.body.append(front);
    const small = matchMedia('(max-width: 700px)').matches;
    const DPR = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
    const N = small ? 18 : 30;
    let W = 0, H = 0, gb = null, gf = null;
    const size = () => {
      W = innerWidth; H = innerHeight;
      for (const [c, x] of [[back, bx], [front, fx]]) {
        c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
        x.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      gb = bx.createLinearGradient(0, 0, W, 0);
      gb.addColorStop(0, '#1f6fe5'); gb.addColorStop(0.55, '#5b8fe8'); gb.addColorStop(1, '#c1121f');
      gf = fx.createLinearGradient(0, 0, W, 0);
      gf.addColorStop(0, '#3d8bff'); gf.addColorStop(0.55, '#9fc1ff'); gf.addColorStop(1, '#ff4d5a');
    };
    size();
    addEventListener('resize', size);
    const darkEls = [...document.querySelectorAll('.hero, .band, .contact, footer')];

    const draw = t => {
      const sy = scrollY;
      bx.clearRect(0, 0, W, H); fx.clearRect(0, 0, W, H);
      const cy = H * (0.52 + 0.22 * Math.sin(sy * 0.0016));
      const amp = H * (small ? 0.08 : 0.1);
      const step = small ? 14 : 16;
      const ph = t * 0.00035 + sy * 0.0012;
      /* zones sombres visibles à l'écran */
      const zones = [];
      for (const el of darkEls) {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < H) zones.push([r.top, r.bottom]);
      }
      fx.save();
      if (zones.length) { fx.beginPath(); for (const [a, b] of zones) fx.rect(0, a, W, b - a); fx.clip(); }
      bx.strokeStyle = gb; fx.strokeStyle = gf;
      bx.lineWidth = fx.lineWidth = small ? 1 : 1.1;
      for (let i = 0; i < N; i++) {
        const f = i / (N - 1) - 0.5;
        const fade = 1 - Math.abs(f) * 1.3;
        const p = new Path2D();
        for (let x = -step; x <= W + step; x += step) {
          const u = x / W;
          const spread = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * 3.2 + ph * 0.7))) * H * (small ? 0.16 : 0.2);
          const y = cy + Math.sin(u * 5.1 + ph + i * 0.045) * amp + Math.sin(u * 2.3 - ph * 0.6) * amp * 0.8 + f * spread;
          x <= -step ? p.moveTo(x, y) : p.lineTo(x, y);
        }
        bx.globalAlpha = 0.2 * fade; bx.stroke(p);
        if (zones.length) { fx.globalAlpha = 0.55 * fade; fx.stroke(p); }
      }
      fx.restore();
      bx.globalAlpha = 1;
    };

    if (reduce) {
      draw(0);
      let tk = false;
      const re = () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; draw(0); }); } };
      addEventListener('scroll', re, { passive: true });
      addEventListener('resize', re);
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
