from PIL import Image
import numpy as np, os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../references/products/')
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/')
for a,b in(('kopi-ratu-pouch','ratu'),('demarco-white-coffee-pouch','demarco')):
    i=Image.open(R+a+'.webp').convert('RGBA'); al=np.array(i)[...,3]>40
    ys=np.where(al.sum(1)>60)[0]; xs=np.where(al.sum(0)>60)[0]
    i=i.crop((xs[0],ys[0],xs[-1]+1,ys[-1]+1)); i.save(A+b+'.png'); print(b,i.size)
