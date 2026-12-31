"""Cut the real sachets out of the user's photos -> assets/sachet_ratu.png, sachet_demarco.png"""
import cv2,numpy as np,os
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../../../references/products/';A=H+'/../assets/'
def tone(im,sat,lo,hi,gam=1):
    x=np.clip((im.astype('f')/255-lo)/(hi-lo),0,1)**gam;g=x.mean(2,keepdims=True);return (np.clip(g+(x-g)*sat,0,1)*255).astype('u1')
def poly(sh,P):m=np.zeros(sh[:2],'u1');cv2.fillPoly(m,[np.int32(P)],255,cv2.LINE_AA);return m
# ---- Kopi Ratu
im=cv2.imread(R+'kopi-ratu-sachet-photo.jpg');k=im.shape[1]/2000
L=[(163,85),(165,180),(152,270),(100,400),(96,520),(122,720),(150,860),(158,1000),(152,1100),(178,1190),(147,1215),(135,1330),(110,1480),(75,1600),(55,1700),(47,1800),(60,1850)]
L=[(600+x*.75,20+y*.75) for x,y in L]
Rr=[(1400+(x-400)*.75,20+y*.75) for x,y in[(733,60),(731,250),(704,560),(664,900),(607,1165),(624,1330),(637,1600),(656,1770),(647,1950)]]
bot=[(900,1412),(1100,1432),(1240,1442),(1440,1478)];top=[(1500,62),(1200,70),(900,78),(735,82)]
P=np.array(L+bot+Rr[::-1]+top)*k
m=poly(im.shape,P);e=np.ones((3,3),'u1')
gc=np.full(m.shape,cv2.GC_PR_FGD,'u1');gc[m<128]=cv2.GC_PR_BGD;gc[cv2.erode(m,e,iterations=9)>200]=cv2.GC_FGD;gc[cv2.dilate(m,e,iterations=9)<50]=cv2.GC_BGD
cv2.grabCut(im,gc,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
g=np.where((gc==1)|(gc==3),255,0).astype('u1');g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((5,5),'u1'));n,l,st,_=cv2.connectedComponentsWithStats(g);g=np.where(l==1+st[1:,4].argmax(),255,0).astype('u1')
# trust colour segmentation only on the zig-zag ends, hand outline on the sides
yy=np.arange(m.shape[0])[:,None]/k;ends=(yy<110)|(yy>1385);m=np.where(ends,g,m)
sm=np.zeros_like(m);cv2.ellipse(sm,(int(1517*k),int(484*k)),(int(30*k),int(30*k)),0,0,360,255,-1);im=cv2.inpaint(im,sm,7,cv2.INPAINT_TELEA)
W,Hh=900,1420;q=np.float32([(722,75),(1650,65),(1586,1482),(636,1408)])*k
M=cv2.getPerspectiveTransform(q,np.float32([(40,30),(W-40,30),(W-40,Hh-30),(40,Hh-30)]))
rgb=cv2.warpPerspective(im,M,(W,Hh),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);a=cv2.warpPerspective(m,M,(W,Hh))
# straighten the finger-pinched sides row by row
ys=np.arange(Hh);lo=np.full(Hh,np.nan);hi=lo.copy()
for y in range(70,Hh-70):
    x=np.where(a[y]>128)[0]
    if len(x):lo[y],hi[y]=x[0],x[-1]
f=lambda v:cv2.GaussianBlur(np.interp(ys,ys[~np.isnan(v)],v[~np.isnan(v)]).astype('f')[:,None],(1,31),0)[:,0]
lo,hi=f(lo),f(hi);X=np.arange(W,dtype='f')[None];mx=lo[:,None]+(X-40)/(W-80)*(hi-lo-20)[:,None]+9;my=np.repeat(ys[:,None],W,1).astype('f')
rgb=cv2.remap(rgb,mx.astype('f'),my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);a=cv2.remap(a,mx.astype('f'),my,cv2.INTER_LINEAR)
a=cv2.GaussianBlur(cv2.erode(a,e,iterations=2),(0,0),1);rgb=tone(rgb,1.45,.10,.93,1.15)
cv2.imwrite(A+'sachet_ratu.png',np.dstack([rgb,a]))
# ---- De'Marco (stick)
im=cv2.imread(R+'demarco-sachet-photo.jpg');s=2;im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_LANCZOS4);k=im.shape[1]/1800
P=np.array([(78,778),(150,735),(400,632),(530,577),(760,487),(870,435),(1035,374),(1130,337),(1335,274),(1440,178),(1510,105),(1553,64),(1600,170),(1650,300),(1718,455),(1625,455),(1425,538),(1300,597),(1165,655),(1000,742),(860,800),(700,862),(600,908),(470,972),(400,1010),(345,1052),(312,1090),(252,1122),(215,1050),(185,985),(140,915),(100,840)])*k
m=poly(im.shape,P);W,Hh=900,2400;c=np.array([895,600])*k;M=cv2.getRotationMatrix2D(tuple(c),-114.7,1.0);M[:,2]+=np.array([W/2,Hh/2])-c
rgb=cv2.warpAffine(im,M,(W,Hh),flags=cv2.INTER_CUBIC);a=cv2.warpAffine(m,M,(W,Hh));a=cv2.GaussianBlur(cv2.erode(a,e,iterations=2),(0,0),1.2)
rgb=tone(rgb,1.15,.03,.86,.95);y,x=np.where(a>20);print(x.min(),x.max(),y.min(),y.max())
cv2.imwrite(A+'sachet_demarco.png',np.dstack([rgb,a])[y.min()-5:y.max()+5,x.min()-5:x.max()+5])
