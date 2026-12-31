// Kopi Ratu x De'Marco, 40s. 96 BPM: beat .625s, bar 2.5s. await init(); await draw(t)
const W=1080,H=1920,cv=document.getElementById('c'),g=cv.getContext('2d');let c=g;
const C={cream:'#f7ead6',orange:'#e9730f',deep:'#c4540a',maroon:'#6a0a20',black:'#0d0c0c',red:'#d1170f',gold:'#f3b25a'};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),P=(t,a,d)=>cl((t-a)/d),lerp=(a,b,k)=>a+(b-a)*k;
const out=x=>1-(1-x)**4,inn=x=>x*x*x,back=x=>{const s=1.9;x=x-1;return x*x*((s+1)*x+s)+1},io=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2;
const rnd=s=>{let x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const IM={};const load=(k,u)=>new Promise((r,j)=>{const i=new Image;i.onload=()=>{IM[k]=i;r(i)};i.onerror=()=>j('missing '+u);i.src=u});
const pad=i=>String(i).padStart(4,'0');
let beans=[[],[],[]],grain;
async function init(){
  const q=[];for(const n of['ratu','demarco','sachet_ratu','sachet_demarco'])q.push(load(n,`../assets/${n}.png`));
  for(let i=0;i<5;i++)q.push(load('h'+i,`/r/herbs/${pad(i)}.png`));
  for(let i=0;i<48;i++)q.push(load('b'+i,`/r/beans/${pad(i)}.png`));
  q.push(load('leaf','/r/leaf/0000.png'),load('cherry','/r/cherry/0000.png'),load('cup0','/r/topcups/0000.png'),load('cup1','/r/topcups/0001.png'));
  for(const f of['Anton','Play','B6','B8'])q.push(document.fonts.load(`40px ${f}`));
  await Promise.all(q);
  for(let i=0;i<48;i++)[0,5,16].forEach((b,l)=>{const k=document.createElement('canvas');k.width=k.height=360;const x=k.getContext('2d');if(b)x.filter=`blur(${b}px)`;x.drawImage(IM['b'+i],30,30,300,300);beans[l].push(k)});
  grain=document.createElement('canvas');grain.width=grain.height=512;const x=grain.getContext('2d'),d=x.createImageData(512,512);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=rnd(i)*255;d.data[i+3]=14}x.putImageData(d,0,0);
}
const cache={};async function seq(n,f){const k=n+f;if(!cache[k]){const ks=Object.keys(cache);if(ks.length>8)delete cache[ks[0]];cache[k]=await new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>j('missing '+k);i.src=`/r/${n}/${pad(f)}.png`})}return cache[k]}
async function shot(n,f,N){ // hero shots: every frame to 47, every 4th after, blended
  f=cl(f,0,N-1);if(f<48||n=='pour'){c.drawImage(await seq(n,Math.floor(f)),0,0,W,H);return}
  const a=Math.floor(f/4)*4,b=Math.min(a+4,N-1),k=b>a?(f-a)/(b-a):0;c.drawImage(await seq(n,a),0,0,W,H);
  if(k>0){c.globalAlpha=k;c.drawImage(await seq(n,b),0,0,W,H);c.globalAlpha=1}}
const font=(s,f)=>{c.font=`${s}px ${f}`};
function fit(s,f,w,max){font(100,f);return Math.min(max,100*w/c.measureText(s).width)}
function text(s,x,y,size,col,{f='Anton',al='center',ls=0,sh=0,rot=0,a=1}={}){c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha*=a;font(size,f);c.textAlign=al;c.textBaseline='alphabetic';c.letterSpacing=ls+'px';c.fillStyle=col;if(sh){c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=sh;c.shadowOffsetY=sh*.3}c.fillText(s,x&&ls&&al=='center'?ls/2:0,0);c.restore()}
// masked rise, optional exit
function rise(s,x,y,size,col,t,t0,o={}){const k=out(P(t,t0,.38)),e=o.out?inn(P(t,o.out,.22)):0;if(k<=0||e>=1)return;
  c.save();c.beginPath();c.rect(-200,y-size*1.02,W+400,size*1.22);c.clip();text(s,x,y+size*1.25*(1-k)-size*1.25*e,size,col,o);c.restore()}
function letters(s,x,y,size,col,t,t0,o={}){font(size,o.f||'Anton');const w=c.measureText(s).width;let px=x-w/2;[...s].forEach((ch,i)=>{const cw=c.measureText(ch).width,k=back(P(t,t0+i*.035,.34));if(t>t0+i*.035){c.save();c.translate(px+cw/2,y+size*.6*(1-k));c.scale(1,Math.max(.01,k));text(ch,0,0,size,col,{...o});c.restore();font(size,o.f||'Anton')}px+=cw})}
function pop(s,x,y,size,bg,fg,t,t0,{f='B8',rot=0,px=36,h=1.55}={}){const k=back(P(t,t0,.34));if(t<t0)return;font(size,f);const w=c.measureText(s).width+px*2,hh=size*h;c.save();c.translate(x,y);c.rotate(rot);c.scale(k,k);c.fillStyle=bg;c.beginPath();c.roundRect(-w/2,-hh/2,w,hh,hh/2);c.fill();text(s,0,size*.36,size,fg,{f});c.restore()}
function bean(x,y,s,ph,l=0,a=1){const i=((Math.floor(ph*48)%48)+48)%48;c.globalAlpha=a;c.drawImage(beans[l][i],x-s*.6,y-s*.6,s*1.2,s*1.2);c.globalAlpha=1}
function img(k,x,y,w,rot=0,sh=0){const i=IM[k],h=w*i.height/i.width;c.save();c.translate(x,y);c.rotate(rot);if(sh){c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=sh;c.shadowOffsetY=sh*.7}c.drawImage(i,-w/2,-h/2,w,h);c.restore()}
function rad(x,y,r,a,b){const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,a);q.addColorStop(1,b);c.fillStyle=q;c.fillRect(0,0,W,H)}
function burst(t,t0,n,x,y,seed,front){const u=t-t0;if(u<0||u>2.4)return;for(let i=0;i<n;i++){const z=.5+rnd(i+seed)*1.7;if(front!==(z>1.45))continue;const a=rnd(i*3+seed)*6.283,v=(700+rnd(i*7+seed)*1500)*z,dr=(1-Math.exp(-3*u))/3;
  bean(x+Math.cos(a)*v*dr,y+Math.sin(a)*v*dr*1.25-250*u+1500*u*u*z*.6,95*z*(1+u*.3),rnd(i*5)+u*(1+rnd(i)*1.2),z>1.7?2:z<.75?1:0)}}
function fall(t,n,seed,sz=80,front=false,kind='bean'){for(let i=0;i<n;i++){const z=.45+rnd(i+seed)*1.5;if(front!==(z>1.5))continue;const v=(260+rnd(i*3+seed)*200)*z,y=((rnd(i*9+seed)*2300+t*v)%2300)-190,x=rnd(i*5+seed)*W+Math.sin(t*1.2+i)*20;
  if(kind=='bean')bean(x,y,sz*z,rnd(i)+t*(.4+rnd(i*2)*.5),z>1.5?2:z<.8?1:0);else img(kind,x,y,sz*z,rnd(i)*6+t*(rnd(i*2)-.5)*2)}}
function rush(t,tc){const u=t-(tc-.32);if(u<0||u>.75)return;for(let i=0;i<26;i++){const k=u/.75,z=1.6+rnd(i+40)*3;bean(rnd(i*3+5)*W,H+400-(H+1000)*(k*1.25-rnd(i*8)*.25)*(.8+z*.12),150*z,rnd(i)+u*2,2)}}
function rays(x,y,n,col,rot){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=col;for(let i=0;i<n;i++){c.rotate(6.2832/n);c.beginPath();c.moveTo(0,0);c.lineTo(-120,-2400);c.lineTo(120,-2400);c.fill()}c.restore()}
function steam(x,y,t,a=.2,s=1){c.save();c.globalCompositeOperation='screen';for(let j=0;j<3;j++)for(let i=0;i<16;i++){const k=((i/16+t*.28+j*.37)%1);const px=x+(j-1)*46*s+Math.sin(k*5+t*1.3+j*2)*42*s*k*1.6,py=y-k*430*s,r=(26+70*k)*s;const q=c.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,`rgba(255,240,225,${a*Math.sin(k*3.1416)**1.4*.55})`);q.addColorStop(1,'rgba(255,240,225,0)');c.fillStyle=q;c.fillRect(px-r,py-r,r*2,r*2)}c.restore()}
function flash(t,t0,col='255,245,230',a=.85){const k=1-P(t,t0,.22);if(t>=t0&&k>0){c.fillStyle=`rgba(${col},${a*k*k})`;c.fillRect(0,0,W,H)}}
const kick=(t,a)=>{const u=t-a;return u>=0&&u<.4?Math.exp(-u*11):0};

async function hook(t){
  rad(540,640,1500,'#8a3a12','#190804');
  if(t<2.5){const s=1+.04*P(t,0,2.5);c.save();c.translate(540,500);c.scale(s,s);c.translate(-540,-500);
    rise('KOPI',540,520,430,C.cream,t+.25,0);rise('BIASA?',540,880,370,C.cream,t+.25,.12);c.restore()}
  else{const k=1+.12*kick(t,2.5)+.03*P(t,2.5,2.5);c.save();c.translate(540,500);c.scale(k,k);c.translate(-540,-500);
    rise('DAH',540,520,430,C.gold,t,2.42);rise('BIASA.',540,880,370,C.gold,t,2.5);c.restore()}
  const z=1+inn(P(t,4.5,.5))*.5;c.save();c.translate(540,1250);c.scale(z,z);c.translate(-540,-1250);await shot('pour',t*30*.88,132);c.restore();
  steam(500,1010,t+3,.16+.1*P(t,0,3),1.25);
  if(t<2.5){const k=out(P(t,1.55,.25));if(k>0){c.save();c.strokeStyle=C.red;c.lineWidth=30;c.lineCap='round';c.beginPath();c.moveTo(130,800);c.lineTo(130+830*k,800-150*k);c.stroke();c.restore()}}
  flash(t,2.5,'255,170,80',.45);
}
function split(t,k=1,yl=1150,yr=790){
  rad(300,350,1300,'#fff6e6','#f0a860');c.save();c.beginPath();const o=(1-k)*1400;c.moveTo(0,yl+o);c.lineTo(W,yr+o);c.lineTo(W,H);c.lineTo(0,H);c.clip();rad(780,1450,1200,'#8f0f0a','#0b0909');c.restore();return o}
function reveal(t){const u=t-5;
  split(t);c.save();c.globalAlpha=.10;rays(300,500,14,C.orange,t*.12);c.restore();
  fall(t,16,3,75);
  // big words
  const wk=t>=7.5;
  rise('DUA',830,300,215,C.maroon,t,5.0,{out:7.28});rise('KOPI.',830,535,215,C.maroon,t,5.12,{out:7.28});
  rise('DUA',250,1400,190,C.cream,t,6.25,{out:7.28});rise('KARAKTER.',262,1580,122,C.cream,t,6.37,{out:7.28});
  if(wk){text('Yang satu',818,310,72,C.deep,{f:'Play',a:P(t,7.5,.25)});letters('ANGGUN',818,480,150,C.maroon,t,7.5);}
  if(t>=8.75){text('Yang satu lagi',265,1390,68,'#ffb9a8',{f:'Play',a:P(t,8.75,.25)});letters('PADU',260,1610,220,C.cream,t,8.75)}
  burst(t,5,70,540,960,1,false);
  const a=back(P(t,5,.42)),b=back(P(t,5.625,.42)),fl=Math.sin(t*2)*9;
  const ea=1+.05*kick(t,7.5)+.0,eb=1+.05*kick(t,8.75);
  if(t>=5)img('ratu',lerp(-500,285,a),530+fl,540*ea,lerp(-.6,-.07,a)+Math.sin(t*1.4)*.012,50);
  if(t>=5.625)img('demarco',lerp(1700,775,b),1370-fl,580*eb,lerp(.6,.07,b)-Math.sin(t*1.4)*.012,50);
  burst(t,5,46,540,960,1,true);burst(t,5.625,26,760,1400,77,true);
  flash(t,5);
}
async function hero(t,t0,n){const u=t-t0,R=n=='ratu';
  if(R){rad(540,820,1400,'#ffd9a0','#ee7d18');c.save();c.globalAlpha=.13;rays(540,900,16,'#fff',t*.1);c.restore()}
  else{rad(540,800,1300,'#b3130b','#170605');c.save();c.globalAlpha=.10;rays(540,900,16,'#ff5a3a',-t*.1);c.restore()}
  const word=R?'ANGGUN':'PADU',sz=R?350:470,k=1+.05*kick(t,t0)+.03*u;
  c.save();c.translate(540,420);c.scale(k,k);c.translate(-540,-420);letters(word,540,R?520:610,sz,R?C.maroon:C.cream,t,t0+.08);c.restore();
  fall(t,14,R?21:31,62);
  const e=back(P(t,t0,.45));c.save();c.translate(0,900*(1-e));await shot(n,u*30,113);c.restore();
  const sa=P(u,1.2,.6);if(sa>0){if(R)steam(850,1360,t,.17*sa,.8);else steam(190,1310,t,.2*sa,.8)}
  fall(t,16,R?21:31,120,true);
  pop(R?'TEAM RATU':"TEAM DE'MARCO",540,140,54,R?C.maroon:C.red,'#fff',t,t0+.45,{rot:-.02});
}
const HB=[[['GINSENG',''],0,'#fbe9cb','#f3b566',C.maroon],[['BACOPA','MONNIERI'],1,'#ffb765','#e56c0c','#fff'],[['GINKGO','BILOBA'],2,'#a01a3a','#4a0617','#ffe7c4']];
const HM=[[['MACA','GINSENG PERU'],3,'#3a3433','#0b0a0a','#fff'],[['GINSENG','GORYEO'],0,'#ee2a1c','#8d0b06','#fff'],[['MENGKUDU','NONI'],4,'#4a4240','#0d0b0b','#ffd9ba']];
function herbs(t,t0,L){const i=Math.min(2,Math.floor((t-t0)/1.25)),u=t-t0-i*1.25,[nm,im,a,b,fg]=L[i];
  const draw=(i,u)=>{const[nm,im,a,b,fg]=L[i];rad(540,860,1200,a,b);c.save();c.globalAlpha=.10;rays(540,860,18,'#fff',t*.25);c.restore();
    c.save();c.globalAlpha=.16;font(300,'Anton');c.strokeStyle=fg;c.lineWidth=4;c.textAlign='center';for(let j=0;j<7;j++)c.strokeText(nm[0]+' '+nm[0],540+(j%2?1:-1)*(t*90%400)-(j%2?200:-200),300*j+160);c.restore();
    fall(t,12,50+i*9,66);const k=back(P(u,-.05,.36));
    c.save();const q=c.createRadialGradient(540,1240,0,540,1240,360);q.addColorStop(0,'rgba(0,0,0,.35)');q.addColorStop(1,'rgba(0,0,0,0)');c.translate(0,960);c.scale(1,.22);c.fillStyle=q;c.fillRect(0,800,W,900);c.restore();
    img('h'+im,540,820+Math.sin(t*2.4)*12,980*k,lerp(-.7,0,out(P(u,-.05,.5)))+Math.sin(t*1.7)*.03);
    const big=nm[1]==''?[nm[0]]:nm,s=[fit(nm[0],'Anton',900,240)];
    rise(nm[0],540,1520,s[0],fg,u+.0,.04,{sh:0});if(nm[1])rise(nm[1],540,1520+118,fit(nm[1],'B8',760,104),fg,u,.14,{f:'B8',ls:6});
    text(`${i+1}/3`,980,190,64,fg,{f:'B8',a:.8});fall(t,8,50+i*9,120,true)};
  if(i>0&&u<.24){draw(i-1,u+1.25);const k=out(u/.24);c.save();c.beginPath();const y=H-(H+300)*k;c.moveTo(0,y+300);c.lineTo(W,y);c.lineTo(W,H+300);c.lineTo(0,H+300);c.clip();draw(i,u);c.restore()}else draw(i,u);
  const R=L===HB;c.save();pop(R?'3 HERBA DALAM KOPI RATU':"3 HERBA DALAM DE'MARCO",470,170,50,C.cream,R?C.maroon:C.red,t,t0+.1,{rot:-.02});c.restore();
}
function ring(s,x,y,r,size,col,rot){c.save();c.translate(x,y);c.rotate(rot);font(size,'B8');c.fillStyle=col;c.textAlign='center';const n=s.length;for(let i=0;i<n;i++){c.save();c.rotate(i/n*6.2832);c.fillText(s[i],0,-r);c.restore()}c.restore()}
function swirl(x,y,r,t,col,a){c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();c.strokeStyle=col;c.lineCap='round';for(let j=0;j<3;j++){c.globalAlpha=a*(1-j*.25);c.lineWidth=r*.1;c.beginPath();for(let i=0;i<60;i++){const q=i/60,an=q*8+t*5+j*2.09,rr=r*.95*q;c[i?'lineTo':'moveTo'](x+Math.cos(an)*rr,y+Math.sin(an)*rr)}c.stroke()}c.restore()}
function cupS(k,x,y,w,rot,t,stir=0){c.save();c.translate(x,y);c.rotate(rot);c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=60;c.shadowOffsetX=30;c.shadowOffsetY=45;c.drawImage(IM['cup'+k],-w/2,-w/2,w,w);c.restore();
  if(stir){c.save();c.filter=`blur(${w*.006}px)`;swirl(x,y-w*.03,w*.225,t,k?'#fff0d8':'#d08a4c',.5*stir);c.restore()}}
function cupScene(t,t0,R){const u=t-t0;
  if(R)rad(540,900,1300,'#ffd59a','#e8740f');else rad(540,900,1300,'#c2170e','#1a0605');
  const s=1+.05*kick(t,t0)+.02*u,e=back(P(u,-.02,.45)),fg=R?C.maroon:'#fff';
  fall(t,14,R?81:91,66);
  ring(R?'KOPI RATU • INSPIRING ADDICTION • ':"DE'MARCO WHITE COFFEE • EXTRA RICH • ",540,1080,450,68,fg,t*.45);
  cupS(R?0:1,540,1080,820*e*s,lerp(-2,-.2,out(P(u,0,.7)))+u*.08,t,1-P(u,.4,1.6));
  steam(540,1070,t,.22,1.3);
  rise('Teman hari yang perlukan',540,265,78,fg,t,t0+.05,{f:'Play'});letters(R?'FOKUS':'TENAGA',540,500,250,R?C.maroon:C.gold,t,t0+.3);
  const se=back(P(t,t0+.95,.4));if(t>t0+.95)sachet(R?'ratu':'demarco',lerp(1500,R?875:905,se),1375,R?500:640,.1,lerp(.9,.16,se)+Math.sin(t*2)*.012,0);
  pop(R?'15 SACHET × 20g':'12 SACHET × 35g',470,1700,84,R?C.maroon:C.cream,R?'#fff':C.black,t,t0+1.25,{rot:-.03});
  fall(t,16,R?81:91,120,true);
}
function half(fa,fb,t){c.save();c.beginPath();c.rect(0,0,540,H);c.clip();rad(270,900,1200,'#ffd59a','#ea7a16');fa();c.restore();c.save();c.beginPath();c.rect(540,0,540,H);c.clip();rad(810,900,1200,'#b0140c','#120606');fb();c.restore()}
function sachet(n,x,y,h,cut,rot,k){ // the user's real sachet; top strip rips off as k goes 0..1
  const im=IM['sachet_'+n],w=h*im.width/im.height,yc=-h/2+h*cut;c.save();c.translate(x,y);c.rotate(rot);
  const piece=top=>{c.beginPath();const e=top?-h/2-20:h/2+20;c.moveTo(-w/2-20,e);c.lineTo(-w/2-20,yc);for(let i=0;i<=22;i++)c.lineTo(-w/2+w*i/22,yc+(k>0?(rnd(i+(n=='ratu'?3:60))-.5)*15:0));c.lineTo(w/2+20,yc);c.lineTo(w/2+20,e);c.closePath();c.clip();c.drawImage(im,-w/2,-h/2,w,h)};
  c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=45;c.shadowOffsetX=14;c.shadowOffsetY=28;if(k<=0){c.drawImage(im,-w/2,-h/2,w,h);c.restore()}else{
    c.restore();c.save();c.filter='drop-shadow(10px 24px 22px rgba(0,0,0,.5))';const l=document.createElement('canvas');l.width=W;l.height=1200;const m=c;c=l.getContext('2d');c.translate(W/2,600);piece(false);c=m;c.drawImage(l,-W/2,-600);c.restore();
    c.save();c.translate(-w/2,yc);c.rotate(-k*.9);c.translate(w/2-k*90,-yc-k*170);c.globalAlpha=1-P(k,.8,.2)*0;piece(true);c.restore();
    for(let i=0;i<80;i++){const a=-1.57+(rnd(i)-.5)*1.3,v=400+rnd(i*3)*900,T=k*.55;c.fillStyle=i%3?'#6b3a1c':'#d9a86c';c.beginPath();c.arc((rnd(i*11)-.5)*w*.7+Math.cos(a)*v*T,yc+Math.sin(a)*v*T+900*T*T,3+rnd(i*7)*8,0,7);c.fill()}}
  c.restore()}
function prep(t){const i=Math.min(3,Math.floor((t-30)/1.25)),u=t-30-i*1.25;
  if(i==0){const k=P(u,.42,.5)>0?out(P(u,.42,.6)):0,e=back(P(u,-.02,.35)),sh=u<.42?Math.sin(u*70)*5*P(u,.15,.27):0;half(()=>sachet('ratu',270+sh,1130+1100*(1-e),730,.095,-.06,k),()=>sachet('demarco',810-sh,1130+1100*(1-e),860,.075,.07,k),t)}
  if(i>=1&&i<3){const z=i==2?1.0+out(P(u,0,.5))*.22:1,e=i==1?back(P(u,-.02,.35)):1;
    half(()=>{cupS(0,270,1080,640*z*e,.2,t,i==1?1:1-P(u,0,.6));if(i==2)steam(270,1080,t,.35,1.2)},()=>{cupS(1,810,1080,640*z*e,.2,t,i==1?1:1-P(u,0,.6));if(i==2)steam(810,1080,t,.35,1.2)},t);
    if(i==1)[270,810].forEach((x,j)=>{const a=t*7.5*(j?-1:1);const sx=x+Math.cos(a)*70,sy=1060+Math.sin(a)*60;c.save();c.translate(sx,sy);c.rotate(.5*(j?1:-1)+Math.cos(a)*.08);const q=c.createLinearGradient(-14,0,14,0);q.addColorStop(0,'#8b8580');q.addColorStop(.45,'#fff');q.addColorStop(1,'#77716c');c.fillStyle=q;c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=18;c.shadowOffsetX=14;c.shadowOffsetY=14;c.beginPath();c.moveTo(-8,0);c.lineTo(-13,-430);c.quadraticCurveTo(0,-465,13,-430);c.lineTo(8,0);c.fill();c.restore()})}
  if(i<3){const s=['KOYAK.','BANCUH.','HIRUP.'][i];const sz=fit(s,'Anton',920,330);c.save();const k=1+.07*kick(u,0);c.translate(540,400);c.scale(k,k);c.translate(-540,-400);for(const[x0,col]of[[0,C.maroon],[540,'#fff']]){c.save();c.beginPath();c.rect(x0,0,540,700);c.clip();rise(s,540,530,sz,col,u,.0);c.restore()}c.restore();
    for(let j=0;j<3;j++){c.fillStyle=j<=i?(j==2?C.gold:C.maroon):'rgba(255,255,255,.35)';}
  }else{const k=out(P(u,0,.3));rad(540,960,1300,'#3a160a','#0c0403');fall(t,22,7,100);c.save();const s=1+u*.12;c.translate(540,900);c.scale(s,s);c.translate(-540,-900);rise('Jadi,',540,730,190,C.gold,u,0,{f:'Play'});rise('ANDA…',540,1110,330,C.cream,u,.2);c.restore();fall(t,18,7,150,true)}
}
async function end(t){const u=t-35;
  c.save();c.beginPath();c.rect(0,0,540,H);c.clip();rad(300,800,1200,'#ffd9a0','#ee7d18');c.restore();c.save();c.beginPath();c.rect(540,0,540,H);c.clip();rad(800,800,1100,'#c4170e','#1a0605');c.restore();
  c.save();c.globalAlpha=.10;rays(540,900,18,'#fff',t*.1);c.restore();
  fall(t,16,121,66);
  await shot('duo',u*30,150);steam(400,1200,t,.13,.55);steam(660,1200,t,.16,.55);
  const k=1+.08*kick(t,35);c.save();c.translate(540,350);c.scale(k,k);c.translate(-540,-350);
  for(const[x0,cc]of[[0,C.maroon],[540,'#fff']]){c.save();c.beginPath();c.rect(x0,0,540,900);c.clip();text('JRM HOLISTIK',540,150,44,cc,{f:'B8',ls:10,a:P(t,35.2,.3)});c.restore()}
  for(const[x0,cc]of[[0,C.maroon],[540,'#fff']]){c.save();c.beginPath();c.rect(x0,0,540,900);c.clip();rise('ANDA TEAM',540,350,190,cc,t+.1,35);letters('MANA?',540,610,270,cc,t,35.15);c.restore()}c.restore();
  pop('TEAM RATU',282,1385,66,C.maroon,'#fff',t,36.25,{rot:-.03});pop("TEAM DE'MARCO",800,1385,66,C.red,'#fff',t,36.875,{rot:.03});
  const p=t>37.5?1+.035*Math.max(0,Math.sin((t-37.5)*2*Math.PI/.625+1.57)):1;c.save();c.translate(540,1535);c.scale(p,p);c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=30;pop('DAPATKAN SEKARANG',0,0,92,C.gold,'#2a0d06',t,37.5,{px:60,h:1.5});c.restore();
  const a=P(t,36,.4);c.save();c.globalAlpha=a;c.fillStyle='rgba(18,8,5,.72)';c.beginPath();c.roundRect(70,1650,940,124,20);c.fill();c.restore();
  text('Kopi pracampur herba. Kesan berbeza mengikut individu.',540,1700,34,'#fff',{f:'B6',a});text('Tidak sesuai untuk ibu mengandung. Ada masalah kesihatan? Rujuk doktor.',540,1748,34,'#fff',{f:'B6',a});
  if(t<36.2)fall(t,14,121,120,true);flash(t,35);
}
async function draw(t){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.filter='none';c.fillStyle='#000';c.fillRect(0,0,W,H);
  if(t<5)await hook(t);else if(t<10)reveal(t);else if(t<13.75)await hero(t,10,'ratu');else if(t<17.5)herbs(t,13.75,HB);else if(t<20)cupScene(t,17.5,true);
  else if(t<23.75)await hero(t,20,'demarco');else if(t<27.5)herbs(t,23.75,HM);else if(t<30)cupScene(t,27.5,false);else if(t<35)prep(t);else await end(t);
  for(const x of[5,10,20,30])rush(t,x);
  for(const x of[13.75,17.5,23.75,27.5])flash(t,x,'255,245,230',.6);
  const q=c.createRadialGradient(540,960,700,540,960,1250);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.30)');c.fillStyle=q;c.fillRect(0,0,W,H);
  const ox=-Math.floor(rnd(t*30)*200),oy=-Math.floor(rnd(t*31)*200);c.globalCompositeOperation='overlay';for(let x=ox;x<W;x+=512)for(let y=oy;y<H;y+=512)c.drawImage(grain,x,y);c.globalCompositeOperation='source-over';
}
