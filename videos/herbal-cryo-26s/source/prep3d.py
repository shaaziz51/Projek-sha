from PIL import Image, ImageFilter
import numpy as np
src='/tmp/claude-0/-home-user-Projek-sha/397a63d8-d007-534b-bd28-69e123448106/images/1.webp'
im=Image.open(src).convert('RGBA')
bg=Image.new('RGBA',im.size,(255,255,255,255)); bg.alpha_composite(im); rgb=bg.convert('RGB')
def coeffs(dst,src):
    # find coefficients mapping dst(output) -> src(input) for PIL perspective
    A=[];B=[]
    for (x,y),(X,Y) in zip(dst,src):
        A.append([x,y,1,0,0,0,-X*x,-X*y]); B.append(X)
        A.append([0,0,0,x,y,1,-Y*x,-Y*y]); B.append(Y)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
W,H=732,2188
rect=[(0,0),(W,0),(W,H),(0,H)]
front=[(323,84),(682,102),(682,1164),(323,1176)]
side=[(264,150),(321,85),(321,1176),(264,1090)]
f=rgb.transform((W,H),Image.PERSPECTIVE,coeffs(rect,front),Image.BICUBIC)
f.save('assets/box_front.png')
s=rgb.transform((W,H),Image.PERSPECTIVE,coeffs(rect,side),Image.BICUBIC)
s.save('assets/box_side.png')
# bottle label unwrap: body x 689..990, center 839.8, r=150.5; y 680..1125
a=np.array(im).astype(float)
cx,r=839.8,150.5; y0,y1=672,1128; A=np.deg2rad(62)
TW=1024; TH=int((y1-y0)*2)
us=np.linspace(-A,A,TW); xs=cx+r*np.sin(us)
ys=np.linspace(y0,y1,TH)
X,Y=np.meshgrid(xs,ys)
from scipy.ndimage import map_coordinates
logoB=Image.open('assets/logo_black.png'); logoW=Image.open('assets/logo_white.png')
def fit(lg,w=None,h=None):
    bb=lg.getbbox(); lg=lg.crop(bb)
    if w: h=int(lg.height*w/lg.width)
    else: w=int(lg.width*h/lg.height)
    return lg.resize((w,h),Image.LANCZOS)
# box front: cover old logo, paste new
fa=np.array(f).astype(float)
y0b,y1b,x0b,x1b=150,330,200,560
top=fa[y0b-8:y0b-2,x0b:x1b].mean(axis=0); bot=fa[y1b+2:y1b+8,x0b:x1b].mean(axis=0)
for i,y in enumerate(range(y0b,y1b)):
    k=i/(y1b-y0b); fa[y,x0b:x1b]=top*(1-k)+bot*k
f2=Image.fromarray(fa.clip(0,255).astype('uint8')).convert('RGBA')
lg=fit(logoB,w=300); f2.alpha_composite(lg,(366-lg.width//2,240-lg.height//2))
f2.convert('RGB').save('assets/box_front.png')
# bottle label unwrap
coords=np.array([Y.ravel(),X.ravel()])
lab=np.zeros((TH,TW,4))
for c in range(4): lab[:,:,c]=map_coordinates(a[:,:,c],coords,order=1).reshape(TH,TW)
B=lab[:,:,2]; alpha=np.clip((B-40)/140,0,1)
lab[:,:,3]=alpha*255
# clear old logo (photo y 682..740 -> tex rows), across +-25deg
r0=int((682-y0)/(y1-y0)*TH); r1=int((742-y0)/(y1-y0)*TH)
cmid=TW//2; half=int(25/124*TW)
lab[r0:r1,cmid-half:cmid+half,3]=0
L=Image.fromarray(lab.clip(0,255).astype('uint8'),'RGBA')
lg=fit(logoW,h=int((r1-r0)*0.92))
# cylinder unwrap stretches horizontally relative to photo: keep proportions in arc space
L.alpha_composite(lg,(cmid-lg.width//2,r0+(r1-r0-lg.height)//2))
L.save('assets/bottle_label.png')
print('label',TW,TH,'rows',r0,r1)
