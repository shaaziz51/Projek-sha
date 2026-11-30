// Redraw of the JRM Holistik logo (vector approximation of the user's logo).
// drawLogo(g, col, bg) draws into a 1000x620 box at origin: JRM wordmark + HOLISTIK.
function drawLogo(g, col, knock) {
  g.save();
  g.fillStyle = col; g.textBaseline = 'alphabetic';
  g.font = '900 400px Montserrat'; g.letterSpacing = '-6px';
  // measure each letter for layout
  const letters = ['J', 'R', 'M'];
  const ws = letters.map(l => g.measureText(l).width);
  const gap = 6, total = ws.reduce((a, b) => a + b, 0) + gap * 2;
  const sx = 1000 / total;
  g.save(); g.scale(sx, 1);
  let x = 0; const base = 400; const pos = [];
  letters.forEach((l, i) => { pos.push(x); g.fillText(l, x, base); x += ws[i] + gap; });
  g.restore();
  // snowflake knocked out of the upper-left of the R (inside the stem/bowl block)
  const rx = pos[1] * sx, rw = ws[1] * sx;
  const capH = g.measureText('R').actualBoundingBoxAscent, capTop = base - capH;
  const bx = rx + rw * 0.06, bw = rw * 0.72, by = capTop, bh = capH * 0.56;
  g.fillStyle = col; g.fillRect(bx, by, bw, bh);
  const cx = bx + bw / 2, cy = by + bh / 2, S = Math.min(bw, bh) / 2 / 0.98;
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
  g.globalCompositeOperation = knock ? 'destination-out' : 'source-over';
  g.fillStyle = knock ? '#000' : '#fff'; g.strokeStyle = g.fillStyle;
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(bx, cy); g.lineTo(bx + bw, cy); g.moveTo(cx, by); g.lineTo(cx, by + bh); g.stroke();
  // 8 arms of leaves
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    g.save(); g.translate(cx, cy); g.rotate(a);
    for (const [d, s] of [[S * 0.4, 1], [S * 0.82, 0.9]]) {
      for (const sd of [-1, 1]) {
        g.save(); g.translate(d, sd * S * 0.16); g.rotate(sd * 0.75);
        g.beginPath(); g.ellipse(0, 0, S * 0.25 * s, S * 0.11 * s, 0, 0, 7); g.fill(); g.restore();
      }
    }
    g.beginPath(); g.ellipse(S * 1.08, 0, S * 0.13, S * 0.06, 0, 0, 7); g.fill();
    g.restore();
  }
  g.beginPath(); g.arc(cx, cy, S * 0.1, 0, 7); g.fill();
  g.restore(); g.restore();
  // HOLISTIK
  g.save(); g.fillStyle = col; g.font = '500 128px "Cormorant Garamond"'; g.letterSpacing = '0px';
  const word = 'HOLISTIK'; const cw = [...word].map(c => g.measureText(c).width);
  const sum = cw.reduce((a, b) => a + b, 0); const sp = (1000 - sum) / (word.length - 1);
  let xx = 0; [...word].forEach((c, i) => { g.fillText(c, xx, 600); xx += cw[i] + sp; });
  g.restore();
}
