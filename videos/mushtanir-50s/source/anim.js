// Mushtanir – 50s vertical ad. Deterministic: render(T) draws the frame at T seconds.
const W = 1080, H = 1920, DUR = 48.5;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

// ---------- text helpers ----------
function rowText(g, s, cx, yb, capH, tw, color, sxMin = 0.5, sxMax = 1.7) {
  const fs = capH / CAP; g.font = `${fs}px Anton`; const w = g.measureText(s).width;
  const sx = clamp(tw / w, sxMin, sxMax);
  g.save(); g.translate(cx, yb); g.scale(sx, 1); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, 0, 0); g.restore();
}
function T_(g, s, x, y, font, color, align = 'left', base = 'alphabetic') { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); }
function spaced(g, s, x, y, font, color, sp, align = 'left') {
  g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  let w = 0; for (const ch of s) w += g.measureText(ch).width + sp; w -= sp;
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  for (const ch of s) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + sp; }
}
function pill(g, x, y, w, h, fill, stroke, lw = 3) { g.beginPath(); g.roundRect(x, y, w, h, h / 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function spr(c, x, y, rot = 0, sc = 1, ax = 0.5, ay = 0.5, alpha = 1) {
  if (sc <= 0.001 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.drawImage(c, -c.width * ax, -c.height * ay); ctx.restore();
}


function makeLeaf(L, dark) {
  const w = L * 0.46; const c = mk(w * 1.3 + 20, L * 1.2 + 20), g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2 - L * 0.04);
  g.beginPath(); g.moveTo(0, -L / 2);
  g.bezierCurveTo(w * 0.7, -L * 0.3, w * 0.6, L * 0.3, 0, L / 2);
  g.bezierCurveTo(-w * 0.6, L * 0.3, -w * 0.7, -L * 0.3, 0, -L / 2); g.closePath();
  const gr = g.createLinearGradient(-w / 2, -L / 2, w / 2, L / 2);
  gr.addColorStop(0, dark ? '#3c8f3a' : '#6fcf4f'); gr.addColorStop(1, dark ? '#124c1d' : '#24862f');
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(220,255,200,0.55)'; g.lineWidth = Math.max(1.5, L * 0.018); g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, L / 2); g.lineTo(0, -L / 2 * 0.9); g.stroke();
  for (let k = 1; k < 6; k++) { const y = L / 2 - k * L / 6.2; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(sd * w * 0.2, y - L * 0.05, sd * w * 0.36, y - L * 0.13); g.stroke(); } }
  return c;
}

// ----- mini people (feet at 0,0; height h) -----
function person(g, kind, h, t = 0) {
  const u = h / 100; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(0, 0, 22 * u, 5 * u, 0, 0, 7); g.fill();
  const skin = '#c98a5e';
  const limb = (x1, y1, x2, y2, x3, y3, col, w) => { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.moveTo(x1 * u, y1 * u); g.quadraticCurveTo(x2 * u, y2 * u, x3 * u, y3 * u); g.stroke(); };
  const head = (y, hair) => { g.fillStyle = skin; g.beginPath(); g.arc(0, y * u, 11 * u, 0, 7); g.fill(); if (hair) { g.fillStyle = hair; g.beginPath(); g.arc(0, (y - 2) * u, 11.5 * u, Math.PI * 1.05, Math.PI * 1.95); g.fill(); } };
  const hijab = (y, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, y * u, 13.5 * u, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(16 * u, (y + 20) * u); g.lineTo(-16 * u, (y + 20) * u); g.closePath(); g.fill(); g.fillStyle = skin; g.beginPath(); g.ellipse(0, (y + 1.5) * u, 8 * u, 9.5 * u, 0, 0, 7); g.fill(); };
  const sw = Math.sin(t * 6);
  if (kind === 'student') {
    limb(-5, -45, -6, -20, -8, -2, '#2d3550', 8); limb(5, -45, 6, -20, 8, -2, '#2d3550', 8);
    g.fillStyle = '#d13b2f'; g.beginPath(); g.roundRect(-17 * u, -74 * u, 10 * u, 26 * u, 4 * u); g.fill();
    g.fillStyle = '#3d7be0'; g.beginPath(); g.roundRect(-11 * u, -78 * u, 22 * u, 36 * u, 6 * u); g.fill();
    limb(-9, -72, -2, -60, 6, -62, '#3d7be0', 7); limb(9, -72, 12, -62, 10, -62, '#3d7be0', 7);
    head(-89, '#1c1410');
    g.fillStyle = '#f5d24a'; g.save(); g.translate(10 * u, -66 * u); g.rotate(-0.2); g.fillRect(-8 * u, -6 * u, 16 * u, 12 * u); g.fillStyle = '#fff'; g.fillRect(-7 * u, -5 * u, 6.5 * u, 10 * u); g.fillRect(0.5 * u, -5 * u, 6.5 * u, 10 * u); g.restore();
  } else if (kind === 'worker') { // sitting, legs forward-down
    limb(-4, -34, 14, -34, 16, -10, '#2b2f3a', 8); limb(4, -34, 22, -32, 24, -8, '#2b2f3a', 8);
    g.fillStyle = '#f4f6fa'; g.beginPath(); g.roundRect(-11 * u, -70 * u, 22 * u, 38 * u, 6 * u); g.fill();
    g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(0, -68 * u); g.lineTo(3 * u, -50 * u); g.lineTo(0, -45 * u); g.lineTo(-3 * u, -50 * u); g.fill();
    head(-81, '#191919');
    g.fillStyle = '#9aa3ad'; g.save(); g.translate(14 * u, -44 * u); g.rotate(-0.15); g.fillRect(-2 * u, -2 * u, 22 * u, 3 * u); g.fillStyle = '#5b6570'; g.fillRect(-2 * u, -18 * u, 3 * u, 17 * u); g.restore();
    limb(-6, -64, 6, -50, 18, -48, '#f4f6fa', 6); limb(7, -64, 14, -52, 22, -50, '#f4f6fa', 6);
  } else if (kind === 'mom') {
    g.fillStyle = '#e86a8c'; g.beginPath(); g.moveTo(-10 * u, -66 * u); g.lineTo(10 * u, -66 * u); g.lineTo(17 * u, -2 * u); g.lineTo(-17 * u, -2 * u); g.closePath(); g.fill();
    g.fillStyle = '#c94a70'; g.fillRect(-17 * u, -14 * u, 34 * u, 4 * u);
    limb(-9, -62, -16, -48, -12, -36, '#e86a8c', 7);
    limb(9, -62, 18 + 4 * sw, -76, 20 + 3 * sw, -92, '#e86a8c', 7);
    hijab(-82, '#7e57c2');
  } else if (kind === 'queen') {
    g.fillStyle = '#8e2b4b'; g.beginPath(); g.moveTo(-10 * u, -66 * u); g.lineTo(10 * u, -66 * u); g.lineTo(16 * u, -2 * u); g.lineTo(-16 * u, -2 * u); g.closePath(); g.fill();
    const up = 0.5 + 0.5 * Math.sin(t * 3);
    limb(-9, -62, -18, -80, -14 - 4 * up, -100, '#8e2b4b', 7); limb(9, -62, 18, -80, 14 + 4 * up, -100, '#8e2b4b', 7);
    hijab(-82, '#f2a03d');
    g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(-9 * u, -95 * u); g.lineTo(-9 * u, -105 * u); g.lineTo(-4.5 * u, -99 * u); g.lineTo(0, -107 * u); g.lineTo(4.5 * u, -99 * u); g.lineTo(9 * u, -105 * u); g.lineTo(9 * u, -95 * u); g.closePath(); g.fill();
  } else if (kind === 'elder') {
    limb(-5, -45, -5, -20, -7, -2, '#5a4636', 8); limb(5, -45, 7, -20, 9, -2, '#5a4636', 8);
    g.fillStyle = '#2f7d6d'; g.beginPath(); g.roundRect(-12 * u, -78 * u, 24 * u, 36 * u, 6 * u); g.fill();
    g.fillStyle = '#f2c94c'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc((-7 + (k % 3) * 7) * u, (-70 + Math.floor(k / 3) * 14) * u, 2.2 * u, 0, 7); g.fill(); }
    limb(10, -72, 18, -55, 20, -46, '#2f7d6d', 7);
    g.strokeStyle = '#6b4a2b'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(21 * u, -48 * u); g.lineTo(23 * u, 0); g.stroke(); g.beginPath(); g.arc(17 * u, -48 * u, 4 * u, Math.PI, 0); g.stroke();
    limb(-10, -72, -14, -58, -12 + 3 * sw, -66, '#2f7d6d', 7);
    head(-89, '#e8e8e8');
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.roundRect(-10 * u, -104 * u, 20 * u, 9 * u, 2 * u); g.fill();
    g.strokeStyle = '#ddd'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(-6 * u, -84 * u); g.quadraticCurveTo(0, -80 * u, 6 * u, -84 * u); g.stroke();
  } else if (kind === 'man') {
    limb(-5, -45, -5, -20, -7, -2, '#2b2f3a', 8); limb(5, -45, 6, -20, 8, -2, '#2b2f3a', 8);
    g.fillStyle = '#2f7d4a'; g.beginPath(); g.roundRect(-12 * u, -80 * u, 24 * u, 40 * u, 6 * u); g.fill();
    g.fillStyle = '#d9b54a'; g.fillRect(-12 * u, -46 * u, 24 * u, 5 * u);
    limb(-10, -74, -15, -58, -13, -44, '#2f7d4a', 7); limb(10, -74, 18 + 3 * sw, -86, 22 + 2 * sw, -100, '#2f7d4a', 7);
    head(-91, '#191919');
    g.fillStyle = '#151515'; g.beginPath(); g.roundRect(-10.5 * u, -108 * u, 21 * u, 10 * u, 2 * u); g.fill();
  } else if (kind === 'kid') {
    limb(-4, -32, -4, -15, -6, -2, '#2d3550', 7); limb(4, -32, 5, -15, 7, -2, '#2d3550', 7);
    g.fillStyle = '#f2a03d'; g.beginPath(); g.roundRect(-10 * u, -58 * u, 20 * u, 28 * u, 6 * u); g.fill();
    limb(-8, -54, -16, -64, -18 + 3 * sw, -76, '#f2a03d', 6); limb(8, -54, 16, -64, 18 - 3 * sw, -76, '#f2a03d', 6);
    head(-70, '#2a1a10');
  }
  g.restore();
}
function drawPerson(kind, x, y, h, t, rot = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); person(ctx, kind, h, t); ctx.restore(); }

function glow(x, y, r, col, a) { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }

// ribbon along a centerline function f(s)->[x,y], twisting
function ribbon(f, s0, s1, width, twist, phase, n = 220) {
  const pts = []; for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); pts.push([...f(s), s]); }
  for (let i = 0; i < n; i++) {
    const [x1, y1, s] = pts[i], [x2, y2] = pts[i + 1];
    const ax = x2 - x1, ay = y2 - y1, l = Math.hypot(ax, ay) || 1; const nx = -ay / l, ny = ax / l;
    const wa = Math.cos(s * twist + phase), wb = Math.cos((s + (s1 - s0) / n) * twist + phase);
    const h1 = width * wa / 2, h2 = width * wb / 2;
    const front = (wa + wb) > 0; const shade = Math.abs(wa);
    ctx.fillStyle = front ? `rgb(${lerp(178, 222, shade) | 0},${lerp(160, 210, shade) | 0},${lerp(214, 244, shade) | 0})` : `rgb(${lerp(140, 170, shade) | 0},${lerp(118, 148, shade) | 0},${lerp(190, 210, shade) | 0})`;
    ctx.beginPath(); ctx.moveTo(x1 + nx * h1, y1 + ny * h1); ctx.lineTo(x2 + nx * h2, y2 + ny * h2); ctx.lineTo(x2 - nx * h2, y2 - ny * h2); ctx.lineTo(x1 - nx * h1, y1 - ny * h1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.2; ctx.stroke();
  }
}

// ================= Mushtanir-specific =================
const GREEN = '#2f4a12', DGREEN = '#1c2c09', GOLD = '#e9a21a', GOLD2 = '#f6c955', CREAM = '#f3ede1', HOOKC = '#3f5a14';
const FS = { anton: 'Anton', serif: '"DM Serif Display"', mont: 'Montserrat', groovy: 'Shrikhand', hand: 'Caveat', blk: '"Archivo Black"' };
let CAP = 0.72, CAPG = 0.7, CAPB = 0.72;
const IM = {};

function star4(x, y, r, col, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.quadraticCurveTo(0, 0, Math.cos(a) * r, Math.sin(a) * r); ctx.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 4) * r * 0.12, Math.sin(a + Math.PI / 4) * r * 0.12); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function starburst(x, y, ro, ri, n, col, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? ri : ro; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function fitFont(g, s, font, size, maxW) { let fs = size; g.font = font.replace('#', fs); while (g.measureText(s).width > maxW && fs > 10) { fs -= 1; g.font = font.replace('#', fs); } return fs; }
function handArrow(x1, y1, cx, cy, x2, y2, p, col, lw = 6) { // hand-drawn arrow revealed by p
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const N = 40, pts = [];
  for (let i = 0; i <= N; i++) { const s = i / N; pts.push([(1 - s) * (1 - s) * x1 + 2 * (1 - s) * s * cx + s * s * x2, (1 - s) * (1 - s) * y1 + 2 * (1 - s) * s * cy + s * s * y2]); }
  const m = Math.max(1, Math.round(N * p));
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= m; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
  if (p > 0.85) {
    const a = P(p, 0.85, 1); const [ex, ey] = pts[N], [px, py] = pts[N - 4]; const ang = Math.atan2(ey - py, ex - px);
    ctx.beginPath(); ctx.moveTo(ex - Math.cos(ang - 0.5) * 30 * a, ey - Math.sin(ang - 0.5) * 30 * a); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(ang + 0.5) * 30 * a, ey - Math.sin(ang + 0.5) * 30 * a); ctx.stroke();
  }
  ctx.restore();
}

// ---------- sprites ----------
function makeBean(S, green) {
  const c = mk(S * 0.8 + 10, S + 10), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2);
  const rw = S * 0.36, rh = S * 0.49;
  let gr = g.createRadialGradient(-rw * 0.35, -rh * 0.4, S * 0.04, 0, 0, S * 0.58);
  if (green) { gr.addColorStop(0, '#dfe6b4'); gr.addColorStop(0.45, '#a3b263'); gr.addColorStop(1, '#4c5a22'); }
  else { gr.addColorStop(0, '#b06c3d'); gr.addColorStop(0.45, '#6e361a'); gr.addColorStop(1, '#2b1206'); }
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rw, rh, 0, 0, 7); g.fill();
  g.strokeStyle = green ? '#55632a' : '#231004'; g.lineWidth = S * 0.05; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -rh * 0.86); g.bezierCurveTo(rw * 0.42, -rh * 0.3, -rw * 0.42, rh * 0.3, 0, rh * 0.86); g.stroke();
  g.fillStyle = 'rgba(255,255,240,0.38)'; g.beginPath(); g.ellipse(-rw * 0.5, -rh * 0.33, rw * 0.16, rh * 0.28, 0.25, 0, 7); g.fill();
  return c;
}
function makePom(S, half) {
  const c = mk(S * 1.1, S * 1.15), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.55); const R = S * 0.44; const r = rng(half ? 5 : 6);
  // crown
  g.fillStyle = '#8e1424';
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * R * 0.09 - R * 0.07, -R * 0.86); g.lineTo(i * R * 0.13, -R * 1.18 + Math.abs(i) * R * 0.05); g.lineTo(i * R * 0.09 + R * 0.07, -R * 0.86); g.fill(); }
  let gr = g.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.1, 0, 0, R * 1.05);
  gr.addColorStop(0, '#ff6b6b'); gr.addColorStop(0.5, '#c5162c'); gr.addColorStop(1, '#5e0612');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  if (!half) {
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-R * 0.4, -R * 0.42, R * 0.2, R * 0.1, -0.7, 0, 7); g.fill();
    return c;
  }
  // cut face
  const ri = R * 0.86;
  gr = g.createRadialGradient(0, 0, ri * 0.2, 0, 0, ri); gr.addColorStop(0, '#fff0d8'); gr.addColorStop(1, '#f0c79a');
  g.fillStyle = gr; g.beginPath(); g.arc(0, R * 0.02, ri, 0, 7); g.fill();
  const memb = [0.3, 1.9, 3.4, 4.9];
  for (let k = 0; k < 520; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * ri * 0.92;
    if (memb.some(m => Math.abs(((a - m + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.1 + 6 / (d + 1))) continue;
    if (d < ri * 0.12) continue;
    const x = Math.cos(a) * d, y = Math.sin(a) * d + R * 0.02, s = S * (0.028 + r() * 0.012);
    const ag = g.createRadialGradient(x - s * 0.3, y - s * 0.4, s * 0.1, x, y, s * 1.2);
    ag.addColorStop(0, '#ff8ea0'); ag.addColorStop(0.5, '#d9112f'); ag.addColorStop(1, '#78000f');
    g.fillStyle = ag; g.beginPath(); g.ellipse(x, y, s, s * 1.2, a, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.4, s * 0.25, 0, 7); g.fill();
  }
  return c;
}
function makeMang(S, open) {
  const c = mk(S * 1.1, S * 1.1), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.56); const R = S * 0.42;
  let gr = g.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.1, 0, 0, R * 1.05);
  gr.addColorStop(0, '#9b4d86'); gr.addColorStop(0.5, '#4d1238'); gr.addColorStop(1, '#1f0416');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  if (open) {
    const ri = R * 0.8; gr = g.createRadialGradient(0, -R * 0.05, ri * 0.5, 0, -R * 0.05, ri);
    gr.addColorStop(0, '#c97aa5'); gr.addColorStop(1, '#7a1f55');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -R * 0.05, ri, ri * 0.96, 0, 0, 7); g.fill();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.2; g.save(); g.translate(Math.cos(a) * ri * 0.36, -R * 0.05 + Math.sin(a) * ri * 0.36); g.rotate(a);
      const sg = g.createRadialGradient(-ri * 0.05, -ri * 0.08, 2, 0, 0, ri * 0.42); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.7, '#f4ece4'); sg.addColorStop(1, '#d9c7bb');
      g.fillStyle = sg; g.beginPath(); g.ellipse(0, 0, ri * 0.4, ri * 0.27, 0, 0, 7); g.fill(); g.restore();
    }
    return c;
  }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-R * 0.4, -R * 0.35, R * 0.2, R * 0.1, -0.7, 0, 7); g.fill();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4; g.save(); g.translate(Math.cos(a) * R * 0.22, -R * 0.82 + Math.sin(a) * R * 0.08); g.rotate(a * 0.3);
    const lg = g.createLinearGradient(0, -R * 0.15, 0, R * 0.15); lg.addColorStop(0, '#9cc25a'); lg.addColorStop(1, '#3f6a1d');
    g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, R * 0.26, R * 0.12, 0, 0, 7); g.fill(); g.restore();
  }
  g.strokeStyle = '#5b4a22'; g.lineWidth = R * 0.08; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -R * 0.88); g.quadraticCurveTo(R * 0.04, -R * 1.05, R * 0.12, -R * 1.12); g.stroke();
  return c;
}
function makeNoni(S) { // buah mengkudu: lumpy pale yellow-green oval covered in eyes
  const c = mk(S * 0.8, S * 1.1), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.53); const rx = S * 0.3, ry = S * 0.44; const r = rng(17);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(S * 0.02, S * 0.03, rx * 1.02, ry * 1.01, 0, 0, 7); g.fill();
  let gr = g.createRadialGradient(-rx * 0.4, -ry * 0.35, S * 0.03, 0, 0, ry * 1.1);
  gr.addColorStop(0, '#fbf7d2'); gr.addColorStop(0.45, '#e2e3a0'); gr.addColorStop(1, '#a9b25a');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
  g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
  const cell = S * 0.075;
  for (let yy = -ry; yy <= ry; yy += cell * 0.86) for (let xx = -rx; xx <= rx; xx += cell) {
    const x = xx + ((Math.round(yy / (cell * 0.86)) & 1) ? cell / 2 : 0) + (r() - 0.5) * cell * 0.25, y = yy + (r() - 0.5) * cell * 0.25;
    const d = (x / rx) ** 2 + (y / ry) ** 2; if (d > 1.05) continue;
    const lit = clamp(0.75 - (x / rx) * 0.35 - (y / ry) * 0.35 - d * 0.3, 0, 1);
    const bg = g.createRadialGradient(x - cell * 0.15, y - cell * 0.15, 1, x, y, cell * 0.6);
    bg.addColorStop(0, `rgba(255,255,235,${0.25 + 0.5 * lit})`); bg.addColorStop(1, 'rgba(120,130,50,0.25)');
    g.fillStyle = bg; g.beginPath(); g.ellipse(x, y, cell * 0.5, cell * 0.46, r() * 3, 0, 7); g.fill();
    g.fillStyle = `rgba(95,70,30,${0.55 + 0.3 * (1 - lit)})`; g.beginPath(); g.ellipse(x, y, cell * 0.09, cell * 0.07, 0, 0, 7); g.fill();
  }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-rx * 0.45, -ry * 0.45, rx * 0.16, ry * 0.08, -0.6, 0, 7); g.fill();
  const lg = g.createLinearGradient(0, -ry - S * 0.06, 0, -ry + S * 0.03); lg.addColorStop(0, '#6a8c2c'); lg.addColorStop(1, '#3f5e16');
  g.fillStyle = lg; g.beginPath(); g.ellipse(0, -ry + S * 0.01, rx * 0.38, S * 0.035, 0, 0, 7); g.fill();
  g.strokeStyle = '#5b4a22'; g.lineWidth = S * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -ry); g.quadraticCurveTo(S * 0.02, -ry - S * 0.06, S * 0.06, -ry - S * 0.08); g.stroke();
  return c;
}
function makeComb(S) {
  const c = mk(S * 1.1, S * 0.9), g = c.getContext('2d'); const hr = S * 0.1; const cx0 = c.width / 2, cy0 = c.height / 2;
  g.save(); g.beginPath(); g.ellipse(cx0, cy0, S * 0.5, S * 0.38, -0.1, 0, 7); g.clip();
  g.fillStyle = '#b8720a'; g.fillRect(0, 0, c.width, c.height);
  for (let row = -6; row < 8; row++) for (let col = -6; col < 8; col++) {
    const x = cx0 + col * hr * 1.75 + (row % 2) * hr * 0.875, y = cy0 + row * hr * 1.52;
    const hg = g.createRadialGradient(x - hr * 0.3, y - hr * 0.3, 1, x, y, hr);
    hg.addColorStop(0, '#ffe08a'); hg.addColorStop(0.6, '#f2a516'); hg.addColorStop(1, '#c47a06');
    g.fillStyle = hg; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g.lineTo(x + Math.cos(a) * hr * 0.86, y + Math.sin(a) * hr * 0.86); } g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(x - hr * 0.3, y - hr * 0.35, hr * 0.22, hr * 0.12, -0.5, 0, 7); g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(120,70,0,0.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx0, cy0, S * 0.5, S * 0.38, -0.1, 0, 7); g.stroke();
  return c;
}
function makeDipper(L) { // horizontal, head at right
  const c = mk(L * 1.05, L * 0.3), g = c.getContext('2d'); const cy = c.height / 2;
  let gr = g.createLinearGradient(0, cy - 10, 0, cy + 10); gr.addColorStop(0, '#d9a36a'); gr.addColorStop(1, '#8a5a2b');
  g.fillStyle = gr; g.beginPath(); g.roundRect(L * 0.02, cy - L * 0.025, L * 0.62, L * 0.05, L * 0.025); g.fill();
  const hx = L * 0.64, hw = L * 0.34, hh = L * 0.2;
  for (let i = 0; i < 6; i++) {
    const x = hx + i * hw / 6; const k = 1 - Math.abs(i - 2.5) / 4;
    const rg = g.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); rg.addColorStop(0, '#e3b06f'); rg.addColorStop(0.5, '#b07338'); rg.addColorStop(1, '#6e4219');
    g.fillStyle = rg; g.beginPath(); g.ellipse(x + hw / 12, cy, hw / 12, hh / 2 * (0.75 + 0.25 * k), 0, 0, 7); g.fill();
  }
  gr = g.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); gr.addColorStop(0, 'rgba(255,215,90,0.75)'); gr.addColorStop(1, 'rgba(225,140,10,0.9)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(hx + hw / 2, cy + hh * 0.08, hw * 0.55, hh * 0.52, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(hx + hw * 0.4, cy - hh * 0.25, hw * 0.25, hh * 0.08, 0, 0, 7); g.fill();
  return c;
}
function drip(x, y, t, len, w = 18) { // honey strand + falling drop, cyclic
  const ph = (t % 1.4) / 1.4; const l = len * eio(Math.min(1, ph * 1.4));
  const gr = ctx.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, '#d98a06'); gr.addColorStop(0.45, '#ffd35a'); gr.addColorStop(1, '#c47406');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w * 0.15, y + l * 0.5, x - w * 0.12, y + l); ctx.lineTo(x + w * 0.12, y + l); ctx.quadraticCurveTo(x + w * 0.15, y + l * 0.5, x + w / 2, y); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + l, w * 0.42, 0, 7); ctx.fill();
  if (ph > 0.72) { const fy = y + len + ei((ph - 0.72) / 0.28) * 260; ctx.beginPath(); ctx.ellipse(x, fy, w * 0.4, w * 0.55, 0, 0, 7); ctx.fill(); }
}
function makeTopGlass(R) { // top-down glass of dark ruby juice with ice
  const c = mk(R * 2.2, R * 2.2), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); const r = rng(9);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(R * 0.08, R * 0.1, R * 1.02, 0, 7); g.fill();
  let gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.2, 0, 0, R); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(225,225,225,0.95)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  gr = g.createRadialGradient(-R * 0.2, -R * 0.2, R * 0.1, 0, 0, R * 0.9); gr.addColorStop(0, '#b0453a'); gr.addColorStop(0.6, '#7a1f22'); gr.addColorStop(1, '#4a0c14');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.88, 0, 7); g.fill();
  for (let i = 0; i < 6; i++) {
    const a = r() * 7, d = R * (0.25 + r() * 0.45), s = R * (0.16 + r() * 0.06);
    g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(r() * 2);
    g.fillStyle = 'rgba(255,235,235,0.35)'; g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, s * 0.35); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-s * 0.3, -s * 0.4, s * 0.4, s * 0.12, -0.4, 0, 7); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = R * 0.04; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R * 0.95, Math.PI * 1.05, Math.PI * 1.5); g.stroke();
  return c;
}
function makeSpeckle() { // cream paper like the mojito poster
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(31);
  g.fillStyle = '#efe9dc'; g.fillRect(0, 0, W, H);
  const id = g.getImageData(0, 0, W, H);
  for (let i = 0; i < id.data.length; i += 4) { const v = (r() - 0.5) * 14; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(40,30,20,${0.15 + r() * 0.5})`; g.beginPath(); g.arc(r() * W, r() * H, 0.6 + r() * 1.8, 0, 7); g.fill(); }
  // soft diagonal shadow from the left, like a window shadow
  const s = mk(W, H), sg = s.getContext('2d'); sg.filter = 'blur(40px)'; sg.fillStyle = 'rgba(60,45,30,0.22)';
  sg.beginPath(); sg.moveTo(-100, 950); sg.lineTo(330, 1040); sg.lineTo(260, 1700); sg.lineTo(-100, 1760); sg.closePath(); sg.fill();
  g.drawImage(s, 0, 0); return c;
}
function makeDotBg() { // dark green with gold halftone dots (from the bottle's pattern)
  const c = mk(W, H), g = c.getContext('2d');
  const gr = g.createRadialGradient(540, 900, 50, 540, 960, 1300); gr.addColorStop(0, '#4d6e1a'); gr.addColorStop(0.55, '#2a420e'); gr.addColorStop(1, '#121d05');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let y = 0; y < 760; y += 46) for (let x = (y / 46 % 2) * 23; x < W; x += 46) {
    const k = 1 - y / 760; g.fillStyle = `rgba(214,190,60,${0.10 + 0.18 * k})`; g.beginPath(); g.arc(x, y, 6 + 12 * k, 0, 7); g.fill();
  }
  return c;
}
let BOTC, BOTG;
function bottleShine(sh) { // bottle with a moving light band (sh 0..1, <=0 none)
  BOTG.clearRect(0, 0, BOTC.width, BOTC.height); BOTG.globalCompositeOperation = 'source-over'; BOTG.drawImage(IM.bottle, 0, 0);
  if (sh > 0 && sh < 1) {
    BOTG.globalCompositeOperation = 'source-atop'; const y = lerp(-300, BOTC.height + 300, sh);
    const gr = BOTG.createLinearGradient(0, y - 220, 0, y + 220); gr.addColorStop(0, 'rgba(255,255,220,0)'); gr.addColorStop(0.5, 'rgba(255,250,210,0.45)'); gr.addColorStop(1, 'rgba(255,255,220,0)');
    BOTG.save(); BOTG.translate(BOTC.width / 2, y); BOTG.rotate(-0.4); BOTG.translate(-BOTC.width / 2, -y); BOTG.fillStyle = gr; BOTG.fillRect(-400, y - 220, BOTC.width + 800, 440); BOTG.restore();
  }
  return BOTC;
}
function drawBottle(x, y, sc, rot, sh = 0, shadow = 'rgba(40,30,10,0.35)', alpha = 1) {
  const c = bottleShine(sh);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = 40; ctx.shadowOffsetX = 26; ctx.shadowOffsetY = 30; }
  ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore();
}

// =============== SCENES 1+2: MOJITO-STYLE STACK (hook -> brand) 0 – 12.8 ===============
const HOOKW = [[0.2, 'PENAT?'], [1.4, 'KEMBUNG?'], [2.6, 'SAKIT SENDI?'], [3.8, 'KOLESTEROL?'], [5.0, 'MUSHTANIR']];
function stackRow(s, cx, yb, capH, tw, col, sy) {
  if (sy <= 0.01) return;
  ctx.font = `${capH / CAPG}px Shrikhand`; const w = ctx.measureText(s).width; const sx = clamp(tw / w, 0.4, 1.4);
  ctx.save(); ctx.translate(cx, yb - capH / 2); ctx.scale(sx, sy); ctx.translate(0, capH / 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#efe9dc'; ctx.lineWidth = 14 / sx; ctx.strokeText(s, 0, 0); ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore();
}
function sticker(x, y, rot, lines, a, flip) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(a, a * Math.abs(Math.cos(flip * Math.PI)));
  const w = 330, h = 210;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-w / 2 + 8, -h / 2 + 10, w, h);
  ctx.fillStyle = '#e7e1d3'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-w / 2, -h / 2, w, 6);
  lines.forEach((l, i) => { const fs = fitFont(ctx, l, `#px ${FS.blk}`, 54, w - 50); ctx.fillStyle = '#1d1d1b'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(l, -w / 2 + 26, -h / 2 + 68 + i * 60); });
  ctx.restore();
}
function sMojito(T) {
  ctx.drawImage(IM.speckle, 0, 0);
  const rows = 8, top = 330, pitch = 150, capH = 168;
  // which word, with a staggered vertical flip on each change
  for (let r = 0; r < rows; r++) {
    const delay = r * 0.035;
    let wi = 0; for (let k = 0; k < HOOKW.length; k++) if (T >= HOOKW[k][0] + delay - 0.11) wi = k;
    const ts = HOOKW[wi][0] + delay; const fp = P(T, ts - 0.11, ts + 0.11);
    let word = HOOKW[wi][1], sy = 1;
    if (wi > 0 && fp < 1) { sy = Math.abs(Math.cos(fp * Math.PI)); if (fp < 0.5) word = HOOKW[wi - 1][1]; }
    const brand = word === 'MUSHTANIR';
    const ea = eo(P(T, 0.15 + r * 0.05, 0.6 + r * 0.05)); if (ea <= 0) continue;
    const dir = r % 2 ? 1 : -1;
    let x = 540 + dir * (1 - ea) * 1200;
    if (brand) x += Math.sin((T - 6.5) * 0.9 + r * 0.6) * 18 * P(T, 6.2, 7.0);
    const exit = ei(P(T, 12.2, 12.7)); x -= dir * exit * 1300;
    stackRow(word, x, top + (r + 1) * pitch, capH, 880, brand ? GOLD : HOOKC, sy);
  }
  // stickers
  const s1 = eb(P(T, 0.5, 0.9)) * (1 - P(T, 12.2, 12.5));
  const flip = P(T, 5.5, 5.8); const stl = flip < 0.5 ? ['SELALU', 'RASA', 'BEGINI?'] : ['OK, TAPI', 'PERTAMA,', 'MUSHTANIR'];
  sticker(215, 205, -0.04, stl, s1, flip);
  // top-right brand mark
  const lb = eb(P(T, 6.4, 6.9)) * (1 - P(T, 12.2, 12.5));
  if (lb > 0) spr(IM.logo, 900, 200, Math.sin(T * 0.8) * 0.08 + (1 - lb) * 1.5, 0.62 * lb);
  const jr = P(T, 0.7, 1.1) * (1 - P(T, 6.1, 6.4));
  if (jr > 0) { ctx.globalAlpha = jr; T_(ctx, 'JRM', 960, 200, `64px ${FS.groovy}`, '#1d1d1b', 'right'); T_(ctx, 'food supplement', 960, 248, `700 40px ${FS.hand}`, '#1d1d1b', 'right'); ctx.globalAlpha = 1; }
  // bottle drop
  if (T > 5.0) {
    const d = P(T, 5.0, 5.6); const land = eb(P(T, 5.45, 5.75));
    const y = d < 1 ? lerp(-700, 1020, ei(d)) : 1020;
    const sq = T > 5.6 && T < 5.9 ? 1 - 0.05 * Math.sin(P(T, 5.6, 5.9) * Math.PI) : 1;
    const bob = Math.sin((T - 5.6) * 1.6) * 8 * P(T, 6, 7);
    const ex = ei(P(T, 12.2, 12.75));
    ctx.save(); ctx.translate(540, 1020 + 520); ctx.scale(1 / sq, sq); ctx.translate(-540, -(1020 + 520));
    drawBottle(540, y + bob - ex * 200, 0.93 * (1 + ex * 1.4), lerp(0.25, 0.0, land) + Math.sin(T * 0.9) * 0.012, P(T, 8.0, 9.4));
    ctx.restore();
    // sparkles on landing
    const sp = P(T, 5.6, 6.6);
    if (sp > 0 && sp < 1) { const r = rng(4); for (let i = 0; i < 14; i++) { const a = r() * 7, v = 200 + r() * 420; star4(540 + Math.cos(a) * v * eo(sp), 1200 + Math.sin(a) * v * eo(sp) * 0.8, (14 + r() * 22) * (1 - sp), i % 2 ? GOLD : '#ffffff', sp * 3); } }
  }
  // 400ml badge
  const bd = eb(P(T, 7.2, 7.6)) * (1 - P(T, 12.2, 12.5));
  if (bd > 0) {
    ctx.save(); ctx.translate(845, 1270); ctx.rotate(0.18 + Math.sin(T * 1.2) * 0.04); ctx.scale(bd, bd);
    starburst(0, 0, 120, 100, 18, GREEN); T_(ctx, '400', 0, 8, `${62 / CAP}px Anton`.replace(/^[\d.]+/, (62 / CAP).toFixed(1)), GOLD2, 'center');
    T_(ctx, 'ML', 0, 58, `800 30px ${FS.mont}`, '#ffffff', 'center'); ctx.restore();
  }
  // bottom script + stamp
  const sa = P(T, 0.9, 1.4) * (1 - P(T, 5.0, 5.3)), sb = P(T, 6.8, 7.4) * (1 - P(T, 12.2, 12.5));
  ctx.globalAlpha = sa; T_(ctx, 'Badan lesu, perut', 56, 1745, `700 64px ${FS.hand}`, '#1d1d1b'); T_(ctx, 'tak selesa, sendi lenguh...', 56, 1812, `700 64px ${FS.hand}`, '#1d1d1b');
  ctx.globalAlpha = sb; T_(ctx, 'Hidup lebih bertenaga', 56, 1745, `700 64px ${FS.hand}`, '#1d1d1b'); T_(ctx, 'dengan Mushtanir di tangan...', 56, 1812, `700 64px ${FS.hand}`, '#1d1d1b');
  ctx.globalAlpha = 1;
  // wipe to yellow
  const wp = P(T, 12.3, 12.8); if (wp > 0) { ctx.fillStyle = '#f7b928'; ctx.beginPath(); ctx.arc(540, 1900, eio(wp) * 2300, 0, 7); ctx.fill(); }
}

// =============== SCENE 3: INGREDIENTS (mansion-view style) 12.8 – 21.8 ===============
const ribF = s => [540 + 420 * Math.sin(s * Math.PI * 2 * 1.15 + 0.9) + 60 * Math.sin(s * 17), -220 + s * 2400];
function leftWord(s, x, yb, capH, col) {
  ctx.font = `${capH / CAP}px Anton`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(150,80,0,0.3)'; ctx.fillText(s, x + 5, yb + 6); ctx.fillStyle = col; ctx.fillText(s, x, yb); return ctx.measureText(s).width;
}
function label(x, y, lab, sub, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(0.7 + 0.3 * eb(a), 0.7 + 0.3 * eb(a));
  ctx.shadowColor = 'rgba(120,60,0,0.45)'; ctx.shadowOffsetY = 4;
  ctx.font = `${50 / CAP}px Anton`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#ffffff'; ctx.fillText(lab, 0, 0);
  T_(ctx, sub, 0, 44, `700 30px ${FS.mont}`, '#fff6dd', 'center'); ctx.restore();
}
function sMansion(T) {
  const t = T - 12.8;
  const gr = ctx.createRadialGradient(540, 800, 100, 540, 900, 1300); gr.addColorStop(0, '#fbc94a'); gr.addColorStop(1, '#efa412');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  const zoom = 1 + 0.05 * eio(P(t, 4.5, 8.4));
  ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
  const grow = eo(P(t, 0.0, 1.3)); if (grow > 0) ribbon(ribF, 0, grow, 150, 20, T * 0.7, 240);
  // drifting green beans + leaves
  const r = rng(12);
  for (let i = 0; i < 7; i++) { const x = r() * W, y = 300 + r() * 1500, s = 0.25 + r() * 0.2, ph = r() * 7; const a = eo(P(t, 0.3 + i * 0.08, 0.8 + i * 0.08)); if (a > 0) spr(i % 3 ? IM.noniS : IM.leaf, x, y + Math.sin(T * 1.3 + ph) * 14, ph + T * 0.3, s * a); }
  // bottle
  const ba = eb(P(t, 0.1, 0.6));
  drawBottle(560, 1080 + Math.sin(T * 1.5) * 10 + (1 - ba) * 900, 0.78, -0.12 + Math.sin(T * 1.1) * 0.02, P(t, 5.2, 6.4), 'rgba(140,70,0,0.35)');
  const items = [
    { k: 'pom', x: 845, y: 610, t0: 1.55, s: 1, rot: 0.25, lx: 850, ly: 860, lab: 'DELIMA', sub: 'buah sunnah', who: 'kid', px: 845, py: 470 },
    { k: 'mang', x: 215, y: 800, t0: 2.35, s: 1, rot: -0.15, lx: 215, ly: 1010, lab: 'MANGGIS', sub: 'ratu segala buah', who: 'worker', px: 195, py: 700 },
    { k: 'noni', x: 880, y: 1270, t0: 3.0, s: 1, rot: 0.25, lx: 880, ly: 1470, lab: 'MENGKUDU', sub: 'buah herba tradisional', who: 'mom', px: 866, py: 1140 },
    { k: 'honey', x: 235, y: 1440, t0: 3.6, s: 1, rot: -0.1, lx: 235, ly: 1660, lab: 'MADU', sub: 'makanan sunnah', who: 'elder', px: 250, py: 1350 },
  ];
  for (const it of items) {
    const a = eb(P(t, it.t0, it.t0 + 0.5)); if (a <= 0) continue;
    const fy = Math.sin(T * 1.6 + it.x) * 12, fr = Math.sin(T * 1.2 + it.y) * 0.05;
    if (it.k === 'pom') { spr(IM.pomW, it.x + 95, it.y + 70 + fy, 0.5 + fr, 0.55 * a); spr(IM.pomH, it.x, it.y + fy, it.rot + fr, a); }
    else if (it.k === 'mang') { spr(IM.mangW, it.x + 110, it.y + 90 + fy, -0.3, 0.6 * a); spr(IM.mangO, it.x, it.y + fy, it.rot + fr, a); }
    else if (it.k === 'noni') { spr(IM.noniS, it.x - 125, it.y + 85 + fy, -0.5, 0.75 * a); spr(IM.noni, it.x, it.y + fy, it.rot + fr, a); }
    else { spr(IM.comb, it.x, it.y + fy, it.rot + fr, a); ctx.save(); ctx.translate(it.x + 70, it.y - 20 + fy); ctx.rotate(-0.35); spr(IM.dipper, 0, 0, 0, a); ctx.restore(); if (a >= 1) drip(it.x + 70 + 125, it.y + 5 + fy - 75 * 0.35 + 40, T, 60, 16); }
    if (t > it.t0 + 0.4) drawPerson(it.who, it.px, it.py + fy, it.who === 'worker' ? 88 : 96, T, it.k === 'pom' ? 0.15 : 0);
    label(it.lx, it.ly + fy, it.lab, it.sub, P(t, it.t0 + 0.25, it.t0 + 0.6));
  }
  ctx.restore();
  // headline
  const ha = eo(P(t, 0.2, 0.7)); ctx.save(); ctx.translate(-(1 - ha) * 800, 0);
  leftWord('CAMPURAN', 60, 235, 140, '#ffffff'); const pw = leftWord('TERBAIK', 60, 395, 140, '#ffffff');
  T_(ctx, 'makanan sunnah', 60 + pw + 22, 345, `800 30px ${FS.mont}`, '#ffffff'); T_(ctx, '& herba pilihan', 60 + pw + 22, 387, `800 30px ${FS.mont}`, '#ffffff');
  ctx.restore();
  // chip
  const ca = eb(P(t, 4.55, 5.05));
  if (ca > 0) {
    ctx.save(); ctx.translate(540, 1810); ctx.scale(ca, ca); pill(ctx, -470, -46, 940, 92, '#ffffff'); ctx.fillStyle = GREEN; ctx.font = `800 31px ${FS.mont}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('+ HERBA EKSKLUSIF DALAM & LUAR NEGARA', 0, 2); ctx.restore();
  }
  const wp = P(t, 8.5, 9.0); if (wp > 0) { ctx.fillStyle = BEN[0].bg; ctx.beginPath(); ctx.arc(560, 1080, eio(wp) * 2100, 0, 7); ctx.fill(); }
}

// =============== SCENE 4: BENEFITS (lychee-juice poster style) 21.8 – 38.6 ===============
const BEN = [
  { bg: '#fbe1df', c1: '#c8283b', c2: '#f0697a', top: 'SOKONG', big: 'TENAGA', tail: '& DAYA TAHAN', L: ['Tenaga harian', '& kecergasan'], R: ['Sokong imun', '& antibodi badan'], g: 'pom' },
  { bg: '#efe2f4', c1: '#6a2c7a', c2: '#b06ac4', top: 'BANTU LANCARKAN', big: 'PEREDARAN', tail: 'DARAH & JANTUNG', L: ['Peredaran darah', 'lebih lancar'], R: ['Bantu turunkan', 'kolesterol'], g: 'mang' },
  { bg: '#e6f0d6', c1: '#3f6d14', c2: '#86b33c', top: 'BANTU', big: 'PENCERNAAN', tail: '& KELEGAAN HARIAN', L: ['Gastrik', '& angin'], R: ['Legakan', 'sakit kepala'], g: 'leaf' },
  { bg: '#fdebc6', c1: '#b86a00', c2: '#f2a516', top: 'SENDI, KULIT', big: 'PEMULIHAN', tail: '& KESIHATAN KULIT', L: ['Kelegaan', 'sakit sendi'], R: ['Bantu pemulihan', 'luka'], g: 'honey' },
];
const B0 = 21.8, BD = 4.2;
function tiltText(b, lt, out) {
  ctx.save(); ctx.translate(560, 730); ctx.rotate(-0.3);
  const lines = [[b.top, -235, 78, 0], [b.big, 0, 220, 0.06], [b.tail, 125, 64, 0.12]];
  for (const [s, y, cap, d] of lines) {
    const a = eo(P(lt, 0.1 + d, 0.55 + d)); const o = ei(P(out, d, 0.6 + d)); if (a <= 0 || o >= 1) continue;
    ctx.save(); ctx.translate((1 - a) * 1200 - o * 1400, y);
    ctx.font = `${cap / CAP}px Anton`; const w = ctx.measureText(s).width; const sx = Math.min(1.25, 900 / w);
    ctx.scale(sx, 1);
    const gr = ctx.createLinearGradient(0, -cap, 0, 0); gr.addColorStop(0, b.c1); gr.addColorStop(1, b.c2);
    ctx.fillStyle = gr; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, 0, 0); ctx.restore();
  }
  ctx.restore();
}
function garnish(kind, x, y, s, T) {
  if (kind === 'pom') { spr(IM.pomH, x + 20, y - 10, 0.4, 0.42 * s); }
  else if (kind === 'mang') { spr(IM.mangO, x + 20, y - 10, -0.3, 0.45 * s); }
  else if (kind === 'leaf') { spr(IM.leaf, x - 10, y - 20, -0.6, 0.8 * s); spr(IM.leafD, x + 40, y + 10, 0.7, 0.7 * s); spr(IM.noniS, x - 40, y + 40, 0.5, 0.75 * s); }
  else { spr(IM.comb, x + 10, y, 0.2, 0.45 * s); }
}
function callout(lines, x, y, align, col, a) {
  if (a <= 0) return; ctx.globalAlpha = a;
  lines.forEach((l, i) => T_(ctx, l, x, y + i * 62, `700 66px ${FS.hand}`, col, align)); ctx.globalAlpha = 1;
}
function sBenefits(T) {
  const k = Math.min(3, Math.floor((T - B0) / BD)), lt = T - B0 - k * BD; const b = BEN[k];
  ctx.fillStyle = k > 0 ? BEN[k - 1].bg : b.bg; ctx.fillRect(0, 0, W, H);
  const rv = k > 0 ? eio(P(lt, 0, 0.45)) : 1; ctx.fillStyle = b.bg; ctx.beginPath(); ctx.arc(640, 1290, rv * 2200, 0, 7); ctx.fill();
  // faint big ring
  ctx.strokeStyle = b.c2 + '33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(640, 1290, 520 + Math.sin(T) * 10, 0, 7); ctx.stroke();
  const out = k < 3 ? P(lt, 3.75, 4.2) : P(T, 38.15, 38.6);
  tiltText(b, lt, out);
  // glass top-left (dadu style)
  const ga = eb(P(lt, 0.25, 0.7)) * (1 - ei(out));
  if (ga > 0) { spr(IM.tglass, 250, 330, T * 0.15, 0.95 * ga); garnish(b.g, 250, 330, ga, T); }
  // bottle
  const intro = k === 0 ? eb(P(lt, 0.0, 0.6)) : 1; const bump = k > 0 ? 1 + 0.04 * Math.sin(P(lt, 0, 0.35) * Math.PI) : 1;
  const exitB = P(T, 38.1, 38.6);
  drawBottle(650 + (1 - intro) * 700, 1300 + Math.sin(T * 1.4) * 10, 0.82 * bump * (1 + exitB * 0.2), -0.38 + Math.sin(T * 1.0) * 0.02, P(lt, 0.3, 1.3), 'rgba(80,30,30,0.3)', 1 - exitB);
  // callouts
  const ca1 = P(lt, 0.9, 1.3) * (1 - out), ca2 = P(lt, 1.7, 2.1) * (1 - out);
  callout(b.L, 60, 1060, 'left', b.c1, ca1); handArrow(150, 1150, 170, 1290, 370, 1300, P(lt, 1.0, 1.5) * (1 - out), b.c1);
  callout(b.R, 1030, 1010, 'right', b.c1, ca2); handArrow(950, 1110, 960, 1230, 800, 1260, P(lt, 1.8, 2.3) * (1 - out), b.c1);
  // corner logo + progress
  const la = P(T, B0 + 0.3, B0 + 0.8) * (1 - P(T, 38.1, 38.5));
  ctx.globalAlpha = la; spr(IM.logo, 935, 165, 0, 0.42);
  pill(ctx, 60, 1790, 210, 74, b.c1); T_(ctx, `0${k + 1} / 04`, 165, 1840, `800 34px ${FS.mont}`, '#ffffff', 'center');
  T_(ctx, 'KEBAIKAN UTAMA', 1020, 1822, `800 32px ${FS.mont}`, b.c1, 'right'); T_(ctx, 'MUSHTANIR', 1020, 1860, `700 26px ${FS.mont}`, b.c1 + 'aa', 'right');
  ctx.globalAlpha = 1;
}

// =============== SCENE 5: WHO IT SUITS (choco-caramel poster style) 38.6 – 44.0 ===============
function sSuits(T) {
  const t = T - 38.6;
  ctx.fillStyle = '#2c3f12'; ctx.fillRect(0, 0, W, H);
  const pa = eo(P(t, 0, 0.45)); const ph = lerp(0, 1, pa);
  ctx.save(); ctx.translate(540, 990); ctx.scale(ph, ph); ctx.translate(-540, -990);
  ctx.fillStyle = '#f1e6d6'; ctx.fillRect(56, 180, 968, 1620);
  // grid
  ctx.strokeStyle = '#3d4f1d'; ctx.lineWidth = 3; const gx0 = 150, gy0 = 470, cs = 78;
  for (let i = 0; i <= 10; i++) { const p = P(t, 0.3 + i * 0.03, 0.6 + i * 0.03); ctx.beginPath(); ctx.moveTo(gx0 + i * cs, gy0); ctx.lineTo(gx0 + i * cs, gy0 + 12 * cs * p); ctx.stroke(); }
  for (let j = 0; j <= 12; j++) { const p = P(t, 0.3 + j * 0.03, 0.6 + j * 0.03); ctx.beginPath(); ctx.moveTo(gx0, gy0 + j * cs); ctx.lineTo(gx0 + 10 * cs * p, gy0 + j * cs); ctx.stroke(); }
  ctx.restore();
  if (pa < 1) return;
  // header row
  const hd = P(t, 0.4, 0.8);
  ctx.globalAlpha = hd; spr(IM.logo, 120, 95, 0, 0.3); T_(ctx, 'Mushtanir', 180, 110, `800 36px ${FS.mont}`, '#f1e6d6');
  T_(ctx, 'Formula Baharu', 1020, 110, `800 36px ${FS.mont}`, '#f1e6d6', 'right'); ctx.globalAlpha = 1;
  // headline
  const ha = eo(P(t, 0.45, 0.85)); ctx.save(); ctx.translate(0, (1 - ha) * -60); ctx.globalAlpha = ha;
  const fs = fitFont(ctx, 'SESUAI SEMUA', `#px ${FS.blk}`, 140, 900); ctx.fillStyle = '#2c3f12'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('SESUAI SEMUA', 540, 400); ctx.restore(); ctx.globalAlpha = 1;
  // orbit back half, bottle, orbit front half
  const ob = P(t, 0.9, 1.4);
  const orbit = (a0, a1) => { ctx.save(); ctx.translate(540, 1010); ctx.rotate(-0.12); ctx.strokeStyle = '#2c3f12'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 430, 120, 0, a0, a0 + (a1 - a0) * ob); ctx.stroke(); ctx.restore(); };
  orbit(Math.PI, Math.PI * 2);
  const ba = eb(P(t, 0.6, 1.1));
  drawBottle(540, 1010 + (1 - ba) * 900 + Math.sin(T * 1.5) * 8, 0.8, 0.1 + Math.sin(T * 1.1) * 0.02, P(t, 1.5, 2.6), 'rgba(40,30,10,0.45)');
  orbit(0, Math.PI);
  // sparkles
  const sp = [[230, 560, 34], [870, 520, 28], [210, 1290, 30], [900, 1350, 36], [800, 760, 18], [300, 900, 18]];
  sp.forEach(([x, y, s], i) => { const a = eb(P(t, 1.0 + i * 0.1, 1.4 + i * 0.1)); star4(x, y, s * a * (1 + 0.15 * Math.sin(T * 4 + i)), '#2c3f12'); });
  // starburst badge
  const sb = eb(P(t, 1.2, 1.6));
  if (sb > 0) { ctx.save(); ctx.translate(250, 690); ctx.rotate(-0.25); ctx.scale(sb, sb); starburst(0, 0, 150, 122, 16, '#2c3f12');
    T_(ctx, 'EXTRA', 0, -20, `${40 / CAP}px Anton`, '#f1e6d6', 'center'); T_(ctx, '50ML', 0, 58, `${62 / CAP}px Anton`, GOLD2, 'center'); ctx.restore(); }
  // people
  const ppl = [['man', 230, 1460, 'LELAKI', 0.85], ['mom', 840, 1460, 'WANITA', 1.6], ['kid', 960, 1470, '', 2.25]];
  for (const [kd, x, y, lab, t0] of ppl) {
    const a = eb(P(t, t0, t0 + 0.4)); if (a <= 0) continue;
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a); person(ctx, kd, kd === 'kid' ? 120 : 165, T); ctx.restore();
  }
  // bottom copy
  const ta = P(t, 0.8, 1.2);
  ctx.globalAlpha = ta;
  T_(ctx, 'Lelaki, wanita & kanak-kanak', 540, 1580, `800 44px ${FS.mont}`, '#2c3f12', 'center');
  T_(ctx, '5 tahun ke atas', 540, 1636, `800 44px ${FS.mont}`, '#2c3f12', 'center');
  ctx.globalAlpha = 1;
  const bb = eo(P(t, 4.2, 4.55));
  if (bb > 0) { ctx.fillStyle = '#2c3f12'; const bw = 620 * bb; ctx.fillRect(540 - bw / 2, 1670, bw, 104); ctx.save(); ctx.beginPath(); ctx.rect(540 - bw / 2, 1670, bw, 104); ctx.clip(); T_(ctx, 'AMALAN HARIAN', 540, 1746, `${58 / CAP}px Anton`, '#f1e6d6', 'center'); ctx.restore(); }
  ctx.globalAlpha = hd; T_(ctx, 'e 400mL / 13.5 fl oz', 80, 1868, `700 32px ${FS.mont}`, '#f1e6d6'); T_(ctx, 'JRM Food Supplement', 1000, 1868, `700 32px ${FS.mont}`, '#f1e6d6', 'right'); ctx.globalAlpha = 1;
  const wp = P(t, 5.0, 5.4); if (wp > 0) { ctx.fillStyle = '#1c2c09'; ctx.beginPath(); ctx.arc(540, 1010, eio(wp) * 2100, 0, 7); ctx.fill(); }
}

// =============== SCENE 6: CTA (brand green & gold) 44.0 – 50.0 ===============
function sCTA(T) {
  const t = T - 44.0;
  ctx.drawImage(IM.dotbg, 0, 0);
  // rays
  ctx.save(); ctx.translate(540, 1080); ctx.rotate(T * 0.08); ctx.globalAlpha = 0.08 * P(t, 0, 0.6);
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = GOLD2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -110); ctx.lineTo(1400, 110); ctx.closePath(); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  glow(540, 1080, 620, 'rgba(246,201,85,A)', 0.25 * P(t, 0.2, 0.9));
  // pack
  const pa = eb(P(t, 0.15, 0.8)); const pw = 860, ph = pw * IM.pack.height / IM.pack.width;
  ctx.save(); ctx.translate(540, 1080 + (1 - pa) * 1000 + Math.sin(T * 1.4) * 8); ctx.scale(0.92 + 0.08 * pa, 0.92 + 0.08 * pa);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 30; ctx.drawImage(IM.pack, -pw / 2, -ph / 2, pw, ph); ctx.restore();
  // title
  const ta = eo(P(t, 0.5, 1.0));
  ctx.save(); ctx.globalAlpha = ta; ctx.translate(0, (1 - ta) * -50);
  const gr = ctx.createLinearGradient(0, 160, 0, 300); gr.addColorStop(0, '#ffe7a0'); gr.addColorStop(0.5, GOLD2); gr.addColorStop(1, '#c8860e');
  ctx.font = `150px ${FS.serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = gr; ctx.fillText('MUSHTANIR', 540, 290);
  T_(ctx, 'FORMULASI TERBAIK', 540, 362, `800 40px ${FS.mont}`, '#f6efd9', 'center');
  T_(ctx, 'HERBA & MAKANAN SUNNAH', 540, 412, `800 40px ${FS.mont}`, '#f6efd9', 'center');
  ctx.restore();
  // ingredient row
  const row = [['pomW', 'Delima'], ['mangW', 'Manggis'], ['noni', 'Mengkudu'], ['comb', 'Madu']];
  row.forEach(([k, lab], i) => {
    const a = eb(P(t, 1.2 + i * 0.12, 1.6 + i * 0.12)); if (a <= 0) return; const x = 165 + i * 250, y = 1580;
    ctx.fillStyle = 'rgba(246,239,217,0.12)'; ctx.beginPath(); ctx.arc(x, y, 78 * a, 0, 7); ctx.fill();
    const sc = { pomW: 0.4, mangW: 0.45, noni: 0.46, comb: 0.42 }[k];
    spr(IM[k], x, y - 6, k === 'noni' ? 0.3 : 0, sc * a);
    ctx.globalAlpha = P(t, 1.4 + i * 0.12, 1.7 + i * 0.12); T_(ctx, lab, x, y + 118, `700 34px ${FS.mont}`, '#f6efd9', 'center'); ctx.globalAlpha = 1;
  });
  // CTA button
  const ba = eb(P(t, 3.75, 4.15)); if (ba > 0) {
    const pulse = 1 + 0.04 * Math.sin(Math.max(0, t - 4.25) * 6);
    ctx.save(); ctx.translate(540, 1800); ctx.scale(ba * pulse, ba * pulse);
    const bg = ctx.createLinearGradient(0, -55, 0, 55); bg.addColorStop(0, '#ffe08a'); bg.addColorStop(1, '#d8920f');
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8; pill(ctx, -360, -56, 720, 112, bg); ctx.shadowColor = 'transparent';
    ctx.fillStyle = DGREEN; ctx.font = `${50 / CAP}px Anton`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('DAPATKAN SEKARANG', 0, 25); ctx.restore();
    const sh = P(t, 4.3, 4.9); if (sh > 0 && sh < 1) { ctx.save(); ctx.beginPath(); ctx.roundRect(180, 1744, 720, 112, 56); ctx.clip(); const x = lerp(100, 1000, sh); const g2 = ctx.createLinearGradient(x - 80, 0, x + 80, 0); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,0.6)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g2; ctx.fillRect(x - 80, 1744, 160, 112); ctx.restore(); }
  }
  // sparkles
  const r = rng(3); for (let i = 0; i < 12; i++) { const x = r() * W, y = 500 + r() * 1000, ph = r() * 7; const a = Math.max(0, Math.sin(T * 2.2 + ph)) * P(t, 0.8, 1.4); star4(x, y, 18 * a, '#ffe7a0', ph); }
  const fi = P(t, 0, 0.35); if (fi < 1) { ctx.fillStyle = `rgba(28,44,9,${1 - fi})`; ctx.fillRect(0, 0, W, H); }
}

// =============== dispatcher + init ===============
// video time (matched to Nurin's voiceover) -> original animation time, piecewise linear between voice cues
const ANCH = [[0,0],[0.2,0.2],[1.4,1.6],[2.6,3.6],[3.8,4.9],[5.0,6.4],[5.7,7.3],[6.6,8.56],[7.75,9.89],[12.8,14.85],[13.05,15.0],[14.35,16.3],[15.15,17.2],[15.8,17.85],[16.4,18.55],[17.35,19.05],[21.98,22.6],[26.12,25.55],[30.32,28.9],[34.42,31.93],[38.78,36.43],[39.45,37.1],[40.2,37.8],[40.85,38.6],[42.8,40.7],[44.4,42.28],[47.75,45.98],[50.0,48.5]];
function warp(T) { for (let i = 1; i < ANCH.length; i++) if (T <= ANCH[i][1] || i === ANCH.length - 1) { const [o0, n0] = ANCH[i - 1], [o1, n1] = ANCH[i]; return o0 + (T - n0) * (o1 - o0) / (n1 - n0); } }
function render(Tv) {
  const T = warp(Tv);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'transparent'; ctx.filter = 'none';
  if (T < 12.8) sMojito(T);
  else if (T < 21.8) sMansion(T);
  else if (T < 38.6) sBenefits(T);
  else if (T < 44.0) sSuits(T);
  else sCTA(T);
}
(async () => {
  await Promise.all(['40px "DM Serif Display"', '100px Anton', '700 30px Montserrat', '800 30px Montserrat', '100px Shrikhand', '700 40px Caveat', '40px "Archivo Black"'].map(f => document.fonts.load(f, 'AaH')));
  ctx.font = '100px Anton'; CAP = ctx.measureText('H').actualBoundingBoxAscent / 100;
  ctx.font = '100px Shrikhand'; CAPG = ctx.measureText('H').actualBoundingBoxAscent / 100;
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  [IM.bottle, IM.pack, IM.logo] = await Promise.all(['bottle', 'pack', 'logo'].map(n => load('assets/' + n + '.png')));
  BOTC = mk(IM.bottle.width, IM.bottle.height); BOTG = BOTC.getContext('2d');
  IM.speckle = makeSpeckle(); IM.dotbg = makeDotBg();
  IM.pomH = makePom(300, true); IM.pomW = makePom(300, false);
  IM.mangO = makeMang(280, true); IM.mangW = makeMang(280, false);
  IM.noni = makeNoni(300); IM.noniS = makeNoni(130);
  IM.comb = makeComb(280); IM.dipper = makeDipper(330); IM.tglass = makeTopGlass(150);
  IM.leaf = makeLeaf(150, false); IM.leafD = makeLeaf(130, true);
  window.READY = true;
})();
