import subprocess as sp,numpy as np,json,sys,ctypes as C,math
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation
from PIL import Image
from pathlib import Path
sp.run('c++ -O3 -std=c++17 -ffast-math -shared -fPIC skills/world-stage/scripts/gaussian.cpp src/swarm.cpp -o splat/core.so'.split(),check=True)
dll=C.CDLL(str(Path('splat/core.so').resolve()))
dll.draw.restype=dll.drift.restype=None
def ptr(a):return C.c_void_p(a.ctypes.data)
def sm(a,b,t):
 u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)
m=json.load(open('capture/empty.json'))
T=np.array(m['c2w']);R=T[:3,:3]*[1,-1,-1]
original=np.load('splat/model.npy')
original[:,:3]-=T[:3,3]
for x in range(0,12,3):original[:,x:x+3]=original[:,x:x+3]@R
W,H=1280,720
plate=np.array(Image.open('capture/empty.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS),'f')/255
def frame(i):
 t=i/24
 g=original.copy()
 dll.drift(len(g),ptr(original),ptr(g),C.c_float(t))
 k=1-sm(0,11.9,t);settle=1-sm(10.5,15,t)
 z=-6.55*k+.32*settle
 x=.45*k*math.sin(.86*t)+.11*settle
 y=.21*k*math.sin(.68*t)-.053*settle
 rot=Rotation.from_euler('xyz',[-y*.07,x*.067,.17*k*math.cos(.58*t)]).as_matrix()
 cam=np.r_[rot.ravel(),x,y,z].astype('f')
 out=np.zeros((H,W,4),'f')
 f=m['focal']*W/m['w']*(1+.025*settle)
 dll.draw(len(g),ptr(g),W,H,ptr(cam),C.c_float(f),C.c_float(1),ptr(out),None,None)
 rgb=out[:,:,:3]
 rgb+=(1-out[:,:,3:])*np.array([.012,.047,.065],'f')
 grade=1-.82*sm(5.8,8.2,t)-.18*sm(8.2,12.4,t)
 if grade>.001:
  bright=np.maximum(rgb.reshape(H//5,5,W//5,5,3).mean((1,3))-.025,0)
  glow=gaussian_filter(bright,(2.2,2.2,0))+.65*gaussian_filter(bright,(10,10,0))
  rgb+=np.asarray(Image.fromarray(np.uint8((glow*145).clip(0,255))).resize((W,H),Image.Resampling.BILINEAR),'f')*(grade/165)
 a=sm(14.35,15,t)
 if a:rgb=rgb*(1-a)+plate*a
 return np.uint8(np.clip(rgb*255+.5,0,255))
if 'test' in sys.argv:
 imgs=[Image.fromarray(frame(i)).resize((400,225)) for i in [0,56,100,132,156,184,200,222,249,269,300,359]]
 Image.fromarray(np.vstack([np.hstack(imgs[i:i+3]) for i in range(0,len(imgs),3)])).save('review/draft.jpg',quality=95)
else:
 enc=sp.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 24 -i - -pix_fmt yuv420p -c:v libx264 -crf 13 -preset fast logs/master.mp4'.split(),stdin=sp.PIPE)
 for i in range(360):
  enc.stdin.write(frame(i).tobytes())
  if i%24==0:print(i,flush=True)
 enc.stdin.close();assert enc.wait()==0
