"""Place the user's VO, line by line, on the finished video (video untouched), duck the music.
usage: python mix_vo.py OUT.wav   (then mux with -c:v copy)"""
import numpy as np,subprocess,sys,os
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
from scipy.ndimage import minimum_filter1d,maximum_filter1d,gaussian_filter1d
A=os.path.dirname(os.path.abspath(__file__))+'/../assets/';SR=44100;N=SR*40
def rd(f,ch,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ar',str(SR),'-ac',str(ch),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').reshape(-1,ch).astype(float)
vo=rd(A+'vo_kak_sha_v1.mp3',1,'highpass=f=85,equalizer=f=280:t=q:w=1.1:g=-2,equalizer=f=3600:t=q:w=1:g=2.5,acompressor=threshold=-26dB:ratio=3:attack=6:release=120:makeup=2')[:,0]
mu=rd(A+'music_sfx.mp3',2)[:N];mu=np.pad(mu,((0,N-len(mu)),(0,0)))
# (from, to, at) seconds; a cut marked ~ snaps to the quietest point within 90 ms
L=[(.05,.95,.35,'kopi biasa'),(1.13,2.27,2.5,'dah biasa'),(2.30,'~3.47',5.05,'ini dua kopi'),('~3.47',4.50,6.25,'dua karakter'),
(4.71,6.07,7.31,'yang satu anggun'),(6.28,7.05,8.70,'yang satu lagi'),(7.19,7.90,9.50,'padu'),
(8.06,9.02,10.5,'kopi ratu'),(9.08,10.26,11.45,'lembut gayanya'),(10.34,11.45,12.6,'kuat semangatnya'),
(11.55,12.48,13.88,'dengan ginseng'),(12.50,13.16,15.1,'bacopa'),(13.15,14.28,16.25,'dan ginkgo biloba'),(14.44,16.2,17.7,'teman fokus'),
(16.48,17.70,20.32,'de marco white coffee'),(17.86,20.00,21.6,'pekat padu penuh gaya'),(20.10,20.97,23.85,'dengan maca'),(20.99,'~21.88',25.1,'ginseng goryeo'),('~21.88',22.72,26.32,'dan mengkudu'),(22.88,24.72,27.7,'teman tenaga'),
(24.88,25.50,30.12,'koyak'),(25.50,26.28,31.33,'bancuh'),(26.29,26.86,32.6,'hirup'),(26.94,28.72,34.02,'jadi anda team mana'),(28.88,30.72,36.1,'team ratu atau de marco'),(30.80,31.94,38.0,'dapatkan sekarang')]
env=np.sqrt(np.convolve(vo**2,np.ones(660)/660,'same'))
def cut(c):
    if not isinstance(c,str):return int(c*SR)
    i=int(float(c[1:])*SR);w=int(.09*SR);j=i-w+env[i-w:i+w].argmin();print('cut',c,'->',round(j/SR,3),'dip dB',round(20*np.log10(env[j]/env[i-3*w:i+3*w].max()),1));return j
v=np.zeros(N);end=0
for a,b,t,n in L:
    x=vo[cut(a):cut(b)].copy();k=int(.010*SR);x[:k]*=np.linspace(0,1,k);k=int(.025*SR);x[-k:]*=np.linspace(1,0,k)
    i=int(t*SR);print(f'{t:6.2f}-{t+len(x)/SR:6.2f} gap {t-end:5.2f} {n}');assert t>=end-.03,n;end=t+len(x)/SR;v[i:i+len(x)]+=x
rms=lambda x:np.sqrt((x[abs(v)>.01]**2).mean())
v*=10**(-15.5/20)/rms(v);v=np.tanh(v*1.15)/1.15
act=(np.sqrt(np.convolve(v**2,np.ones(1323)/1323,'same'))>.012).astype(float)
act=minimum_filter1d(maximum_filter1d(act,int(.42*SR)),int(.30*SR));g=gaussian_filter1d(act,int(.05*SR))
duck=10**(-9.5*g/20);bed=mu*duck[:,None]*.9
band=sosfilt(butter(2,[1200,4500],'band',fs=SR,output='sos'),bed,axis=0);bed-=band*(.35*g)[:,None]   # small pocket for consonants
print('voice over music dB',round(20*np.log10(rms(v)/rms(bed.mean(1))),1))
o=bed+v[:,None];p=abs(o).max();print('peak',p.round(2));wavfile.write(sys.argv[1],SR,(o/max(p,1)*.98).astype('f4'));wavfile.write(sys.argv[1]+'.vo.wav',SR,v.astype('f4'))
