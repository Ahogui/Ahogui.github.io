import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const stage = document.getElementById('stage');
const hero = document.getElementById('hero');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const conn = navigator.connection || {};
const lowPower = (conn.saveData || /(^|-)(2g|3g)$/.test(conn.effectiveType || '') || (navigator.hardwareConcurrency || 8) <= 4);

function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (stage && !lowPower && webgl()) {
  try { start(); } catch (e) { fallback(); }
}

/* En cas d'erreur, on revient au schéma simple */
function fallback() {
  document.documentElement.classList.remove('voyage');
  stage.classList.remove('loading3d', 'is3d');
  stage.querySelectorAll('canvas, .lbl').forEach(n => n.remove());
  const intro = hero.querySelector('.wrap > div');
  if (intro) intro.removeAttribute('style');
  hero.querySelectorAll('.voyage-veil').forEach(n => n.remove());
}

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  /* Voyage : la scène occupe l'écran et la caméra la traverse au défilement */
  const voyage = !reduce;
  const intro = hero.querySelector('.wrap > div');
  const veil = document.createElement('div');
  veil.className = 'voyage-veil';
  veil.setAttribute('aria-hidden', 'true');
  hero.querySelector('.wrap').append(veil);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.prepend(renderer.domElement);
  stage.classList.add('loading3d');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const look = new THREE.Vector3(0, 0.1, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(5, 7, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fb0ff, 2.2);
  rim.position.set(-6, 2, -6);
  scene.add(rim);

  /* Ombre de contact sous l'objet */
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const g = sc.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.6)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 6.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.75;
  scene.add(shadow);

  /* La pile : trois plaques arrondies (API, Web, Mobile) */
  const rig = new THREE.Group();
  scene.add(rig);
  const root = new THREE.Group();
  rig.add(root);
  const stack = new THREE.Group();
  root.add(stack);

  function slabGeometry(w, d, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 14 });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return geo;
  }
  const geo = slabGeometry(3, 2.1, 0.32);
  const layers = [
    { name: 'API', sub: 'données et serveur', color: 0x0b4f8a, rough: 0.28 },
    { name: 'Web', sub: 'plateformes et consoles', color: 0xe9edf3, rough: 0.22 },
    { name: 'Mobile', sub: 'applications', color: 0xc1121f, rough: 0.26 }
  ].map((l, i) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: l.color, roughness: l.rough, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
    const m = new THREE.Mesh(geo, mat);
    stack.add(m);
    const el = label('lbl layer', l.name, l.sub);
    return { m, el, i };
  });

  /* Projets en orbite */
  const orbit = new THREE.Group();
  root.add(orbit);
  const R = 3.05;
  const ringPts = [];
  for (let i = 0; i <= 120; i++) {
    const a = i / 120 * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R));
  }
  orbit.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts),
    new THREE.LineBasicMaterial({ color: 0x8cc4ff, transparent: true, opacity: 0.28 })));
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  const sphere = new THREE.SphereGeometry(0.16, 28, 18);
  /* zone de clic plus large que la perle, invisible */
  const hitGeo = new THREE.SphereGeometry(0.5, 12, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const projects = [
    ['Parkinou', 'stationnement', 'p-parkinou'], ['Wadjoo', 'livraison de colis', 'p-wadjoo'], ['Plan and Play', '5 applis reliées', 'p-planplay'],
    ['VOSTIQ', 'publication programmée', 'p-vostiq'], ['Bot Telegram', 'assistant IA', 'p-telegram'], ['Pont-bascule', 'gestion de carrière', 'p-pont']
  ].map(([name, sub, id], i) => {
    const a = i / 6 * Math.PI * 2;
    const m = new THREE.Mesh(sphere, pearl.clone());
    m.position.set(Math.cos(a) * R, (i % 2 ? 0.35 : -0.35), Math.sin(a) * R);
    m.userData.id = id;
    orbit.add(m);
    const hit = new THREE.Mesh(hitGeo, hitMat);
    m.add(hit);
    const el = label('lbl', name, sub);
    el.dataset.id = id;
    return { m, hit, el, glow: 0 };
  });
  const hits = projects.map(p => p.hit);

  function label(cls, name, sub) {
    const el = document.createElement('div');
    el.className = cls;
    const b = document.createElement('b'); b.textContent = name;
    const s = document.createElement('span'); s.textContent = sub;
    el.append(b, s);
    stage.append(el);
    return el;
  }

  /* Taille */
  let w = 0, h = 0, narrow = false;
  function size() {
    w = stage.clientWidth; h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = w < 760;
    camera.fov = narrow ? 36 : 30;
    camera.position.set(0, 2.1, narrow ? 15 : 13.2);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(stage);
  size();

  /* Glisser pour tourner */
  let drag = false, lastX = 0, spinTarget = 0, spin = 0, downX = 0, downY = 0;
  stage.addEventListener('pointerdown', e => { drag = true; lastX = downX = e.clientX; downY = e.clientY; });
  addEventListener('pointerup', () => { drag = false; });
  addEventListener('pointercancel', () => { drag = false; });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    spinTarget += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
  });

  /* Survol et clic sur les projets */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  function pick(e) {
    const r = stage.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const lbl = e.target.closest && e.target.closest('.lbl[data-id]');
    if (lbl) return projects.find(p => p.el === lbl);
    const hit = ray.intersectObjects(hits, false)[0];
    return hit ? projects.find(p => p.hit === hit.object) : null;
  }
  function setHover(p) {
    if (p === hovered) return;
    if (hovered) hovered.el.classList.remove('on');
    hovered = p;
    if (p) p.el.classList.add('on');
    stage.style.cursor = p ? 'pointer' : '';
  }
  stage.addEventListener('pointermove', e => { if (!drag && e.pointerType === 'mouse') setHover(pick(e)); });
  stage.addEventListener('pointerleave', () => setHover(null));
  stage.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const p = pick(e);
    if (!p) return;
    const card = document.getElementById(p.m.userData.id);
    if (!card) return;
    if (e.pointerType !== 'mouse') { setHover(p); setTimeout(() => setHover(null), 600); }
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    clearTimeout(card._fl); card._fl = setTimeout(() => card.classList.remove('flash'), 2600);
  });

  /* Parallaxe : la scène suit doucement la souris */
  const pointer = { x: 0, y: 0 };
  const fine = matchMedia('(pointer: fine)').matches;
  if (fine && !reduce) addEventListener('pointermove', e => {
    pointer.x = e.clientX / innerWidth * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  }, { passive: true });

  /* Défilement : les couches s'écartent */
  let scrollP = 0;
  function onScroll() {
    const r = hero.getBoundingClientRect();
    const track = voyage ? hero.offsetHeight - innerHeight : r.height * 0.7;
    scrollP = Math.min(1, Math.max(0, -r.top / Math.max(1, track)));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);

  const clock = new THREE.Clock();
  const v = new THREE.Vector3(), camPos = new THREE.Vector3();
  let gap = 0.5, tilt = 0.32, shown = false, jp = 0, layerVis = 1, projVis = 1;
  const damp = THREE.MathUtils.damp, lerp = THREE.MathUtils.lerp;
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  let lastIntro = -1, lastVeil = -1;

  function place() {
    camera.getWorldPosition(camPos);
    const centerDist = camPos.distanceTo(look);
    for (const p of projects) {
      p.m.getWorldPosition(v);
      const behind = v.distanceTo(camPos) > centerDist + 0.6;
      v.project(camera);
      p.el.style.left = ((v.x + 1) / 2 * w) + 'px';
      p.el.style.top = ((1 - v.y) / 2 * h + 14) + 'px';
      p.el.style.opacity = (v.z > 1 ? 0 : behind ? 0.3 : 1) * projVis;
      p.el.style.visibility = projVis < 0.02 || v.z > 1 ? 'hidden' : '';
    }
    for (const l of layers) {
      v.set(1.75, l.m.position.y, 0);
      v.applyMatrix4(root.matrixWorld);
      v.project(camera);
      l.el.style.left = ((v.x + 1) / 2 * w) + 'px';
      l.el.style.top = ((1 - v.y) / 2 * h) + 'px';
      l.el.style.opacity = layerVis;
      l.el.style.visibility = layerVis < 0.02 ? 'hidden' : '';
    }
  }

  let broken = false;
  function frame() {
    if (broken) return;
    requestAnimationFrame(frame);
    try { step(); } catch (e) { broken = true; fallback(); }
  }
  function step() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    const t = clock.elapsedTime;
    if (!reduce && !drag) spinTarget += dt * 0.18;
    spin = damp(spin, spinTarget, 6, dt);
    jp = voyage ? damp(jp, scrollP, 7, dt) : 0;
    const a = sm(0, 0.3, jp), b = sm(0.3, 0.75, jp), c = sm(0.72, 1, jp);
    gap = damp(gap, voyage ? 0.5 + sm(0, 0.4, jp) * 1.2 : 0.5, 5, dt);
    tilt = damp(tilt, 0.32 * (1 - a), 5, dt);
    layers.forEach(l => { l.m.position.y = (l.i - 1) * gap; });
    stack.rotation.y = spin;
    orbit.rotation.y = -spin * 0.6 + (reduce ? 0 : t * 0.05);
    root.rotation.x = tilt * 0.35;
    root.position.y = reduce ? 0 : Math.sin(t * 1.1) * 0.08 * (1 - a);
    rig.rotation.y = damp(rig.rotation.y, pointer.x * 0.35 * (1 - a), 4, dt);
    rig.rotation.x = damp(rig.rotation.x, -pointer.y * 0.2 * (1 - a), 4, dt);
    if (voyage) {
      /* trajet : recul -> plongée entre les couches Web et Mobile -> sortie vers les projets */
      const yMid = gap / 2;
      const d0 = narrow ? 19 : 13.2;
      const z = lerp(lerp(d0, 9, a), 1.2, b) - c * 7;
      camera.position.set(0, lerp(lerp(2.1, 1.5, a), yMid, b), z);
      look.set(0, lerp(0.1, yMid, b), lerp(0, -5, b) - c * 7);
      camera.lookAt(look);
      const o = 1 - a;
      camera.setViewOffset(w, h, narrow ? 0 : -0.22 * w * o, narrow ? -0.26 * h * o : 0, w, h);
      camera.updateProjectionMatrix();
      layerVis = 1 - sm(0.06, 0.22, jp);
      projVis = 1 - sm(0.4, 0.58, jp);
      const io = 1 - sm(0.04, 0.28, jp);
      if (Math.abs(io - lastIntro) > 0.002) {
        lastIntro = io;
        intro.style.opacity = io;
        intro.style.transform = 'translateY(' + (-a * (narrow ? 45 : 8)) + 'vh)';
        intro.style.pointerEvents = io < 0.2 ? 'none' : '';
      }
      const vv = sm(0.86, 1, jp);
      if (Math.abs(vv - lastVeil) > 0.002) { lastVeil = vv; veil.style.opacity = vv; }
    }
    for (const p of projects) {
      p.glow = damp(p.glow, p === hovered ? 1 : 0, 10, dt);
      p.m.material.emissive.setRGB(0.75 * p.glow, 0.07 * p.glow, 0.12 * p.glow);
      p.m.scale.setScalar(1 + p.glow * 0.45);
    }
    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      if (voyage) document.documentElement.classList.add('voyage');
      requestAnimationFrame(() => { stage.classList.add('is3d'); onScroll(); });
    }
    root.updateMatrixWorld();
    place();
  }
  frame();
}
