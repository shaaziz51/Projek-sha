// node render.js RENDERS_DIR OUT_DIR t1,t2,...      stills
// node render.js RENDERS_DIR OUT_DIR range A B      frames A..B-1 at 30fps
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [R,O,m,A,B]=process.argv.slice(2);const root=path.join(__dirname,'..');fs.mkdirSync(O,{recursive:true});
(async()=>{const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=u.startsWith('/r/')?path.join(R,u.slice(3)):path.join(root,u);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.error(e);process.exit(1)});
await p.goto(`http://localhost:${s.address().port}/source/index.html`);await p.evaluate(()=>init());
const L=m=='range'?Array.from({length:B-A},(_,i)=>[(+A+i)/30,String(+A+i).padStart(5,'0')]):m.split(',').map(t=>[+t,'t'+t]);
for(const[t,n]of L){const d=await p.evaluate(async t=>{await draw(t);return cv.toDataURL('image/jpeg',.94)},t);fs.writeFileSync(`${O}/${n}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
