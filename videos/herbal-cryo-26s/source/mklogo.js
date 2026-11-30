const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'), path = require('path');
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
(async () => { await new Promise(r => srv.listen(8766, r)); const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8766/logo.html');
  for (const [name, col, bg, knock] of [['logo_check', '#000', '#fff', false], ['logo_black', '#000', null, true], ['logo_white', '#fff', null, true], ['logo_cream', '#f2e9d8', null, true], ['logo_teal', '#0d5560', null, true]]) {
    const d = await p.evaluate(([c, b, k]) => mkLogo(c, b, k), [col, bg, knock]);
    fs.writeFileSync(path.join(__dirname, 'assets', name + '.png'), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); })();
