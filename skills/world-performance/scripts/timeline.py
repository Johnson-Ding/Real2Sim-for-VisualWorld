import bpy as b,math,json
from pathlib import Path
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view
s=b.context.scene;D=b.data
views=['lin','xu','qiao','wide']
r={v:[] for v in views}
for f in range(1,361):
 s.frame_set(f)
 for v in views:
  c=D.objects[v]
  screen=next(o for o in D.objects if o.type=='FONT' and o.data.body=='17' and not o.parent and ((v=='xu' and o.location.x<0) or (v!='xu' and o.location.z>2)))
  q=c.matrix_world.to_quaternion()
  vals=dict(f=f,pos=list(c.location),q=list(q),screen=list(world_to_camera_view(s,c,screen.location)),door=D.objects['Door1'].location.x,cart=list(D.objects['Trolley'].location),ticket=list(D.objects['Ticket'].location))
  if v!='wide':
   bones=D.objects[v+'_rig'].pose.bones
   for k in ('head','wrist.L','wrist.R','upperleg01.L'):vals[k]=list(bones[k].head)
  if f>1:
   prev=r[v][-1]
   vals.update(angle=math.degrees(2*math.acos(min(1,abs(sum(x*y for x,y in zip(q,prev['q'])))))),delta=(c.location-V(prev['pos'])).length)
  r[v].append(vals)
 for prop in ['door','cart','ticket']:
  assert all(r[v][-1][prop]==r['lin'][-1][prop] for v in views)
for v,a in r.items():
 print(v,'max degrees/frame',max((x['angle'],x['f']) for x in a[1:]),'max m/frame',max((x['delta'],x['f']) for x in a[1:]),'travel',sum(x['delta'] for x in a[1:]))
print('door first motion',next(x['f'] for x in r['lin'] if x['door']!=r['lin'][0]['door']))
Path('qa/path.json').write_text(json.dumps(r))
