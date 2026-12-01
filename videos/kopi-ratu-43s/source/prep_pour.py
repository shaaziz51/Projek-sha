# Builds the scene-2 plates from the original pour picture (references/inspo/coffee-lovers-pour.jpg):
#   pour_after.png   : picture with the painted milk stream and "COFFEE LOVERS" text removed (1080x1920)
#   pour_before.png  : same, but the glass holds only dark coffee (milk not poured yet)
#   pour_arrival.png : grey map, when the milk reaches each pixel of the glass (0 = first)
#   pour_flow.png    : R/G = smooth flow field used to swirl the milk while it spreads
import sys, numpy as np, cv2
src = sys.argv[1] if len(sys.argv) > 1 else '../../../references/inspo/coffee-lovers-pour.jpg'
im = cv2.imread(src)                       # BGR 675x1200
h, w = im.shape[:2]
f = im.astype(np.float32)
lum = (0.299 * f[..., 2] + 0.587 * f[..., 1] + 0.114 * f[..., 0])
sat = f.max(2) - f.min(2)
Y, X = np.mgrid[0:h, 0:w]

# ---- inpaint mask: text + painted stream ----
mask = np.zeros((h, w), np.uint8)
textzone = ((X >= 88) & (X <= 412) & (Y >= 512) & (Y <= 594)) | ((X >= 138) & (X <= 215) & (Y >= 436) & (Y <= 912))
mask[textzone & (sat < 28) & (lum < 192)] = 255
streamzone = (X >= 424) & (X <= 468) & (Y >= 340) & (Y <= 636)
mask[streamzone & (lum > 205)] = 255
mask[(X >= 431) & (X <= 457) & (Y >= 352) & (Y <= 440)] = 255     # orange drop inside the stream
mask[(X >= 436) & (X <= 460) & (Y >= 440) & (Y <= 628)] = 255
mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
clean = cv2.inpaint(im, mask, 6, cv2.INPAINT_TELEA)
# put paper grain back on the filled area
rng = np.random.default_rng(1)
grain = cv2.GaussianBlur(rng.normal(0, 4.0, (h, w)).astype(np.float32), (0, 0), 0.6)
cf = clean.astype(np.float32); m = (mask > 0)
cf[m] += grain[m][:, None]
clean = np.clip(cf, 0, 255).astype(np.uint8)

# ---- before plate: glass holds dark coffee only ----
liq = np.zeros((h, w), np.float32)
liq[626:1132, 316:587] = 1
liq = cv2.GaussianBlur(liq, (0, 0), 3)
cl = clean.astype(np.float32); L = (0.299 * cl[..., 2] + 0.587 * cl[..., 1] + 0.114 * cl[..., 0]) / 255
dark = np.stack([7 + 30 * L ** 1.6, 14 + 62 * L ** 1.7, 28 + 118 * L ** 1.8], 2)   # BGR coffee tones
before = cl * (1 - liq[..., None]) + dark * liq[..., None]

# ---- arrival + flow maps ----
def fbm(seed, oct=5, base=4):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(oct):
        n = base * 2 ** o
        g = r.random((n * 2, n)).astype(np.float32)
        out += cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC) * amp; tot += amp; amp *= 0.5
    return out / tot
ex, ey = 447, 630
dy = np.clip((Y - ey) / (1130 - ey), 0, 1)
dx = np.abs(X - ex) / 170
arr = 0.6 * dy ** 0.9 + 0.32 * dx + 0.45 * (fbm(7) - 0.5) + 0.12 * np.sqrt(((X - ex) / 60.0) ** 2 + ((Y - ey) / 60.0) ** 2) * 0.1
inside = liq > 0.02
a0, a1 = np.percentile(arr[inside], 0.5), np.percentile(arr[inside], 99.5)
arr = np.clip((arr - a0) / (a1 - a0), 0, 1)
arr[~inside] = 0
fx, fy = fbm(11, 4, 3), fbm(12, 4, 3)
fx = (fx - fx.mean()) / (np.abs(fx - fx.mean()).max() + 1e-6); fy = (fy - fy.mean()) / (np.abs(fy - fy.mean()).max() + 1e-6)

# ---- upscale to 1080x1920 and save ----
S = (1080, 1920)
up = lambda a: cv2.resize(a, S, interpolation=cv2.INTER_LANCZOS4)
cv2.imwrite('assets/pour_after.png', np.clip(up(clean.astype(np.float32)), 0, 255).astype(np.uint8))
cv2.imwrite('assets/pour_before.png', np.clip(up(before.astype(np.float32)), 0, 255).astype(np.uint8))
cv2.imwrite('assets/pour_arrival.png', np.clip(cv2.resize(arr, S, interpolation=cv2.INTER_LINEAR) * 255, 0, 255).astype(np.uint8))
flow = np.zeros((h, w, 3), np.float32); flow[..., 2] = fx * 127 + 128; flow[..., 1] = fy * 127 + 128
cv2.imwrite('assets/pour_flow.png', np.clip(cv2.resize(flow, S, interpolation=cv2.INTER_LINEAR), 0, 255).astype(np.uint8))
print('ok', int(mask.sum() / 255), 'px inpainted')
