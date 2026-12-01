# Cuts the Mushtanir bottle out of the pack shot by mirroring its left silhouette (the bottle is symmetric),
# and writes: bottle.png (bottle only), pack.png (bottle + box, trimmed), logo.png (round Arabic badge from the box).
import sys, numpy as np
from PIL import Image, ImageFilter
CX = float(sys.argv[1]) if len(sys.argv) > 1 else 461.0
im = Image.open('assets/mushtanir_pack.webp').convert('RGBA'); a = np.array(im)
al = a[:, :, 3] > 128
H, W = al.shape
mask = np.zeros((H, W), np.uint8)
for y in range(85, H):
    xs = np.where(al[y, :int(CX)])[0]
    if len(xs) == 0: continue
    xl = xs.min(); xr = int(round(2 * CX - xl))
    if xl >= CX - 2: continue
    mask[y, xl:xr + 1] = 255
m = Image.fromarray(mask).filter(ImageFilter.GaussianBlur(1.2))
m = np.minimum(np.array(m), a[:, :, 3])
b = a.copy(); b[:, :, 3] = m
bb = Image.fromarray(b); bb = bb.crop(bb.getbbox()); bb.save('assets/bottle.png'); print('bottle', bb.size)
pk = im.crop(im.getbbox()); pk.save('assets/pack.png'); print('pack', pk.size)
# round logo badge on the box face (circle centre / radius in source px)
cx, cy, r = 809, 627, 134
yy, xx = np.mgrid[0:H, 0:W]; circ = ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r).astype(np.uint8) * 255
c = a.copy(); c[:, :, 3] = np.array(Image.fromarray(circ).filter(ImageFilter.GaussianBlur(1)))
Image.fromarray(c).crop((cx - r - 2, cy - r - 2, cx + r + 3, cy + r + 3)).save('assets/logo.png')
