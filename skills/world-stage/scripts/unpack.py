"""Index maps, exact 16-bit encoding at 1 mm resolution. Discard only generated EXR if requested."""
from pathlib import Path
import sys,json,OpenEXR,numpy as np
from PIL import Image
pack=json.load(open('pack.json'));ids=[r['id'] for r in pack['roles']]
out=Path('layers');results={};quad=[]
for n in ids:
 for f in sorted(out.glob(n+'*.exr')):
  ex=OpenEXR.File(str(f),separate_channels=True)
  layers={key:v.pixels for p in ex.parts for key,v in p.channels.items()}
  pick=lambda suffix:next(v for key,v in layers.items() if key.endswith(suffix))
  z=pick('Depth.Z');index=pick('Object Index.X').round().astype('uint8')
  assert index.max()<=len(ids) and not (index==ids.index(n)+1).any()
  valid=(z>0)&(z<65.535)
  depth=np.where(valid,np.round(z*1000),65535).astype('uint16')
  for k,a in [('depth',depth),('ids',index)]:
   dest=out/f'{f.stem}-{k}.png';Image.fromarray(a).save(dest,compress_level=2)
   assert np.array_equal(a,np.asarray(Image.open(dest)))
  results[f.stem]={id:int((index==i).sum()) for i,id in enumerate(ids,1)}
  if f.stem.endswith('0073'):
   rgb=np.asarray(Image.open('sequence/'+f.stem+'.png').convert('RGB'))
   heat=(np.clip(1-z/20,0,1)*255).astype('uint8')
   color=np.array([[6,22,27],[242,113,71],[155,233,221],[245,184,73]],dtype='uint8')
   quad.append(np.hstack((rgb,np.repeat(heat[:,:,None],3,axis=2),color[index%4])))
  if '--compact' in sys.argv and int(f.stem[len(n):]) not in [1,72,73,pack['frames']]:f.unlink()
if quad:Image.fromarray(np.vstack(quad)).resize((1440,len(quad)*270)).save('review/layers.png')
Path('logs/visible.json').write_text(json.dumps(results,indent=2))
