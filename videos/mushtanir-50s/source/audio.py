import numpy as np, wave
from scipy.signal import lfilter, butter
from cues import Wt
SR = 44100; DUR = 48.5; N = int(SR * DUR)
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
BEAT = 0.6; OFF = 0.2; BAR = 4 * BEAT
grid = lambda k: OFF + k * BEAT
# D hijaz: D Eb F# G A Bb C
prog = [[62, 66, 69], [60, 63, 67], [62, 66, 69], [58, 62, 67]]
roots = [38, 36, 38, 43]
def oud(f, n, bright=1.0):  # plucked string: decaying harmonics + tiny pitch bend
    t = np.arange(n) / SR; out = np.zeros(n); bend = 1 + 0.012 * np.exp(-t * 40)
    for h in range(1, 9):
        out += np.sin(2 * np.pi * f * h * np.cumsum(bend) / SR) / h ** (1.3 / bright) * np.exp(-t * (3 + 2.2 * h))
    return out * np.minimum(1, t / 0.002)
def doum():
    n = int(0.45 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 25)) / SR) * np.exp(-t * 7) + lp(noise(n), 400) * np.exp(-t * 30) * 0.4
def tek(g=1.0):
    n = int(0.12 * SR); t = np.arange(n) / SR
    return (bp(noise(n), 2500, 9000) * np.exp(-t * 55) + np.sin(2 * np.pi * 620 * t) * np.exp(-t * 45) * 0.6) * g
def kick():
    n = int(0.4 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t * 30)) / SR) * np.exp(-t * 8)
def clap():
    n = int(0.25 * SR); t = np.arange(n) / SR; e = np.zeros(n)
    for d in (0, 0.011, 0.022): i = int(d * SR); e[i:] += np.exp(-(t[:n - i]) * 30)
    return bp(noise(n), 900, 5000) * e * 0.6
def hat(d=0.05):
    n = int(d * SR); return hp(noise(n), 7000) * env(n, 0.001, d / 3)
D_, T_, K, C, Hh = doum(), tek(), kick(), clap(), hat()

def section(t):
    if t < Wt(5.6): return 'hook'
    if t < Wt(38.6): return 'full'
    if t < Wt(44.0): return 'soft'
    return 'end'

# ----- pads + bass -----
for b in range(0, 21):
    t0 = OFF + b * BAR
    if t0 > Wt(48.6): break
    ch = prog[b % 4]; sec = section(t0 + 0.01); n = int(BAR * SR) + int(0.6 * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * mtof(m - 12) * t) + 0.35 * np.sin(2 * np.pi * mtof(m) * t * 1.004) + 0.2 * np.sin(2 * np.pi * mtof(m) * t * 0.996) for m in ch)
    pad *= np.minimum(1, t / 0.3) * np.minimum(1, (n / SR - t) / 0.5)
    add(pad, t0, 0, 0.022 if sec == 'hook' else 0.03)
    if sec in ('full', 'end'):
        for k in range(8):
            if k in (1, 4): continue
            tt = t0 + k * BEAT / 2
            if tt > Wt(48.6): continue
            m = roots[b % 4] + (12 if k == 6 else 0); nn = int(0.28 * SR); tb = np.arange(nn) / SR
            sig = np.tanh(1.6 * (np.sin(2 * np.pi * mtof(m) * tb) + 0.4 * np.sin(4 * np.pi * mtof(m) * tb))) * env(nn, 0.004, 0.2)
            add(sig, tt, 0, 0.2)
# ----- drums: maqsum-ish (D T . T D . T .) per bar in 8ths -----
pat = {0: 'D', 1: 'T', 3: 'T', 4: 'D', 6: 'T'}
for b in range(0, 21):
    for e8 in range(8):
        tt = OFF + b * BAR + e8 * BEAT / 2; sec = section(tt)
        if tt > Wt(48.7): continue
        if sec == 'hook':
            if tt < 0.15: continue
            if e8 in pat: add(D_ if pat[e8] == 'D' else T_, tt, 0.15 if pat[e8] == 'T' else 0, 0.45 if pat[e8] == 'D' else 0.22)
            continue
        if Wt(37.9) < tt < Wt(38.6) or Wt(43.4) < tt < Wt(44.0): continue
        if e8 in pat: add(D_ if pat[e8] == 'D' else T_, tt, 0.2 if pat[e8] == 'T' else 0, 0.4 if pat[e8] == 'D' else 0.25)
        else: add(tek(0.5), tt, -0.3, 0.12)
        if sec == 'soft': continue
        if e8 in (0, 3, 4): add(K, tt, 0, 0.55)
        if e8 in (2, 6): add(C, tt, 0, 0.3)
        add(Hh, tt + BEAT / 4, 0.35, 0.07)
# ----- oud melody -----
mel = [74, 72, 70, 69, 70, 69, 67, 66, 67, 66, 63, 62, 63, 66, 67, 69]
for i in range(int((Wt(5.6) - OFF) / (BEAT / 2)), int((Wt(48.0) - OFF) / (BEAT / 2))):
    t0 = OFF + i * BEAT / 2; sec = section(t0)
    if Wt(21.2) < t0 < Wt(21.8) or Wt(37.9) < t0 < Wt(38.6) or Wt(43.4) < t0 < Wt(44.0): continue
    if sec == 'soft' and i % 2: continue
    if i % 8 in (3, 7): continue
    m = mel[(i // 1) % 16] - (12 if sec == 'soft' else 0)
    add(oud(mtof(m), int(0.7 * SR)), t0, 0.3 if i % 2 else -0.3, 0.05)
# hook: slow oud phrases on the word flips
for t0, m in ((0.2, 62), (1.4, 63), (2.6, 66), (3.8, 67)):
    add(oud(mtof(m - 12), int(1.2 * SR), 0.8), Wt(t0), -0.2, 0.09); add(oud(mtof(m), int(1.0 * SR)), Wt(t0) + 0.3, 0.2, 0.05)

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


addw = lambda sig, t, pan=0.0, g=1.0: add(sig, Wt(t), pan, g)
# hook
for t0 in (0.2, 1.4, 2.6, 3.8):
    for r in range(8): addw(pop(380 + 40 * r), t0 + r * 0.035, (r % 2 - 0.5) * 0.6, 0.05)
    addw(stamp(), t0, 0, 0.35)
addw(pop(700), 0.55, -0.4, 0.2)
addw(riser(0.9), 4.2, 0, 0.35)
for r in range(8): addw(pop(600 + 50 * r), 5.0 + r * 0.035, 0, 0.06)
addw(whoosh(0.6), 5.0, 0, 0.35)
addw(impact(), 5.6, 0, 0.6); addw(sparkle(), 5.7, 0.2, 0.18)
addw(pop(800), 6.45, 0.4, 0.2); addw(pop(650), 7.25, 0.3, 0.25); addw(ping(1568), 7.3, 0.3, 0.06)
addw(sparkle(), 8.1, -0.2, 0.1)
addw(whoosh(0.6), 12.2, 0, 0.4)
# ingredients
addw(whoosh(1.0), 12.8, 0.3, 0.25)
for i, tt in enumerate((14.35, 15.15, 15.8, 16.4)):
    addw(pop(520 + 90 * i), tt, (-0.4 if i % 2 else 0.4), 0.28); addw(ping([1175, 1318, 1480, 1568][i]), tt + 0.25, 0, 0.06)
addw(pop(900), 17.35, 0, 0.25)
addw(whoosh(0.6), 21.25, 0, 0.4)
# benefits
for k in range(4):
    b0 = 21.8 + 4.2 * k
    if k: addw(whoosh(0.5), b0 - 0.05, 0, 0.3)
    for j in range(3): addw(stamp(), b0 + 0.15 + j * 0.06, 0, 0.18)
    addw(pop(700), b0 + 0.3, -0.4, 0.2)
    for tt in (b0 + 1.0, b0 + 1.8):
        addw(bp(noise(int(0.45 * SR)), 1500, 6000) * np.abs(np.sin(np.linspace(0, 18, int(0.45 * SR)))) * 0.5, tt, 0.2, 0.12)
        addw(ping(1318 if tt == b0 + 1.0 else 1568), tt + 0.4, 0, 0.05)
addw(whoosh(0.6), 38.1, 0, 0.4)
# suits
for i in range(6): addw(pop(900 + 60 * i), 38.9 + i * 0.03, 0, 0.05)
addw(pop(500), 39.3, 0, 0.25); addw(sparkle(), 39.7, 0, 0.1); addw(stamp(), 39.85, 0, 0.3)
for i, tt in enumerate((39.45, 40.2, 40.85)): addw(pop(600 + 120 * i), tt, 0.3, 0.22)
addw(pop(400), 42.8, 0, 0.25)
addw(whoosh(0.7), 43.4, 0, 0.35)
# CTA
addw(impact(), 44.15, 0, 0.55); addw(sparkle(), 44.5, 0, 0.15)
for i in range(4): addw(pop(600 + 100 * i), 45.2 + i * 0.12, (i - 1.5) * 0.3, 0.2)
addw(pop(900), 47.8, 0, 0.3); addw(sparkle(1.0), 48.3, 0, 0.12)
n = int(2.5 * SR)
endc = sum(oud(mtof(m), n, 0.8) for m in (50, 57, 62, 66, 69, 74))
addw(endc, OFF + 20 * BAR, 0, 0.08); addw(impact(), OFF + 20 * BAR, 0, 0.3)

mix = np.stack([L, R], 1)
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.4) / np.tanh(1.4)
fade = np.ones(N); fn = int(1.0 * SR); fade[-fn:] = np.linspace(1, 0, fn); mix *= fade[:, None]
mix /= np.max(np.abs(mix)) * 1.05
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok')
