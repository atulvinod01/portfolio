import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover)').matches;
const hasGsap = !!window.gsap;
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

/* ---------- NSE status + IST clock ---------- */
// ponytail: ignores exchange holidays; add the NSE holiday list if it matters.
function market() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  const t = +p.hour * 60 + +p.minute, wd = p.weekday, weekday = !['Sat', 'Sun'].includes(wd);
  const open = weekday && t >= 555 && t < 930;
  $('#clock').textContent = `${p.hour}:${p.minute}:${p.second} IST`;
  $('#mk-dot').classList.toggle('open', open);
  $('#mk').textContent = open ? 'NSE open, closes 15:30'
    : weekday && t < 555 ? 'NSE closed, opens 09:15'
    : wd === 'Fri' || !weekday ? 'NSE closed, opens Mon 09:15' : 'NSE closed, opens 09:15 tomorrow';

  // footer countdown to the next open or close
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = t * 60 + +p.second;
  let left;
  if (open) left = 930 * 60 - now;
  else {
    let d = weekday && t < 555 ? 0 : 1;
    while (['Sat', 'Sun'].includes(days[(days.indexOf(wd) + d) % 7])) d++;
    left = d * 86400 + 555 * 60 - now;
  }
  const pad = n => String(n).padStart(2, '0');
  $('#cd').textContent = `${pad(left / 3600 | 0)}:${pad(left % 3600 / 60 | 0)}:${pad(left % 60)}`;
  $('#cd-l').textContent = open ? 'NSE closes in' : 'Next NSE open in';
}
market(); setInterval(market, 1000);

/* ---------- Monte Carlo ---------- */
const assets = [
  { name: 'Nifty 50', mu: .12, sd: .18 }, { name: 'US equities', mu: .11, sd: .17 },
  { name: 'Gold', mu: .08, sd: .14 }, { name: 'Govt bonds', mu: .07, sd: .04 },
];
const corr = [[1, .5, .05, .1], [.5, 1, .05, 0], [.05, .05, 1, 0], [.1, 0, 0, 1]];
const RF = .065, N = 2000;
function simulate() {
  const out = [];
  for (let k = 0; k < N; k++) {
    const w = assets.map(() => -Math.log(1 - Math.random()));
    const s = w.reduce((a, b) => a + b);
    let ret = 0, v = 0, hhi = 0;
    for (let i = 0; i < 4; i++) {
      w[i] /= s; ret += w[i] * assets[i].mu; hhi += w[i] * w[i];
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) v += w[i] * w[j] * assets[i].sd * assets[j].sd * corr[i][j];
    const vol = Math.sqrt(v);
    out.push({ w, ret, vol, div: 1 - hhi, sharpe: (ret - RF) / vol });
  }
  return out;
}

/* ---------- the pinned figure: 2,000 points that re-form for each project ---------- */
const pin = $('.pin'), stage = $('.stage'), ringEl = $('.pin .ring'), ringCircle = ringEl.querySelector('circle');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
pin.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0A0A0A, 9, 21);
const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
camera.position.set(0, 0, 12);
const group = new THREE.Group(); scene.add(group);

const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
  return new THREE.CanvasTexture(c);
})();
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: .07, map: dotTex, alphaTest: .5, vertexColors: true, sizeAttenuation: true }));
group.add(cloud);
const bestGeo = new THREE.BufferGeometry();
bestGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
const best = new THREE.Points(bestGeo, new THREE.PointsMaterial({ size: .26, map: dotTex, alphaTest: .5, color: 0xFFFFFF, fog: false, transparent: true }));
group.add(best);

const X = v => (v - .04) / .14 * 6 - 3, Y = r => (r - .07) / .05 * 4 - 2, Z = d => (d - .15) / .6 * 4 - 2;
const O = new THREE.Vector3(-3.2, -2.3, -2.3);
const ends = { x: new THREE.Vector3(3.4, -2.3, -2.3), y: new THREE.Vector3(-3.2, 2.4, -2.3), z: new THREE.Vector3(-3.2, -2.3, 2.4) };
const axisMat = new THREE.LineBasicMaterial({ color: 0x3A3936, transparent: true });
group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([O, ends.x, O, ends.y, O, ends.z]), axisMat));

// fixed-seed random so the figures look the same on every visit
const rand = (s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(7);
const jit = a => (rand() - .5) * a;
function shape(fill) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3); let i = 0;
  fill((x, y, z, c) => { if (i < N) { pos.set([x, y, z], i * 3); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c; i++; } });
  for (; i < N; i++) pos.set([0, 0, -60], i * 3); // spare points park beyond the fog
  return { pos, col };
}
const repeat = (n, f) => { for (let k = 0; k < n; k++) f(k); };

// Swing scanner: an illustrative pullback to the 20-day average, with entry, stop and a 2.5R target
const SC = (() => {
  const tx = t => -3.4 + t * .045, ma = t => -1.15 + .019 * t;
  const px = t => ma(t) + .08 + .42 * (.5 + .5 * Math.sin(2 * Math.PI * (t - 80) / 40)) + .035 * Math.sin(t * 1.7) + .025 * Math.sin(t * 2.9 + 1);
  const E = px(110), S = E - .45, G = E + 2.5 * .45, vol = Array.from({ length: 120 }, () => .1 + .4 * rand());
  const dash = () => (Math.floor(rand() * 12) * 2 + rand()) / 24;
  const s = shape(put => {
    repeat(800, () => { const t = rand() * 119; put(tx(t), px(t) + jit(.03), jit(.12), .95); });
    repeat(350, () => { const t = rand() * 120; put(tx(t), ma(t) + jit(.02), jit(.08), .38); });
    [[E, .9], [S, .5], [G, .9]].forEach(([lv, c]) => repeat(150, () => put(tx(110) + dash() * (3.2 - tx(110)), lv, jit(.06), c)));
    repeat(400, () => { const t = rand() * 120 | 0; put(tx(t) + jit(.02), -2.15 + rand() * vol[t], jit(.06), .22); });
  });
  s.R = 4.3;
  s.labels = [
    ['Illustration, not a real trade', 0, -2.6, 'c'],
    ['20-day average', -3.4, ma(0) - .3, 'l'],
    ['Entry', 3.2, E + .24, 'r'], ['Stop', 3.2, S + .24, 'r'], ['Target, 2.5R', 3.2, G + .3, 'r em'],
  ];
  return s;
})();

// Risk engine: the case study's example alert, its four risk drivers as bars
const RK = (() => {
  const x0 = -2.3, L = 4.6, h = .45, ys = [1, .1, -.8, -1.7], w = [.92, .64, .47, .22];
  const s = shape(put => {
    const fill = 1750, tot = w[0] + w[1] + w[2];
    w.slice(0, 3).forEach((wi, b) => repeat(Math.round(fill * wi / tot) , () => put(x0 + rand() * wi * L, ys[b] + jit(h), jit(.1), b ? .82 : 1)));
    const bw = w[3] * L;
    repeat(250, () => { // outlined bar: this driver lowers the risk
      let u = rand() * 2 * (bw + h), x, y;
      if (u < bw) { x = u; y = h / 2; } else if ((u -= bw) < h) { x = bw; y = h / 2 - u; } else if ((u -= h) < bw) { x = bw - u; y = -h / 2; } else { x = 0; y = -h / 2 + (u - bw); }
      put(x0 + x, ys[3] + y, jit(.04), .55);
    });
  });
  s.R = 3.3;
  s.labels = [
    ['Example alert, not real data', x0, 1.95, 'l'],
    ['Amount vs. history', x0, ys[0] + .48, 'l'], ['New device', x0, ys[1] + .48, 'l'],
    ['Login location', x0, ys[2] + .48, 'l'], ['Account age, lowers the risk', x0, ys[3] + .48, 'l'],
  ];
  return s;
})();

// Customer map: the RFM segment grid from the case study, recency along, frequency up
const CM = (() => {
  const SEG = ['lost lost sleep new new', 'lost lost sleep prom prom', 'hib need need pot pot', 'cant cant loyal champ champ', 'risk risk loyal champ champ'].map(r => r.split(' '));
  const B = { champ: 1, loyal: .72, pot: .58, prom: .45, new: .45, need: .32, sleep: .28, hib: .18, lost: .13, risk: .85, cant: .85 };
  const a = .8;
  const s = shape(put => SEG.forEach((row, f) => row.forEach((seg, r) => {
    const cx = -2 + r, cy = -2 + f;
    repeat(80, () => {
      if (seg === 'risk' || seg === 'cant') { // outlined, as in the case study
        const u = rand() * 4, side = u | 0, v = (u % 1 - .5) * a;
        const [x, y] = [[v, a / 2], [a / 2, v], [v, -a / 2], [-a / 2, v]][side];
        put(cx + x, cy + y, jit(.04), B[seg]);
      } else put(cx + jit(a), cy + jit(a), jit(.1), B[seg]);
    });
  })));
  s.R = 3.8;
  s.labels = [
    ['RFM segments, schematic', -2.4, 3.45, 'l'],
    ['At risk', -1.5, 2.95, 'c'], ['Champions', 1.5, 2.95, 'c em'],
    ['Lost', -1.5, -2.75, 'c'], ['New customers', 1.5, -2.75, 'c'],
    ['Frequency', -2.65, 0, 'r'], ['Recency', 0, -3.2, 'c'],
  ];
  return s;
})();

const CL = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), R: 3.2, labels: [] };
const SHAPES = [SC, RK, CL, CM];
const figL = SHAPES.map(s => s.labels.map(([t, x, y, cls]) => {
  const el = document.createElement('span'); el.className = 'fig-l ' + cls; el.textContent = t; pin.append(el);
  return { el, v: new THREE.Vector3(x, y, 0) };
}));

let pts = [], top, shapeNow = 2, morphing = 0;
const bestLocal = new THREE.Vector3();
const pct = x => (x * 100).toFixed(1) + '%';
const posA = geo.attributes.position.array, colA = geo.attributes.color.array;
const speed = Float32Array.from({ length: N }, () => .035 + .06 * rand()); // uneven speeds make the re-forming feel organic
function load() {
  pts = simulate();
  const sMin = Math.min(...pts.map(p => p.sharpe)), sMax = Math.max(...pts.map(p => p.sharpe));
  top = pts.reduce((a, b) => b.sharpe > a.sharpe ? b : a);
  pts.forEach((p, i) => {
    CL.pos.set([X(p.vol), Y(p.ret), Z(p.div)], i * 3);
    const s = (p.sharpe - sMin) / (sMax - sMin), c = .16 + .8 * s * s;
    CL.col[i * 3] = CL.col[i * 3 + 1] = CL.col[i * 3 + 2] = c;
  });
  if (shapeNow === 2) { posA.set(CL.pos); colA.set(CL.col); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; }
  bestLocal.set(X(top.vol), Y(top.ret), Z(top.div));
  bestGeo.attributes.position.array.set(bestLocal.toArray());
  bestGeo.attributes.position.needsUpdate = true;
  $('#o-s').textContent = $('#o-s2').textContent = top.sharpe.toFixed(2);
  $('#o-r').textContent = pct(top.ret);
  $('#o-v').textContent = pct(top.vol);
  $('#o-w').innerHTML = 'Best mix: ' + top.w.map((w, i) => `<b>${Math.round(w * 100)}%</b> ${assets[i].name}`).join(', ');
  drawMini();
}
function grow(dur = 1.6) {
  if (reduce || !hasGsap) { geo.setDrawRange(0, N); best.visible = true; $('#o-n').textContent = N.toLocaleString('en-IN'); return; }
  const o = { n: 0 }; best.visible = false;
  gsap.to(o, { n: N, duration: dur, ease: 'power2.out', onUpdate() { geo.setDrawRange(0, o.n | 0); $('#o-n').textContent = (o.n | 0).toLocaleString('en-IN'); }, onComplete() { best.visible = true; } });
}
function morph() {
  const t = SHAPES[shapeNow], k = reduce ? 1 : 0;
  let moving = false;
  for (let i = 0; i < N * 3; i++) {
    const s = k || speed[i / 3 | 0], dp = t.pos[i] - posA[i];
    if (dp > 1e-3 || dp < -1e-3) moving = true;
    posA[i] += dp * s; colA[i] += (t.col[i] - colA[i]) * s;
  }
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  if (!moving) morphing = 0;
}

// scenes: hero, then one per chapter. Each names its figure, where the ring sits (frame or focus) and how the figure moves
const SCENES = [
  { shape: 2, box: 'hero', ry: 0, ro: 1, lab: 1 },
  { shape: 0, box: 'chap', ro: .9 },
  { shape: 1, box: 'chap', ro: .6 },
  { shape: 2, box: 'chap', ry: -.25, ro: 1, focus: () => bestLocal, fr: .75 },
  { shape: 3, box: 'chap', ro: 1, focus: () => CHAMP, fr: 1.15 },
];
const CHAMP = new THREE.Vector3(1.5, 1.5, 0);
const fits = {};
const chaps = [...document.querySelectorAll('.chap')];
function sceneIdx() {
  const mid = innerHeight * .55; let i = 0;
  chaps.forEach((c, k) => { if (c.getBoundingClientRect().top < mid) i = k + 1; });
  return i;
}
// fit the figure into the free space: beside the name in the hero, beside the text in chapters
function fitBox(l, t, r, b) {
  const W = pin.clientWidth, H = pin.clientHeight, half = Math.tan(19 * Math.PI / 180) * camera.position.z;
  const rad = Math.max(50, Math.min(r - l, b - t) / 2);
  return { px: ((l + r) / W - 1) * half * camera.aspect, py: (1 - (t + b) / H) * half, s: rad / (H / 2) * half };
}
function layout() {
  const W = pin.clientWidth, H = pin.clientHeight, title = $('.hero .title'), sim = $('.hero .sim'), gap = 24;
  if (W < 820) {
    fits.hero = fitBox(gap, sim.offsetTop + sim.offsetHeight + 8, W - gap, title.offsetTop - 8);
    fits.chap = fitBox(gap, 64, W - gap, H * .46 - 8);
  } else {
    fits.hero = fitBox(title.offsetLeft + title.offsetWidth + gap, H * .1, sim.offsetLeft - gap, H * .92);
    fits.chap = fitBox(chaps[0].offsetWidth, H * .1, W - gap * 2, H * .9);
  }
}

// interaction
let rotY = -.55, rotX = .18, tY = rotY, tX = rotX, drag = null, stageVisible = true;
renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry: tY, rx: tX }; });
addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => {
  if (!drag) return;
  tY = drag.ry + (e.clientX - drag.x) * .006;
  if (e.pointerType === 'mouse') tX = Math.max(-.6, Math.min(.8, drag.rx + (e.clientY - drag.y) * .004));
});
new IntersectionObserver(([e]) => stageVisible = e.isIntersecting).observe(stage);

const labels = { x: $('#ax-x'), y: $('#ax-y'), z: $('#ax-z') }, bestL = $('#best-l'), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const toScreen = (v, out) => { v.project(camera); out.x = (v.x + 1) / 2 * pin.clientWidth; out.y = (1 - v.y) / 2 * pin.clientHeight; return out; };
function place(el, vec) {
  const p = toScreen(v3.copy(vec).applyMatrix4(group.matrixWorld), {});
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
}
const RING_PX = innerWidth < 820 ? 3.5 : 5;
let lastRing = '';
function placeRing() {
  v3.set(cur.ax, cur.ay, cur.az).applyMatrix4(group.matrixWorld);
  v4.copy(v3).x += cur.ar * group.scale.x;
  const c = toScreen(v3, {}), e = toScreen(v4, {}), px = Math.abs(e.x - c.x);
  const key = `${c.x | 0},${c.y | 0},${px | 0}`;
  if (key !== lastRing) {
    lastRing = key;
    ringEl.style.width = ringEl.style.height = px * 2 + 'px';
    ringEl.style.transform = `translate(${c.x - px}px, ${c.y - px}px)`;
    ringCircle.style.strokeWidth = (RING_PX / Math.max(px, 1) * 50).toFixed(3); // keep ~5px on screen
  }
  ringEl.style.opacity = cur.ro;
}
function target(i) {
  const s = SCENES[i], f = fits[s.box], sh = SHAPES[s.shape], a = s.focus ? s.focus() : null;
  return { px: f.px, py: f.py, sc: f.s / sh.R, ry: s.ry || 0, ro: s.ro, lab: s.lab || 0, cloud: s.shape === 2 ? 1 : 0,
    ax: a ? a.x : 0, ay: a ? a.y : 0, az: a ? a.z : 0, ar: a ? s.fr : sh.R };
}
function resize() {
  const w = pin.clientWidth, h = pin.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // fit the cloud's ~8.6-unit width on narrow screens
  camera.position.z = Math.max(12, 4.4 / (Math.tan(19 * Math.PI / 180) * camera.aspect));
  cloud.material.size = .07 * camera.position.z / 12; best.material.size = .26 * camera.position.z / 12; // same on-screen size at any distance
  scene.fog.near = camera.position.z - 3; scene.fog.far = camera.position.z + 9; // depth fade relative to the camera
  camera.updateProjectionMatrix();
  layout();
  lastRing = '';
}
addEventListener('resize', resize); resize();
document.fonts?.ready.then(resize); // the name's width depends on the web font
load();
const cur = target(0), wt = SHAPES.map((_, k) => k === 2 ? 1 : 0);
(function frame(now) {
  requestAnimationFrame(frame);
  if (!stageVisible) return;
  const i = sceneIdx(), t = target(i), k = reduce ? 1 : .045;
  if (SCENES[i].shape !== shapeNow) { shapeNow = SCENES[i].shape; morphing = 1; }
  if (morphing) morph();
  for (const key in t) cur[key] += (t[key] - cur[key]) * k;
  wt.forEach((w, j) => wt[j] += ((j === shapeNow ? 1 : 0) - w) * k);
  if (!drag && !reduce) tY += .0014;
  rotY += (tY - rotY) * .08; rotX += (tX - rotX) * .08;
  // the cloud turns in 3D; flat figures face the camera with a slow sway
  const sway = reduce ? 0 : .22 * Math.sin((now || 0) / 2600);
  group.rotation.set(rotX * cur.cloud + .06 * (1 - cur.cloud), (rotY + cur.ry) * cur.cloud + sway * (1 - cur.cloud), 0);
  group.position.set(cur.px, cur.py, 0);
  group.scale.setScalar(cur.sc);
  group.updateMatrixWorld();
  for (const key in ends) { place(labels[key], ends[key]); labels[key].style.opacity = cur.lab; }
  axisMat.opacity = (.35 + .65 * cur.lab) * cur.cloud;
  best.material.opacity = cur.cloud;
  const showBest = best.visible && cur.cloud > .5 && (cur.lab > .05 || i === 3);
  bestL.style.display = showBest ? '' : 'none';
  if (showBest) { place(bestL, bestLocal); bestL.style.opacity = Math.max(cur.lab, i === 3 ? 1 : 0); }
  figL.forEach((ls, j) => ls.forEach(l => {
    const on = wt[j] > .02;
    l.el.style.display = on ? '' : 'none';
    if (on) { place(l.el, l.v); l.el.style.opacity = wt[j] * wt[j]; }
  }));
  placeRing();
  renderer.render(scene, camera);
})();

$('#rerun').addEventListener('click', () => { load(); grow(1.1); });

/* ---------- mini scatter for the portfolio case ---------- */
function drawMini() {
  const W = 600, H = 380, sx = v => 40 + (v - .03) / .16 * (W - 60), sy = r => H - 30 - (r - .065) / .06 * (H - 50);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Volatility against return for the simulated portfolios, best Sharpe ringed."><g fill="#ECE9E3" fill-opacity=".35">`;
  pts.forEach((p, i) => { if (i % 2 === 0) s += `<circle cx="${sx(p.vol).toFixed(1)}" cy="${sy(p.ret).toFixed(1)}" r="2"/>`; });
  s += `</g><circle cx="${sx(top.vol)}" cy="${sy(top.ret)}" r="4" fill="#fff"/><circle cx="${sx(top.vol)}" cy="${sy(top.ret)}" r="14" fill="none" stroke="#fff" stroke-width="2"/>`;
  s += `<text x="${W - 20}" y="${H - 8}" text-anchor="end" font-size="13" fill="#8A8781">Volatility</text><text x="40" y="16" font-size="13" fill="#8A8781">Return</text></svg>`;
  $('#mini').innerHTML = s;
}

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && window.Lenis && hasGsap) {
  lenis = new Lenis({ lerp: .09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = document.querySelector(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(t === $('#top') ? 0 : t, { duration: 1.4 }) : t.scrollIntoView();
}));

/* ---------- case studies ---------- */
document.querySelectorAll('[data-case]').forEach(btn => {
  const dlg = document.getElementById(btn.dataset.case);
  btn.addEventListener('click', () => { dlg.showModal(); dlg.scrollTop = 0; lenis?.stop(); });
});
document.querySelectorAll('dialog.case').forEach(d => {
  d.querySelector('.x').addEventListener('click', () => d.close());
  d.addEventListener('close', () => lenis?.start());
});

/* ---------- intro + scroll motion ---------- */
// split text into words and letters for the blur-in; screen readers get the plain text
function split(el) {
  const text = el.textContent;
  el.textContent = '';
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text;
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach((w, i) => {
    if (i) vis.append(' ');
    const ws = document.createElement('span'); ws.className = 'sw';
    for (const c of w) { const cs = document.createElement('span'); cs.className = 'sc'; cs.textContent = c; ws.append(cs); }
    vis.append(ws);
  });
  el.append(sr, vis);
  return vis.querySelectorAll('.sc');
}
const blurIn = { yPercent: 55, opacity: 0, filter: 'blur(10px)' };

let seen = false;
try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (e) {}

if (!hasGsap || reduce) {
  $('.loader').remove(); grow();
} else {
  const nameChars = [...split($('.name .l1')), ...split($('.name .l2'))];
  const tl = gsap.timeline();
  geo.setDrawRange(0, 0); best.visible = false; // the cloud grows in with the intro
  if (!seen) {
    const c = { n: 0 };
    lenis?.stop();
    tl.to(c, { n: N, duration: 1.6, ease: 'power3.inOut', onUpdate() { $('.loader .count').textContent = (c.n | 0).toLocaleString('en-IN'); } })
      .to('.loader', { autoAlpha: 0, duration: .7, ease: 'power2.inOut', onComplete() { $('.loader').remove(); lenis?.start(); } }, '+=.2');
  } else $('.loader').remove();
  tl.fromTo('.pin .ring circle', { strokeDashoffset: 308 }, { strokeDashoffset: 0, duration: 2.4, ease: 'power3.inOut' }, seen ? 0 : '-=.15')
    .add(() => grow(), '<.2')
    .from(nameChars, { ...blurIn, duration: 1.2, stagger: .05, ease: 'expo.out' }, '<.3')
    .from('.hero .intro, .hero .sim, .hud', { autoAlpha: 0, y: 14, filter: 'blur(6px)', duration: .9, stagger: .08, ease: 'power3.out' }, '<.4');

  // hero dissolves as the first chapter arrives
  gsap.to('.hero', { autoAlpha: 0, filter: 'blur(8px)', yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '55% top', scrub: true } });

  // chapters: title letters blur in, then the rest
  chaps.forEach(ch => {
    const t = gsap.timeline({ scrollTrigger: { trigger: ch, start: 'top 62%' } });
    t.from(split(ch.querySelector('h3')), { ...blurIn, duration: 1, stagger: .03, ease: 'expo.out' })
      .from(ch.querySelectorAll('.kick, .lede, .facts > div, .acts'), { autoAlpha: 0, y: 18, filter: 'blur(6px)', duration: .9, stagger: .08, ease: 'power3.out' }, '<.15');
  });

  gsap.utils.toArray('.sec-head').forEach(el => gsap.from(el, { autoAlpha: 0, y: 16, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  gsap.from('tbody tr', { autoAlpha: 0, y: 12, duration: .6, stagger: .04, ease: 'power2.out', scrollTrigger: { trigger: 'table', start: 'top 85%' } });
  gsap.from('.about .cols p', { autoAlpha: 0, y: 20, filter: 'blur(6px)', duration: .9, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.about .cols', start: 'top 85%' } });

  // closing scene: the halo returns behind "Let's talk"
  const ct = gsap.timeline({ scrollTrigger: { trigger: '.talk', start: 'top 75%' } });
  ct.fromTo('.talk .ring circle', { strokeDashoffset: 308 }, { strokeDashoffset: 0, duration: 2.2, ease: 'power3.inOut' })
    .from(split($('.contact .big')), { ...blurIn, duration: 1.2, stagger: .04, ease: 'expo.out' }, '<.2');
  gsap.from('footer .end', { yPercent: 30, autoAlpha: 0, filter: 'blur(10px)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: 'footer', start: 'top 85%' } });

  // statement lights up word by word as you scroll through it
  const st = $('#statement');
  st.innerHTML = st.textContent.split(' ').map(w => `<span class="wd">${w}</span>`).join(' ');
  gsap.fromTo('#statement .wd', { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true } });
}
