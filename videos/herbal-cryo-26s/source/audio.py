import numpy as np, wave
SR=44100; DUR=26.0; N=int(SR*DUR)
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def add(sig,t,pan=0.0,g=1.0):
    i=int(t*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*g*(1-max(0,pan)); R[i:i+n]+=sig[:n]*g*(1+min(0,pan))
def env(n,a,d):
    e=np.ones(n); ai=int(a*SR); e[:ai]=np.linspace(0,1,ai) if ai>0 else 1
    e*=np.exp(-np.arange(n)/SR/d); return e
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); s=0.0
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return y
def lpfast(x,fc):  # vectorised-ish one-pole via scipy-free filter
    from numpy.lib.stride_tricks import sliding_window_view
    a=np.exp(-2*np.pi*fc/SR)
    # use IIR through cumulative trick in blocks
    y=np.empty_like(x); s=0.0
    blk=4096
    for b in range(0,len(x),blk):
        seg=x[b:b+blk]; k=np.arange(len(seg))
        pw=a**k
        conv=np.convolve(seg*(1-a), a**np.arange(len(seg)))[:len(seg)]
        y[b:b+blk]=conv+s*a**(k+1)
        s=y[b+len(seg)-1]
    return y
BPM=120; beat=60/BPM; bar=4*beat
mtof=lambda m:440*2**((m-69)/12)
# chords Am F C G (each bar 2s)
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
bassn=[45,41,36,43]
def saw(f,n,det=0):
    t=np.arange(n)/SR; return 2*((t*f*(1+det))%1)-1
# pads
for b in range(13):
    t0=b*bar; ch=prog[b%4]; n=int(bar*SR)+int(0.3*SR)
    sig=np.zeros(n)
    for m in ch:
        for det in (-0.004,0.004): sig+=saw(mtof(m),n,det)*0.5
    sig=lpfast(sig,1400 if 4.5<=t0<20 else 900)
    e=np.minimum(1,np.arange(n)/(0.25*SR))*np.minimum(1,(n-np.arange(n))/(0.3*SR))
    g=0.035
    if 9.0<=t0<=9.6: g=0.02
    add(sig*e,t0,0,g)
# bass
for b in range(13):
    for k in range(4):
        t0=b*bar+k*beat+beat*0.5
        if t0>=25.5: continue
        n=int(beat*0.45*SR); f=mtof(bassn[b%4])
        tt=np.arange(n)/SR; sig=np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt)
        add(sig*env(n,0.005,0.18),t0,0,0.22 if t0>=4.5 else 0.12)
# kick
def kick():
    n=int(0.35*SR); tt=np.arange(n)/SR
    f=50+120*np.exp(-tt*28); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-tt*9)
K=kick()
for i in range(52):
    t0=i*beat
    if 9.5<=t0<10.5 or t0>=25.5: continue
    if t0<4.5 and i%2: continue
    add(K,t0,0,0.55)
# hats / claps
def noise(n): return rng.standard_normal(n)
def hp(x): return x-lpfast(x,6000)
HAT=hp(noise(int(0.06*SR)))*env(int(0.06*SR),0.001,0.02)
for i in range(104):
    t0=i*beat/2+beat/2*0  # 8ths
    if t0<4.5 or 9.5<=t0<10.5 or t0>=25.4: continue
    add(HAT,t0,0.3 if i%2 else -0.3,0.10 if i%2 else 0.05)
CL=lpfast(noise(int(0.2*SR)),3500)*env(int(0.2*SR),0.002,0.06)
for i in range(52):
    if i%4 in (1,3):
        t0=i*beat
        if t0<4.5 or 9.5<=t0<10.5 or t0>=25.4: continue
        add(CL,t0,0,0.35)
# pluck arp (A minor pentatonic) from 4.5
arp=[69,72,76,79,76,72,74,76]
for i in range(int(4.5/(beat/2)),int(25.0/(beat/2))):
    t0=i*beat/2
    if 9.5<=t0<10.5: continue
    b=int(t0//bar)%4; m=arp[i%8]+(0 if b in (0,2) else -2 if b==1 else 2)
    n=int(0.35*SR); tt=np.arange(n)/SR
    sig=(np.sin(2*np.pi*mtof(m)*tt)+0.3*np.sin(2*np.pi*2*mtof(m)*tt))*env(n,0.002,0.12)
    add(sig,t0,0.4 if i%2 else -0.4,0.06)
# intro: bell motif 0-4.5
for i,(t0,m) in enumerate([(0.05,81),(0.55,84),(1.05,88),(1.55,86),(2.05,81),(3.05,79),(3.55,84)]):
    n=int(1.2*SR); tt=np.arange(n)/SR
    sig=(np.sin(2*np.pi*mtof(m)*tt)+0.4*np.sin(2*np.pi*mtof(m)*2.76*tt)*np.exp(-tt*6))*env(n,0.002,0.5)
    add(sig,t0,0.2*(-1)**i,0.09)
# SFX
def whoosh(d=0.6,up=True):
    n=int(d*SR); x=noise(n); tt=np.arange(n)/SR
    out=np.zeros(n); blk=1024
    for b in range(0,n,blk):
        fc=(400+4000*(b/n)) if up else (4400-4000*(b/n))
        out[b:b+blk]=lpfast(x[b:b+blk],fc)
    e=np.sin(np.pi*tt/d)**2
    return out*e
def spray(d=0.7):
    n=int(d*SR); x=hp(noise(n)); tt=np.arange(n)/SR
    e=np.minimum(1,tt/0.02)*np.exp(-np.maximum(0,tt-0.25)*8)
    return x*e
def clink(f=2400):
    n=int(0.6*SR); tt=np.arange(n)/SR
    return sum(np.sin(2*np.pi*f*r*tt)*np.exp(-tt*(9+3*j)) for j,r in enumerate([1,2.32,3.1,4.6]))*0.4
def impact():
    n=int(1.0*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*(45+60*np.exp(-tt*10))*tt)*np.exp(-tt*4)+lpfast(noise(n),800)*np.exp(-tt*10)*0.5
for t0 in (4.3,14.25,19.8,23.3): add(whoosh(0.55),t0,0,0.35)
add(spray(0.8),2.5,0.2,0.32); add(spray(1.0),9.95,0,0.42)
for k in range(5): add(spray(0.45),14.85+k*1.0,0.3,0.14)
for t0,f in ((0.5,2600),(1.0,3100),(5.2,2400),(10.6,2900),(23.8,2600),(24.1,3300)): add(clink(f),t0,0.3,0.12)
add(impact(),14.5,0,0.5); add(impact(),23.5,0,0.35)
# riser into 14.5
n=int(1.4*SR); add(whoosh(1.4)*np.linspace(0,1,n),13.1,0,0.25)
# final chord sustain + fade
n=int(1.6*SR); tt=np.arange(n)/SR
sig=sum(np.sin(2*np.pi*mtof(m)*tt) for m in (57,64,69,72,76))*env(n,0.01,1.2)
add(sig,24.4,0,0.05)
mix=np.stack([L,R],1)
fade=np.ones(N); fn=int(0.5*SR); fade[-fn:]=np.linspace(1,0,fn); mix*=fade[:,None]
mix/=np.max(np.abs(mix))*1.12
with wave.open('music.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix*32767).astype('<i2').tobytes())
print('ok')
