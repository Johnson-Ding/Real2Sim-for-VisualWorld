import numpy as np,re
from mathutils import Quaternion
A=Path('assets')
sk=json.load(open(A/'default.mhskel'))
def readobj(path):
 v=[];uv=[];fs=[]
 for l in open(path):
  if l.startswith('v '):v.append([float(x) for x in l.split()[1:4]])
  if l.startswith('vt '):uv.append([float(x) for x in l.split()[1:3]])
  if l.startswith('f '):fs.append([tuple(int(i)-1 for i in x.split('/')[:2]) for x in l.split()[1:]])
  if path.name=='base.obj' and l.startswith('g helper'):break
 return np.array(v),uv,fs
base,uv,faces=readobj(A/'base.obj')
def bone(k):
 if k.startswith(('upper','lower')):return k.replace('02','01')
 if k.startswith(('metacarpal','toe')):return ('wrist' if k.startswith('meta') else 'foot')+k[-2:]
 if k.startswith(('finger','wrist','foot','eye.')):return k
 if k.startswith(('spine0','clavicle','breast','shoulder')):return 'spine02'
 if k.startswith(('pelvis','root')):return 'root'
 return 'head'
weights=[{} for _ in base]
for k,items in json.load(open(A/'default_weights.mhw'))['weights'].items():
 for i,w in items:
  d=weights[i];n=bone(k);d[n]=d.get(n,0)+w
def fit(v,folder):
 path=next(folder.glob('*.mhclo'))
 raw=path.read_text().split('delete_verts');cover=set()
 if len(raw)>1:
  for a,c in re.findall(r'(\d+)(?:\s*-\s*(\d+))?',raw[1]):cover.update(range(int(a),int(c or a)+1))
 header,data=raw[0].split('verts 0')
 scale=np.ones(3)
 for key,a,c,r in re.findall(r'([xyz])_scale (\d+) (\d+) ([\d.]+)',header):
  i='xyz'.index(key);scale[i]=abs(v[int(a),i]-v[int(c),i])/float(r)
 lines=[l.split() for l in data.splitlines() if len(l.split()) in [1,9] and l.strip()[0].isdigit()]
 ar=np.array([row if len(row)>1 else row*3+[1,0,0,0,0,0] for row in lines],float)
 idx=ar[:,:3].astype(int)
 pv=(v[idx]*ar[:,3:6,None]).sum(1)+ar[:,6:]*scale
 wt=[]
 for row,t,pos in zip(idx,ar[:,3:6],pv):
  d={}
  for j,w in zip(row,t):
   for n,bw in weights[j].items():d[n]=d.get(n,0)+bw*w
  side='.L' if pos[0]>0 else '.R'
  if folder.parent.name=='hair' or folder.parent.name=='eyebrows':d={'head':1}
  if folder.parent.name=='eyes':d={'eye'+side:1}
  if folder.name.startswith('shoes'):d={'foot'+side:1}
  wt.append(d)
 _,u,f=readobj(next(folder.glob('*.obj')))
 assert len(_)==len(pv),(path,len(_),len(pv))
 return pv,u,f,wt,cover
def fabric(name,file,typ,shade=None):
 m=mat(name,'ede7e3',dict(skin=.55,eyes=.245,hair=.59,cloth=.78,shoes=.59)[typ]);t=m.node_tree;q=t.nodes.get('Principled BSDF')
 def tex(f):
  a=t.nodes.new('ShaderNodeTexImage');a.image=D.images.load(str(f.resolve()),check_existing=True);return a
 a=tex(file);out=a.outputs[0]
 if typ=='skin':
  q.inputs['Subsurface Weight'].default_value=.085;q.inputs['Subsurface Scale'].default_value=.006
 if typ in ('hair','eyes'):
  t.links.new(a.outputs[1],q.inputs['Alpha']);q.inputs['Specular IOR Level'].default_value=.26
 if typ=='cloth':
  q.inputs['Sheen Weight'].default_value=.13
  norm=next(file.parent.glob('*normal.png'),None)
  if norm:
   f=tex(norm);f.image.colorspace_settings.name='Non-Color';n=t.nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.65;t.links.new(f.outputs[0],n.inputs[1]);t.links.new(n.outputs[0],q.inputs['Normal'])
 if shade:
  n=t.nodes.new('ShaderNodeMixRGB');n.blend_type='MULTIPLY';n.inputs[0].default_value=1;n.inputs[2].default_value=(*shade,1)
  t.links.new(out,n.inputs[1]);out=n.outputs[0]
 t.links.new(out,q.inputs['Base Color']);return m
def skinmesh(name,v,u,fs,wt,m,arm):
 ids=sorted({i for f in fs for i,j in f});remap={i:j for j,i in enumerate(ids)}
 o=mesh(name,[v[i] for i in ids],[[remap[i] for i,j in f] for f in fs],m,(0,0,0),smooth=True)
 layer=o.data.uv_layers.new();layer.data.foreach_set('uv',np.array([u[j] for f in fs for i,j in f],np.float32).ravel())
 gr={k.name:o.vertex_groups.new(name=k.name) for k in arm.data.bones}
 for j,i in enumerate(ids):
  vals=sorted([(w,n) for n,w in wt[i].items() if w>.001],reverse=True)[:4];total=sum(w for w,n in vals)
  for w,n in vals:gr[n].add([j],w/total,'REPLACE')
 mod=o.modifiers.new('Skin','ARMATURE');mod.object=arm;mod.use_deform_preserve_volume=True
 return o
cast=group('Cast')
def rig(name,h,sex,age,style,shoe,hair,shade):
 global active
 active=group(name,cast)
 v=base.copy()
 for a,x in [('old',age),('young',1-age)]:
  t=np.loadtxt(A/f'asian-{sex}-{a}.target');v[t[:,0].astype(int)]+=x*t[:,1:]
 skin=next((A/'skins'/f'{"middleage" if age>.3 else "young"}_asian_{sex}').glob('*.png'))
 items=[];mask=set()
 for cat,id,typ,tint in [('clothes',shoe,'shoes',None),('clothes',style,'cloth',shade),('hair',hair,'hair',(.41,.36,.34)),('eyes','high-poly','eyes',None),('eyebrows','eyebrow001','hair',None)]:
  folder=A/cat/id
  if cat=='eyebrows' and not list(folder.glob('*.obj')):continue
  pv,u,f,wt,hide=fit(v,folder);mask.update(hide)
  file=A/'eyes/materials/brown_eye.png' if typ=='eyes' else next(folder.glob('*.png' if cat=='eyebrows' else '*diffuse*.png'))
  items.append((typ if cat!='eyebrows' else cat,pv,u,f,wt,fabric(name+id,file,typ,tint)))
 low=items[0][1][:,1].min();scale=h/(v[:13380,1].max()-low)
 def xyz(pos):return (np.array(pos)[...,[0,2,1]]-[0,0,low])*[scale,-scale,scale]
 def joint(k,side='head'):return V(xyz(v[sk['joints'][sk['bones'][k][side]]].mean(0)))
 joints={k:joint(k) for k in sk['bones']}
 arm=obj(name+'_rig',D.armatures.new(name));arm.show_in_front=False
 b.context.view_layer.objects.active=arm;b.ops.object.mode_set(mode='EDIT')
 eb=arm.data.edit_bones
 parents={}
 for k in sorted({bone(k) for k in sk['bones']}):
  e=eb.new(k);e.head=joint(k);e.tail=joint(k.replace('01','02') if k.startswith(('upper','lower')) else k,'tail')
  if k=='spine02':e.tail=joint('neck01')
  parent=sk['bones'][k]['parent']
  while parent and bone(parent)==k:parent=sk['bones'][parent]['parent']
  parents[k]=bone(parent) if parent else None
 for k,p in parents.items():
  if p:eb[k].parent=eb[p]
 b.ops.object.mode_set(mode='OBJECT')
 fs=[f for f in faces if not all(i in mask for i,j in f)]
 items.append(('skin',v,uv,fs,weights,fabric(name+' Skin',skin,'skin')))
 for typ,vv,u,f,w,m in items:
  o=skinmesh(name+'_'+typ,xyz(vv),u,f,w,m,arm)
  if typ in ['skin','cloth']:o.modifiers.new('Contour','SUBSURF').render_levels=1
 print(name,'scale',scale,'joints',joints['foot.L'],joints['upperleg01.L'],joints['eye.L'],joints['wrist.L'])
 return arm,joints,parents
def uniforms():
 for role,tone in [('lin','35404a'),('xu','a8d2c5')]:
  o=D.objects[role+'_cloth'];m=mat(role+' weave',tone,.72,grain=120)
  o.data.materials.append(m)
  for poly in o.data.polygons:
   c=poly.center
   if (role=='lin' and c.z<.938 and abs(c.x)<.28) or (role=='xu' and (c.z>.91 or abs(c.x)>.28)):poly.material_index=1
def ease():
 for name in ['xu','qiao','lin']:
  for typ in ['hair','cloth']:
   o=D.objects[name+'_'+typ]
   if typ=='hair':
    import bmesh
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00002);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free()
   for v in o.data.vertices:
    v.co+=v.normal*(.0018 if typ=='cloth' else random.uniform(.0001,.0011))
   o.data.update()
def trimcards():
 from mathutils.bvhtree import BVHTree
 for k in ['lin','qiao','xu']:
  mesh=D.objects[k+'_hair'].data
  for iteration in range(6):
   mesh.calc_loop_triangles()
   tris=mesh.loop_triangles;v=[a.co.copy() for a in mesh.vertices];t=[x.vertices[:] for x in tris]
   tree=BVHTree.FromPolygons(v,t,all_triangles=True)
   bad=set()
   for i,j in tree.overlap(tree):
    if j<=i or set(t[i])&set(t[j]):continue
    if abs(tris[i].normal.dot(tris[j].normal))>.998:bad.update(t[i])
   for i in bad:mesh.vertices[i].co+=mesh.vertices[i].normal*random.uniform(-.00085,.00085)
   mesh.update()
 # Separate the transparent ponytail layers at submillimeter distance
 mesh=D.objects['xu_hair'].data
 for v in mesh.vertices:v.co.z+=.0003*sin(v.index*3.41)
 mesh.update()
