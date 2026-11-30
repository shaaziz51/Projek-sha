window.SPREADY = new Promise(r => window.__spres = r);
// Herbal Cryo Spray – 26s vertical ad. Deterministic: render(T) draws frame at T seconds.
const W = 1080, H = 1920, DUR = 26;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const IM = {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

const TEAL = '#0d5560', TEAL2 = '#1a8c96', AMBER = '#9a5524', CREAM = '#f2e9d8', ICE = '#eef8f8';

// ---------- sprites ----------
function makeLeaf(L, seed, dark) {
  const r = rng(seed); const w = L * 0.46;
  const c = mk(w * 1.3 + 20, L * 1.2 + 20), g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2 - L * 0.04);
  const pts = []; const N = 80;
  for (let i = 0; i <= N; i++) {
    const s = i / N; const y = -L / 2 + s * L;
    let hw = w / 2 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.85);
    hw *= 1 + 0.08 * (((s * 10) % 1) - 0.5) * Math.min(1, s * 4) * Math.min(1, (1 - s) * 6);
    pts.push([hw, y]);
  }
  g.beginPath(); g.moveTo(0, -L / 2);
  for (const [p, y] of pts) g.lineTo(p, y);
  for (let i = pts.length - 1; i >= 0; i--) g.lineTo(-pts[i][0] * 0.96, pts[i][1]);
  g.closePath();
  const gr = g.createLinearGradient(-w / 2, -L / 2, w / 2, L / 2);
  gr.addColorStop(0, dark ? '#3a9a3e' : '#7fdc5a'); gr.addColorStop(1, dark ? '#135420' : '#279433');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const sh = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  sh.addColorStop(0, 'rgba(0,40,0,0.25)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.18)'); sh.addColorStop(0.55, 'rgba(0,0,0,0.05)'); sh.addColorStop(1, 'rgba(0,30,0,0.2)');
  g.fillStyle = sh; g.fillRect(-w, -L, 2 * w, 2 * L);
  g.strokeStyle = 'rgba(225,255,200,0.6)'; g.lineWidth = Math.max(1.5, L * 0.02); g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, L / 2); g.quadraticCurveTo(L * 0.02, 0, 0, -L / 2 * 0.92); g.stroke();
  g.lineWidth = Math.max(1, L * 0.01);
  for (let k = 1; k < 7; k++) {
    const y = L / 2 - k * L / 7.4;
    for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(0, y);
      g.quadraticCurveTo(sd * w * 0.18, y - L * 0.04, sd * w * 0.4 * Math.sin(Math.PI * (k / 7.4)), y - L * 0.13); g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = dark ? '#1c5a22' : '#3a8f35'; g.lineWidth = L * 0.035; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, L / 2 - 2); g.lineTo(0, L / 2 + L * 0.09); g.stroke();
  return c;
}
function makeIce(S, seed) {
  const r = rng(seed); const c = mk(S * 1.5 + 20, S * 1.5 + 20), g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.rotate((r() - .5) * 0.6);
  const rr = S * 0.2;
  g.beginPath(); g.roundRect(-S / 2, -S / 2, S, S, rr);
  let gr = g.createLinearGradient(-S / 2, -S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(205,238,247,0.72)'); gr.addColorStop(1, 'rgba(140,205,225,0.85)');
  g.fillStyle = gr; g.fill();
  g.lineWidth = S * 0.03; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke();
  g.beginPath(); g.roundRect(-S * 0.3, -S * 0.32, S * 0.58, S * 0.58, rr * 0.7);
  gr = g.createLinearGradient(-S * .3, -S * .3, S * .3, S * .3);
  gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(170,220,238,0.2)');
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = S * 0.045; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-S * 0.37, -S * 0.08); g.lineTo(-S * 0.37, -S * 0.3); g.quadraticCurveTo(-S * 0.37, -S * 0.37, -S * 0.3, -S * 0.37); g.lineTo(-S * 0.1, -S * 0.37); g.stroke();
  g.strokeStyle = 'rgba(70,150,180,0.4)'; g.lineWidth = S * 0.05;
  g.beginPath(); g.moveTo(S * 0.44, -S * 0.15); g.lineTo(S * 0.44, S * 0.28); g.quadraticCurveTo(S * 0.44, S * 0.44, S * 0.28, S * 0.44); g.lineTo(-S * 0.15, S * 0.44); g.stroke();
  for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc((r() - .5) * S * 0.6, (r() - .5) * S * 0.6, S * 0.012 + r() * S * 0.02, 0, 7); g.fill(); }
  return c;
}
function makeCone(L, seed) {
  const r = rng(seed); const w = L * 0.64;
  const c = mk(w + 60, L + 60), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2);
  g.fillStyle = '#2e170a'; g.beginPath(); g.ellipse(0, L * 0.02, w * 0.44, L * 0.46, 0, 0, 7); g.fill();
  const rows = 12;
  for (let i = 0; i < rows; i++) {
    const s = i / (rows - 1); const y = -L * 0.43 + s * L * 0.86;
    const half = w * 0.5 * Math.pow(Math.sin(Math.PI * (0.08 + s * 0.86)), 0.7);
    const n = Math.max(2, Math.round(half / (L * 0.075)));
    for (let j = 0; j < n; j++) {
      const x = -half + (j + 0.5 + ((i % 2) ? 0.25 : -0.25)) * (2 * half / n);
      const sw = 2 * half / n * 0.62 + L * 0.02, shh = L * 0.06 + s * L * 0.012;
      const gr = g.createRadialGradient(x, y + shh * 0.4, 1, x, y, sw);
      gr.addColorStop(0, '#c48a55'); gr.addColorStop(0.55, '#7a4421'); gr.addColorStop(1, '#3a1d0b');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, sw, shh, (x / half) * 0.3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(30,12,4,0.8)'; g.lineWidth = L * 0.006; g.stroke();
      g.fillStyle = 'rgba(255,230,190,0.25)'; g.beginPath(); g.ellipse(x - sw * 0.2, y + shh * 0.3, sw * 0.35, shh * 0.25, 0, 0, 7); g.fill();
    }
  }
  return c;
}
function makeMist(col) {
  const c = mk(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},0.55)`); gr.addColorStop(0.5, `rgba(${col},0.22)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
function blurred(c, px) {
  const o = mk(c.width + px * 6, c.height + px * 6), g = o.getContext('2d');
  g.filter = `blur(${px}px)`; g.drawImage(c, px * 3, px * 3); return o;
}
const SP = {};
function buildSprites() {
  SP.leaf = [makeLeaf(200, 1, false), makeLeaf(200, 2, true), makeLeaf(240, 3, false)];
  SP.leafB = SP.leaf.map(l => blurred(l, 8));
  SP.ice = [makeIce(160, 11), makeIce(160, 12), makeIce(160, 13)];
  SP.iceB = SP.ice.map(l => blurred(l, 7));
  SP.cone = [makeCone(260, 21), makeCone(260, 22)];
  SP.mistW = makeMist('255,255,255'); SP.mistT = makeMist('150,212,218');
}
function spr(c, x, y, size, rot = 0, alpha = 1) {
  // size = target width of the sprite's nominal content (sprites have padding; scale by width)
  const s = size / c.width;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot);
  ctx.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s); ctx.restore();
}
function prod(img, cx, cy, h, rot = 0, alpha = 1) {
  const w = h * img.width / img.height;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
}
// ---------- 3D drawing ----------
let LAST3 = '';
function prod3(kind, cx, cy, s, rot = 0, yaw = 0, pitch = 0, alpha = 1) {
  const key = [kind, cx, cy, s, rot, yaw, pitch].join(',');
  let r;
  if (key === LAST3 && window.__last3) r = window.__last3; else { r = R3.render(kind, yaw, pitch); window.__last3 = r; LAST3 = key; }
  const Hc = s * r.FH / r.ref, Wc = Hc * r.aspect;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.drawImage(r.canvas, -r.ax * Wc, -r.ay * Hc, Wc, Hc); ctx.restore();
}
function nozzle3(cx, cy, s, rot = 0, yaw = 0, pitch = 0, kind = 'bottle') {
  const r = R3.project(kind, yaw, pitch); LAST3 = '';
  const Hc = s * r.FH / r.ref, Wc = Hc * r.aspect;
  const dx = (r.u - r.ax) * Wc, dy = (r.v - r.ay) * Hc;
  return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)];
}
function prop3(name, x, y, size, rx = 0, ry = 0, rz = 0, alpha = 1, blur = 0) {
  if (alpha <= 0) return;
  const r = R3.render(name, ry, 0, rx, rz);
  const D = size * r.prop * r.FH / r.ref;
  ctx.save(); ctx.globalAlpha *= alpha; if (blur) ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(r.canvas, x - r.ax * D, y - r.ay * D, D, D); ctx.restore();
}
const LOGO = {};
function logo(col, x, y, w, alpha = 1, align = 'left') {
  const im = LOGO[col]; const h = w * im.height / im.width;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(im, align === 'center' ? x - w / 2 : x, y, w, h); ctx.restore();
}
function nozzle(cx, cy, h, rot) {
  const w = h * 306 / 1104; const dx = (0.444 - 0.5) * w, dy = (0.121 - 0.5) * h;
  return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)];
}
function shadow(x, y, rx, ry, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
}
// spray mist burst; tl = time since spray
const MC = {};
function mist(x, y, tl, ang, seed, scale = 1, sprite = SP.mistW, dropCol = 'rgba(255,255,255,') {
  if (tl < 0 || tl > 2.4) return;
  if (!MC[seed]) {
    const r = rng(seed); const a = [];
    for (let i = 0; i < 46; i++) a.push({ t0: r() * 0.35, a: (r() - .5) * 0.8, sp: 500 + r() * 900, life: 0.9 + r() * 1.0, r0: 20 + r() * 30, al: 0.4 + r() * 0.3 });
    const d = [];
    for (let i = 0; i < 60; i++) d.push({ t0: r() * 0.3, a: (r() - .5) * 1.0, sp: 700 + r() * 1300, sz: 2 + r() * 6, life: 0.6 + r() * 0.8 });
    MC[seed] = { a, d };
  }
  const { a, d } = MC[seed];
  ctx.save();
  for (const p of a) {
    const lt = tl - p.t0; if (lt < 0 || lt > p.life) continue;
    const k = lt / p.life; const dist = p.sp * scale * (1 - Math.exp(-lt * 2.6)) / 2.6;
    const an = ang + p.a;
    const px = x + Math.cos(an) * dist, py = y + Math.sin(an) * dist - 50 * lt * scale;
    const rad = (p.r0 + 280 * Math.sqrt(k)) * scale;
    ctx.globalAlpha = (1 - k) * p.al; ctx.drawImage(sprite, px - rad, py - rad, rad * 2, rad * 2);
  }
  for (const p of d) {
    const lt = tl - p.t0; if (lt < 0 || lt > p.life) continue;
    const k = lt / p.life; const an = ang + p.a;
    const dist = p.sp * scale * (1 - Math.exp(-lt * 2)) / 2;
    const px = x + Math.cos(an) * dist, py = y + Math.sin(an) * dist + 400 * lt * lt * scale;
    ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = dropCol + '1)';
    ctx.beginPath(); ctx.arc(px, py, p.sz * scale, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function txt(s, x, y, font, col, align = 'left', ls = 0, alpha = 1) {
  ctx.save(); ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = ls + 'px'; ctx.globalAlpha *= alpha; ctx.fillText(s, x, y); ctx.restore();
}
function fitFont(s, fam, maxW, maxSize, ls = 0) {
  ctx.save(); ctx.font = `${fam.replace('#', 100)}`; ctx.letterSpacing = ls + 'px'; const w = ctx.measureText(s).width; ctx.restore();
  return Math.min(maxSize, 100 * maxW / w);
}
function radialBg(c0, c1, c2, cx = 540, cy = 960, r = 1300) {
  const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, r);
  g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// floating items list: {k:'leaf'|'ice'|'cone', i, x,y,size,rot, blur}
function floaters(list, t, inK = 1) {
  const N = { leaf: 3, ice: 3, cone: 2 };
  for (const f of list) {
    const bob = Math.sin(t * (f.sp || 1.3) + f.x * 0.01) * (f.amp ?? 14);
    const k = f.from ? eo(P(t, f.d || 0, (f.d || 0) + 0.7)) : 1;
    const x = f.from ? lerp(f.from[0], f.x, k) : f.x, y = (f.from ? lerp(f.from[1], f.y, k) : f.y) + bob;
    const rs = f.rs || 0.25;
    const sz = f.size * (f.from ? lerp(0.3, 1, k) : 1), al = inK * (f.a ?? 1), bl = f.blur ? 7 : 0;
    if (f.k === 'leaf') prop3('leaf' + (f.i % 3), x, y, sz, 0.35 * Math.sin(t * rs * 3 + f.x), 0.7 * Math.sin(t * rs * 2.2 + f.y * 0.01), f.rot + t * rs, al, bl);
    else prop3(f.k + (f.i % N[f.k]), x, y, sz, 0.5 + f.rot * 0.6 + t * rs * 1.1, f.x * 0.013 + t * rs * 1.7, f.rot, al, bl);
  }
}

// ---------- Scene 1: giant vertical type poster (0–4.5) ----------
const S1F = [
  { k: 'leaf', i: 0, x: 380, y: 760, size: 150, rot: -0.6, from: [700, 1150], d: 0.35, rs: 0.4 },
  { k: 'ice', i: 0, x: 980, y: 860, size: 150, rot: 0.3, from: [720, 1150], d: 0.4, rs: -0.3 },
  { k: 'leaf', i: 1, x: 1000, y: 1180, size: 170, rot: 0.9, from: [720, 1200], d: 0.45, rs: 0.3 },
  { k: 'ice', i: 1, x: 420, y: 1380, size: 120, rot: -0.2, from: [700, 1250], d: 0.5, rs: 0.35 },
  { k: 'leaf', i: 2, x: 470, y: 1040, size: 110, rot: 2.2, from: [700, 1150], d: 0.55, rs: -0.4 },
  { k: 'ice', i: 2, x: 940, y: 1480, size: 105, rot: 0.6, from: [720, 1300], d: 0.5, rs: 0.3 },
];
function s1(t) {
  radialBg('#15646f', '#0a3d46', '#031a1f', 700, 1150, 1400);
  // glow
  let g = ctx.createRadialGradient(720, 1150, 10, 720, 1150, 620);
  g.addColorStop(0, 'rgba(120,220,225,0.30)'); g.addColorStop(1, 'rgba(120,220,225,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // giant vertical CRYO
  ctx.save();
  ctx.font = '400 100px Anton'; const m = ctx.measureText('CRYO');
  const F = 100 * 1160 / m.width; ctx.font = `400 ${F}px Anton`;
  const asc = ctx.measureText('CRYO').actualBoundingBoxAscent;
  const k = eo(P(t, 0.0, 0.8));
  ctx.translate(120 + asc, 1860 + (1 - k) * 900); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = CREAM; ctx.fillText('CRYO', 0, 0); ctx.restore();
  // small vertical HERBAL
  ctx.save(); ctx.translate(92, 1860 + (1 - eo(P(t, 0.25, 1.0))) * 600); ctx.rotate(-Math.PI / 2);
  txt('HERBAL', 0, 0, '500 54px Montserrat', CREAM, 'left', 14); ctx.restore();
  // brand vertical right
  logo('cream', 60, 80, 250, eo(P(t, 1.0, 1.6)));
  // headline
  const hl = [['SEJUK', '400 200px Anton', 330, 0.3], ['BERANGIN', '400 124px Anton', 470, 0.42], ['SEKALI SEMBUR', '400 70px Anton', 560, 0.54]];
  for (const [s, f, y, d] of hl) { const kk = eo(P(t, d, d + 0.6)); txt(s, 1030 + (1 - kk) * 700, y, f, CREAM, 'right', 2); }
  txt('HERBAL CRYO SPRAY  •  20 mL', 1030, 620, '700 26px Montserrat', '#bfe7ea', 'right', 3, eo(P(t, 1.0, 1.5)));
  txt('AROMATERAPI HERBA & MAGNESIUM', 1030, 660, '700 26px Montserrat', '#bfe7ea', 'right', 3, eo(P(t, 1.1, 1.6)));
  // cones at the base (like chocolate pieces)
  const ck = eo(P(t, 0.6, 1.3));
  prop3('cone0', 900, 1760 + (1 - ck) * 400, 230, 0.25, t * 0.4, -0.5);
  prop3('cone1', 560, 1800 + (1 - ck) * 400, 190, 0.2, 1.5 + t * 0.3, 0.7);
  // bottle
  const bk = eb(P(t, 0.15, 1.0));
  const by = 1180 + Math.sin(t * 1.6) * 10, bh = 1020 * lerp(0.55, 1, bk), rot = -0.04;
  shadow(720, 1720, 220, 40, 0.45 * bk);
  const yaw1 = -0.45 + 0.5 * eo(P(t, 0, 1.6)) + 0.12 * Math.sin(t * 1.1);
  prod3('bottle', 720, by + (1 - bk) * 300, bh, rot, yaw1, 0.03, clamp(bk * 1.5));
  floaters(S1F, t);
  // spray
  const [nx, ny] = nozzle3(720, by + (1 - bk) * 300, bh, rot, yaw1, 0.03);
  mist(nx + 10, ny - 10, t - 2.5, -Math.PI / 2 - 1.15, 101, 0.75);
}

// ---------- Scene 2: flowing liquid waves + floating bottle (4.5–9.5) ----------
const BANDS = [ // bottom-most first
  { base: 2150, col: '#e3f1f1', amp: 10, ph: 0, drips: [], d: 0.0 },
  { base: 1180, col: '#8fd0d4', amp: 28, ph: 2.1, drips: [[150, 40, 120], [520, 34, 80], [880, 46, 160]], d: 0.06 },
  { base: 960, col: '#f7fcfc', amp: 30, ph: 0.7, drips: [[90, 38, 90], [400, 44, 170], [760, 30, 70], [1010, 40, 130]], d: 0.12 },
  { base: 760, col: '#a35c27', amp: 34, ph: 3.3, drips: [[230, 42, 150], [610, 36, 100], [930, 44, 190]], d: 0.18 },
  { base: 560, col: '#ecf7f6', amp: 30, ph: 1.4, drips: [[60, 40, 110], [350, 34, 80], [700, 46, 170], [1000, 34, 70]], d: 0.24 },
  { base: 330, col: '#0d5560', amp: 26, ph: 4.2, drips: [[180, 40, 140], [540, 46, 200], [880, 36, 100]], d: 0.30 },
];
function bandEdge(b, x, base, t, grow) {
  let y = base + b.amp * Math.sin(x * 0.0072 + b.ph + t * 0.7) + b.amp * 0.5 * Math.sin(x * 0.017 + b.ph * 1.7 - t * 0.5);
  for (const [dx0, w, len] of b.drips) {
    const dx = (x - dx0) / w;
    if (Math.abs(dx) < 1.6) {
      const core = Math.abs(dx) < 1 ? Math.pow(1 - dx * dx, 0.55) : 0;
      const neck = Math.exp(-dx * dx * 1.2) * 0.25;
      y += len * grow * Math.max(core, neck);
    }
  }
  return y;
}
const S2F = [
  { k: 'ice', i: 0, x: 170, y: 520, size: 130, rot: 0.3, rs: 0.2 },
  { k: 'leaf', i: 0, x: 900, y: 450, size: 150, rot: 0.8, rs: -0.25 },
  { k: 'leaf', i: 1, x: 140, y: 1150, size: 160, rot: -1.0, rs: 0.3 },
  { k: 'ice', i: 1, x: 940, y: 1080, size: 140, rot: -0.3, rs: 0.25 },
  { k: 'ice', i: 2, x: 220, y: 1450, size: 95, rot: 0.2, rs: -0.3 },
  { k: 'leaf', i: 2, x: 880, y: 1450, size: 120, rot: 2.5, rs: 0.3 },
  { k: 'ice', i: 0, x: 980, y: 760, size: 80, rot: 0.9, rs: 0.4, blur: 1 },
  { k: 'leaf', i: 0, x: 90, y: 860, size: 110, rot: 2.0, rs: -0.3, blur: 1 },
];
function s2(t) {
  if (t < 1.0) s1(4.5 + t);
  for (const b of BANDS) {
    const k = eio(P(t, b.d, b.d + 0.85));
    const base = b.base - (1 - k) * 2400 + t * 8;
    const grow = clamp(0.35 + t * 0.16, 0, 1.2);
    if (base + 300 < 0) continue;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(W, -20);
    const pts = [];
    for (let x = W; x >= 0; x -= 6) pts.push([x, bandEdge(b, x, base, t, grow)]);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.closePath();
    // shadow cast onto the band below
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
    ctx.fillStyle = b.col; ctx.fill(); ctx.restore();
    // glossy highlight along the edge
    ctx.save(); ctx.clip();
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y - 12) : ctx.moveTo(x, y - 12));
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y - 2) : ctx.moveTo(x, y - 2));
    ctx.strokeStyle = 'rgba(0,0,0,0.10)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
  // counter
  const ck = eo(P(t, 0.3, 1.0)); const cy = 1610 + (1 - ck) * 420;
  let g = ctx.createLinearGradient(0, cy, 0, H);
  g.addColorStop(0, '#bfe0e2'); g.addColorStop(0.08, '#9ccace'); g.addColorStop(1, '#5f9ea4');
  ctx.fillStyle = g; ctx.fillRect(0, cy, W, H - cy + 10);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(0, cy, W, 5);
  for (let i = 0; i < 7; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i * 180 - 60, cy + 20); ctx.bezierCurveTo(i * 180 + 40, cy + 120, i * 180 - 20, cy + 200, i * 180 + 90, H); ctx.stroke(); }
  // text
  const tk = eo(P(t, 0.9, 1.5));
  txt('SEMBURAN TERAPI SEJUK', 540, 190 - (1 - tk) * 40, '700 40px Montserrat', '#ffffff', 'center', 10, tk);
  txt('aroma herba & magnesium', 540, cy + 150, 'italic 400 64px "DM Serif Display"', TEAL, 'center', 0, eo(P(t, 1.2, 1.8)));
  logo('teal', 60, cy + 205, 170, ck);
  // bottle
  const bk = eb(P(t, 0.35, 1.15));
  const by = lerp(-500, 1040, bk) + Math.sin(t * 1.8) * 22, rot = -0.2 + Math.sin(t * 1.1) * 0.03;
  shadow(560, 1660, 230 - Math.sin(t * 1.8) * 15, 34, 0.35 * ck);
  prod3('bottle', 560, by, 980, rot, 0.35 * Math.sin(t * 0.9) + 0.1, 0.05);
  floaters(S2F, t, eo(P(t, 0.6, 1.2)));
}

// ---------- Scene 3: splash hero on cool grey (9.5–14.5) ----------
const S3F = [
  { k: 'leaf', i: 0, x: 120, y: 260, size: 300, rot: 0.6, rs: 0.1, blur: 1, amp: 20 },
  { k: 'leaf', i: 2, x: 980, y: 420, size: 260, rot: -0.9, rs: -0.12, blur: 1, amp: 18 },
  { k: 'ice', i: 0, x: 260, y: 620, size: 140, rot: 0.2, rs: 0.3 },
  { k: 'leaf', i: 1, x: 860, y: 760, size: 170, rot: 1.3, rs: -0.3 },
  { k: 'ice', i: 1, x: 950, y: 1180, size: 150, rot: -0.4, rs: 0.25 },
  { k: 'leaf', i: 0, x: 150, y: 1120, size: 180, rot: -1.6, rs: 0.28 },
  { k: 'ice', i: 2, x: 240, y: 1450, size: 110, rot: 0.7, rs: -0.3, blur: 1 },
  { k: 'leaf', i: 1, x: 1010, y: 1530, size: 230, rot: 2.6, rs: 0.15, blur: 1 },
];
const DROPS = (() => { const r = rng(77), a = []; for (let i = 0; i < 70; i++) a.push([0.1 + r() * 0.8, 0.5 + r() * 0.46, 3 + r() * 9, r()]); return a; })();
function s3(t) {
  radialBg('#eef2f4', '#c3cdd4', '#8d9ba6', 540, 900, 1300);
  for (let i = 0; i < 5; i++) { // fog
    const x = 540 + Math.sin(i * 2.1 + t * 0.3) * 420, y = 500 + i * 260;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 420);
    g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const floor = 1650;
  // floor
  let g = ctx.createLinearGradient(0, floor, 0, H);
  g.addColorStop(0, '#b4c1ca'); g.addColorStop(1, '#7e8e9a');
  ctx.fillStyle = g; ctx.fillRect(0, floor, W, H - floor);
  const by = 1000 + Math.sin(t * 1.4) * 18, bh = 960, rot = 0.05 + Math.sin(t * 0.9) * 0.02;
  const zk = 1 + t * 0.012; const yaw3 = -0.5 + t * 0.2;
  ctx.save(); ctx.translate(540, 1000); ctx.scale(zk, zk); ctx.translate(-540, -1000);
  // reflection
  ctx.save(); ctx.beginPath(); ctx.rect(0, floor, W, H); ctx.clip();
  ctx.translate(0, 2 * floor); ctx.scale(1, -1); prod3('bottle', 540, by + 120, bh, rot, yaw3, 0, 0.22); ctx.restore();
  g = ctx.createLinearGradient(0, floor, 0, floor + 260);
  g.addColorStop(0, 'rgba(180,193,202,0)'); g.addColorStop(1, 'rgba(150,165,176,0.9)');
  ctx.fillStyle = g; ctx.fillRect(0, floor, W, 270);
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(540, floor + 40 + i * 40, 200 + i * 90 + (t * 60 % 90), 10 + i * 6, 0, 0, 7); ctx.stroke(); }
  shadow(540, floor + 10, 210, 30, 0.3);
  floaters(S3F.filter(f => !f.blur || f.y < 900), t);
  prod3('bottle', 540, by + 120 - 120, bh, rot, yaw3, 0);
  // condensation
  const w = bh * 306 / 1104;
  ctx.save(); ctx.translate(540, by); ctx.rotate(rot);
  for (const [u, v, s, q] of DROPS) {
    const x = (u - 0.5) * w * 0.92, y = (v - 0.5) * bh; const k = clamp((t - 0.2 - q * 0.8) * 3);
    if (k <= 0) continue;
    ctx.globalAlpha = k * 0.9;
    ctx.fillStyle = 'rgba(255,235,210,0.18)'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.8, s, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(40,15,0,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.4, s * 0.25, 0, 7); ctx.fill();
  }
  ctx.restore();
  const [nx, ny] = nozzle3(540, by, bh, rot, yaw3, 0);
  mist(nx, ny, t - 0.45, -Math.PI / 2, 202, 1.25, SP.mistW, 'rgba(255,255,255,');
  mist(nx, ny, t - 0.55, -Math.PI / 2 - 0.9, 203, 0.9, SP.mistW, 'rgba(255,255,255,');
  mist(nx, ny, t - 0.6, -Math.PI / 2 + 0.9, 204, 0.9, SP.mistW, 'rgba(255,255,255,');
  floaters(S3F.filter(f => f.blur && f.y >= 900), t);
  ctx.restore();
  // text
  const k1 = eb(P(t, 0.55, 1.0));
  ctx.save(); ctx.translate(540, 230); ctx.scale(k1, k1);
  txt('PSSST!', 0, 0, '400 150px Anton', TEAL, 'center', 6, clamp(k1)); ctx.restore();
  txt('SEJUK SERTA-MERTA', 540, 320, '800 46px Montserrat', AMBER, 'center', 8, eo(P(t, 1.2, 1.7)));
  txt('Mentol  •  Herba  •  Magnesium Flakes', 540, 1850, '600 34px Montserrat', '#ffffff', 'center', 2, eo(P(t, 1.6, 2.2)));
}

// ---------- Scene 4: benefit typography (14.5–20) ----------
const WORDS = [['SAKIT', 'BADAN'], ['SENDI &', 'OTOT'], ['SAKIT', 'KEPALA'], ['HIDUNG', 'TERSUMBAT'], ['LOYA &', 'STRES']];
function s4(t) {
  radialBg('#ffffff', '#e4f4f4', '#b9e0e3', 540, 800, 1300);
  // diagonal frost streaks
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const x = ((i * 157 + t * 80) % 1400) - 200; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 500, H); ctx.stroke(); }
  ctx.restore();
  const lk = eo(P(t, 0.15, 0.6));
  ctx.fillStyle = AMBER; ctx.globalAlpha = lk;
  ctx.fillRect(540 - 380, 315, 120 * lk, 4); ctx.fillRect(540 + 260 + 120 * (1 - lk), 315, 120 * lk, 4); ctx.globalAlpha = 1;
  txt('BANTU LEGAKAN', 540, 330, '800 42px Montserrat', AMBER, 'center', 12, lk);
  const per = 1.0, t0 = 0.35;
  const i = clamp(Math.floor((t - t0) / per), 0, WORDS.length - 1);
  const lt = t - t0 - i * per;
  const last = i === WORDS.length - 1;
  txt(String(i + 1).padStart(2, '0') + ' / 05', 74, 1200, '700 30px Montserrat', TEAL2, 'left', 6, lk);
  if (t >= t0) {
    const [a, b] = WORDS[i];
    const fam = '400 # px Anton';
    const fs = Math.min(fitFont(a, '400 #px Anton', 960, 300), fitFont(b, '400 #px Anton', 960, 300));
    const lines = [[a, TEAL, 640], [b, AMBER, 640 + fs * 0.98]];
    lines.forEach(([s, col, y], j) => {
      const kin = eo(P(lt, j * 0.06, j * 0.06 + 0.3));
      const kout = last ? 0 : ei(P(lt, per - 0.18, per));
      ctx.save(); ctx.beginPath(); ctx.rect(0, y - fs * 0.95, W, fs * 1.02); ctx.clip();
      txt(s, 540, y + (1 - kin) * fs - kout * fs, `400 ${fs}px Anton`, col, 'center', 2);
      ctx.restore();
    });
  }
  // bottle + mist on each change
  const by = 1470 + Math.sin(t * 1.7) * 16, bh = 760, rot = -0.14;
  const bk = eo(P(t, 0.05, 0.6));
  shadow(800, 1880, 170, 26, 0.25);
  const yaw4 = 0.3 * Math.sin(t * 0.8) - 0.15;
  prod3('bottle', 800 + (1 - bk) * 400, by, bh, rot, yaw4, 0.05);
  const [nx, ny] = nozzle3(800 + (1 - bk) * 400, by, bh, rot, yaw4, 0.05);
  for (let k = 0; k < WORDS.length; k++) mist(nx, ny, t - t0 - k * per, -Math.PI / 2 - 0.25, 300 + k, 0.4, SP.mistT, 'rgba(90,170,180,');
  // leaves bursting with each word
  for (let k = 0; k < WORDS.length; k++) {
    const tl = t - t0 - k * per; if (tl < 0 || tl > 1.6) continue;
    const r = rng(500 + k);
    for (let j = 0; j < 3; j++) {
      const ang = -Math.PI / 2 - 0.4 - r() * 1.6, sp = 500 + r() * 400, kk = eo(clamp(tl / 1.2));
      const r1 = r(), r2 = r();
      prop3('leaf' + (j % 3), nx + Math.cos(ang) * sp * kk, ny + Math.sin(ang) * sp * kk + 300 * tl * tl, 90 + r1 * 50, 0.4 * Math.sin(tl * 5 + j), 0.8 * Math.sin(tl * 4 + j), r2 * 6 + tl * 3, 1 - clamp((tl - 0.9) / 0.6));
    }
  }
  prop3('ice0', 140, 1760, 150, 0.5, 0.6 + t * 0.2, 0.2); prop3('ice1', 290, 1830, 120, 0.4, -0.5 + t * 0.15, -0.4); prop3('leaf1', 210, 1650, 150, 0.3, 0.5 * Math.sin(t), -0.8);
  txt('Sembur.', 70, 1300, '400 76px "DM Serif Display"', TEAL, 'left', 0, eo(P(t, 0.8, 1.3)));
  txt('Hidu.', 70, 1390, '400 76px "DM Serif Display"', TEAL, 'left', 0, eo(P(t, 1.3, 1.8)));
  txt('Lega.', 70, 1480, 'italic 400 76px "DM Serif Display"', AMBER, 'left', 0, eo(P(t, 1.8, 2.3)));
}

// ---------- Scene 5: cloche reveal (20–23.5) ----------
function cubicPts(p) {
  const out = []; let L = 0, prev = null;
  for (let i = 0; i <= 300; i++) {
    const s = i / 300, u = 1 - s;
    const x = u * u * u * p[0][0] + 3 * u * u * s * p[1][0] + 3 * u * s * s * p[2][0] + s * s * s * p[3][0];
    const y = u * u * u * p[0][1] + 3 * u * u * s * p[1][1] + 3 * u * s * s * p[2][1] + s * s * s * p[3][1];
    if (prev) L += Math.hypot(x - prev[0], y - prev[1]);
    out.push([x, y, L]); prev = [x, y];
  }
  return out;
}
const PATHA = cubicPts([[-40, 230], [260, 120], [560, 230], [840, -40]]);
const PATHB = cubicPts([[-40, 1820], [300, 1560], [720, 1940], [1120, 1700]]);
function textOnPath(path, str, off, font, col, alpha) {
  ctx.save(); ctx.font = font; ctx.fillStyle = col; ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const total = path[path.length - 1][2];
  let d = -(off % 2000); let idx = 0; let j = 0;
  while (d < total) {
    const ch = str[j % str.length]; const cw = ctx.measureText(ch).width + 3; j++;
    const mid = d + cw / 2; d += cw;
    if (mid < 0) continue;
    while (idx < path.length - 1 && path[idx + 1][2] < mid) idx++;
    if (idx >= path.length - 1) break;
    const [x0, y0] = path[idx], [x1, y1] = path[idx + 1];
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.fillText(ch, 0, 0); ctx.restore();
  }
  ctx.restore();
}
function dome(cx, by, rx, hgt, rot) {
  ctx.save(); ctx.translate(cx, by); ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, hgt, 0, Math.PI, 2 * Math.PI); ctx.closePath();
  const g = ctx.createLinearGradient(-rx, 0, rx, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(0.3, 'rgba(255,255,255,0.04)'); g.addColorStop(0.8, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.stroke();
  // highlights
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.86, hgt * 0.9, 0, Math.PI * 1.08, Math.PI * 1.32); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.8, hgt * 0.84, 0, Math.PI * 1.36, Math.PI * 1.42); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.88, hgt * 0.9, 0, Math.PI * 1.75, Math.PI * 1.9); ctx.stroke();
  // rim
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * 0.12, 0, 0, Math.PI); ctx.stroke();
  // knob
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(0, -hgt - 14, 46, 22, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
function s5(t) {
  radialBg('#6a3418', '#43200d', '#1f0d04', 540, 1100, 1300);
  const pcx = 540, pcy = 1430;
  shadow(pcx, pcy + 50, 430, 70, 0.55);
  prod3('plate', pcx, pcy, 820, 0, 0, 0.32);
  shadow(pcx + 10, pcy - 10, 280, 40, 0.35);
  prod3('pack', pcx, pcy - 420, 840, 0, -0.25 + 0.25 * eo(P(t, 0.4, 2.5)), 0.12);
  const lk = eio(P(t, 0.45, 1.5));
  const wig = Math.sin(t * 20) * 0.01 * (1 - P(t, 0.2, 0.45)) * P(t, 0, 0.2);
  prod3('dome', pcx + lk * 260, pcy + 30 - lk * 1350, 1000, wig + lk * 0.28, t * 0.3, 0.2);
  // headline + curved copy
  const hk = eo(P(t, 1.0, 1.6));
  txt('Herbal Cryo', 70, 300 + (1 - hk) * 40, '400 128px "DM Serif Display"', CREAM, 'left', 0, hk);
  txt('Spray', 70, 430 + (1 - hk) * 40, 'italic 400 128px "DM Serif Display"', '#e9b98a', 'left', 0, eo(P(t, 1.15, 1.75)));
  const ck = eo(P(t, 0.3, 1.0));
  textOnPath(PATHA, 'sembur  •  sejuk  •  lega  •  berangin  •  ', t * 140 + 300, '500 34px Montserrat', CREAM, ck * 0.9);
  textOnPath(PATHB, 'terapi sejuk  •  aromaterapi  •  herba & magnesium  •  ', t * 140, '500 34px Montserrat', CREAM, ck * 0.9);
  // logo
  const lgk = eb(P(t, 0.2, 0.7));
  ctx.save(); ctx.translate(950, 140); ctx.scale(lgk, lgk);
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, 86, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e9b98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 76, 0, 7); ctx.stroke();
  logo('cream', 0, -30, 118, 1, 'center');
  ctx.restore();
}

// ---------- Scene 6: end card (23.5–26) ----------
function s6(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f8fdfd'); g.addColorStop(0.6, '#d9f0f1'); g.addColorStop(1, '#a9dade');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const k0 = eo(P(t, 0, 0.5));
  logo('teal', 540, 60, 290, k0, 'center');
  const fs = fitFont('HERBAL CRYO SPRAY', '400 #px Anton', 960, 170, 2);
  ctx.save(); ctx.translate(540, 360); const hk = eb(P(t, 0.05, 0.5)); ctx.scale(hk, hk);
  txt('HERBAL CRYO SPRAY', 0, 0, `400 ${fs}px Anton`, TEAL, 'center', 2, clamp(hk)); ctx.restore();
  txt('Semburan Terapi Sejuk, Berangin', 540, 440, '600 40px Montserrat', '#2a6f76', 'center', 0, eo(P(t, 0.2, 0.7)));
  txt('Aromaterapi dari Herba & Magnesium', 540, 494, '600 40px Montserrat', '#2a6f76', 'center', 0, eo(P(t, 0.3, 0.8)));
  // pack
  const pk = eb(P(t, 0.0, 0.6));
  shadow(540, 1500, 360, 50, 0.3);
  prod3('pack', 540, 1070 + Math.sin(t * 2) * 6, 880 * lerp(0.8, 1, pk), 0, -0.45 + 0.45 * eo(P(t, 0, 1.2)) + 0.05 * Math.sin(t * 1.5), 0.08, clamp(pk * 1.4));
  // pile
  const ik = eo(P(t, 0.15, 0.7));
  const pile = [['ice0', 170, 1500, 170, 0.3], ['leaf0', 300, 1450, 190, -1.1], ['ice1', 900, 1510, 160, -0.3], ['leaf1', 800, 1470, 170, 1.0], ['cone0', 120, 1400, 190, -0.4], ['ice2', 660, 1550, 110, 0.5], ['leaf2', 960, 1380, 150, 2.4], ['ice2', 400, 1560, 100, 0.2]];
  pile.forEach(([n, x, y, sz, r], i) => n.startsWith('leaf') ? prop3(n, x, y + (1 - ik) * 500, sz, 0.3, 0.4 * Math.sin(t + i), r + Math.sin(t * 2 + i) * 0.05) : prop3(n, x, y + (1 - ik) * 500, sz, 0.7 + r * 0.3, i * 0.9 + t * 0.25, r + Math.sin(t * 2 + i) * 0.05));
  // CTA
  const ck = eb(P(t, 0.35, 0.8)); const pulse = 1 + 0.03 * Math.sin(t * 7) * P(t, 0.9, 1.1);
  ctx.save(); ctx.translate(540, 1700); ctx.scale(ck * pulse, ck * pulse);
  ctx.shadowColor = 'rgba(13,85,96,0.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = TEAL; ctx.beginPath(); ctx.roundRect(-370, -64, 740, 128, 64); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(540, 1700); ctx.scale(ck * pulse, ck * pulse);
  txt('DAPATKAN SEKARANG', 0, 18, '800 50px Montserrat', '#ffffff', 'center', 3, clamp(ck)); ctx.restore();
  txt('0.68 fl oz  (20 mL)', 540, 1840, '600 32px Montserrat', TEAL, 'center', 2, eo(P(t, 0.6, 1.0)));
}

function flash(a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }

function render(T) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  if (T < 4.5) s1(T);
  else if (T < 9.5) { s2(T - 4.5); flash(P(T, 9.35, 9.5)); }
  else if (T < 14.5) { s3(T - 9.5); flash(1 - P(T, 9.5, 9.8)); }
  else if (T < 20) {
    const lt = T - 14.5;
    if (lt < 0.55) {
      s3(T - 9.5);
      const by = 1000 + Math.sin((T - 9.5) * 1.4) * 18;
      const [nx, ny] = nozzle3(540, by, 960, 0.05 + Math.sin((T - 9.5) * 0.9) * 0.02, -0.5 + (T - 9.5) * 0.2, 0);
      ctx.save(); ctx.beginPath(); ctx.arc(nx, ny, eio(lt / 0.55) * 2300, 0, 7); ctx.clip(); s4(lt); ctx.restore();
    } else s4(lt);
  } else if (T < 23.5) {
    const lt = T - 20;
    if (lt < 0.5) {
      const k = eio(lt / 0.5);
      ctx.save(); ctx.translate(0, -k * H); s4(T - 14.5); ctx.restore();
      ctx.save(); ctx.translate(0, (1 - k) * H); s5(lt); ctx.restore();
    } else s5(lt);
    flash(P(T, 23.38, 23.5));
  } else { s6(T - 23.5); flash(1 - P(T, 23.5, 23.8)); }
}

(async () => {
  await Promise.all(['bottle', 'box', 'pack'].map(n => new Promise(r => { const i = new Image(); i.onload = r; i.src = 'assets/' + n + '.png'; IM[n] = i; })));
  await Promise.all(['400 100px Anton', '400 100px "DM Serif Display"', 'italic 400 100px "DM Serif Display"', '500 100px Montserrat', '600 100px Montserrat', '700 100px Montserrat', '800 100px Montserrat'].map(f => document.fonts.load(f)));
  buildSprites();
  window.SP = SP; window.__spres();
  for (const c of ['cream', 'teal']) await new Promise(r => { const i = new Image(); i.onload = r; i.src = 'assets/logo_' + c + '.png'; LOGO[c] = i; });
  await new Promise(r => { const c = () => (window.R3 && window.R3.ready) ? r() : setTimeout(c, 20); c(); });
  await window.R3.ready;
  render(0);
  window.READY = true;
})();
