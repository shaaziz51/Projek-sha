// Kopi Ratu – 43s vertical ad. Deterministic: render(T) draws the frame at T seconds.
const W = 1080, H = 1920, DUR = 43;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

const BLUE = '#1b5fc2', MAROON = '#7b1d22', ORANGE = '#e2731f', CREAM = '#fbf7f0', YEL = '#f5b324', LAV = '#cdbbe9', LAV2 = '#a993d4';
const FS = { anton: 'Anton', serif: '"DM Serif Display"', mont: 'Montserrat' };
let CAP = 0.72; // Anton cap height / font size, measured at init
const IM = {};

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

// ---------- sprites ----------
function makeBean(S) {
  const c = mk(S * 0.8 + 10, S + 10), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2);
  const rw = S * 0.36, rh = S * 0.49;
  let gr = g.createRadialGradient(-rw * 0.35, -rh * 0.4, S * 0.04, 0, 0, S * 0.58);
  gr.addColorStop(0, '#b06c3d'); gr.addColorStop(0.45, '#6e361a'); gr.addColorStop(1, '#2b1206');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rw, rh, 0, 0, 7); g.fill();
  g.strokeStyle = '#231004'; g.lineWidth = S * 0.055; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -rh * 0.86); g.bezierCurveTo(rw * 0.42, -rh * 0.3, -rw * 0.42, rh * 0.3, 0, rh * 0.86); g.stroke();
  g.strokeStyle = 'rgba(255,214,170,0.33)'; g.lineWidth = S * 0.018;
  g.beginPath(); g.moveTo(-rw * 0.1, -rh * 0.84); g.bezierCurveTo(rw * 0.3, -rh * 0.3, -rw * 0.5, rh * 0.3, -rw * 0.1, rh * 0.84); g.stroke();
  g.fillStyle = 'rgba(255,232,205,0.32)'; g.beginPath(); g.ellipse(-rw * 0.5, -rh * 0.33, rw * 0.16, rh * 0.28, 0.25, 0, 7); g.fill();
  return c;
}
function makeCupTop(R, kind) { // top-down mug, handle pointing +x
  const c = mk(R * 3.0, R * 2.2), g = c.getContext('2d'); const cx = R * 1.1, cy = c.height / 2;
  let gr = g.createLinearGradient(0, cy - R * 0.25, 0, cy + R * 0.25);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d9d9d5');
  g.fillStyle = gr; g.beginPath(); g.roundRect(cx + R * 0.8, cy - R * 0.2, R * 0.95, R * 0.4, R * 0.2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = R * 0.02; g.stroke();
  gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.8, '#f1f1ee'); gr.addColorStop(1, '#cfcfca');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  gr = g.createRadialGradient(cx + R * 0.15, cy + R * 0.15, R * 0.5, cx, cy, R * 0.9);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dcdcd7');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 0.9, 0, 7); g.fill();
  const col = { black: ['#2a1308', '#0c0503'], kopi: ['#8a5530', '#4a2511'], latte: ['#d9b48b', '#a87a50'] }[kind];
  gr = g.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.05, cx, cy, R * 0.82);
  gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 0.8, 0, 7); g.fill();
  if (kind !== 'black') {
    g.strokeStyle = kind === 'latte' ? 'rgba(240,220,190,0.6)' : 'rgba(200,150,100,0.5)'; g.lineWidth = R * 0.05;
    g.beginPath(); g.arc(cx, cy, R * 0.76, 0, 7); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(cx - R * 0.3, cy - R * 0.38, R * 0.22, R * 0.06, -0.6, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = R * 0.035; g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy, R * 0.95, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
  return { c, cx, cy, R };
}
function drawCupTop(cup, x, y, rot, sc = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.drawImage(cup.c, -cup.cx, -cup.cy); ctx.restore(); }
function cupShadow(cup, x, y, rot, sc, dx, dy) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#8f8f8f'; ctx.strokeStyle = '#8f8f8f';
  const R = cup.R * sc; ctx.lineCap = 'round'; ctx.lineWidth = R * 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * sc, y + dy * sc); ctx.stroke();
  ctx.restore();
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
function makeCherry(S, ripe = 1) {
  const c = mk(S + 10, S + 10), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2);
  const col = ripe > 0.5 ? ['#ff6a6a', '#d0121e', '#6d0309'] : ['#d6ef7a', '#93be2e', '#4c6e10'];
  const gr = g.createRadialGradient(-S * 0.15, -S * 0.18, S * 0.03, 0, 0, S * 0.5);
  gr.addColorStop(0, col[0]); gr.addColorStop(0.55, col[1]); gr.addColorStop(1, col[2]);
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, S * 0.46, S * 0.42, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-S * 0.18, -S * 0.2, S * 0.09, S * 0.05, -0.6, 0, 7); g.fill();
  g.fillStyle = '#3a1b0a'; g.beginPath(); g.arc(S * 0.3, S * 0.05, S * 0.04, 0, 7); g.fill();
  return c;
}
function makeCherryCluster(S) {
  const c = mk(S * 1.4, S * 1.2), g = c.getContext('2d'); const r = rng(77);
  const L1 = makeLeaf(S * 0.75, true), L2 = makeLeaf(S * 0.65, false);
  g.save(); g.translate(S * 0.35, S * 0.45); g.rotate(-1.1); g.drawImage(L1, -L1.width / 2, -L1.height / 2); g.restore();
  g.save(); g.translate(S * 1.05, S * 0.42); g.rotate(1.0); g.drawImage(L2, -L2.width / 2, -L2.height / 2); g.restore();
  g.strokeStyle = '#8a6a4c'; g.lineWidth = S * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(S * 0.05, S * 0.7); g.quadraticCurveTo(S * 0.7, S * 0.55, S * 1.35, S * 0.68); g.stroke();
  for (let i = 0; i < 9; i++) {
    const ch = makeCherry(S * (0.3 + r() * 0.08), i % 4 === 3 ? 0 : 1);
    g.drawImage(ch, S * 0.3 + (i % 5) * S * 0.16 + r() * S * 0.05 - ch.width / 2, S * 0.62 + Math.floor(i / 5) * S * 0.2 + r() * S * 0.06 - ch.height / 2);
  }
  return c;
}
function makeBrain(Wb) {
  const Hb = Wb * 0.82; const c = mk(Wb + 40, Hb + 40), g = c.getContext('2d'); g.translate(20, 20);
  const r = rng(11);
  const pts = [[0.07, 0.5], [0.04, 0.34], [0.13, 0.16], [0.31, 0.05], [0.54, 0.03], [0.75, 0.09], [0.91, 0.25], [0.97, 0.45], [0.95, 0.6], [0.86, 0.66], [0.7, 0.66], [0.6, 0.74], [0.47, 0.8], [0.32, 0.76], [0.17, 0.68]].map(([x, y]) => [x * Wb, y * Hb]);
  const shape = () => {
    g.beginPath(); const n = pts.length;
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let s = m(pts[n - 1], pts[0]); g.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], q = m(p, pts[(i + 1) % n]); g.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
    g.closePath();
  };
  // brain stem + cerebellum (behind)
  g.fillStyle = '#d6907e'; g.beginPath(); g.moveTo(Wb * 0.6, Hb * 0.7); g.quadraticCurveTo(Wb * 0.66, Hb * 0.9, Wb * 0.63, Hb * 1.0); g.lineTo(Wb * 0.73, Hb * 1.0); g.quadraticCurveTo(Wb * 0.74, Hb * 0.85, Wb * 0.76, Hb * 0.68); g.fill();
  let gr = g.createRadialGradient(Wb * 0.8, Hb * 0.7, 10, Wb * 0.82, Hb * 0.76, Wb * 0.17);
  gr.addColorStop(0, '#f2b4a2'); gr.addColorStop(1, '#b8645a');
  g.fillStyle = gr; g.beginPath(); g.ellipse(Wb * 0.82, Hb * 0.75, Wb * 0.15, Hb * 0.12, 0.15, 0, 7); g.fill();
  g.save(); g.beginPath(); g.ellipse(Wb * 0.82, Hb * 0.75, Wb * 0.15, Hb * 0.12, 0.15, 0, 7); g.clip();
  g.strokeStyle = 'rgba(120,40,40,0.5)'; g.lineWidth = 3;
  for (let k = -6; k < 8; k++) { g.beginPath(); g.ellipse(Wb * 0.82, Hb * 0.62 + k * Hb * 0.018, Wb * 0.2, Hb * 0.12, 0.15, 0.2, Math.PI - 0.2); g.stroke(); }
  g.restore();
  // cerebrum
  gr = g.createRadialGradient(Wb * 0.38, Hb * 0.3, 10, Wb * 0.5, Hb * 0.45, Wb * 0.6);
  gr.addColorStop(0, '#fbd3c4'); gr.addColorStop(0.6, '#eaa797'); gr.addColorStop(1, '#bd6b62');
  shape(); g.fillStyle = gr; g.fill();
  g.save(); shape(); g.clip();
  const tw = Wb * 0.04;
  for (let k = 0; k < 170; k++) {
    let x = r() * Wb, y = r() * Hb, a = r() * 7, va = (r() - 0.5) * 0.6;
    const path = [[x, y]];
    const n = 8 + Math.floor(r() * 14);
    for (let i = 0; i < n; i++) { va += (r() - 0.5) * 0.9; va = clamp(va, -0.9, 0.9); a += va; x += Math.cos(a) * tw * 0.55; y += Math.sin(a) * tw * 0.55; path.push([x, y]); }
    const stroke = (w, col, ox = 0, oy = 0) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(path[0][0] + ox, path[0][1] + oy); for (const p of path) g.lineTo(p[0] + ox, p[1] + oy); g.stroke(); };
    stroke(tw + 5, '#a8524c'); stroke(tw, '#eeaf9f'); stroke(tw * 0.38, 'rgba(255,226,214,0.85)', -tw * 0.12, -tw * 0.14);
  }
  // fissures
  g.strokeStyle = 'rgba(120,35,35,0.75)'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(Wb * 0.2, Hb * 0.6); g.quadraticCurveTo(Wb * 0.45, Hb * 0.5, Wb * 0.62, Hb * 0.56); g.quadraticCurveTo(Wb * 0.7, Hb * 0.58, Wb * 0.72, Hb * 0.5); g.stroke();
  g.beginPath(); g.moveTo(Wb * 0.5, Hb * 0.06); g.quadraticCurveTo(Wb * 0.47, Hb * 0.25, Wb * 0.42, Hb * 0.48); g.stroke();
  gr = g.createRadialGradient(Wb * 0.35, Hb * 0.25, Wb * 0.05, Wb * 0.5, Hb * 0.45, Wb * 0.62);
  gr.addColorStop(0, 'rgba(255,240,230,0.35)'); gr.addColorStop(0.55, 'rgba(255,200,180,0)'); gr.addColorStop(1, 'rgba(90,20,20,0.45)');
  g.fillStyle = gr; g.fillRect(0, 0, Wb, Hb);
  g.restore();
  shape(); g.strokeStyle = 'rgba(140,50,45,0.6)'; g.lineWidth = 4; g.stroke();
  return { c, stem: [20 + Wb * 0.68, 20 + Hb * 1.0] };
}
function makeKraftCup(Wc) { // side view, ~ Wc wide at top
  const Hc = Wc * 1.62; const c = mk(Wc * 1.12, Hc + 20), g = c.getContext('2d'); const ox = (c.width - Wc) / 2; g.translate(ox, 10);
  const r = rng(5);
  const top = Hc * 0.12, bot = Hc;
  const body = () => { g.beginPath(); g.moveTo(0, top); g.lineTo(Wc, top); g.lineTo(Wc * 0.9, bot); g.lineTo(Wc * 0.1, bot); g.closePath(); };
  body(); g.fillStyle = '#b8834e'; g.fill();
  g.save(); body(); g.clip();
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,55,25,0.18)' : 'rgba(240,210,170,0.18)'; g.fillRect(r() * Wc, top + r() * (bot - top), 2, 2); }
  let gr = g.createLinearGradient(0, 0, Wc, 0);
  gr.addColorStop(0, 'rgba(60,30,10,0.55)'); gr.addColorStop(0.22, 'rgba(255,220,170,0.12)'); gr.addColorStop(0.62, 'rgba(255,220,170,0.0)'); gr.addColorStop(0.85, 'rgba(255,190,90,0.35)'); gr.addColorStop(1, 'rgba(60,30,10,0.45)');
  g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc);
  g.fillStyle = '#efe9df'; g.fillRect(0, bot - Hc * 0.07, Wc, Hc * 0.07);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, bot - Hc * 0.07, Wc, 3);
  g.restore();
  // label
  g.fillStyle = '#4a2a14'; g.textAlign = 'center';
  g.font = `${Wc * 0.2}px "DM Serif Display"`; g.fillText('Kopi', Wc / 2, Hc * 0.4);
  g.font = `${Wc * 0.2}px "DM Serif Display"`; g.fillText('Ratu', Wc / 2, Hc * 0.52);
  g.font = `700 ${Wc * 0.045}px Montserrat`; g.fillText('•  JRM  HOLISTIK  •', Wc / 2, Hc * 0.585);
  // lid
  gr = g.createLinearGradient(0, 0, Wc, 0); gr.addColorStop(0, '#24130b'); gr.addColorStop(0.4, '#5a3424'); gr.addColorStop(1, '#1d0f08');
  g.fillStyle = gr; g.beginPath(); g.roundRect(-Wc * 0.04, top - Hc * 0.035, Wc * 1.08, Hc * 0.055, Hc * 0.02); g.fill();
  g.beginPath(); g.roundRect(Wc * 0.04, top - Hc * 0.09, Wc * 0.92, Hc * 0.065, Hc * 0.02); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(Wc * 0.08, top - Hc * 0.083, Wc * 0.84, 4);
  // socket
  const sx = Wc * 0.5, sy = Hc * 0.76, ss = Wc * 0.36;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.roundRect(sx - ss / 2 + 4, sy - ss / 2 + 6, ss, ss, ss * 0.16); g.fill();
  gr = g.createLinearGradient(0, sy - ss / 2, 0, sy + ss / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d8d8d6');
  g.fillStyle = gr; g.beginPath(); g.roundRect(sx - ss / 2, sy - ss / 2, ss, ss, ss * 0.16); g.fill();
  g.fillStyle = '#c9c9c6'; g.beginPath(); g.arc(sx, sy, ss * 0.34, 0, 7); g.fill();
  g.fillStyle = '#eeeeec'; g.beginPath(); g.arc(sx, sy, ss * 0.3, 0, 7); g.fill();
  g.fillStyle = '#333'; g.beginPath(); g.arc(sx - ss * 0.11, sy, ss * 0.045, 0, 7); g.arc(sx + ss * 0.11, sy, ss * 0.045, 0, 7); g.fill();
  return { c, socket: [ox + sx, 10 + sy], lidTop: [ox + Wc / 2, 10 + top - Hc * 0.09], ss };
}
// ----- herbs -----
function makeGinkgo(S) {
  const c = mk(S * 1.2, S * 1.2), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.82);
  const R = S * 0.52;
  g.beginPath(); g.moveTo(0, 0);
  g.lineTo(Math.cos(-2.55) * R * 0.3, Math.sin(-2.55) * R * 0.3);
  for (let a = -2.55; a <= -0.59; a += 0.05) {
    let rr = R * (1 + 0.04 * Math.sin(a * 40)); if (Math.abs(a + 1.57) < 0.07) rr *= 0.72 + 0.28 * Math.abs(a + 1.57) / 0.07;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  let gr = g.createRadialGradient(0, 0, S * 0.05, 0, -R * 0.5, R);
  gr.addColorStop(0, '#5f9b22'); gr.addColorStop(0.7, '#9fcd3a'); gr.addColorStop(1, '#d6e65a');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(60,100,15,0.35)'; g.lineWidth = 1.5;
  for (let a = -2.5; a <= -0.6; a += 0.06) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1); g.stroke(); }
  g.restore();
  g.strokeStyle = '#6a8a2a'; g.lineWidth = S * 0.025; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(S * 0.03, S * 0.1, S * 0.08, S * 0.16); g.stroke();
  return c;
}
function makeGinseng(S) {
  const c = mk(S * 1.0, S * 1.3), g = c.getContext('2d'); g.translate(c.width / 2, S * 0.38);
  // leaves on top
  const L = makeLeaf(S * 0.32, false);
  for (let i = 0; i < 5; i++) { g.save(); g.translate(0, -S * 0.12); g.rotate(-1.2 + i * 0.6); g.drawImage(L, -L.width / 2, -L.height + 10); g.restore(); }
  g.fillStyle = '#d0141e'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(Math.cos(i) * S * 0.035, -S * 0.17 + Math.sin(i * 2) * S * 0.03, S * 0.03, 0, 7); g.fill(); }
  g.strokeStyle = '#7a8a3a'; g.lineWidth = S * 0.02; g.beginPath(); g.moveTo(0, -S * 0.12); g.lineTo(0, S * 0.02); g.stroke();
  // root
  const gr = g.createLinearGradient(-S * 0.15, 0, S * 0.15, 0); gr.addColorStop(0, '#c99a62'); gr.addColorStop(0.45, '#f3dcb2'); gr.addColorStop(1, '#b8874f');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-S * 0.06, 0); g.quadraticCurveTo(-S * 0.16, S * 0.3, -S * 0.1, S * 0.45);
  g.quadraticCurveTo(-S * 0.2, S * 0.65, -S * 0.3, S * 0.85); g.quadraticCurveTo(-S * 0.08, S * 0.66, -S * 0.02, S * 0.5);
  g.quadraticCurveTo(S * 0.08, S * 0.72, S * 0.2, S * 0.88); g.quadraticCurveTo(S * 0.12, S * 0.6, S * 0.1, S * 0.42);
  g.quadraticCurveTo(S * 0.15, S * 0.2, S * 0.06, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,80,40,0.45)'; g.lineWidth = 2;
  for (let k = 0; k < 9; k++) { const y = S * 0.05 + k * S * 0.045; g.beginPath(); g.moveTo(-S * 0.1, y); g.quadraticCurveTo(0, y + 6, S * 0.1, y - 2); g.stroke(); }
  g.strokeStyle = '#c9a477'; g.lineWidth = 1.6;
  const r = rng(3); for (let k = 0; k < 10; k++) { const y = S * (0.3 + r() * 0.5), x = (r() - 0.5) * S * 0.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * S * 0.2, y + S * 0.08, x + (r() - 0.5) * S * 0.3, y + S * 0.16); g.stroke(); }
  return c;
}
function makeBacopa(S) {
  const c = mk(S * 1.1, S * 1.1), g = c.getContext('2d'); g.translate(c.width * 0.2, c.height * 0.85);
  const pts = []; for (let i = 0; i <= 20; i++) { const s = i / 20; pts.push([s * S * 0.75, -s * S * 0.6 - Math.sin(s * 3) * S * 0.12]); }
  g.strokeStyle = '#4f8a2a'; g.lineWidth = S * 0.025; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  for (let i = 2; i < 20; i += 2) {
    const [x, y] = pts[i]; const [x2, y2] = pts[i + 1]; const a = Math.atan2(y2 - y, x2 - x);
    for (const sd of [-1, 1]) {
      g.save(); g.translate(x, y); g.rotate(a + sd * 1.0);
      const gr = g.createLinearGradient(0, -S * 0.04, S * 0.11, S * 0.04); gr.addColorStop(0, '#9bd25a'); gr.addColorStop(1, '#3f8a26');
      g.fillStyle = gr; g.beginPath(); g.ellipse(S * 0.06, 0, S * 0.065, S * 0.033, 0, 0, 7); g.fill(); g.restore();
    }
  }
  for (const i of [7, 13, 20]) {
    const [x, y] = pts[i]; g.save(); g.translate(x + S * 0.02, y - S * 0.05);
    for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(S * 0.035, 0, S * 0.035, S * 0.022, 0, 0, 7); g.fill(); }
    g.fillStyle = '#d6c2f0'; g.beginPath(); g.arc(0, 0, S * 0.018, 0, 7); g.fill(); g.fillStyle = '#f2d23a'; g.beginPath(); g.arc(0, 0, S * 0.008, 0, 7); g.fill();
    g.restore();
  }
  return c;
}
function makeMaca(S) {
  const c = mk(S * 1.0, S * 1.1), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.4);
  const L = makeLeaf(S * 0.28, true);
  for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -S * 0.2); g.rotate(-1.0 + i * 0.4); g.drawImage(L, -L.width / 2, -L.height + 8); g.restore(); }
  const gr = g.createRadialGradient(-S * 0.1, -S * 0.05, S * 0.02, 0, S * 0.02, S * 0.3);
  gr.addColorStop(0, '#fff3c8'); gr.addColorStop(0.6, '#e2c072'); gr.addColorStop(1, '#a37a32');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -S * 0.22);
  g.bezierCurveTo(S * 0.3, -S * 0.22, S * 0.3, S * 0.18, S * 0.04, S * 0.24); g.quadraticCurveTo(S * 0.02, S * 0.45, -S * 0.02, S * 0.55);
  g.quadraticCurveTo(-S * 0.02, S * 0.4, -S * 0.05, S * 0.24); g.bezierCurveTo(-S * 0.3, S * 0.18, -S * 0.3, -S * 0.22, 0, -S * 0.22); g.fill();
  g.strokeStyle = 'rgba(130,90,30,0.35)'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, -S * 0.6, S * (0.5 + k * 0.08), 1.2, 1.95); g.stroke(); }
  return c;
}
function makeCohosh(S) {
  const c = mk(S * 0.7, S * 1.2), g = c.getContext('2d'); g.translate(c.width / 2, c.height * 0.97);
  const L = makeLeaf(S * 0.22, true);
  g.strokeStyle = '#5c7a35'; g.lineWidth = S * 0.018; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(S * 0.05, -S * 0.5, 0, -S * 1.05); g.stroke();
  for (const [y, sd] of [[-S * 0.12, -1], [-S * 0.22, 1], [-S * 0.33, -1]]) { g.save(); g.translate(sd * 4, y); g.rotate(sd * 1.0); g.drawImage(L, -L.width / 2, -L.height + 6); g.restore(); }
  const r = rng(9);
  for (let i = 0; i < 140; i++) {
    const s = r(); const y = -S * (0.45 + s * 0.6); const spread = S * 0.07 * (1 - s * 0.7);
    const x = (r() - 0.5) * 2 * spread + S * 0.02 * Math.sin(s * 3);
    g.strokeStyle = 'rgba(240,240,220,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 6); g.stroke();
    g.fillStyle = r() < 0.2 ? '#f0e6b0' : '#ffffff'; g.beginPath(); g.arc(x, y, S * (0.008 + r() * 0.008), 0, 7); g.fill();
  }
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
  }
  g.restore();
}
function drawPerson(kind, x, y, h, t, rot = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); person(ctx, kind, h, t); ctx.restore(); }

// ---------- backgrounds ----------
let PAPER;
function makePaper() {
  const c = mk(540, 960), g = c.getContext('2d'); const id = g.createImageData(540, 960); const r = rng(21);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 70; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c;
}
function orangeBg(cx = 540, cy = 900) {
  const gr = ctx.createRadialGradient(cx, cy, 60, cx, cy, 1250);
  gr.addColorStop(0, '#f39a3a'); gr.addColorStop(0.35, '#c96418'); gr.addColorStop(0.75, '#7a3a0f'); gr.addColorStop(1, '#4a2108');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}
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

// =============== SCENE 1: HOOK (drink-now typography) 0 – 5.15 ===============
let CUPS;
function sHook(t) {
  ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H);
  const out = P(t, 4.45, 5.05);
  const words = ['PENAT?', 'MENGANTUK?', 'TAK FOKUS?', 'STRES?', 'MOOD KACAU?'];
  const top = 290, rowH = 262, capH = 226;
  for (let i = 0; i < 5; i++) {
    const ti = 0.25 + i * 0.55; const a = P(t, ti, ti + 0.4); if (a <= 0) continue;
    const dir = i % 2 ? 1 : -1;
    const x = W / 2 + dir * (1 - eo(a)) * 1100 - dir * ei(out) * 1400;
    const yb = top + (i + 1) * rowH - (rowH - capH) / 2;
    rowText(ctx, words[i], x, yb, capH, 950, BLUE);
  }
  const cups = [
    { cup: CUPS.black, x: 965, y: 150, r: 2.3, t0: 0.05, fx: 700, fy: -500 },
    { cup: CUPS.small, x: -10, y: 1200, r: -0.5, t0: 1.15, fx: -800, fy: 0 },
    { cup: CUPS.latte, x: 1010, y: 1720, r: 2.0, t0: 2.2, fx: 700, fy: 600 },
  ];
  const pos = cups.map(c => {
    const a = eo(P(t, c.t0, c.t0 + 0.7)); const o = ei(out);
    return { ...c, X: c.x + c.fx * (1 - a) + c.fx * o * 1.2, Y: c.y + c.fy * (1 - a) + c.fy * o * 1.2, R: c.r - (1 - a) * 1.2 + t * 0.05, vis: a > 0 };
  });
  for (const c of pos) if (c.vis) cupShadow(c.cup, c.X, c.Y, c.R, 1, -260, -200);
  for (const c of pos) if (c.vis) drawCupTop(c.cup, c.X, c.Y, c.R);
  const fa = P(t, 0.1, 0.6) * (1 - out);
  ctx.globalAlpha = fa;
  T_(ctx, 'kopi ratu~2026', 56, 96, `40px ${FS.serif}`, BLUE);
  T_(ctx, 'Untuk semua', 56, 1790, `40px ${FS.serif}`, BLUE); T_(ctx, 'peringkat usia', 56, 1840, `40px ${FS.serif}`, BLUE);
  T_(ctx, 'JRM', W - 56, 1790, `40px ${FS.serif}`, BLUE, 'right'); T_(ctx, 'Holistik', W - 56, 1840, `40px ${FS.serif}`, BLUE, 'right');
  pill(ctx, W / 2 - 80, 1786, 160, 58, null, BLUE, 3); T_(ctx, 'kopi', W / 2, 1826, `36px ${FS.serif}`, BLUE, 'center');
  ctx.globalAlpha = 1;
  // wipe to beige
  const wp = P(t, 4.8, 5.15); if (wp > 0) { ctx.fillStyle = '#e3d9cc'; ctx.beginPath(); ctx.arc(780, 1300, eio(wp) * 2300, 0, 7); ctx.fill(); }
}

// =============== SCENE 2: POUR (coffee-lovers illustration) 5.15 – 10.3 ===============
let BLOBS, ICE2;
function makeBlobs() {
  const r = rng(42); const out = [];
  const gx0 = 600, gx1 = 960, gy0 = 1100, gy1 = 1700;
  const dark = ['#24110a', '#3b1d0e', '#5a2c12', '#7a3a14'];
  for (let i = 0; i < 26; i++) out.push({ x: gx0 + r() * (gx1 - gx0), y: gy0 + 120 + r() * (gy1 - gy0 - 100), r: 50 + r() * 80, col: dark[Math.floor(r() * 4)], seed: i, at: -1 });
  const milk = ['#f3ebdf', '#e9d2b4', '#c98a4b', '#b8682a', '#efe3cf', '#dcb07a'];
  for (let i = 0; i < 34; i++) {
    const y = gy0 + Math.pow(r(), 1.3) * (gy1 - gy0 - 60);
    out.push({ x: 780 + (r() - 0.5) * 330, y, r: 30 + r() * 75, col: milk[Math.floor(r() * milk.length)], seed: 100 + i, at: 1.15 + (y - gy0) / (gy1 - gy0) * 2.6 + r() * 0.4 });
  }
  return out;
}
function blobPath(g, b, sc, t) {
  const r = rng(b.seed); const n = 12; const ph = r() * 7; const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const rr = b.r * sc * (0.65 + 0.5 * r() + 0.08 * Math.sin(t * 1.5 + ph + i)); pts.push([b.x + Math.cos(a) * rr * 1.15, b.y + Math.sin(a) * rr * 0.8 + (b.at > 0 ? 0 : 0)]); }
  g.beginPath(); const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let s = m(pts[n - 1], pts[0]); g.moveTo(...s);
  for (let i = 0; i < n; i++) { const q = m(pts[i], pts[(i + 1) % n]); g.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]); }
}
function sPour(t) {
  const zo = P(t, 4.6, 5.15);
  ctx.save();
  if (zo > 0) { const z = 1 + ei(zo) * 1.4; ctx.translate(780, 1350); ctx.scale(z, z); ctx.translate(-780, -1350); }
  ctx.fillStyle = '#e3d9cc'; ctx.fillRect(-200, -200, W + 400, H + 400);
  ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(PAPER, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.fillStyle = '#eeece9'; ctx.fillRect(0, 0, 34, H); ctx.fillRect(W - 34, 0, 34, H);
  // ---- glass ----
  const gx0 = 600, gx1 = 960, gy0 = 1060, gy1 = 1720; const gin = eo(P(t, 0.0, 0.7));
  ctx.save(); ctx.translate(0, (1 - gin) * 900);
  const glassPath = () => { ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0 + 6, gy1 - 40); ctx.quadraticCurveTo(gx0 + 8, gy1, gx0 + 50, gy1); ctx.lineTo(gx1 - 50, gy1); ctx.quadraticCurveTo(gx1 - 8, gy1, gx1 - 6, gy1 - 40); ctx.lineTo(gx1, gy0); ctx.closePath(); };
  glassPath(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  ctx.save(); glassPath(); ctx.clip();
  ctx.fillStyle = '#2a140a'; ctx.fillRect(gx0, gy0 + 50, gx1 - gx0, gy1 - gy0);
  for (const b of BLOBS) {
    let sc = 1; if (b.at > 0) { sc = eo(P(t, b.at, b.at + 0.7)); if (sc <= 0) continue; }
    blobPath(ctx, b, sc, t); ctx.fillStyle = b.col; ctx.fill();
  }
  // ice
  for (const [x, y, s, a] of ICE2) { ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + x) * 4); ctx.rotate(a); ctx.fillStyle = 'rgba(245,240,232,0.55)'; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-s / 2, -s / 2, s * 0.25, s); ctx.restore(); }
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(gx0 + 22, gy0, 26, gy1 - gy0); ctx.fillRect(gx1 - 70, gy0, 12, gy1 - gy0);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 6; glassPath(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse((gx0 + gx1) / 2, gy0, (gx1 - gx0) / 2, 16, 0, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  // ---- pitcher ----
  const pin = eo(P(t, 0.15, 0.9)); const rot = lerp(0.05, 0.62, eio(P(t, 0.5, 1.15))) - 0.25 * ei(P(t, 4.2, 4.7));
  const px = 430 - (1 - pin) * 700, py = 420 - (1 - pin) * 300;
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
  // arm + hand
  ctx.save(); ctx.translate(-225, -175); ctx.rotate(-rot * 0.85);
  ctx.fillStyle = '#d29571'; ctx.beginPath(); ctx.moveTo(-62, 10); ctx.bezierCurveTo(-80, -300, -60, -600, -95, -900); ctx.lineTo(70, -900); ctx.bezierCurveTo(50, -600, 55, -300, 52, 10); ctx.quadraticCurveTo(0, 40, -62, 10); ctx.fill();
  ctx.fillStyle = '#b97753'; ctx.beginPath(); ctx.moveTo(-62, 10); ctx.bezierCurveTo(-80, -300, -60, -600, -95, -900); ctx.lineTo(-55, -900); ctx.bezierCurveTo(-30, -600, -45, -300, -30, 20); ctx.closePath(); ctx.fill();
  ctx.restore();
  // handle
  ctx.strokeStyle = '#b8a28c'; ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-205, -150); ctx.bezierCurveTo(-380, -170, -380, 90, -215, 110); ctx.stroke();
  ctx.strokeStyle = '#d9c9b8'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(-215, -140); ctx.bezierCurveTo(-360, -150, -360, 70, -220, 95); ctx.stroke();
  // body
  const body = () => { ctx.beginPath(); ctx.moveTo(-200, -200); ctx.lineTo(230, -200); ctx.lineTo(305, -232); ctx.quadraticCurveTo(290, -170, 240, -150); ctx.quadraticCurveTo(250, 80, 175, 250); ctx.lineTo(-170, 250); ctx.quadraticCurveTo(-245, 60, -200, -200); ctx.closePath(); };
  body(); ctx.fillStyle = '#cdbca8'; ctx.fill();
  ctx.save(); body(); ctx.clip();
  const bands = [[-260, '#8d735c'], [-150, '#a88f77'], [-60, '#c8b5a0'], [30, '#e6dccf'], [110, '#f6f1ea'], [170, '#dccdbc'], [215, '#b39a82']];
  for (const [x, col] of bands) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, -260); ctx.bezierCurveTo(x + 40, -50, x - 30, 120, x + 20, 300); ctx.lineTo(400, 300); ctx.lineTo(400, -260); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#efe5c9'; ctx.beginPath(); ctx.ellipse(40, -200, 222, 34, -0.05, 0, 7); ctx.fill();
  ctx.fillStyle = '#f9f3dc'; ctx.beginPath(); ctx.ellipse(70, -204, 150, 20, -0.05, 0, 7); ctx.fill();
  ctx.strokeStyle = '#efe8df'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(40, -200, 226, 36, -0.05, 0, 7); ctx.stroke();
  // fingers over handle
  for (let k = 0; k < 3; k++) { ctx.fillStyle = k % 2 ? '#c88660' : '#d89c78'; ctx.beginPath(); ctx.roundRect(-262 + k * 4, -190 + k * 34, 92, 32, 16); ctx.fill(); ctx.fillStyle = '#fbfbfb'; ctx.beginPath(); ctx.ellipse(-180 + k * 4, -174 + k * 34, 15, 11, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  // ---- stream ----
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const spx = px + cs * 305 - sn * (-232), spy = py + sn * 305 + cs * (-232);
  const s0 = P(t, 1.05, 1.4), s1 = P(t, 4.25, 4.6);
  if (s0 > 0 && s1 < 1) {
    const yEnd = gy0 + 30 + (1 - gin) * 900; const yA = lerp(spy, yEnd, s1), yB = lerp(spy, yEnd, s0);
    const xAt = y => { const k = (y - spy) / (yEnd - spy); return lerp(spx, 790, k * k); };
    for (const [w, col] of [[22, '#e9dcc1'], [10, '#fbf6ea']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i <= 30; i++) { const y = lerp(yA, yB, i / 30); const x = xAt(y) + Math.sin(y * 0.05 + t * 20) * 1.5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
  // ---- typography ----
  const kx = 92, ky = 880, fs = 176;
  ctx.font = `${fs}px ${FS.serif}`;
  const letters = ['K', 'O', 'P', 'I']; let x = kx; const xs = [];
  for (const l of letters) { xs.push(x); x += ctx.measureText(l).width + 4; }
  const pW = ctx.measureText('P').width, pcx = xs[2] + pW / 2;
  letters.forEach((l, i) => { const a = eb(P(t, 0.5 + i * 0.12, 0.85 + i * 0.12)); if (a <= 0) return; ctx.save(); ctx.translate(xs[i], ky - (1 - a) * 80); ctx.globalAlpha = clamp(a); T_(ctx, l, 0, 0, `${fs}px ${FS.serif}`, '#4a4a4c'); ctx.restore(); });
  const vs = 'ENCINTA';
  for (let i = 0; i < vs.length; i++) { const a = eo(P(t, 1.2 + i * 0.13, 1.6 + i * 0.13)); if (a <= 0) continue; ctx.globalAlpha = a; T_(ctx, vs[i], pcx, ky + 108 + i * 104 + (1 - a) * 40, `100px ${FS.serif}`, '#8d8e92', 'center'); }
  ctx.globalAlpha = 1;
  const ca = P(t, 2.6, 3.2); ctx.globalAlpha = ca;
  T_(ctx, 'Kopi kegemaran semua generasi —', 70, 1800, `600 32px ${FS.mont}`, '#5e554b');
  T_(ctx, 'kini dengan kebaikan herba.', 70, 1846, `600 32px ${FS.mont}`, '#5e554b');
  ctx.globalAlpha = 1;
  ctx.restore();
  if (zo > 0) { ctx.fillStyle = '#5a2a0e'; ctx.beginPath(); ctx.arc(780, 1350, ei(zo) * 2400, 0, 7); ctx.fill(); }
}

// =============== SCENE 3: POUCH REVEAL (cafe orange) 10.3 – 15.4 ===============
let BEANS = [], CHER = [], LEAVES = [], POUCHC, PG;
function pouchWithShine(shine) { // returns canvas with pouch + optional shine band
  PG.clearRect(0, 0, POUCHC.width, POUCHC.height); PG.globalCompositeOperation = 'source-over'; PG.drawImage(IM.pouch, 0, 0);
  if (shine > 0 && shine < 1) {
    PG.globalCompositeOperation = 'source-atop';
    const x = lerp(-600, POUCHC.width + 600, shine);
    const gr = PG.createLinearGradient(x - 220, 0, x + 220, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    PG.save(); PG.translate(x, POUCHC.height / 2); PG.rotate(0.35); PG.translate(-x, -POUCHC.height / 2); PG.fillStyle = gr; PG.fillRect(x - 240, -400, 480, POUCHC.height + 800); PG.restore();
    PG.globalCompositeOperation = 'source-over';
  }
  return POUCHC;
}
function drawPouch(x, y, w, rot, shine = 0, shadow = true, alpha = 1) {
  const pc = pouchWithShine(shine); const sc = w / pc.width; const h = pc.height * sc;
  if (shadow) { ctx.save(); ctx.globalAlpha = 0.35 * alpha; const gr = ctx.createRadialGradient(x, y + h * 0.5, 0, x, y + h * 0.5, w * 0.6); gr.addColorStop(0, 'rgba(30,10,0,1)'); gr.addColorStop(1, 'rgba(30,10,0,0)'); ctx.fillStyle = gr; ctx.save(); ctx.translate(x, y + h * 0.5); ctx.scale(1, 0.18); ctx.translate(-x, -(y + h * 0.5)); ctx.fillRect(x - w, y + h * 0.5 - w, 2 * w, 2 * w); ctx.restore(); ctx.restore(); }
  spr(pc, x, y, rot, sc, 0.5, 0.5, alpha);
}
const SPL = (() => { const r = rng(808); return Array.from({ length: 70 }, () => ({ a: -Math.PI / 2 + (r() - 0.5) * 2.6, v: 500 + r() * 900, s: 4 + r() * 12, c: r() < 0.5 ? '#6b3417' : '#a8682f' })); })();
function sPouch(t) {
  orangeBg(540, 950);
  const ex = ei(P(t, 4.65, 5.1)) * -1200;
  ctx.save(); ctx.translate(ex, 0);
  const pin = P(t, 0.2, 1.0);
  glow(540, 980, 700 * eo(pin), 'rgba(255,214,140,A)', 0.55);
  // burst particles (behind)
  const bt = t - 0.75;
  if (bt > 0) {
    for (const p of SPL) {
      const tt = Math.min(bt, 1.6); const x = 540 + Math.cos(p.a) * p.v * tt * 0.7; const y = 640 + Math.sin(p.a) * p.v * tt * 0.7 + 400 * tt * tt;
      ctx.globalAlpha = clamp(1 - bt / 1.8); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const items = [...LEAVES.map(l => ({ ...l, k: 'leaf' })), ...BEANS.map(b => ({ ...b, k: 'bean' })), ...CHER.map(c => ({ ...c, k: 'cher' }))];
  for (const it of items.filter(i => i.z < 0)) drawFloat(it, t, bt);
  // pouch
  const y = 1000 + (1 - eb(pin)) * 1300 + Math.sin(t * 2.2) * 10;
  drawPouch(540, y, 640, lerp(-0.18, 0.02, eo(pin)) + Math.sin(t * 1.6) * 0.015, P(t, 1.3, 2.1));
  for (const it of items.filter(i => i.z >= 0)) drawFloat(it, t, bt);
  // text
  const a1 = P(t, 0.6, 1.0);
  ctx.globalAlpha = a1; spaced(ctx, 'KENALI', W / 2, 170, `700 34px ${FS.mont}`, '#ffe3c2', 14, 'center'); ctx.globalAlpha = 1;
  const word = 'KOPI RATU';
  ctx.save(); ctx.shadowColor = 'rgba(80,30,0,0.5)'; ctx.shadowOffsetY = 8; ctx.shadowBlur = 0;
  const ka = eb(P(t, 0.75, 1.25)); if (ka > 0) { ctx.save(); ctx.translate(W / 2, 330); ctx.scale(ka, ka); rowText(ctx, word, 0, 0, 132, 760, '#ffffff', 0.5, 1.3); ctx.restore(); }
  ctx.restore();
  ctx.globalAlpha = P(t, 1.3, 1.8); T_(ctx, 'Inspiring Addiction', W / 2, 410, `italic 58px ${FS.serif}`, '#ffe3c2', 'center'); ctx.globalAlpha = 1;
  const pa = eb(P(t, 2.0, 2.45));
  if (pa > 0) {
    ctx.save(); ctx.translate(W / 2, 1640); ctx.scale(pa, pa);
    pill(ctx, -360, -46, 720, 92, '#fff7ec'); spaced(ctx, 'KOPI PRACAMPURAN HERBA', 0, 14, `800 36px ${FS.mont}`, MAROON, 3, 'center'); ctx.restore();
  }
  const ia = P(t, 2.5, 3.0); ctx.globalAlpha = ia;
  T_(ctx, 'Ginseng  •  Bacopa  •  Ginkgo Biloba', W / 2, 1752, `600 34px ${FS.mont}`, '#ffe9d0', 'center'); ctx.globalAlpha = 1;
  const ba = eb(P(t, 2.8, 3.2));
  if (ba > 0) {
    ctx.save(); ctx.translate(880, 640); ctx.rotate(0.2 + Math.sin(t * 2) * 0.05); ctx.scale(ba, ba);
    ctx.fillStyle = MAROON; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? 108 : 122; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
    T_(ctx, '15', 0, 4, `92px ${FS.anton}`, '#fff', 'center'); T_(ctx, 'SACET x 20g', 0, 50, `800 20px ${FS.mont}`, '#ffd9a8', 'center');
    ctx.restore();
  }
  ctx.restore();
}
function drawFloat(it, t, bt) {
  const k = eo(clamp(bt / 1.1)); if (bt <= 0) return;
  const x = lerp(540, it.x, k) + Math.sin(t * it.f + it.p) * 14, y = lerp(900, it.y, k) + Math.cos(t * it.f * 0.8 + it.p) * 18;
  const img = it.k === 'leaf' ? it.img : it.k === 'bean' ? IM.bean : it.img;
  spr(img, x, y, it.r + t * it.vr, it.s * (0.4 + 0.6 * k));
}

// =============== SCENE 4: BRAIN CHARGE (cafe poster) 15.4 – 22.0 ===============
let BRAIN, KCUP;
function sBrain(t) {
  orangeBg(560, 900);
  const enter = ei(1 - P(t, 0, 0.6)) * 1200;
  ctx.save(); ctx.translate(enter, 0);
  const conn = t >= 1.5; const pulse = conn ? (0.5 + 0.5 * Math.sin((t - 1.5) * 7)) * Math.exp(-Math.max(0, t - 1.5) * 0.25) : 0;
  glow(600, 860, 620, 'rgba(255,190,90,A)', 0.35 + (conn ? 0.35 * pulse + 0.2 : 0));
  // brain
  const bsc = eb(P(t, 0.0, 0.7)); const bx = 660, by = 830 + Math.sin(t * 1.7) * 8; const bw = BRAIN.c.width;
  spr(BRAIN.c, bx, by, -0.05, 0.98 * bsc);
  if (conn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * pulse + 0.06; spr(BRAIN.c, bx, by, -0.05, 0.98); ctx.restore(); }
  // brain stem world point
  const cs = Math.cos(-0.05), sn = Math.sin(-0.05); const lx = (BRAIN.stem[0] - BRAIN.c.width / 2) * 0.98, ly = (BRAIN.stem[1] - BRAIN.c.height / 2) * 0.98;
  const stx = bx + cs * lx - sn * ly, sty = by + sn * lx + cs * ly;
  // cup
  const cin = eb(P(t, 0.15, 0.85)); const cx = 400, cy = 1010 + (1 - cin) * 1200;
  const cw = KCUP.c.width, ch = KCUP.c.height;
  // splash behind lid
  const sp = P(t, 0.7, 2.6);
  const lidx = cx, lidy = cy - ch / 2 + KCUP.lidTop[1];
  if (sp > 0) {
    const g = eo(clamp(sp * 2));
    const crown = (col, k, dy) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(lidx - 155 * g, lidy + 10);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a0 = i / n, a1 = (i + 0.5) / n, a2 = (i + 1) / n;
        const hh = (70 + 80 * Math.abs(Math.sin(i * 2.3 + 1))) * g * (1 - 0.25 * sp) * k;
        const X = a => lidx - 150 * g + a * 300 * g;
        ctx.quadraticCurveTo(X(a0 + 0.02), lidy - hh * 0.3 + dy, X(a1) - 6, lidy - hh + dy);
        ctx.arc(X(a1), lidy - hh + dy, 9 * g * k, Math.PI, 0);
        ctx.quadraticCurveTo(X(a2 - 0.02), lidy - hh * 0.3 + dy, X(a2), lidy - 18 + dy);
      }
      ctx.lineTo(lidx + 155 * g, lidy + 10); ctx.closePath(); ctx.fill();
    };
    crown('#8a5228', 1, 0); crown('#c48a52', 0.82, 6); crown('rgba(255,225,180,0.55)', 0.4, 10);
    for (let i = 0; i < 26; i++) { const r = rng(i + 500); const a = -Math.PI / 2 + (r() - 0.5) * 2.2, v = 300 + r() * 500, tt = clamp(sp * 1.5) ; const x = lidx + Math.cos(a) * v * tt; const y = lidy - 60 + Math.sin(a) * v * tt + 250 * tt * tt; ctx.globalAlpha = 1 - sp * 0.6; ctx.fillStyle = r() < 0.5 ? '#b07a45' : '#e0b582'; ctx.beginPath(); ctx.arc(x, y, 5 + r() * 9, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    const bns = [[-210, -330, 120, 0.5], [170, -380, 95, -0.7], [-60, -470, 70, 1.2], [260, -240, 80, 2.1], [-300, -170, 85, -1.6], [60, -300, 60, 0.3]];
    for (const [dx, dy, s, r0] of bns) { const k = eo(clamp(sp * 1.6)); spr(IM.bean, lidx + dx * k, lidy + dy * k + Math.sin(t * 2 + dx) * 10, r0 + t * 0.6 * Math.sign(r0), s / 200 * k); }
  }
  spr(KCUP.c, cx, cy, 0, 1);
  // socket world
  const skx = cx - cw / 2 + KCUP.socket[0], sky = cy - ch / 2 + KCUP.socket[1];
  // plug + cable
  const pg = eio(P(t, 0.9, 1.5)); const plx = lerp(skx + 360, skx, pg), ply = lerp(sky + 220, sky, pg);
  ctx.strokeStyle = '#141414'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(stx, sty - 10);
  ctx.bezierCurveTo(stx + 40, sty + 260, plx + 260, ply + 330, plx + 30, ply + 120); ctx.quadraticCurveTo(plx, ply + 70, plx, ply + 30); ctx.stroke();
  ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.roundRect(plx - 26, ply - 48, 52, 96, 12); ctx.fill();
  ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.roundRect(plx - 18, ply - 44, 14, 88, 7); ctx.fill();
  if (conn) {
    const sk = P(t, 1.5, 2.0);
    if (sk < 1) { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const r1 = 40 + sk * 140; ctx.strokeStyle = `rgba(255,240,150,${1 - sk})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(skx + Math.cos(a) * r1 * 0.5, sky + Math.sin(a) * r1 * 0.5); ctx.lineTo(skx + Math.cos(a) * r1, sky + Math.sin(a) * r1); ctx.stroke(); } }
    // energy dots travelling the cable to the brain
    for (let i = 0; i < 5; i++) {
      const s = ((t - 1.5) * 0.8 + i / 5) % 1; const u = 1 - s;
      const bx3 = (a, b, c, d, u) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
      const x = bx3(stx, stx + 40, plx + 260, plx + 30, u), y = bx3(sty - 10, sty + 260, ply + 330, ply + 120, u);
      glow(x, y, 34, 'rgba(255,230,120,A)', 0.9);
    }
    // little lightning arcs on brain
    const r = rng(Math.floor(t * 12));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,240,170,0.8)'; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { let x = bx + (r() - 0.5) * 500, y = by + (r() - 0.5) * 340; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; ctx.lineTo(x, y); } ctx.globalAlpha = pulse; ctx.stroke(); }
    ctx.restore();
  }
  // brand top-left
  ctx.globalAlpha = P(t, 0.5, 1.0);
  T_(ctx, '•  KOPI RATU  •', 60, 110, `800 30px ${FS.mont}`, '#ffffff'); ctx.globalAlpha = 1;
  // big words bottom-right
  const lines = ['CAS', 'MINDA', 'ANDA'];
  lines.forEach((s, i) => {
    const a = eb(P(t, 1.8 + i * 0.22, 2.25 + i * 0.22)); if (a <= 0) return;
    ctx.save(); ctx.translate(1010, 1520 + i * 138); ctx.scale(a, a);
    ctx.font = `${120 / CAP}px Anton`; ctx.textAlign = 'right';
    ctx.fillStyle = '#9b4510'; ctx.fillText(s, 7, 7);
    ctx.lineWidth = 10; ctx.strokeStyle = '#f08a2a'; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillText(s, 0, 0); ctx.restore();
  });
  ctx.restore();
  // benefit pills (top)
  const ben = [['⚡', 'Bantu kurangkan keletihan'], ['🧠', 'Sokong fokus & daya ingatan'], ['🌿', 'Bantu redakan stres harian']];
  ben.forEach(([e, s], i) => {
    const a = eb(P(t, 2.7 + i * 0.75, 3.1 + i * 0.75)); if (a <= 0) return;
    const y = 200 + i * 112;
    ctx.save(); ctx.translate(60 + (1 - a) * -700, y);
    ctx.font = `700 38px ${FS.mont}`; const w = ctx.measureText(s).width + 130;
    ctx.fillStyle = 'rgba(60,20,0,0.25)'; ctx.beginPath(); ctx.roundRect(6, 8, w, 88, 44); ctx.fill();
    pill(ctx, 0, 0, w, 88, '#fffaf2');
    ctx.font = `44px "Noto Color Emoji"`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(e, 26, 47);
    T_(ctx, s, 94, 46, `700 38px ${FS.mont}`, '#5a2a0e', 'left', 'middle');
    ctx.restore();
  });
  const chips = ['Ginkgo Biloba', 'Bacopa Monnieri', 'Ginseng'];
  chips.forEach((s, i) => {
    const a = eo(P(t, 4.4 + i * 0.25, 4.8 + i * 0.25)); if (a <= 0) return;
    ctx.globalAlpha = a; const y = 1520 + i * 92;
    ctx.font = `700 34px ${FS.mont}`; const w = ctx.measureText('+ ' + s).width + 56;
    pill(ctx, 60, y - 34 + (1 - a) * 30, w, 70, null, '#ffe3c2', 3);
    T_(ctx, '+ ' + s, 88, y + 12 + (1 - a) * 30, `700 34px ${FS.mont}`, '#ffffff');
    ctx.globalAlpha = 1;
  });
  const wp = P(t, 6.2, 6.6); if (wp > 0) { ctx.fillStyle = YEL; ctx.beginPath(); ctx.arc(660, 830, eio(wp) * 2300, 0, 7); ctx.fill(); }
}

// =============== SCENES 5+6: YELLOW WORLD (mansion-view style) 22.0 – 35.4 ===============
let HERB = {}, CLUSTER;
const ribF = s => [540 + 430 * Math.sin(s * Math.PI * 2 * 2.1 + 0.5) + 80 * Math.sin(s * 23), -200 + s * 4200];
function leftWord(s, x, yb, capH, col, shadow = true) {
  ctx.font = `${capH / CAP}px Anton`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (shadow) { ctx.fillStyle = 'rgba(150,80,0,0.35)'; ctx.fillText(s, x + 5, yb + 6); }
  ctx.fillStyle = col; ctx.fillText(s, x, yb); return ctx.measureText(s).width;
}
function icedGlass(x, y, w, h, t) {
  const x0 = x - w / 2, y0 = y - h / 2;
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w * 0.08, y0 + h); ctx.lineTo(x0 + w * 0.92, y0 + h); ctx.lineTo(x0 + w, y0); ctx.closePath(); };
  ctx.save(); path(); ctx.clip();
  let gr = ctx.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, '#f1e4cf'); gr.addColorStop(0.28, '#d8b48a'); gr.addColorStop(0.45, '#9a5a2c'); gr.addColorStop(1, '#4b220d');
  ctx.fillStyle = gr; ctx.fillRect(x0, y0 + h * 0.06, w, h);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(70,30,10,0.6)'; ctx.beginPath(); ctx.ellipse(x0 + w * (0.2 + 0.12 * i), y0 + h * (0.82 + 0.05 * Math.sin(i * 3)), w * 0.06, w * 0.05, 0, 0, 7); ctx.fill(); }
  for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.save(); ctx.translate(x0 + w * (0.28 + i * 0.22), y0 + h * (0.14 + 0.04 * i) + Math.sin(t * 2 + i) * 3); ctx.rotate(0.3 * i); ctx.fillRect(-w * 0.1, -w * 0.1, w * 0.2, w * 0.2); ctx.restore(); }
  gr = ctx.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.05)'); gr.addColorStop(0.8, 'rgba(255,255,255,0)'); gr.addColorStop(0.9, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0.1)');
  ctx.fillStyle = gr; ctx.fillRect(x0, y0, w, h);
  ctx.restore();
  path(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(x, y0, w / 2, w * 0.07, 0, 0, 7); ctx.fill();
}
function card(x, y, w, h, label, line, a) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(a, a); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(140,70,0,0.25)'; ctx.beginPath(); ctx.roundRect(6, 10, w, h, 28); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 28); ctx.fill();
  ctx.fillStyle = MAROON; ctx.beginPath(); ctx.roundRect(0, 0, 18, h, [28, 0, 0, 28]); ctx.fill();
  ctx.font = `${42 / CAP}px Anton`; ctx.fillStyle = MAROON; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(label, 44, 66);
  const lines = Array.isArray(line) ? line : [line];
  lines.forEach((l, i) => { let fs = 30; ctx.font = `700 ${fs}px Montserrat`; while (ctx.measureText(l).width > w - 70 && fs > 20) { fs--; ctx.font = `700 ${fs}px Montserrat`; } ctx.fillStyle = '#3b2a20'; ctx.fillText(l, 44, 110 + i * 36); });
  ctx.restore();
}
function sYellow(T) {
  const t5 = T - 22, t6 = T - 28;
  const camY = eio(P(T, 27.4, 28.25)) * 1920;
  const gr = ctx.createRadialGradient(540, 800, 100, 540, 900, 1300); gr.addColorStop(0, '#fbc94a'); gr.addColorStop(1, '#efa412');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // ribbon (world space)
  ctx.save(); ctx.translate(0, -camY);
  const grow = eo(P(T, 21.9, 23.0));
  const sv0 = clamp((camY - 300) / 4200), sv1 = Math.min(grow, clamp((camY + 2300) / 4200));
  if (sv1 > sv0) ribbon(ribF, sv0, sv1, 150, 26, T * 0.8, 260);
  ctx.restore();
  // ---------- herbs (world y = screen y - camY) ----------
  if (camY < 1920) {
    ctx.save(); ctx.translate(0, -camY);
    const ha = eo(P(t5, 0.3, 0.8));
    ctx.save(); ctx.translate(-(1 - ha) * 700, 0);
    leftWord('5 HERBA', 66, 250, 150, '#ffffff');
    const pw = leftWord('PILIHAN', 66, 420, 150, '#ffffff');
    T_(ctx, 'adaptogen &', 66 + pw + 22, 370, `800 30px ${FS.mont}`, '#ffffff'); T_(ctx, 'antioksidan', 66 + pw + 22, 412, `800 30px ${FS.mont}`, '#ffffff');
    ctx.restore();
    const beans = [[120, 900, 70, 0.3], [960, 960, 90, -1], [380, 1500, 60, 2], [990, 1720, 75, 0.8], [90, 1760, 60, 1.6], [720, 480, 55, -0.4]];
    beans.forEach(([x, y, s, r], i) => { const a = eo(P(t5, 0.4 + i * 0.1, 0.9 + i * 0.1)); spr(IM.bean, x, y + Math.sin(T * 1.5 + i) * 12, r + T * 0.3, s / 200 * a); });
    const pa = eb(P(t5, 0.15, 0.75)); if (pa > 0) drawPouch(560, 1040 + Math.sin(T * 1.8) * 10, 340 * pa, -0.1 + Math.sin(T * 1.3) * 0.03, P(t5, 1.0, 1.8), false);
    const H5 = [
      ['ginkgo', 220, 640, 'GINKGO BILOBA', 'minda & ingatan', 0.6, -0.25],
      ['bacopa', 870, 610, 'BACOPA MONNIERI', 'fokus', 1.0, 0.1],
      ['ginseng', 880, 1300, 'GINSENG', 'tenaga', 1.4, 0.15],
      ['cohosh', 205, 1300, 'BLACK COHOSH', 'keselesaan wanita', 1.8, -0.08],
      ['maca', 560, 1600, 'MACA', 'vitaliti & mood', 2.2, 0.1],
    ];
    for (const [k, x, y, lab, sub, t0, r] of H5) {
      const a = eb(P(t5, t0, t0 + 0.5)); if (a <= 0) continue;
      const fy = y + Math.sin(T * 1.6 + x) * 12;
      spr(HERB[k], x, fy, r + Math.sin(T * 1.2 + x) * 0.05, a);
      const la = P(t5, t0 + 0.25, t0 + 0.6); ctx.globalAlpha = la;
      const ly = y + HERB[k].height * 0.5 + 34;
      ctx.save(); ctx.shadowColor = 'rgba(120,60,0,0.45)'; ctx.shadowOffsetY = 4;
      ctx.font = `${46 / CAP}px Anton`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(lab, x, ly + 6);
      T_(ctx, sub, x, ly + 50, `700 30px ${FS.mont}`, '#fff6dd', 'center');
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (t5 > 1.0) drawPerson('worker', 208, 570 + Math.sin(T * 1.6 + 250) * 12, 64, T, -0.2);
    if (t5 > 1.8) drawPerson('elder', 868, 1170 + Math.sin(T * 1.6 + 880) * 12, 64, T);
    ctx.globalAlpha = P(t5, 1, 1.5); T_(ctx, 'JRM HOLISTIK', W - 50, 1880, `800 26px ${FS.mont}`, '#ffffff', 'right'); ctx.globalAlpha = 1;
    ctx.restore();
  }
  // ---------- ages ----------
  if (camY > 0) {
    ctx.save(); ctx.translate(0, 1920 - camY);
    const ha = eo(P(t6, 0.0, 0.5));
    ctx.save(); ctx.translate(-(1 - ha) * 600, 0);
    leftWord('UNTUK', 66, 220, 120, '#ffffff');
    const w2 = leftWord('SEMUA USIA', 66, 370, 120, '#ffffff');
    ctx.restore();
    const rows = [
      ['bean', 'student', 'PELAJAR', 'Fokus & ingatan masa belajar'],
      ['glass', 'worker', 'PEKERJA', 'Tenaga sepanjang hari kerja'],
      ['cup', 'mom', 'IBU', 'Kurang penat, stres harian reda'],
      ['pouch', 'queen', 'WANITA', ['Mood seimbang, selesa', 'masa PMS & menopaus']],
      ['cluster', 'elder', 'WARGA EMAS', 'Bantu minda kekal cergas'],
    ];
    rows.forEach(([obj, who, lab, line], i) => {
      const t0 = 0.45 + i * 1.15; const a = eb(P(t6, t0, t0 + 0.5)); if (a <= 0) return;
      const L = i % 2 === 0; const ox = L ? 250 : 830; const oy = 620 + i * 262 + Math.sin(T * 1.5 + i) * 8;
      let topY = oy;
      ctx.save(); ctx.translate(ox, oy); ctx.scale(a, a); ctx.translate(-ox, -oy);
      if (obj === 'bean') { spr(IM.beanBig, ox, oy + 10, 1.5, 1); topY = oy - 95; }
      else if (obj === 'glass') { icedGlass(ox, oy + 10, 170, 220, T); topY = oy - 100; }
      else if (obj === 'cup') { spr(KCUP.c, ox, oy + 10, 0, 0.42); topY = oy + 10 - KCUP.c.height * 0.42 / 2 + KCUP.lidTop[1] * 0.42 + 2; }
      else if (obj === 'pouch') { drawPouch(ox, oy + 10, 200, 0.05, 0, false); topY = oy + 10 - (IM.pouch.height * 200 / IM.pouch.width) / 2 + 30; }
      else { spr(CLUSTER, ox, oy, -0.1, 0.9); topY = oy - 20; }
      if (who === 'worker') drawPerson(who, ox - 30, topY + 34 * 0.95, 95, T); else drawPerson(who, ox + (obj === 'cluster' ? -20 : 0), topY, 100, T);
      ctx.restore();
      const ca = eb(P(t6, t0 + 0.25, t0 + 0.7)); if (ca <= 0) return;
      const cw = 560, chh = Array.isArray(line) ? 168 : 140;
      card(L ? 470 : 50, oy - chh / 2, cw, chh, lab, line, ca);
    });
    ctx.restore();
  }
  const wp = P(T, 35.0, 35.4); if (wp > 0) { ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(540, 960, eio(wp) * 1200, 0, 7); ctx.fill(); }
}

// =============== SCENE 7: CTA (drink-now reprise, brand colours) 35.4 – 43 ===============
function sCTA(t) {
  ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    const a = P(t, 0.05 + i * 0.12, 0.5 + i * 0.12); if (a <= 0) continue; const dir = i % 2 ? 1 : -1;
    rowText(ctx, 'KOPI RATU', W / 2 + dir * (1 - eo(a)) * 1100, 270 + (i + 1) * 250 - 17, 215, 950, MAROON);
  }
  const cups = [
    { cup: CUPS.kopi, x: 950, y: 235, r: 2.4, t0: 0.2, fx: 600, fy: -500 },
    { cup: CUPS.black2, x: 95, y: 1130, r: -0.4, t0: 0.4, fx: -700, fy: 0 },
    { cup: CUPS.latte, x: 990, y: 1490, r: 2.0, t0: 0.6, fx: 700, fy: 500 },
  ].map(c => { const a = eo(P(t, c.t0, c.t0 + 0.7)); return { ...c, X: c.x + c.fx * (1 - a), Y: c.y + c.fy * (1 - a), R: c.r - (1 - a) + t * 0.04, vis: a > 0 }; });
  for (const c of cups) if (c.vis) cupShadow(c.cup, c.X, c.Y, c.R, 1, -330, -250);
  for (const c of cups) if (c.vis) drawCupTop(c.cup, c.X, c.Y, c.R);
  const pd = P(t, 0.9, 1.6);
  if (pd > 0) drawPouch(540, lerp(-900, 1000, eb(pd)) + (t > 1.6 ? Math.sin((t - 1.6) * 2) * 8 : 0), 590, -0.04 + 0.04 * Math.sin(t * 1.2), P(t, 2.2, 3.0));
  const ca = eb(P(t, 1.9, 2.35));
  if (ca > 0) {
    const pu = t > 2.4 ? 1 + 0.035 * Math.sin((t - 2.4) * 6) : 1;
    ctx.save(); ctx.translate(W / 2, 1652); ctx.scale(ca * pu, ca * pu);
    ctx.fillStyle = 'rgba(120,40,0,0.3)'; ctx.beginPath(); ctx.roundRect(-366, -46, 740, 108, 54); ctx.fill();
    pill(ctx, -370, -56, 740, 108, ORANGE); rowText(ctx, 'DAPATKAN SEKARANG', 0, 22, 50, 600, '#ffffff', 0.8, 1.2);
    ctx.restore();
  }
  ctx.globalAlpha = P(t, 0.3, 0.8);
  T_(ctx, 'jrm holistik~kopi ratu', 56, 96, `40px ${FS.serif}`, MAROON);
  T_(ctx, 'Kopi pracampuran', 56, 1795, `40px ${FS.serif}`, MAROON); T_(ctx, 'herba', 56, 1845, `40px ${FS.serif}`, MAROON);
  T_(ctx, '300g', W - 56, 1795, `40px ${FS.serif}`, MAROON, 'right'); T_(ctx, '15 x 20g', W - 56, 1845, `40px ${FS.serif}`, MAROON, 'right');
  pill(ctx, W / 2 - 120, 1790, 240, 60, null, MAROON, 3); T_(ctx, 'semua usia', W / 2, 1831, `36px ${FS.serif}`, MAROON, 'center');
  ctx.globalAlpha = 1;
}

// =============== dispatcher + init ===============
function render(T) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'transparent';
  if (T < 5.15) sHook(T);
  else if (T < 10.3) sPour(T - 5.15);
  else if (T < 15.4) sPouch(T - 10.3);
  else if (T < 22.0) sBrain(T - 15.4);
  else if (T < 35.4) sYellow(T);
  else sCTA(T - 35.4);
}
(async () => {
  await Promise.all(['40px "DM Serif Display"', 'italic 40px "DM Serif Display"', '100px Anton', '500 30px Montserrat', '600 30px Montserrat', '700 30px Montserrat', '800 30px Montserrat', '40px "Noto Color Emoji"'].map(f => document.fonts.load(f, 'Aa⚡🧠🌿')));
  const m = ctx; m.font = '100px Anton'; CAP = m.measureText('H').actualBoundingBoxAscent / 100;
  IM.pouch = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'assets/pouch.png'; });
  POUCHC = mk(IM.pouch.width, IM.pouch.height); PG = POUCHC.getContext('2d');
  IM.bean = makeBean(200); IM.beanBig = makeBean(300);
  CUPS = { small: makeCupTop(165, 'black'), black: makeCupTop(190, 'black'), black2: makeCupTop(215, 'black'), latte: makeCupTop(205, 'latte'), kopi: makeCupTop(195, 'kopi') };
  PAPER = makePaper(); BLOBS = makeBlobs();
  ICE2 = [[680, 1130, 70, 0.2], [830, 1150, 80, -0.3], [900, 1200, 60, 0.5]];
  BRAIN = makeBrain(640); KCUP = makeKraftCup(320);
  CLUSTER = makeCherryCluster(250);
  HERB = { ginkgo: makeGinkgo(240), bacopa: makeBacopa(270), ginseng: makeGinseng(270), cohosh: makeCohosh(300), maca: makeMaca(230) };
  const r = rng(99);
  const pos = [[150, 560], [940, 520], [110, 1300], [980, 1250], [210, 880], [890, 860], [300, 1480], [790, 1480]];
  pos.forEach(([x, y], i) => {
    const o = { x, y, f: 1 + r(), p: r() * 7, r: r() * 6, vr: (r() - 0.5) * 0.8, s: 0.5 + r() * 0.5, z: i % 3 === 0 ? 1 : -1 };
    if (i % 3 === 0) { CHER.push({ ...o, img: makeCherry(90, 1), s: 0.8 + r() * 0.4 }); }
    else if (i % 3 === 1) BEANS.push(o); else LEAVES.push({ ...o, img: makeLeaf(150, r() < 0.5), s: 0.9 });
  });
  window.READY = true;
})();
