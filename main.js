{
const $ = (s) => document.querySelector(s);
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mq.matches;
const hasGsap = !!window.gsap && !!window.ScrollTrigger;
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

/* ---------- Kollam clock ---------- */
function clock() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  $('#clock').textContent = `${p.hour}:${p.minute} IST`;
  $('#big-clock').innerHTML = `${p.hour}:${p.minute}:<span class="s">${p.second}</span>`;
}
clock(); setInterval(clock, 1000);

/* ---------- toolkit table ---------- */
const TK = [['Python', 1, 0, 0, 1, 1], ['Claude Code', 1, 0, 1, 0, 0], ['n8n', 0, 1, 0, 0, 0], ['TypeScript', 0, 0, 1, 0, 0], ['LLM APIs', 1, 0, 1, 1, 0], ['pandas', 0, 0, 0, 1, 0], ['yfinance', 0, 0, 0, 1, 0], ['scikit-learn', 0, 0, 0, 0, 1], ['SHAP', 0, 0, 0, 0, 1], ['Vercel', 0, 0, 0, 1, 0]];
$('#tk').innerHTML = TK.map(([n, ...u]) => `<tr><th scope="row">${n}</th>${u.map((x, c) => `<td>${x ? `<i class="${c < 3 ? 'ag' : 'da'}" role="img" aria-label="used"></i>` : ''}</td>`).join('')}</tr>`).join('');

/* ---------- seeded random ---------- */
const rand = ((s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(11);
const jit = (a) => (rand() - .5) * a;
const frac = (v) => v - Math.floor(v);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

/* ---------- particle field ---------- */
const small = innerWidth < 700;
const N = small ? 1500 : 2400;
const P = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), b: new Float32Array(N), a: new Float32Array(N) };
const T = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), b: new Float32Array(N), a: new Float32Array(N) };
const speed = Float32Array.from({ length: N }, () => .03 + .06 * rand());
for (let i = 0; i < N; i++) { P.x[i] = jit(16); P.y[i] = jit(10); P.z[i] = jit(10); P.b[i] = 0; }

function makeShape(R, three, build) {
  const s = { R, three, x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), b: new Float32Array(N), a: new Float32Array(N), flows: [], labels: [], n: 0 };
  s.z.fill(-60);
  s.put = (x, y, z, b, a = 0) => { if (s.n >= N) return; const i = s.n++; s.x[i] = x; s.y[i] = y; s.z[i] = z; s.b[i] = b; s.a[i] = a; };
  s.flow = (n, f) => { const start = s.n; n = Math.min(n, N - start); s.n += n; s.flows.push({ start, n, f }); };
  s.label = (t, x, y, cls = 'c', href) => s.labels.push({ t, x, y, z: 0, cls, href });
  build(s);
  return s;
}
const line = (s, x1, y1, x2, y2, n, b, z = 0) => { for (let k = 0; k < n; k++) { const u = rand(); s.put(lerp(x1, x2, u) + jit(.02), lerp(y1, y2, u) + jit(.02), z + jit(.04), b); } };
const rect = (s, cx, cy, w, h, n, b, a = 0) => { for (let k = 0; k < n; k++) { let u = rand() * 2 * (w + h), x, y; if (u < w) { x = u - w / 2; y = h / 2; } else if ((u -= w) < h) { x = w / 2; y = h / 2 - u; } else if ((u -= h) < w) { x = w / 2 - u; y = -h / 2; } else { x = -w / 2; y = -h / 2 + (u - w); } s.put(cx + x, cy + y, jit(.05), b, a); } };

/* 0: network of everything built */
const NODES = [
  ['RecoverOps', -1.6, 1.0, .6, '#c-rec'], ['Vane', -2.5, -.3, -.8, '#c-vane'], ['AgentDesk', -.6, 1.9, -.7, '#c-desk'],
  ['ROOK', -1.1, -1.5, 1.1, '#more'], ['ML model study', -.3, .1, -1.7, '#more'],
  ['Swing scanner', 1.7, 1.2, .4, '#c-scan'], ['Risk engine', 2.5, -.5, -.6, '#c-risk'], ['Portfolio lab', 1.0, -1.6, -.2, '#c-port'], ['Customer map', 2.0, .5, 1.7, '#more'],
];
const EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [0, 4], [3, 4], [1, 4], [4, 7], [5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [5, 8], [0, 6], [2, 5]];
const NET = makeShape(small ? 3.75 : 3.4, true, (s) => {
  NODES.forEach(([, x, y, z], k) => { const agent = k < 4; for (let j = 0; j < (small ? 55 : 80); j++) { const r = .2 * Math.cbrt(rand()), th = rand() * 6.283, ph = Math.acos(2 * rand() - 1); s.put(x + r * Math.sin(ph) * Math.cos(th), y + r * Math.sin(ph) * Math.sin(th), z + r * Math.cos(ph), agent ? 1 : .9, agent ? 2 : 3); } });
  EDGES.forEach(([a, b]) => { const A = NODES[a], B = NODES[b]; for (let j = 0; j < (small ? 26 : 40); j++) { const u = rand(); s.put(lerp(A[1], B[1], u) + jit(.03), lerp(A[2], B[2], u) + jit(.03), lerp(A[3], B[3], u) + jit(.03), .26); } });
  s.flow(EDGES.length * 3, (k, t) => { const e = EDGES[k % EDGES.length], A = NODES[e[0]], B = NODES[e[1]], rev = (k / EDGES.length | 0) % 2; let u = frac(t * .22 + k * .618); if (rev) u = 1 - u; return [lerp(A[1], B[1], u), lerp(A[2], B[2], u), lerp(A[3], B[3], u), 1, 1]; });
  repeat(small ? 160 : 300, () => { const r = 3.2 + rand() * 1.6, th = rand() * 6.283, ph = Math.acos(2 * rand() - 1); s.put(r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * .7, r * Math.cos(ph), .14); });
  NODES.forEach(([t, x, y, z, href], k) => s.labels.push({ t, x, y: y + .36, z, cls: k < 4 ? 'c node' : 'c node da', href }));
});
function repeat(n, f) { for (let k = 0; k < n; k++) f(k); }

/* 1: RecoverOps flow, messages moving in order */
const RB = { fin: [0, 2.3], lead: [0, 1.0], rec: [-1.75, -.4], inv: [1.75, -.4], sales: [1.75, -1.75], out: [0, -2.95] };
const REC = makeShape(3.5, false, (s) => {
  const bw = 2.3, bh = .66, nb = small ? 70 : 100;
  ['fin', 'lead', 'rec', 'inv', 'sales'].forEach((k) => rect(s, RB[k][0], RB[k][1], bw, bh, nb, k === 'fin' || k === 'sales' ? .8 : .95, k === 'fin' || k === 'sales' ? 0 : 2));
  rect(s, RB.out[0], RB.out[1], 4.4, .7, small ? 120 : 170, .75);
  const segs = [
    [RB.fin, RB.lead, 0, .14], [RB.lead, RB.rec, .14, .3], [RB.lead, RB.inv, .14, .3], [RB.inv, RB.sales, .3, .44],
    [RB.sales, RB.inv, .44, .56], [RB.rec, RB.out, .56, .72], [RB.inv, RB.out, .56, .72], [RB.out, RB.fin, .74, .96, 1],
  ];
  segs.forEach(([A, B, , , around]) => { if (around) { line(s, 3.15, RB.out[1], 3.15, RB.fin[1], 34, .18); } else line(s, A[0], A[1] - (B[1] < A[1] ? bh / 2 : -bh / 2), B[0], B[1] + (B[1] < A[1] ? bh / 2 : -bh / 2), small ? 22 : 34, .3); });
  const per = 7;
  s.flow(segs.length * per, (k, t) => {
    const [A, B, w0, w1, around] = segs[k / per | 0], tail = (k % per) * .012, c = frac(t / 7.5) - tail;
    if (c < w0 || c > w1) return [A[0], A[1], 0, 0, around ? 1 : 2];
    const u = (c - w0) / (w1 - w0);
    if (around) { // up the right side, back to finance: the approval
      const path = [[2.2, RB.out[1]], [3.15, RB.out[1]], [3.15, RB.fin[1]], [1.15, RB.fin[1]]], q = u * 3, i = Math.min(2, q | 0), f = q - i;
      return [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f), 0, 1 - tail * 8, 1];
    }
    return [lerp(A[0], B[0], u), lerp(A[1], B[1], u), 0, 1 - tail * 8, 2];
  });
  s.label('finance', RB.fin[0], RB.fin[1], 'c em'); s.label('case lead', RB.lead[0], RB.lead[1], 'c em');
  s.label('reconciler', RB.rec[0], RB.rec[1], 'c em'); s.label('investigator', RB.inv[0], RB.inv[1], 'c em');
  s.label('sales', RB.sales[0], RB.sales[1], 'c em'); s.label('Outbox: $6,000 credit note, not sent', RB.out[0], RB.out[1], 'c');
  s.label('$82,000 paid on $100,000', -.2, 1.65, 'r'); s.label('$18,000 short', -1.75, -1.05, 'c');
  s.label('freight waived?', 1.6, -1.08, 'r'); s.label('approval', 3.0, 1.65, 'r hot');
});

/* 2: Vane, leads sorted into three streams */
const BINS = [[-2.1, -2.5, 'Follow up now'], [0, -2.5, 'Maybe later'], [2.1, -2.5, 'Not a fit']];
const VANE = makeShape(3.4, false, (s) => {
  line(s, -2.6, 2.4, -.35, .15, 90, .5); line(s, 2.6, 2.4, .35, .15, 90, .5);
  line(s, -.35, .15, -.35, -.45, 18, .5); line(s, .35, .15, .35, -.45, 18, .5);
  BINS.forEach(([x, y]) => { line(s, x - .7, y - .35, x + .7, y - .35, 40, .45); line(s, x - .7, y - .35, x - .7, y + .35, 16, .45); line(s, x + .7, y - .35, x + .7, y + .35, 16, .45); });
  s.flow(small ? 380 : 620, (k, t) => {
    const u = frac(t * .09 + k * .6180339), seed = frac(k * .7548776), bin = seed < .3 ? 0 : seed < .65 ? 1 : 2, x0 = (frac(k * .5698403) - .5) * 4.6;
    let x, y;
    if (u < .45) { const v = u / .45, w = lerp(1, .12, v); x = x0 * w; y = lerp(3.2, .2, v); }
    else if (u < .55) { const v = (u - .45) / .1; x = x0 * .12 * (1 - v); y = lerp(.2, -.5, v); }
    else { const v = Math.min(1, (u - .55) / .3), e = 1 - (1 - v) * (1 - v); x = lerp(0, BINS[bin][0] + (seed - .5) * 1.1, e); y = lerp(-.5, BINS[bin][1] - .1 + frac(k * .31) * .4, e); }
    const hue = u > .55 ? (bin === 0 ? 1 : bin === 1 ? 2 : 0) : 0;
    return [x, y, jit(.02), u > .93 ? (1 - u) / .07 : 1, hue];
  });
  s.label('New leads', 0, 2.85, 'c em');
  BINS.forEach(([x, y, t], i) => s.label(t, x, y - .72, i === 0 ? 'c hot' : i === 1 ? 'c glass' : 'c'));
  s.label('Illustration of how Vane sorts leads', 0, -3.8, 'c');
});

/* 3: AgentDesk, two agents writing into one project */
const DESK = makeShape(3.6, false, (s) => {
  [-1.95, 1.95].forEach((cx) => { rect(s, cx, .35, 3.5, 3.6, small ? 130 : 180, .55); line(s, cx - 1.75, 1.85, cx + 1.75, 1.85, 40, .4); });
  rect(s, 0, -2.25, 7.4, .6, small ? 120 : 160, .4);
  const rows = 14, per = small ? 9 : 14;
  s.flow(2 * rows * per, (k, t) => {
    const pane = k < rows * per ? 0 : 1, kk = k % (rows * per), r = kk / per | 0, c = kk % per, cx = pane ? 1.95 : -1.95;
    const len = .35 + .65 * frac(Math.sin((r + pane * 7) * 12.9898) * 43758.5);
    const v = frac(t * (pane ? .07 : .055) + r / rows), y = lerp(-1.35, 1.6, v), x = cx - 1.5 + (c / per) * 3 * len;
    const fade = v < .1 ? v / .1 : v > .9 ? (1 - v) / .1 : 1;
    return [x, y, 0, .85 * fade, (r % 5 === 2 && c === 0) ? (pane ? 2 : 1) : 0];
  });
  s.flow(small ? 50 : 80, (k, t) => { const u = frac(t * .2 + k / 40), side = k % 2; return [lerp(side ? 1.95 : -1.95, 0, u), lerp(-1.4, -2.2, u), 0, 1, side ? 2 : 1]; });
  s.label('Claude Code', -1.95, 2.2, 'c em hot'); s.label('Codex', 1.95, 2.2, 'c em glass'); s.label('One project, on your Mac', 0, -2.25, 'c');
  s.label('Illustration', 0, -2.95, 'c');
});

/* 4: swing scanner, an illustrative pullback with a live tick moving along it */
const SC = makeShape(small ? 3.7 : 4.3, false, (s) => {
  const tx = (t) => -3.4 + t * .055, ma = (t) => -1.15 + .019 * t;
  const px = (t) => ma(t) + .08 + .42 * (.5 + .5 * Math.sin(2 * Math.PI * (t - 80) / 40)) + .035 * Math.sin(t * 1.7) + .025 * Math.sin(t * 2.9 + 1);
  const E = px(110), S = E - .45, G = E + 2.5 * .45, vol = Array.from({ length: 121 }, () => .1 + .4 * rand());
  const dash = () => (Math.floor(rand() * 12) * 2 + rand()) / 24;
  repeat(small ? 520 : 800, () => { const t = rand() * 119; s.put(tx(t), px(t) + jit(.03), jit(.12), .95); });
  repeat(small ? 220 : 340, () => { const t = rand() * 120; s.put(tx(t), ma(t) + jit(.02), jit(.08), .5, 3); });
  [[E, .9, 0], [S, .7, 1], [G, .9, 1]].forEach(([lv, c, a], i) => repeat(small ? 90 : 140, () => s.put(tx(110) + dash() * (3.4 - tx(110)), lv, jit(.06), c, i === 2 ? 2 : i === 1 ? 1 : 0)));
  repeat(small ? 240 : 380, () => { const t = rand() * 120 | 0; s.put(tx(t) + jit(.02), -2.15 + rand() * vol[t], jit(.06), .22); });
  s.flow(small ? 40 : 60, (k, t) => { const tt = frac(t * .06 + k / 60 * .2) * 119; return [tx(tt), px(tt), 0, 1 - k / 70, 1]; });
  s.label('Illustration, not a real trade', 0, -2.65, 'c');
  s.label('20-day average', -3.4, ma(0) - .32, 'l dusk');
  s.label('Entry', 3.4, E + .26, 'r'); s.label('Stop', 3.4, S + .26, 'r hot'); s.label('Target, 2.5R', 3.4, G + .32, 'r em glass');
});

/* 5: risk engine, the example alert's four drivers */
const RK = makeShape(3.3, false, (s) => {
  const x0 = -2.3, L = 4.6, h = .45, ys = [1, .1, -.8, -1.7], w = [.92, .64, .47, .22], fill = small ? 1050 : 1650, tot = w[0] + w[1] + w[2];
  w.slice(0, 3).forEach((wi, b) => repeat(Math.round(fill * wi / tot), () => s.put(x0 + rand() * wi * L, ys[b] + jit(h), jit(.1), b ? .8 : 1, b ? 0 : 1)));
  const bw = w[3] * L;
  repeat(small ? 160 : 240, () => { let u = rand() * 2 * (bw + h), x, y; if (u < bw) { x = u; y = h / 2; } else if ((u -= bw) < h) { x = bw; y = h / 2 - u; } else if ((u -= h) < bw) { x = bw - u; y = -h / 2; } else { x = 0; y = -h / 2 + (u - bw); } s.put(x0 + x, ys[3] + y, jit(.04), .8, 2); });
  s.flow(small ? 60 : 90, (k, t) => { const y = lerp(1.5, -2.1, frac(t * .12)); return [x0 + (k / 90) * L, y, 0, .5, 3]; });
  s.label('Example alert, not real data', x0, 1.95, 'l');
  s.label('Amount vs. history', x0, ys[0] + .5, 'l'); s.label('New device', x0, ys[1] + .5, 'l');
  s.label('Login location', x0, ys[2] + .5, 'l'); s.label('Account age, lowers the risk', x0, ys[3] + .5, 'l glass');
});

/* 6: portfolio lab, Monte Carlo in the browser */
const assets = [{ name: 'Nifty 50', mu: .12, sd: .18 }, { name: 'US equities', mu: .11, sd: .17 }, { name: 'Gold', mu: .08, sd: .14 }, { name: 'Govt bonds', mu: .07, sd: .04 }];
const corr = [[1, .5, .05, .1], [.5, 1, .05, 0], [.05, .05, 1, 0], [.1, 0, 0, 1]];
const RF = .065, NP = Math.min(N - 200, 2000);
const X = (v) => (v - .04) / .14 * 6 - 3, Y = (r) => (r - .07) / .05 * 4 - 2, Z = (d) => (d - .15) / .6 * 4 - 2;
const PF = makeShape(4.4, true, () => {});
let top = null, showN = NP;
function simulate() {
  PF.n = 0; PF.z.fill(-60); PF.b.fill(0); PF.a.fill(0); PF.labels = [];
  const pts = [];
  for (let k = 0; k < NP; k++) {
    const w = assets.map(() => -Math.log(1 - Math.random())), sum = w.reduce((a, b) => a + b);
    let ret = 0, v = 0, hhi = 0;
    for (let i = 0; i < 4; i++) { w[i] /= sum; ret += w[i] * assets[i].mu; hhi += w[i] * w[i]; }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) v += w[i] * w[j] * assets[i].sd * assets[j].sd * corr[i][j];
    const vol = Math.sqrt(v); pts.push({ w, ret, vol, div: 1 - hhi, sharpe: (ret - RF) / vol });
  }
  const lo = Math.min(...pts.map((p) => p.sharpe)), hi = Math.max(...pts.map((p) => p.sharpe));
  top = pts.reduce((a, b) => b.sharpe > a.sharpe ? b : a);
  pts.forEach((p) => { const q = (p.sharpe - lo) / (hi - lo); PF.put(X(p.vol), Y(p.ret), Z(p.div), .3 + .68 * q * q, p === top ? 1 : q < .5 ? 3 : 0); });
  const O = [-3.2, -2.3, -2.3];
  [[3.4, -2.3, -2.3], [-3.2, 2.4, -2.3], [-3.2, -2.3, 2.4]].forEach((e) => repeat(50, () => { const u = rand(); PF.put(lerp(O[0], e[0], u), lerp(O[1], e[1], u), lerp(O[2], e[2], u), .3); }));
  PF.label('Volatility', 3.6, -2.3, 'c'); PF.labels[0].z = -2.3;
  PF.label('Return', -3.2, 2.65, 'c'); PF.labels[1].z = -2.3;
  PF.label('Diversification', -3.2, -2.3, 'c'); PF.labels[2].z = 2.75;
  PF.label('Best Sharpe', X(top.vol) + .62, Y(top.ret), 'l em hot'); PF.labels[3].z = Z(top.div);
  PF.best = [X(top.vol), Y(top.ret), Z(top.div)];
  const pct = (x) => (x * 100).toFixed(1) + '%';
  $('#o-s').textContent = top.sharpe.toFixed(2); $('#o-r').textContent = pct(top.ret); $('#o-v').textContent = pct(top.vol);
  $('#o-w').textContent = top.w.map((w, i) => `${Math.round(w * 100)}% ${assets[i].name}`).join(', ');
  if (cur === PF) { applyShape(PF); buildLabels(); }
}

const SHAPES = [NET, REC, VANE, DESK, NET, SC, RK, PF];
const ROT_SCENE = [true, false, false, false, true, false, false, true];
let cur = null;
function applyShape(s) { T.x.set(s.x); T.y.set(s.y); T.z.set(s.z); T.b.set(s.b); T.a.set(s.a); }

/* ---------- canvas ---------- */
const pin = $('#pin'), cv = $('#cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
let labelEls = [];
function buildLabels() {
  labelEls.forEach((l) => l.el.remove());
  labelEls = cur.labels.map((l) => {
    const el = document.createElement(l.href ? 'a' : 'span');
    el.className = 'lab ' + l.cls; el.textContent = l.t;
    if (l.href) { el.href = l.href; el.addEventListener('click', (e) => { e.preventDefault(); go(l.href); }); }
    pin.append(el);
    return { el, l };
  });
}
function size() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = pin.clientWidth; H = pin.clientHeight;
  labelEls.forEach((o) => { o.w = 0; });
  cv.width = W * DPR; cv.height = H * DPR;
  layout();
}

/* where the figure sits: beside the name in the hero, beside the text in chapters, above the text on phones */
const fits = {};
const chaps = [...document.querySelectorAll('.chap')];
function layout() {
  const gap = 24;
  if (W < 820) {
    fits.hero = { cx: W / 2, cy: H * .33, r: Math.min(W / 2 - 18, H * .23) };
    fits.chap = { cx: W / 2, cy: H * .29, r: Math.min(W / 2 - 14, H * .19) };
  } else {
    const left = chaps[0] ? chaps[0].offsetWidth : W * .45;
    fits.hero = { cx: W * .62, cy: H * .5, r: Math.min(W * .26, H * .38) };
    fits.chap = { cx: (left + W - gap * 2) / 2, cy: H * .5, r: Math.min((W - gap * 2 - left) / 2, H * .4) };
  }
}

const fine = matchMedia('(hover: hover)').matches;
let rotY = -.5, rotX = .22, tY = rotY, tX = rotX, drag = null, stageVisible = true, hover = { x: -999, y: -999 };
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ry: tY, rx: tX }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(); hover.x = e.clientX - r.left; hover.y = e.clientY - r.top;
  if (!drag) return;
  tY = drag.ry + (e.clientX - drag.x) * .006;
  if (e.pointerType === 'mouse') tX = Math.max(-.6, Math.min(.8, drag.rx + (e.clientY - drag.y) * .004));
}, { passive: true });
cv.addEventListener('pointerleave', () => { hover.x = hover.y = -999; });
new IntersectionObserver(([e]) => { stageVisible = e.isIntersecting; }).observe($('.stage'));

function sceneIdx() { const mid = innerHeight * .55; let i = 0; chaps.forEach((c, k) => { if (c.getBoundingClientRect().top < mid) i = k + 1; }); return i; }

const view = { cx: 0, cy: 0, s: 1, rot: 1 };
let intro = reduce ? 1 : 0, t0 = performance.now(), frozenT = 2.6;
const BUCKETS = 8, bx = Array.from({ length: BUCKETS + 3 }, () => []);
const HUES = [null, ['#e6a28a', 1.6], ['#8cc7bd', 1.3], ['#a9b3e6', 1]];
const SX = new Float32Array(N), SY = new Float32Array(N), SB = new Float32Array(N);

function frame(now) {
  requestAnimationFrame(frame);
  if (!stageVisible && intro >= 1) return;
  const t = reduce ? frozenT : (now - t0) / 1000;
  const i = sceneIdx(), sh = SHAPES[i];
  if (sh !== cur) { cur = sh; applyShape(cur); buildLabels(); }
  for (const f of cur.flows) for (let k = 0; k < f.n; k++) { const [x, y, z, b, a] = f.f(k, t), j = f.start + k; T.x[j] = x; T.y[j] = y; T.z[j] = z; T.b[j] = b; T.a[j] = a; }
  if (cur === PF) for (let j = showN; j < PF.n - 150 && j < NP; j++) T.b[j] = 0;

  const fit = i === 0 ? fits.hero : fits.chap, k = reduce ? 1 : .06;
  const want = { cx: fit.cx, cy: fit.cy, s: fit.r / cur.R, rot: ROT_SCENE[i] ? 1 : 0 };
  for (const key in want) view[key] += (want[key] - view[key]) * k;
  if (!reduce) intro = Math.min(1, intro + .006);

  // move particles toward their targets; flow particles track closely
  for (let j = 0; j < N; j++) {
    const sp = reduce ? 1 : speed[j] * (intro < 1 ? .5 : 1);
    P.x[j] += (T.x[j] - P.x[j]) * sp; P.y[j] += (T.y[j] - P.y[j]) * sp; P.z[j] += (T.z[j] - P.z[j]) * sp;
    P.b[j] += (T.b[j] - P.b[j]) * Math.max(sp, .08); P.a[j] = T.a[j];
  }
  for (const f of cur.flows) for (let q = 0; q < f.n; q++) { const j = f.start + q; P.x[j] += (T.x[j] - P.x[j]) * .25; P.y[j] += (T.y[j] - P.y[j]) * .25; P.z[j] += (T.z[j] - P.z[j]) * .25; }

  if (!drag && !reduce) tY += .0016;
  rotY += (tY - rotY) * .08; rotX += (tX - rotX) * .08;
  const sway = reduce ? 0 : .18 * Math.sin(t / 2.6);
  const ry = lerp(sway, rotY, view.rot), rx = lerp(.05, rotX, view.rot);
  const cyR = Math.cos(ry), syR = Math.sin(ry), cxR = Math.cos(rx), sxR = Math.sin(rx), D = 10;

  for (let b = 0; b < bx.length; b++) bx[b].length = 0;
  for (let j = 0; j < N; j++) {
    if (P.b[j] < .02) continue;
    const x = P.x[j], y = P.y[j], z = P.z[j];
    const x1 = x * cyR + z * syR, z1 = -x * syR + z * cyR;
    const y2 = y * cxR - z1 * sxR, z2 = y * sxR + z1 * cxR;
    if (z2 < -20) continue;
    const per = D / (D - z2);
    let sx = view.cx + x1 * view.s * per, sy = view.cy - y2 * view.s * per;
    if (fine) { const dx = sx - hover.x, dy = sy - hover.y, d2 = dx * dx + dy * dy; if (d2 < 3600) { const f = (1 - d2 / 3600) * 14 / Math.sqrt(d2 + 1); sx += dx * f; sy += dy * f; } }
    const fog = clamp01(.4 + .6 * (z2 + 3.5) / 7);
    const br = P.b[j] * fog * intro;
    SX[j] = sx; SY[j] = sy; SB[j] = br;
    const hu = P.a[j] | 0; if (hu) bx[BUCKETS + hu - 1].push(j); else bx[Math.min(BUCKETS - 1, br * BUCKETS | 0)].push(j);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sz = small ? 1.5 : 1.8;
  for (let b = 0; b < BUCKETS; b++) {
    if (!bx[b].length) continue;
    ctx.fillStyle = `rgba(239,232,220,${((b + .5) / BUCKETS).toFixed(3)})`;
    for (const j of bx[b]) ctx.fillRect(SX[j] - sz / 2, SY[j] - sz / 2, sz, sz);
  }
  for (let hu = 1; hu <= 3; hu++) {
    const [col, mul] = HUES[hu], s2 = sz * mul; ctx.fillStyle = col;
    for (const j of bx[BUCKETS + hu - 1]) { ctx.globalAlpha = Math.min(1, SB[j] + (hu === 1 ? .15 : 0)); ctx.fillRect(SX[j] - s2 / 2, SY[j] - s2 / 2, s2, s2); }
  }
  ctx.globalAlpha = 1;

  // ring around the best portfolio
  if (cur === PF && PF.best && showN >= NP) {
    const [x, y, z] = PF.best, x1 = x * cyR + z * syR, z1 = -x * syR + z * cyR, y2 = y * cxR - z1 * sxR, z2 = y * sxR + z1 * cxR, per = D / (D - z2);
    ctx.strokeStyle = '#e6a28a'; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.arc(view.cx + x1 * view.s * per, view.cy - y2 * view.s * per, 12 + 2 * Math.sin(t * 2), 0, 6.283); ctx.stroke();
  }

  // labels follow the figure
  // labels follow the figure; when the figure turns, a label that would sit on a nearer one fades out
  const wl = clamp01((intro - .5) * 2), placed = [];
  const items = labelEls.map((o) => {
    const l = o.l, x1 = l.x * cyR + l.z * syR, z1 = -l.x * syR + l.z * cyR, y2 = l.y * cxR - z1 * sxR, z2 = l.y * sxR + z1 * cxR, per = D / (D - z2);
    return { o, x: view.cx + x1 * view.s * per, y: view.cy - y2 * view.s * per, z2 };
  }).sort((a, b) => b.z2 - a.z2);
  for (const it of items) {
    const { el, l } = it.o;
    if (el.style.display !== 'block') el.style.display = 'block';
    if (!it.o.w) { it.o.w = el.offsetWidth; it.o.h = el.offsetHeight; }
    const w = it.o.w, h = it.o.h, al = l.cls.split(' ')[0], left = al === 'c' ? it.x - w / 2 : al === 'r' ? it.x - w : it.x, top = it.y - h / 2;
    const fitL = Math.max(6, Math.min(W - w - 6, left)); it.x += fitL - left; const box = [fitL - 4, top - 2, fitL + w + 4, top + h + 2];
    const hit = view.rot > .5 && placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
    if (!hit) placed.push(box);
    it.o.vis = (it.o.vis ?? 1) + ((hit ? 0 : 1) - (it.o.vis ?? 1)) * (reduce ? 1 : .2);
    el.style.transform = `translate(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px)`;
    el.style.opacity = (wl * it.o.vis * (view.rot > .5 ? clamp01(.45 + .55 * (it.z2 + 3) / 6) : 1)).toFixed(2);
    el.style.visibility = it.o.vis < .05 ? 'hidden' : 'visible';
  }
}

addEventListener('resize', size);
size();
simulate();
cur = SHAPES[0]; applyShape(cur); buildLabels();
requestAnimationFrame(frame);

$('#rerun').addEventListener('click', () => {
  simulate();
  if (reduce) return;
  showN = 0;
  const step = () => { showN = Math.min(NP, showN + 40); if (showN < NP) requestAnimationFrame(step); };
  requestAnimationFrame(step);
});

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && window.Lenis && hasGsap) {
  lenis = new Lenis({ lerp: .09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((tt) => lenis.raf(tt * 1000));
  gsap.ticker.lagSmoothing(0);
}
function go(href) { const el = document.querySelector(href); if (!el) return; lenis ? lenis.scrollTo(href === '#top' ? 0 : el, { duration: 1.4 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.getAttribute('href')); }));

/* ---------- case studies ---------- */
document.querySelectorAll('[data-case]').forEach((btn) => { const d = document.getElementById(btn.dataset.case); btn.addEventListener('click', () => { d.showModal(); d.scrollTop = 0; lenis?.stop(); }); });
document.querySelectorAll('dialog.case').forEach((d) => { d.querySelector('.x').addEventListener('click', () => d.close()); d.addEventListener('close', () => lenis?.start()); });

/* ---------- type motion ---------- */
function split(el) {
  const text = el.textContent; el.textContent = '';
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text;
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach((w, i) => { if (i) vis.append(' '); const ws = document.createElement('span'); ws.className = 'sw'; for (const c of w) { const cs = document.createElement('span'); cs.className = 'sc'; cs.textContent = c; ws.append(cs); } vis.append(ws); });
  el.append(sr, vis);
  return vis.querySelectorAll('.sc');
}
if (hasGsap && !reduce) {
  const blurIn = { yPercent: 60, opacity: 0, filter: 'blur(10px)' };
  const tl = gsap.timeline({ delay: .3 });
  tl.from([...split($('.name .l1')), ...split($('.name .l2'))], { ...blurIn, duration: 1.3, stagger: .06, ease: 'expo.out' })
    .from('.hero .intro, .hero .side, .hud', { autoAlpha: 0, y: 14, filter: 'blur(6px)', duration: 1, stagger: .1, ease: 'power3.out' }, '<.6');
  gsap.to('.hero .title, .hero .side', { autoAlpha: 0, filter: 'blur(8px)', yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '55% top', scrub: true } });
  chaps.forEach((ch) => {
    const h = ch.querySelector('h3'), rest = ch.querySelectorAll('.lede, .facts > div, .readout, .acts, .chap > p.mute');
    const tl2 = gsap.timeline({ scrollTrigger: { trigger: ch, start: 'top 62%' } });
    tl2.from(split(h), { ...blurIn, duration: 1, stagger: .025, ease: 'expo.out' });
    if (rest.length) tl2.from(rest, { autoAlpha: 0, y: 18, filter: 'blur(6px)', duration: .9, stagger: .08, ease: 'power3.out' }, '<.25');
  });
  const words = $('#statement').textContent.split(' ');
  $('#statement').innerHTML = words.map((w) => `<span class="wd">${w}</span>`).join(' ');
  gsap.fromTo('#statement .wd', { opacity: .12 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '#statement', start: 'top 80%', end: 'bottom 45%', scrub: true } });
  gsap.from('.it', { autoAlpha: 0, y: 24, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.more', start: 'top 70%' } });
  gsap.fromTo('.talk circle', { strokeDashoffset: 308 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.talk', start: 'top 85%', end: 'bottom 40%', scrub: true } });
  gsap.from(split($('.contact .big')), { ...blurIn, duration: 1.1, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: '.talk', start: 'top 75%' } });
  document.fonts?.ready.then(() => { size(); ScrollTrigger.refresh(); });
} else {
  document.fonts?.ready.then(size);
}
mq.addEventListener('change', () => { reduce = mq.matches; if (reduce) intro = 1; });
}
