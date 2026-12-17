"""Run with blender -b Tide2.blend -P skills/world-performance/scripts/check.py."""
import bpy as b,json,numpy as np,sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view
D=b.data;s=b.context.scene
names=['lin','xu','qiao']
def geom(o):
 obj=D.objects[o].evaluated_get(graph)
 d=obj.data
 vert=np.empty(len(d.vertices)*3,np.float32);d.vertices.foreach_get('co',vert)
 a=np.array(obj.matrix_world);return vert.reshape(-1,3)@a[:3,:3].T+a[:3,3]
def tree(o):
 obj=D.objects[o].evaluated_get(graph)
 return BVHTree.FromPolygons(geom(o),[p.vertices[:] for p in obj.data.polygons])
def hits(t,v):
 return len(tree(t).overlap(tree(v)))
def center(obj,k):return obj.matrix_world@obj.pose.bones[k].head
def ends(name):return [o.name for o in D.objects if o.parent and o.parent.name==name and o.type=='MESH']
paper=ends('Ticket')[0]
print('Paper',paper,D.objects[paper].dimensions)
sole={}
for role in names:
 o=D.objects[role+'_shoes']
 for side in ['.L','.R']:
  group=o.vertex_groups['foot'+side].index
  sole[role+side]=np.array([v.index for v in o.data.vertices if any(g.group==group for g in v.groups)])
rows=[];last={};step=[];samples=[];screens={}
import math
for frame in range(1,361):
 s.frame_set(frame);graph=b.context.evaluated_depsgraph_get()
 rec={'f':frame}
 for role in names:
  rig=D.objects[role+'_rig'];sh=geom(role+'_shoes')
  for side in ['.L','.R']:
   p=center(rig,'foot'+side);q=center(rig,'foot'+('.R' if side=='.L' else '.L'))
   verts=sh[sole[role+side]]
   z=verts[:,2].min()
   k=role+side
   rec[k]=list(p)+[z]
   if k in last and abs(last[k][1])<.00025 and abs(z)<.00025:step.append(((p-last[k][0]).xy.length,frame,k))
   last[k]=p,z
  skin=geom(role+'_skin')
  if role=='lin':
   a=D.objects['Ticket'].matrix_world.inverted()
   f=(skin@np.array(a)[:3,:3].T+np.array(a)[:3,3])
   rec['ticket_gap']=float(np.linalg.norm(np.maximum(np.abs(f)-[.059,.0006,.0515],0),axis=1).min())
   rec['ticket_tip']=(center(rig,'finger2-3.R')-D.objects['Ticket'].location).length
  if role=='qiao' and frame<=207:
   for i,side in enumerate(['.L','.R']):
    c=D.objects['Trolley'].location+V(((-1 if i==0 else 1)*.202,0,1.046))
    d=skin-c;u=d[np.abs(d[:,0])<.058]
    rec['handle'+side]=float(np.linalg.norm(u[:,1:],axis=1).min()-.009) if len(u) else 1.
  if frame in [120,121]:
   obj=D.objects['Clock']
   screens[role+str(frame)]=list(world_to_camera_view(s,D.objects[role],obj.location))
 if frame%4==1 or 248<=frame<=292:
  checks=[(r+'_'+k,'Reception.002') for r in names for k in ['skin','cloth']]+[('qiao_cloth','Handle'),('lin_cloth','xu_cloth'),('lin_cloth','qiao_cloth'),('qiao_cloth','DoorMesh'),('qiao_skin','Console'),('lin_skin',paper),('xu_skin','Ledger'),('xu_cloth','Reception.001'),('lin_skin','Case'),('lin_skin','Reception.002')]
  for r,k in checks:
   if k in D.objects:
    n=hits(r,k)
    if n:samples.append((frame,r,k,n))
 rows.append(rec)
 if frame%60==0:print(frame,flush=True)
metrics=dict(screens=screens,max_step=max(step),steps=len(step),intersections=samples)
for k in rows[0]:
 if k=='f':continue
 vals=[(r[k] if not isinstance(r[k],list) else r[k][-1],r['f']) for r in rows if k in r];metrics[k]=dict(min=min(vals),max=max(vals))
Path('qa/contact.json').write_text(json.dumps(metrics,indent=2,default=float));Path('qa/measures.json').write_text(json.dumps(rows,default=float))
print(metrics)
