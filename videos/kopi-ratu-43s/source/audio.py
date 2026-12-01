import numpy as np, wave
from scipy.signal import lfilter, butter
SR = 44100; DUR = 43.0; N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(3)
def add(sig, t, pan=0.0, g=1.0):
    i = int(t * SR); n = min(len(sig), N - i)
    if n <= 0 or i < 0: return
    L[i:i+n] += sig[:n] * g * (1 - max(0, pan)); R[i:i+n] += sig[:n] * g * (1 + min(0, pan))
def env(n, a, d):
    e = np.ones(n); ai = int(a * SR)
    if ai > 0: e[:ai] = np.linspace(0, 1, ai)
    return e * np.exp(-np.arange(n) / SR / d)
def lp(x, fc, o=2): b, a = butter(o, fc / (SR / 2)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
noise = lambda n: rng.standard_normal(n)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
BEAT = 0.6; OFF = 0.1; BAR = 4 * BEAT
grid = lambda k: OFF + k * BEAT
prog = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]]
roots = [36, 33, 41, 43]

def ep(f, n):  # electric-piano-ish tone
    t = np.arange(n) / SR
    s = np.sin(2*np.pi*f*t + 0.8*np.sin(2*np.pi*f*t) * np.exp(-t*6)) + 0.25*np.sin(2*np.pi*2*f*t)*np.exp(-t*3)
    return s * env(n, 0.004, 1.1)
def kick():
    n = int(0.4*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*np.cumsum(48 + 110*np.exp(-t*30))/SR) * np.exp(-t*8)
def snare():
    n = int(0.25*SR); t = np.arange(n)/SR
    return bp(noise(n), 1200, 7000)*np.exp(-t*16)*0.9 + np.sin(2*np.pi*190*t)*np.exp(-t*25)*0.5
def hat(d=0.05):
    n = int(d*SR); return hp(noise(n), 7000)*env(n, 0.001, d/3)
def shaker():
    n = int(0.09*SR); t = np.arange(n)/SR; return hp(noise(n), 5000)*np.sin(np.pi*t/0.09)**2
K, S_, Hh, Sh = kick(), snare(), hat(), shaker()

def section(t):
    if t < 5.15: return 'hook'
    if t < 10.3: return 'pour'
    if t < 42.0: return 'full'
    return 'end'

# ----- harmony -----
for b in range(-1, 18):
    t0 = OFF + b * BAR
    if t0 < -0.01 or t0 > 41.0: continue
    ch = prog[b % 4]; sec = section(t0 + 0.01)
    n = int(BAR * SR) + int(0.8*SR)
    if sec == 'hook':  # low dark pad
        t = np.arange(n)/SR
        pad = sum(np.sin(2*np.pi*mtof(m-12)*t) + 0.3*np.sin(2*np.pi*mtof(m)*t*1.003) for m in ch[:3])
        add(pad*np.minimum(1, t/0.4)*np.exp(-t*0.4), t0, 0, 0.03)
        continue
    # EP comping
    hits = [0, 1.5, 2.5] if sec == 'full' else [0, 2]
    for h in hits:
        for j, m in enumerate(ch):
            add(ep(mtof(m), int(1.6*SR)), t0 + h*BEAT + j*0.008, (-0.3 + 0.2*j), 0.05 if sec == 'full' else 0.06)
    if sec == 'full':
        for k in range(8):  # bass, syncopated
            if k in (1, 5): continue
            tt = t0 + k*BEAT/2
            if tt > 41.4: continue
            m = roots[b % 4] + (12 if k == 6 else 0)
            nn = int(0.28*SR); t = np.arange(nn)/SR
            sig = np.tanh(1.6*(np.sin(2*np.pi*mtof(m)*t) + 0.4*np.sin(4*np.pi*mtof(m)*t))) * env(nn, 0.004, 0.2)
            add(sig, tt, 0, 0.22)
# ----- drums -----
for k in range(-1, 75):
    t0 = grid(k); sec = section(t0)
    if t0 < 0: continue
    if sec == 'hook':
        add(K, t0, 0, 0.35)
        add(hat(0.03), t0 + BEAT/2, 0.3, 0.05)
    elif sec == 'pour':
        add(Sh, t0, 0.3, 0.06); add(Sh, t0 + BEAT/2, -0.3, 0.09)
        if k % 4 == 0: add(K, t0, 0, 0.2)
    elif sec == 'full':
        if 35.0 <= t0 < 35.4: continue
        if k % 2 == 0 or k % 8 == 7: add(K, t0, 0, 0.6)
        if k % 2 == 1: add(S_, t0, 0, 0.32)
        add(Hh, t0, 0.35, 0.08); add(Hh, t0 + BEAT/2, -0.35, 0.12)
# ----- melody (pluck) during full section -----
mel = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 72, 71, 67, 69, 71]
for i in range(int((10.3 - OFF)/(BEAT/2)), int((41.0 - OFF)/(BEAT/2))):
    t0 = OFF + i*BEAT/2
    if 15.1 < t0 < 17.0 or 27.3 < t0 < 28.4 or 34.9 < t0 < 36.2: continue
    if i % 4 == 3: continue
    m = mel[(i//2) % 16]; nn = int(0.3*SR); t = np.arange(nn)/SR
    sig = (np.sin(2*np.pi*mtof(m)*t) + 0.25*np.sin(2*np.pi*3*mtof(m)*t)) * env(nn, 0.002, 0.09)
    add(sig, t0, 0.35 if i % 2 else -0.35, 0.05)

# ----- SFX -----
def whoosh(d=0.6, g=1.0):
    n = int(d*SR); x = noise(n); t = np.arange(n)/SR
    y = np.concatenate([bp(x[b:b+2048], 300 + 3500*(b/n), 600 + 6000*(b/n)) for b in range(0, n, 2048)])
    return y * np.sin(np.pi*t/d)**2 * g
def stamp():
    n = int(0.45*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*(60 + 90*np.exp(-t*25))*t)*np.exp(-t*9) + lp(noise(n), 1500)*np.exp(-t*30)*0.6
def clink(f=2600):
    n = int(0.7*SR); t = np.arange(n)/SR
    return sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*(8+4*j)) for j, r in enumerate([1, 2.32, 3.1, 4.6]))*0.35
def pop(f=600):
    n = int(0.16*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*np.cumsum(f*(1 + 1.5*np.exp(-t*40)))/SR)*np.exp(-t*25)
def ping(f=1760):
    n = int(0.6*SR); t = np.arange(n)/SR
    return (np.sin(2*np.pi*f*t) + 0.3*np.sin(2*np.pi*2*f*t))*np.exp(-t*7)
def impact():
    n = int(1.2*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*(42 + 70*np.exp(-t*9))*t)*np.exp(-t*3.5) + lp(noise(n), 900)*np.exp(-t*8)*0.5
def pour(d):
    n = int(d*SR); t = np.arange(n)/SR
    x = bp(noise(n), 400, 2500) * (0.6 + 0.4*np.abs(np.sin(2*np.pi*7*t + 3*np.sin(2*np.pi*1.3*t))))
    bub = np.zeros(n)
    for _ in range(int(d*14)):
        i = rng.integers(0, n - 4000); f = rng.uniform(500, 1400); tt = np.arange(3000)/SR
        bub[i:i+3000] += np.sin(2*np.pi*f*(1 + 3*tt)*tt)*np.exp(-tt*60)
    e = np.minimum(1, t/0.15)*np.minimum(1, (d - t)/0.3)
    return (x*0.7 + bub*0.4)*e
def zap():
    n = int(0.7*SR); t = np.arange(n)/SR
    buzz = np.sign(np.sin(2*np.pi*(110 + 900*np.exp(-t*6))*t))*0.5 + bp(noise(n), 2000, 8000)*0.8
    return buzz*np.exp(-t*5)
def hum(d):
    n = int(d*SR); t = np.arange(n)/SR
    return (np.sin(2*np.pi*100*t) + 0.5*np.sin(2*np.pi*200*t) + 0.2*np.sin(2*np.pi*300*t)) * (0.6 + 0.4*np.sin(2*np.pi*7*t)) * np.minimum(1, t/0.3) * np.minimum(1, (d - t)/0.6)
def riser(d):
    n = int(d*SR); t = np.arange(n)/SR
    return whoosh(d)*np.linspace(0.2, 1, n) + np.sin(2*np.pi*np.cumsum(200 + 900*(t/d)**2)/SR)*(t/d)**2*0.3
def sparkle(d=0.8):
    out = np.zeros(int(d*SR))
    for k in range(7):
        s = ping(2200 + 300*k)*0.5; i = int(k*d/8*SR); m = min(len(s), len(out) - i); out[i:i+m] += s[:m]
    return out

# hook
for i in range(5): add(stamp(), 0.25 + i*0.55 + 0.22, 0, 0.55)
for t0, f in ((0.45, 2600), (1.6, 3000), (2.65, 2400)): add(clink(f), t0, 0.4, 0.13)
add(whoosh(0.6), 4.55, 0, 0.35); add(whoosh(0.5), 4.85, 0, 0.3)
# pour
add(whoosh(0.6), 5.25, -0.3, 0.2)
add(pour(3.3), 6.2, 0.2, 0.22)
for i in range(4): add(pop(900 + i*80), 5.65 + i*0.12, -0.3, 0.08)
for i in range(7): add(pop(700 + i*50), 6.35 + i*0.13, 0.1, 0.06)
add(riser(0.65), 9.7, 0, 0.35)
# drop + pouch
add(impact(), 10.3, 0, 0.55); add(impact(), 11.0, 0, 0.3)
for i in range(6): add(pop(500 + 120*i), 11.05 + i*0.03, (i % 3 - 1)*0.5, 0.12)
add(sparkle(), 11.6, 0.2, 0.18)
add(pop(700), 12.35, 0, 0.25); add(pop(820), 13.15, 0.3, 0.25); add(ping(1568), 13.15, 0.3, 0.07)
add(whoosh(0.5), 14.95, 0, 0.35); add(whoosh(0.5), 15.4, 0, 0.3)
# brain
add(pop(400), 15.9, 0, 0.2)
add(clink(1900), 16.85, -0.2, 0.15); add(zap(), 16.9, 0, 0.22); add(hum(4.5), 16.9, 0, 0.04)
for i in range(3): add(stamp(), 17.25 + i*0.22, 0.2, 0.3)
for i in range(3): add(pop(650 + 90*i), 18.15 + i*0.75, -0.3, 0.22); add(ping(1318 + 200*i), 18.2 + i*0.75, -0.3, 0.05)
for i in range(3): add(pop(1000 + 100*i), 19.85 + i*0.25, -0.4, 0.12)
add(whoosh(0.5), 21.6, 0, 0.35)
# herbs
add(whoosh(1.1), 21.95, 0.3, 0.3)
for i in range(5): add(pop(600 + 100*i), 22.65 + i*0.4, (-0.4 if i % 2 == 0 else 0.4), 0.22)
add(sparkle(), 23.1, 0, 0.12)
add(riser(0.9), 27.35, 0, 0.3)
# ages
for i in range(5):
    t0 = 28.45 + i*1.15
    add(pop(520 + 70*i), t0 + 0.15, (-0.4 if i % 2 == 0 else 0.4), 0.22)
    add(ping([1046, 1175, 1318, 1568, 1760][i]), t0 + 0.35, (0.4 if i % 2 == 0 else -0.4), 0.06)
add(whoosh(0.5), 34.95, 0, 0.35)
# CTA
for i in range(5): add(stamp(), 35.55 + i*0.12, 0, 0.25)
for t0, f in ((35.75, 2600), (35.95, 3000), (36.15, 2400)): add(clink(f), t0, 0.4, 0.1)
add(whoosh(0.5), 35.9, 0, 0.25); add(impact(), 36.35, 0, 0.5)
add(pop(700), 37.4, 0, 0.3); add(sparkle(), 37.6, 0, 0.15)
# end chord
n = int(2.2*SR); t = np.arange(n)/SR
endc = sum(ep(mtof(m), n) for m in (48, 55, 60, 64, 67, 71, 76))
add(endc, OFF + 17*BAR, 0, 0.06)
add(impact(), OFF + 17*BAR, 0, 0.3)

mix = np.stack([L, R], 1)
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.4) / np.tanh(1.4)
fade = np.ones(N); fn = int(0.8*SR); fade[-fn:] = np.linspace(1, 0, fn); mix *= fade[:, None]
mix /= np.max(np.abs(mix)) * 1.05
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok', OFF + 17*BAR)
