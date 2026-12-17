import json,sys,ctypes as C,subprocess as sp
from pathlib import Path
import numpy as np,OpenEXR
from scipy.spatial.transform import Rotation
from PIL import Image
P=Path('splat');P.mkdir(exist_ok=True)
scene=json.load(open(sys.argv[1]));empty=scene['empty']
if 'movie' in sys.argv:
 for cmd in [[sys.executable,'src/intro.py'],[sys.executable,'src/score.py'],['sh','src/encode.sh']]:sp.run(cmd,check=True)
 sys.exit(0)
assert Path('review/approved.txt').exists()
sp.run(['c++','-std=c++17','-O3','-ffast-math','-shared','-fPIC',Path(__file__).with_name('gaussian.cpp'),'-o',P/'core.so'],check=True)
draw=C.CDLL(str(P.absolute()/'core.so')).draw;draw.restype=None
def meta(n):
 m=json.load(open('capture/'+n+'.json'))
 T=np.array(m['c2w'],np.float32);R=T[:3,:3]*np.array([1,-1,-1],np.float32)
 return m['w'],m['h'],m['focal'],R,T[:3,3]
W,H,F,R,C0=meta(empty)
def read(n):return np.array(Image.open('capture/'+n+'.png').convert('RGB'),np.float32)/255
def depth(n):
 f=OpenEXR.File('capture/'+n+'.exr',separate_channels=True)
 return next(a.pixels.copy() for part in f.parts for k,a in part.channels.items() if k.endswith('Depth.Z'))
def unit(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)
def sample(n,base):
 w,h,f,r,c=meta(n);z=depth(n);v,u=np.indices(z.shape,dtype='f')
 pts=(np.stack([(u+.5-w/2)/f,(v+.5-h/2)/f,np.ones_like(u)],2)*z[...,None])@r.T+c
 valid=(z>.2)&(z<100)
 if n!=empty:
  xyz=(pts-C0)@R;xy=(xyz[:,:,:2]/xyz[:,:,2:]*F+[W/2,H/2]).astype(int)
  diff=base[xy[:,:,1].clip(0,H-1),xy[:,:,0].clip(0,W-1)]-xyz[:,:,2]
  valid &= (abs(diff)>.04+.005*xyz[:,:,2]) & ((diff<0)|(abs(diff)<.5)) & (xy[:,:,0]>=0)&(xy[:,:,0]<W)&(xy[:,:,1]>=0)&(xy[:,:,1]<H)
 def deriv(i):
  a=np.roll(pts,-1,i)-pts;b=pts-np.roll(pts,1,i)
  return np.where((np.linalg.norm(a,axis=2)<np.linalg.norm(b,axis=2))[...,None],a,b)[valid]
 g=np.empty((valid.sum(),16),np.float32);g[:,:3]=pts[valid]
 # tangents plus thin normal, default to camera-facing at discontinuities
 a,b=deriv(1),deriv(0);size=z[valid,None]/f
 a[np.linalg.norm(a,axis=1)>size[:,0]*4]=0;b[np.linalg.norm(b,axis=1)>size[:,0]*4]=0
 normal=unit(np.cross(a,b));normal[np.linalg.norm(normal,axis=1)<.8]=r[:,2]
 view=unit(g[:,:3]-c);side=unit(np.cross(view,normal));side[np.linalg.norm(side,axis=1)<.9]=r[:,0]
 long=unit(np.cross(side,normal));side=np.cross(normal,long)
 g[:,3:6]=long*size*.59/np.maximum(abs((normal*view).sum(1,keepdims=True)),.244)
 g[:,6:9]=side*size*.59;g[:,9:12]=normal*size*.18
 g[:,12:15]=read(n)[valid];g[:,15]=.977 if n==empty else .78
 print(n,len(g),flush=True);return g
def ptr(a):return C.c_void_p(a.ctypes.data) if a is not None else None
def render(n,u=1,err=None,grad=None):
 w,h,f,r,c=meta(n);c=c.copy();c+=r[:,2]*(-1.33*(1-u)**2)+r[:,0]*(.21*(1-u)**2)
 cam=np.r_[r.T.ravel(),c].astype('f');out=np.zeros((h,w,4),'f')
 draw(len(g),ptr(g),w,h,ptr(cam),C.c_float(f),C.c_float(u),ptr(out),ptr(err),ptr(grad))
 out[:,:,:3]+=(1-out[:,:,3:])*[.018,.055,.07]
 return out
def byte(x):return np.round(np.clip(x,0,1)*255).astype('uint8')
def export():
 ax=g[:,3:12].reshape(-1,3,3)
 scl=np.linalg.norm(ax,axis=2);quat=Rotation.from_matrix((ax/scl[:,:,None]).transpose(0,2,1)).as_quat()[:,[3,0,1,2]]
 keys='x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'.split()
 with (P/'clinic.ply').open('wb') as f:
  f.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(g)+''.join('property float '+k+'\n' for k in keys)+'end_header\n').encode())
  np.column_stack([g[:,:3],ax[:,2]/scl[:,2:],(g[:,12:15]-.5)/.28209479177,np.log(g[:,15]/(1-g[:,15])),np.log(scl),quat]).astype('<f4').tofile(f)
if 'movie' not in sys.argv:
 train=[empty]+[m['id'] for m in scene['captures'] if m['split']=='train'];tests=[m['id'] for m in scene['captures'] if m['split']=='test']
 assert not set(train)&set(tests)
 base=depth(empty);g=np.concatenate([sample(n,base) for n in train])
 for i in range(4):
  grad=np.zeros((len(g),4),'f')
  for n in train:
   ref=read(n);o=render(n);o[:,:,:3]-=ref;print(i,n,'MAE',abs(o[:,:,:3]).mean()*255,flush=True)
   render(n,err=o,grad=grad)
  g[:,12:15]=np.clip(g[:,12:15]-.91*grad[:,:3]/np.maximum(grad[:,3:],.12),0,1)
 np.save(P/'model.npy',g);export()
 metrics={}
 for n in [empty]+tests:
  o=render(n);ref=read(n);err=abs(o[:,:,:3]-ref);entry=dict(mae=float(err.mean()*255),psnr=float(-10*np.log10((err**2).mean())),alphaBelowHalfPct=float((o[:,:,3]<.5).mean()*100))
  metrics[n]=entry
  Image.fromarray(byte(np.hstack((ref,o[:,:,:3],err*4)))).resize((1920,360)).save('review/'+n+'-vs.png')
  print(n,entry,flush=True)
 (P/'metrics.json').write_text(json.dumps(metrics,indent=2))
