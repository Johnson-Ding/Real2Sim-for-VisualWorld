"""Independently reconstruct 3D Gaussian axes from exported SH0 PLY."""
from pathlib import Path
from scipy.spatial.transform import Rotation
import numpy as np
x=np.load('splat/model.npy',mmap_mode='r')
with Path('splat/clinic.ply').open('rb') as f:
 h=[]
 while True:
  s=f.readline().decode().strip()
  if not s:raise ValueError()
  if s=='end_header':break
  h.append(s)
 assert f'element vertex {len(x)}' in h and 'format binary_little_endian 1.0' in h
 y=np.fromfile(f,'<f4').reshape(-1,17)
assert len(x)==len(y) and np.isfinite(y).all()
scale=np.exp(y[:,10:13]);q=y[:,[14,15,16,13]]
assert np.allclose(np.linalg.norm(q,axis=1),1)
axes=Rotation.from_quat(q).as_matrix().transpose(0,2,1)*scale[:,:,None]
err=np.abs(axes.reshape(-1,9)-x[:,3:12]).max()
print('count',len(x),'max absolute axis error',err,'min scale',scale.min(),'max scale',scale.max())
assert err<.00001 and np.allclose(y[:,:3],x[:,:3]) and np.allclose(y[:,6:9]*.28209479177+.5,x[:,12:15],atol=1e-6) and np.allclose(1/(1+np.exp(-y[:,9])),x[:,15])
print('geometry, quaternion, opacity, DC color PASS')
