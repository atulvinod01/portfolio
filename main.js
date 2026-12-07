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

/* ---------- 3D cloud, pinned behind hero and chapters ---------- */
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
const best = new THREE.Points(bestGeo, new THREE.PointsMaterial({ size: .26, map: dotTex, alphaTest: .5, color: 0xFFFFFF, fog: false }));
group.add(best);

const X = v => (v - .04) / .14 * 6 - 3, Y = r => (r - .07) / .05 * 4 - 2, Z = d => (d - .15) / .6 * 4 - 2;
const O = new THREE.Vector3(-3.2, -2.3, -2.3);
const ends = { x: new THREE.Vector3(3.4, -2.3, -2.3), y: new THREE.Vector3(-3.2, 2.4, -2.3), z: new THREE.Vector3(-3.2, -2.3, 2.4) };
const axisMat = new THREE.LineBasicMaterial({ color: 0x3A3936, transparent: true });
group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([O, ends.x, O, ends.y, O, ends.z]), axisMat));

let pts = [], top;
const bestLocal = new THREE.Vector3();
const pct = x => (x * 100).toFixed(1) + '%';
function load() {
  pts = simulate();
  const pos = geo.attributes.position.array, col = geo.attributes.color.array;
  const sMin = Math.min(...pts.map(p => p.sharpe)), sMax = Math.max(...pts.map(p => p.sharpe));
  top = pts.reduce((a, b) => b.sharpe > a.sharpe ? b : a);
  pts.forEach((p, i) => {
    pos[i * 3] = X(p.vol); pos[i * 3 + 1] = Y(p.ret); pos[i * 3 + 2] = Z(p.div);
    const s = (p.sharpe - sMin) / (sMax - sMin), c = .16 + .8 * s * s;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
  });
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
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

// one camera view per scene: hero, then each chapter. px/py/pz move the cloud,
// ry turns it, ring scales the halo, ro is halo opacity, focus moves the halo onto the best portfolio, lab shows axis labels
const view = (px, py, pz, ry, ring, ro, focus, lab) => ({ px, py, pz, ry, ring, ro, focus, lab });
const VIEWS = {
  wide: [view(.3, .55, 0, 0, 1, 1, 0, 1), view(2.9, .1, 1, .6, 1.1, .9, 0, 0), view(2.7, 0, 2, 1.6, .95, .5, 0, 0), view(2.5, 0, 2.6, -.25, 1, 1, 1, 0), view(2.9, .1, .5, 3.2, 1.15, .8, 0, 0)],
  narrow: [view(0, .45, 0, 0, 1, 1, 0, 1), view(0, 3.7, .8, .6, .85, .8, 0, 0), view(0, 3.7, 1, 1.6, .8, .5, 0, 0), view(0, 3.5, 1.4, -.25, 1, 1, 1, 0), view(0, 3.7, .8, 3.2, .85, .8, 0, 0)],
};
let views = VIEWS.wide;
const cur = { ...views[0] };
const chaps = [...document.querySelectorAll('.chap')];
function scene_() {
  const mid = innerHeight * .55; let i = 0;
  chaps.forEach((c, k) => { if (c.getBoundingClientRect().top < mid) i = k + 1; });
  return i;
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
const RING_R = 3.2, FOCUS_R = .75, RING_PX = innerWidth < 820 ? 3.5 : 5;
const ringState = { draw: 1 };
let lastRing = '';
function placeRing() {
  // halo sits on the cloud's centre, or on the best portfolio when focused
  v3.set(0, 0, 0).lerp(bestLocal, cur.focus).applyMatrix4(group.matrixWorld);
  const r = RING_R * cur.ring * (1 - cur.focus) + FOCUS_R * cur.focus;
  v4.copy(v3).x += r;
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
function resize() {
  const w = pin.clientWidth, h = pin.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // fit the cloud's ~8.6-unit width on narrow screens
  camera.position.z = Math.max(12, 4.4 / (Math.tan(19 * Math.PI / 180) * camera.aspect));
  views = w < 820 ? VIEWS.narrow : VIEWS.wide;
  // keep the hero cloud clear of the stats panel on mid widths, and the chapter cloud in the top band on narrow screens
  const half = Math.tan(19 * Math.PI / 180) * camera.position.z;
  VIEWS.wide[0].px = w < 1200 ? -.9 : .3;
  VIEWS.narrow.slice(1).forEach(v => v.py = half * .4);
  cloud.material.size = .07 * camera.position.z / 12; best.material.size = .26 * camera.position.z / 12; // same on-screen size at any distance
  scene.fog.near = camera.position.z - 3; scene.fog.far = camera.position.z + 9; // depth fade relative to the camera
  camera.updateProjectionMatrix();
  lastRing = '';
}
addEventListener('resize', resize); resize();
load();
(function frame() {
  requestAnimationFrame(frame);
  if (!stageVisible) return;
  const t = views[scene_()], k = reduce ? 1 : .045;
  for (const key in cur) cur[key] += (t[key] - cur[key]) * k;
  if (!drag && !reduce) tY += .0014;
  rotY += (tY - rotY) * .08; rotX += (tX - rotX) * .08;
  group.rotation.set(rotX, rotY + cur.ry, 0);
  group.position.set(cur.px, cur.py, cur.pz);
  group.updateMatrixWorld();
  for (const key in ends) { place(labels[key], ends[key]); labels[key].style.opacity = cur.lab; }
  axisMat.opacity = .35 + .65 * cur.lab;
  const showBest = best.visible && (cur.lab > .05 || cur.focus > .05);
  bestL.style.display = showBest ? '' : 'none';
  if (showBest) { place(bestL, bestLocal); bestL.style.opacity = Math.max(cur.lab, cur.focus); }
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
