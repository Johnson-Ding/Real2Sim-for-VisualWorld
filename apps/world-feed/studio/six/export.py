"""Bake short-range occlusion, group by material, export indexed arrays in Three coordinates."""
import bpy,struct,base64,json,gzip,math,re
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from collections import defaultdict
world=Path(bpy.data.filepath).stem
qa=json.loads(Path('evidence/six/'+world+'-qa.json').read_text())
assert qa['pass'] or 'draft' in __import__('sys').argv
geometry=defaultdict(lambda:[{},[]])
obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
vs=[];faces=[]
for ob in obs:
    me=ob.data
    base=len(vs);vs.extend(v.co.copy() for v in me.vertices)
    names=[m.name for m in me.materials]
    for p in me.polygons:
        if names[p.material_index] not in ['glass','skylight','spray','water']:
            faces.append([v+base for v in p.vertices])
bvh=BVHTree.FromPolygons(vs,faces)
dirs=[Vector((math.cos(a),math.sin(a),z)).normalized() for a,z in ((i*2.4,(i+.5)/8-1) for i in range(16))]
report={}
for ob in obs:
    me=ob.data
    me.calc_loop_triangles()
    names=[m.name for m in me.materials]
    uvs=[q.uv.copy() for q in me.uv_layers.active.data]
    total=0
    for p in me.loop_triangles:
        a,b,c=[uvs[i] for i in p.loops]
        assert abs((b-a).cross(c-a))>1e-8
        total+=1
    report[ob.name]=dict(uvChecked=total,dimensionsM=list(ob.dimensions))
    ids=[]
    for l in me.loops:
        ids.append(None)
    for p in me.polygons:
        key=names[p.material_index]
        plain=re.fullmatch('[0-9a-f]{6}',key)
        col=bytes.fromhex(key) if plain else b'\xff\xff\xff'
        group='solid' if plain else key
        if ob.name=='Rotating cabin':group='cabin_'+group
        lut,index=geometry[group]
        for i in p.loop_indices:
            v=me.vertices[me.loops[i].vertex_index]
            x,y,z=v.co
            n=v.normal if p.use_smooth else p.normal
            ao=1
            if group in ['solid','oak','stone','brick','vermilion'] and not ob.name.startswith('Plane tree'):
                pt=v.co+n*.008+(p.center-v.co)*.045
                hits=[bvh.ray_cast(pt,d,1.12)[3] for d in dirs if d.dot(n)>.04]
                ao=1-.37*sum(1-hit/1.15 for hit in hits if hit is not None)/max(1,len(hits))
            u,v=uvs[i]
            buf=struct.pack('<fffhhbbbBBBxx',x,z,-y,round(u*1024),round(v*1024),*[round(k*127) for k in (n.x,n.z,-n.y)],*[round(k*ao) for k in col])
            ids[i]=lut.setdefault(buf,len(lut))
    for p in me.loop_triangles:
        key=names[p.material_index]
        group='solid' if re.fullmatch('[0-9a-f]{6}',key) else key
        if ob.name=='Rotating cabin':group='cabin_'+group
        geometry[group][1].extend(ids[i] for i in p.loops)
raw=bytearray();meta=[]
for key,(lut,index) in geometry.items():
    meta.append([key,len(lut),len(index)])
    raw.extend(b''.join(lut))
    raw.extend(struct.pack('<%dI'%len(index),*index))
Path('src/six/'+world+'.json').write_text(json.dumps([meta,base64.b64encode(gzip.compress(raw,compresslevel=5,mtime=0)).decode()]))
Path('evidence/six/'+world+'-export.json').write_text(json.dumps(dict(groups=meta,objects=report),indent=2))
