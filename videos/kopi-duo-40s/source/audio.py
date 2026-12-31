"""Original synthesized music + SFX, 96 BPM, 40s, synced to anim.js"""
import numpy as np, sys
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;D=40;N=SR*D;B=.625;rg=np.random.default_rng(7)
def f(b,k,x): return sosfilt(butter(2,np.array(b)/(SR/2),k,output='sos'),x)
def tt(d): return np.arange(int(d*SR))/SR
hz=lambda m:440*2**((m-69)/12)
bus={k:np.zeros((N+SR*3,2)) for k in('dr','mu','ba','fx')}
def put(b,x,t,g=1,pan=0):
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.3
    e=min(len(x),len(bus[b])-i); bus[b][i:i+e]+=x[:e]*g
nz=lambda d:rg.standard_normal(int(d*SR))
def kick(h=1): t=tt(.38);return np.tanh(1.7*h*np.sin(2*np.pi*(47*t+ 26*(1-np.exp(-t*32))/6))*np.exp(-t*8.5))+.18*np.exp(-t*500)*nz(.38)
def snare(): t=tt(.26);return .55*f([900,9000],'band',nz(.26))*np.exp(-t*19)+.5*np.sin(2*np.pi*(185*t+4*(1-np.exp(-t*40))))*np.exp(-t*24)
def clap(): t=tt(.3);x=f([1000,6500],'band',nz(.3));e=sum(np.exp(-np.maximum(t-o,0)*(130 if o<.03 else 17))*(t>=o) for o in(0,.012,.024,.034));return x*e*.5
def hat(o=0): d=.22 if o else .06;t=tt(d);return f(7500,'high',nz(d))*np.exp(-t*(15 if o else 75))*.4
def shk(): t=tt(.09);return f([4500,11000],'band',nz(.09))*np.sin(np.pi*t/.09)**2*.3
def ep(m,d,v=1):
    t=tt(d+.7);w=2*np.pi*hz(m);x=np.sin(w*t+1.5*v*np.exp(-t*4)*np.sin(w*t))+.22*np.exp(-t*15)*np.sin(w*7*t)
    e=np.minimum(t/.004,1)*np.exp(-t*1.4)*np.where(t>d,np.exp(-(t-d)*9),1);tr=.13*np.sin(2*np.pi*4.8*t);x=x*e*.2*v
    return np.stack([x*(1+tr),x*(1-tr)],1)
def pluck(m,d=.5):
    t=tt(d);w=2*np.pi*hz(m);return(np.sin(w*t)+.45*np.sin(4*w*t)*np.exp(-t*30)+.12*np.sin(10*w*t)*np.exp(-t*60))*np.exp(-t*8)*np.minimum(t/.002,1)*.3
def bass(m,d,dirty=0):
    t=tt(d+.05);p=hz(m)*t;x=np.sin(2*np.pi*p)+.35*np.sin(4*np.pi*p)
    if dirty: x=np.tanh(2.2*x+ .8*f(700,'low',2*((p*1.004)%1)-1))*.85
    return x*np.minimum(t/.006,1)*np.minimum(np.maximum(d+.05-t,0)/.05,1)*np.exp(-t*.9)*.42
def brass(ms,d):
    t=tt(d+.15);x=sum((2*((hz(m)*(1+k)*t)%1)-1) for m in ms for k in(-.004,.004));x=f(1900,'low',x)
    return x*np.minimum(t/.015,1)*np.exp(-t*5)*.05
def whoosh(d=.6,lo=300,hi=5000):
    n=int(d*SR);t=np.linspace(0,1,n);x=nz(d)[:n];a=f([lo,lo*4],'band',x);b=f([hi/2.5,hi],'band',x);return(a*(1-t)+b*t)*np.sin(np.pi*t**1.6)**2*.6
def boom(): t=tt(1.5);return np.tanh(1.5*np.sin(2*np.pi*(36*t+9*(1-np.exp(-t*9))))*np.exp(-t*3.2))+.25*f(2500,'low',nz(1.5))*np.exp(-t*9)
def crash(): t=tt(2);return f(4500,'high',nz(2))*np.exp(-t*2.6)*.35
def riser(d): t=tt(d);k=t/d;x=f([700,9000],'band',nz(d))*k**2.5*.45;return x+.10*np.sin(2*np.pi*(200*t+500*t*t/d/2))*k**2
def rattle(d=.7,n=36):
    x=np.zeros(int((d+.1)*SR))
    for _ in range(n):
        i=int(rg.beta(1.3,2.5)*d*SR);t=tt(.03);fr=rg.uniform(1300,4200);x[i:i+len(t)]+=np.sin(2*np.pi*fr*t)*np.exp(-t*260)*rg.uniform(.2,.8)
    return x*.35
def pour(d):
    x=f([350,2600],'band',nz(d))*.13;t=tt(d);x*=1+.35*f(9,'low',nz(d))*8
    for _ in range(int(d*42)):
        i=int(rg.uniform(0,d-.1)*SR);q=tt(.07);fr=rg.uniform(420,900)+330*i/SR/d;x[i:i+len(q)]+=np.sin(2*np.pi*(fr*q+fr*2.2*q*q))*np.exp(-q*55)*rg.uniform(.04,.16)
    return x*np.minimum(t/.05,1)*np.minimum((d-t)/.25,1)
def ding(fr,d=.9): t=tt(d);return sum(np.sin(2*np.pi*fr*r*t)*np.exp(-t*q)*a for r,q,a in((1,5,.5),(2.76,9,.3),(5.4,15,.2)))*.3
def tear(d=.32): t=tt(d);x=f([1800,10000],'band',nz(d));return x*(.35+.65*(rg.random(len(t)//160+1).repeat(160)[:len(t)]))*np.sin(np.pi*(t/d)**.6)*.75
def sip(): t=tt(.42);return f([1500,5200],'band',nz(.42))*(1+.6*np.sin(2*np.pi*38*t))*np.sin(np.pi*(t/.42)**1.3)*.4
# --- harmony
W=[[53,57,60,64,67],[52,55,59,62,66],[50,53,57,60,64],[55,59,62,65,69]];Wr=[41,40,38,43]          # warm
K=[[57,60,64,67],[53,57,60,64],[50,53,57,60],[52,56,59,62]];Kr=[33,29,38,28]                       # dark
def comp(t,ch,pat,v=1):
    for o,d in pat:
        for m in ch: put('mu',ep(m,d*B,v*rg.uniform(.85,1)),t+o*B+rg.uniform(0,.008),.8)
def drums(t,style):
    ks,sn={'warm':((0,1.5,2.5),(1,3)),'hard':((0,.75,2,2.75),(1,3)),'full':((0,1.5,2,3.5),(1,3))}[style]
    for k in ks: put('dr',kick(1.3 if style=='hard' else 1),t+k*B,.85)
    for s in sn: put('dr',snare(),t+s*B,.55); put('dr',clap(),t+s*B,.55)
    for i in range(16 if style!='warm' else 8):
        st=.25 if style!='warm' else .5; sw=.028 if (i%2 and st==.25) else 0; put('dr',hat(),t+i*st*B+sw,.5*(1 if i%2==0 else .55),.25)
    if style=='hard':
        for i in range(5): put('dr',hat(),t+(3.5+i/8)*B,.25+.06*i,-.2)
    for i in range(16): put('dr',shk(),t+i*.25*B+(.02 if i%2 else 0),.5 if i%4==2 else .25,-.35)
    put('dr',hat(1),t+3.5*B,.4,.3)
# 0-5 hook
for b in range(2):
    comp(b*2.5,K[b],[(0,3.4)],.8); put('ba',bass(Kr[b]+12,2.3),b*2.5,.6)
put('fx',boom(),0,.8);put('fx',pour(4.75),0,1.0);
for i in range(8): put('dr',clap() if i%2 else kick(),i*B,.32 if i%2 else .5)
for i in range(16): put('dr',shk(),i*.5*B,.4,.3)
put('fx',whoosh(.3,800,7000),1.45,.7);put('fx',boom(),2.5,.7);put('fx',riser(2.2),2.8,.9)
# bars
for b in range(2,16):
    t=b*2.5;i=b%4;warm=4<=b<8;hard=8<=b<12
    if b in(12,13): continue
    if warm:
        comp(t,W[i],[(0,1.2),(1.5,.4),(2.5,1.2)]);drums(t,'warm')
        for o,m,d in((0,0,1.3),(1.5,0,.4),(2.5,7,.7),(3.5,12,.4)): put('ba',bass(Wr[i]+m,d*B),t+o*B,.95)
        for o,k in((0,4),(.75,2),(1.5,3),(2.25,4),(3,1),(3.5,2)): put('mu',pluck(W[i][k]+12),t+o*B,.55,.35 if k%2 else -.35)
    elif hard:
        drums(t,'hard')
        for o,m,d in((0,0,.7),(.75,0,.6),(1.75,12,.2),(2,0,.7),(2.75,3 if i!=3 else 4,.5),(3.5,-2 if i==0 else 0,.4)): put('ba',bass(Kr[i]+12*(Kr[i]<30)+m,d*B,1),t+o*B,.8)
        comp(t,K[i],[(0,.3),(.75,.3),(2.75,.5)],.8)
        put('mu',brass([m for m in K[i]],.35),t,.9);put('mu',brass([m+12 for m in K[i][:3]],.2),t+1.5*B,.7)
        for o,k in((2,3),(2.5,2),(3,1),(3.25,2)): put('mu',pluck(K[i][k]+12,.35),t+o*B,.45,.4)
    else:
        drums(t,'full');ch=W[i];comp(t,ch,[(0,.8),(1.5,.5),(2.5,.9)])
        for o,m,d in((0,0,.7),(1.5,0,.4),(2,7,.4),(2.5,12,.4),(3.5,7,.4)): put('ba',bass(Wr[i]+m,d*B),t+o*B,1)
        put('mu',brass([m+12 for m in ch[1:4]],.3),t,1);put('mu',brass([m+12 for m in ch[1:4]],.3),t+1.5*B,.8)
        for o,k in((0,4),(.5,3),(1,4),(1.75,2),(2.5,3),(3,4),(3.5,2)): put('mu',pluck(ch[k]+12),t+o*B,.6,.3 if k%2 else -.3)
# 30-35 prep: stops on each word
for k,t in enumerate((30,31.25,32.5,33.75)):
    put('dr',kick(1.3),t,.95);put('dr',clap(),t,.6);comp(t,W[k],[(0,.7)],1);put('ba',bass(Wr[k],.6),t,1);put('mu',brass([m+12 for m in W[k][1:4]],.25),t,.9)
    for i in range(1,5): put('dr',shk(),t+i*.25,.5,.3)
    put('dr',snare(),t+B,.4)
put('fx',tear(),30.42,.9);put('fx',rattle(.4,16),30.6,.6)
for i in range(6): put('fx',ding(2300+rg.uniform(-250,250),.35),31.35+i*.2,.45,.4*(-1)**i)
put('fx',pour(1.1),31.3,.7);put('fx',sip(),32.72,.9);put('fx',ding(1500),33.25,.4)
for i in range(8): put('dr',snare(),34.375+i*.078,.2+.05*i)
put('fx',riser(1.2),33.78,.8)
# transitions
for t in(5,10,20,35): put('fx',boom(),t,.75);put('fx',crash(),t,.55);
for t in(5,5.625,10,20,30,35): put('fx',rattle(),t-.05,.9)
for t in(5,10,13.75,17.5,20,23.75,27.5,30,35): put('fx',whoosh(),t-.42,.7)
for t in(15,16.25,25,26.25): put('fx',whoosh(.4,500,7000),t-.2,.5)
for t in(7.5,8.75,13.8,15.05,16.3,23.8,25.05,26.3): put('fx',pluck(84,.4),t,.4);
for t in(10.45,18.75,20.45,28.75,36.25,36.875): put('fx',ding(1900,.5),t,.35)
put('fx',ding(1568,1.3),37.5,.6);put('fx',ding(2349,1.3),37.58,.45)
# mix: sidechain, reverb
sc=np.ones(N+SR*3);
kt=[]
for b in range(2,16):
    if b in(12,13): kt+=[b*2.5,b*2.5+1.25];continue
    kt+=[b*2.5+k*B for k in((0,1.5,2.5) if 4<=b<8 else(0,.75,2,2.75) if 8<=b<12 else(0,1.5,2,3.5))]
for k in kt:
    i=int(k*SR);e=1-.5*np.exp(-tt(.3)*13);sc[i:i+len(e)]=np.minimum(sc[i:i+len(e)],e)
ir=rg.standard_normal((int(1.4*SR),2))*np.exp(-tt(1.4)*4.6)[:,None];ir=f([300,7000],'band',ir.T).T;ir/=np.sqrt((ir**2).sum(0))
wet=lambda x,g:np.stack([fftconvolve(x[:,k],ir[:,k])[:len(x)] for k in(0,1)],1)*g
mu=f(120,'high',bus['mu'].T).T;h=int(5*SR);lp=f(1300,'low',mu[:h].T).T;mu[:h]=lp
dr=bus['dr'];dr=.5*dr+1.0*f(300,'high',dr.T).T
mu=mu*1.5+.9*f(1200,'high',mu.T).T
mix=dr*.95+(mu+wet(mu,.22))*sc[:,None]*1.15+f(45,'high',bus['ba'].T).T*sc[:,None]*.5+f(50,'high',bus['fx'].T).T*.75+wet(bus['fx'],.12)+wet(bus['dr'],.035)
mix=mix[:N];mix=np.tanh(mix/np.percentile(abs(mix),99.7)*.85)
fo=int(.7*SR);mix[-fo:]*=np.linspace(1,0,fo)[:,None]**1.3
wavfile.write(sys.argv[1],SR,(mix/abs(mix).max()*.9*32767).astype('int16'))
