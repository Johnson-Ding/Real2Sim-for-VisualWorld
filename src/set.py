"""TIDELINE / Daybreak clinic. Run from pack root in Blender 5.3."""
import bpy as b, math,random,json,bmesh
from math import pi,sin,cos,radians as rad
from mathutils import Vector as V, Matrix
from pathlib import Path
random.seed(782)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;D=b.data;root=s.collection
def group(name,parent=root):
 c=D.collections.new(name);parent.children.link(c);return c
active=group('01 • Architecture')
def obj(n,d,p=(0,0,0)):
 o=D.objects.new(n,d);active.objects.link(o);o.location=p;return o
def mat(n,h,rough=.36,metal=0,light=0,grain=0):
 m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;q=t.nodes.get('Principled BSDF')
 c=tuple((i/255)**2.2 for i in bytes.fromhex(h))+(1,);m.diffuse_color=c
 for k,v in [('Base Color',c),('Roughness',rough),('Metallic',metal),('Emission Color',c),('Emission Strength',light)]:q.inputs[k].default_value=v
 if grain:
  a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=grain;a.inputs['Detail'].default_value=5
  t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Object'],a.inputs[0])
  bump=t.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.00055
  t.links.new(a.outputs['Fac'],bump.inputs['Height']);t.links.new(bump.outputs['Normal'],q.inputs['Normal'])
  mix=t.nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=c;mix.inputs[2].default_value=tuple(x*.64 for x in c[:3])+(1,)
  t.links.new(a.outputs['Fac'],mix.inputs[0]);t.links.new(mix.outputs[0],q.inputs['Base Color'])
  a2=t.nodes.new("ShaderNodeMapRange");a2.inputs[3].default_value=rough-.14;a2.inputs[4].default_value=rough+.14;t.links.new(a.outputs[0],a2.inputs[0]);t.links.new(a2.outputs[0],q.inputs["Roughness"])
 return m
def mesh(n,v,f,m,p,be=0,smooth=False):
 d=D.meshes.new(n);d.from_pydata(v,[],f);d.update();d.materials.append(m);o=obj(n,d,p)
 if smooth:
  for poly in d.polygons:poly.use_smooth=True
 if be:
  mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=be;mod.segments=3;mod.harden_normals=True
  o.modifiers.new('Face normals','WEIGHTED_NORMAL')
 return o
def box(p,dim,m,be=0,n='Panel',az=0):
 x,y,z=[i/2 for i in dim]
 o=mesh(n,[(a*x,b*y,c*z) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],m,p,be)
 if be:o.modifiers[0].width=min(be,min(dim)*.43)
 o.rotation_euler.z=az;return o
def lathe(p,profile,m,n='Ring',N=64):
 v=[(x*cos(i*2*pi/N),y*sin(i*2*pi/N),z) for x,y,z in profile for i in range(N)]
 f=[(k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i) for k in range(len(profile)-1) for i in range(N)]
 f+=[tuple(reversed(range(N))),tuple(range(len(v)-N,len(v)))]
 o=mesh(n,v,f,m,p,0,True);o.data.polygons[-1].use_smooth=False;o.data.polygons[-2].use_smooth=False;return o
def cyl(p,r,h,m,n='Drum',N=64):
 return lathe(p,[(r,r,-h/2),(r,r,h/2)],m,n,N)
def rod(a,z,r,m,n='Post',N=12):
 a=V(a);z=V(z);o=cyl((a+z)*.5,r,(z-a).length,m,n,N);o.rotation_euler=(z-a).to_track_quat('Z','Y').to_euler();return o
def ring(p,r,w,m,n='Halo',N=112):
 a=[(r+w*cos(2*pi*j/12),r+w*cos(2*pi*j/12),w*sin(2*pi*j/12)) for j in range(12)]
 v=[(x*cos(i*2*pi/N),y*sin(i*2*pi/N),z) for x,y,z in a for i in range(N)]
 return mesh(n,v,[(k*N+i,k*N+(i+1)%N,((k+1)%12)*N+(i+1)%N,((k+1)%12)*N+i) for k in range(12) for i in range(N)],m,p,0,True)
def ball(p,r,m,n='Shell'):
 return lathe(p,[(r[0]*sin(i*pi/16),r[1]*sin(i*pi/16),-r[2]*cos(i*pi/16)) for i in [0.63,*range(1,16),15.37]],m,n,28)
font=D.fonts.load('/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf')
def label(p,txt,h,m,az=0):
 d=D.curves.new('Lettering','FONT');d.body=txt;d.align_x='CENTER';d.align_y='CENTER';d.size=h;d.space_character=1.16;d.materials.append(m);d.font=font
 o=obj(txt,d,p);o.rotation_euler=(pi/2,0,az);return o
def cross(p,a,m,az=0):
 x,y,z=p;box(p,(a,.055,.29*a),m,.016,'Medical',az)
 for i in [-1,1]:box((x,y,z+i*.325*a),(.29*a,.055,.35*a),m,.014,'Medical',az)
def light(p,aim,w,size,color,shape='DISK'):
 d=D.lights.new('Softbox','AREA');d.energy=w;d.color=color;d.shape=shape;d.size=size
 o=obj('Light',d,p);o.rotation_euler=(V(aim)-V(p)).to_track_quat('-Z','Y').to_euler();return o
fps=12
s.frame_end=30*fps;s.render.fps=fps
cn=D.fonts.load('/Library/Fonts/Arial Unicode.ttf')
def txt(p,body,size,m,az=0):
 o=label(p,body,size,m,az);o.data.font=cn;o.data.space_character=1.04;return o
def camera(n,p,a,mm):
 d=D.cameras.new(n);d.lens=mm;d.sensor_width=36;d.sensor_fit='HORIZONTAL';d.clip_start=.04
 o=obj(n,d,p);o.rotation_euler=(V(a)-V(p)).to_track_quat('-Z','Y').to_euler()
 return o
s.unit_settings.system='METRIC'
def tube(points,r,m,n='Rail',loop=False):
 d=D.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=3;d.use_fill_caps=True
 sp=d.splines.new('POLY');sp.points.add(len(points)-1)
 for p,v in zip(sp.points,points):p.co=(*v,1)
 sp.use_cyclic_u=loop;d.materials.append(m);return obj(n,d)
def roundrect(w,h,r):
 return [((w*.5-r)*i+r*cos(a),(h*.5-r)*j+r*sin(a)) for k,(i,j) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for a in [(k+l/12)*pi/2 for l in range(13)]]
def extrude(p,loop,depth,m,n,be=0,vertical=False):
 N=len(loop);v=[(x,y,z) for z in [-depth*.5,depth*.5] for x,y in loop]
 f=[tuple(reversed(range(N))),tuple(range(N,N*2))]+[(i,(i+1)%N,N+(i+1)%N,i+N) for i in range(N)]
 o=mesh(n,v,f,m,p,be)
 if vertical:o.rotation_euler.x=pi/2
 return o
def frame(p,w,h,r,t,m):
 x,y,z=p;return tube([(x+u,y,z+v) for u,v in roundrect(w,h,r)],t,m,'Beading',True)
wall=mat('Plaster','e9d1b3',.62,grain=25);iv=mat('Mineral','f8dfb5',.28,grain=80);jade=mat('Enamel','194343',.22,grain=39)
pale=mat('Hygiene','88a978',.2,grain=32);ink=mat('Sign','112728',.32);steel=mat('Brushed','c5c5c5',.147,1,grain=68);black=mat('EPDM','252428',.65)
wood=mat('Ash','a56232',.45,grain=20);white=mat('Light','ffda94',.4,0,1.73);sky=mat('Day','ffdbbe',.5,0,1.43)
gold=mat('Brass','efb969',.24,1,grain=56);bronze=mat('Nickel','b29c80',.27,1,grain=41);red=mat('Lacquer','ae2519',.2,grain=47)
paper=mat('Paper','f8e6c3',.77);call=mat('Letter','ffdd93',.36,0,1.4);rim=mat('Hot filament','ff3c10',.28,0,.78)
glass=mat('Fluted glass','a9c1bd',.16,grain=55)
q=glass.node_tree.nodes.get('Principled BSDF');q.inputs['Transmission Weight'].default_value=.82
pane=mat('Clear','d1d7cb',.094,1);pane.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.095
fl=mat('Rosato','d8b59e',.166,grain=36);nt=fl.node_tree
tex=nt.nodes.new('ShaderNodeTexVoronoi');tex.inputs['Scale'].default_value=22
ramp=nt.nodes.new('ShaderNodeValToRGB');rr=ramp.color_ramp;rr.elements[0].color=(.126,.031,.009,1);rr.elements[1].color=(.536,.31,.24,1)
for k,col in [(.156,(.42,.132,.066)),(.218,(.94,.77,.56)),(.258,(.536,.31,.24))]:rr.elements.new(k).color=(*col,1)
nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Object'],tex.inputs[0]);nt.links.new(tex.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],nt.nodes.get('Principled BSDF').inputs[0])
box((0,-3,-.061),(8,14,.122),fl,n='Terrazzo')
for x in [-.381,.222,.864,1.516]:
 box((x,-3,.0006),(.041,13.6,.0012),gold,n='Inlay')
 for j in range(22):cyl((x,3.62-j*.6,.0016),.005,.001,bronze,N=10)
for x in [-3.8,3.05]:
 box((x,-1.64,.483),(.15,11.12,.973),wall)
 for h in [.051,.938]:box((x,-1.64,h),(.17,11.1,.097 if h<.1 else .04),bronze,.005)
 for j in range(19):box((x+(.076 if x<0 else -.076),3.48-j*.575,.508),(.006,.009,.81),bronze)
def bricks(start,n,side):
 for j in range(n):
  for i in range(3):
   p=start+j*.216;z=2.57+i*.19
   box((3.04,p,z) if side else (p,3.816,z),(.093,.208,.183) if side else (.208,.093,.183),glass,.019,'CastBlock')
  box((3.05,p+.108,2.76) if side else (p+.108,3.824,2.76),(.099,.008,.58) if side else (.008,.099,.58),bronze)
 for z in [2.468,2.665,2.855,3.049]:
  p=start+(n-1)*.108
  box((3.05,p,z) if side else (p,3.824,z),(.106,n*.216,.01) if side else (n*.216,.106,.01),bronze)
bricks(-3.64,16,False);bricks(.05,14,False);bricks(-7,50,True)
for x,w in [(-1.866,3.85),(2.775,.59)]:
 box((x,3.895,1.234),(w,.19,2.476),wall);box((x,3.785,.0538),(w,.05,.1),bronze,.006)
box((1.26,3.89,2.356),(2.42,.18,.24),wall,.023)
box((-.32,3.868,3.28),(7,.18,.46),wall)
box((-.186,3.86,2.75),(.28,.16,.62),wall)
for j in range(4):
 z=3.495-j*.132
 pts=roundrect(5.42+j*.49,9.58+j*.49,.68+j*.138)
 tube([(-.36+x,-1.62+y,z) for x,y in pts],.169,iv,'Cove',True)
 tube([(-.36+x,-1.62+y,z+.137) for x,y in pts],.058,white,'Cove glow',True)
for y in [.98,-1.19,-3.23]:
 box((-.36,y,3.49),(5.91,.13,.23),wall,.056)
 box((-.36,y-.064,3.481),(5.411,.022,.097),white,.007)
box((-.33,-1.63,3.605),(8,12,.15),wall)
for j in range(16):
 y=3.68-j*.69
 box((-3.765,y,2.16),(.121,.047 if j%3 else .091,2.44),bronze,.006)
 for u in ([-1,1] if j>0 else [-1]):box((-3.79,y+u*.23,2.16),(.046,.018,2.44),bronze)
 if j%3==1:
  for k in range(15):
   yy=y-.335+.047*k
   box((-3.67+.024*(k%2),yy,2.65),(.034,.052,1.51+.03*sin(k)),paper,.012,'Pleat').rotation_euler.z=.49*(-1)**k
for z in [.953,1.57,2.25,2.93,3.25]:box((-3.773,-1.67,z),(.107,11.1,.032),bronze,.004)
outside=box((-9,-1,3),(.12,33,21),sky);outside.visible_shadow=False
for j in range(33):
 h=random.uniform(1,2.4);x=-random.uniform(6,8);y=7-j*.64
 o=box((x,y,h-2),(.55,.61,4),mat('Silhouette',random.choice(['ac9183','946f56','c8a6a1']),light=.17));o.visible_shadow=False
 for k in range(4):box((x+.28,y-.19+.127*k,h-.15),(.01,.07,.172),bronze).visible_shadow=False
for y in [-6.98+j*.97 for j in range(12)]:
 box((3.03,y,1.718),(.103,.04,1.5),steel,.006)
 box((3.035,y+.481,1.708),(.015,.923,1.48),pane)
for z in [.991,2.448]:box((3.035,-1.61,z),(.11,11,.051),steel,.007)
box((3.85,-1.63,1.66),(.122,11.2,3.39),wall)
for z in [1.11,2.86]:box((3.699,-1.64,z),(.21,11,.042),white)
active=group('02 • Pneumatic')
tube([(3.342,-7,2.126),(3.342,-.696,2.126),(3.342,-.696,1.65)]+[(3.342,-.492-.204*cos(i*pi/40),1.65-.204*sin(i*pi/40)) for i in range(1,21)]+[(3.342,4,1.446)],.096,red,'Return')
rod((3.342,-.696,2.126),(3.342,4,2.126),.096,red,N=48)
rod((3.342,1.25,1.445),(3.342,1.25,2.126),.094,red,N=40)
for y in [-5,-3.14,-1.792,-.873,-.358,.48,1.16,1.37,2.6,3.55]:
 for z in [1.446,2.126] if y>-.49 else [2.126]:
  rod((3.342,y-.04,z),(3.342,y+.04,z),.108,steel,N=40)
  for d in [-.036,.036]:rod((3.342,y+d-.005,z),(3.342,y+d+.005,z),.114,bronze,N=40)
  box((3.232,y,z+.083),(.033,.042,.082),bronze,.007)
  rod((3.20,y,z+.101),(3.26,y,z+.101),.013,gold,N=6)
  rod((3.42,y,z),(3.8,y,z),.02,steel)
for y in [-.696,1.25]:
 for z in [1.73,2.02]:cyl((3.342,y,z),.108,.067,steel)
active=group('03 • Observation')
frame((1.26,3.78,1.085),2.56,2.449,.206,.119,iv)
for side in [-1,1]:
 base=obj('Door'+str(side),None,(1.26+side*1.17,3.706,0))
 def door(o):o.parent=base;return o
 x=-side*.585
 leaf=door(box((x,0,1.127),(1.161,.087,2.243),jade,.026,'DoorMesh'))
 # portholes are cut through both faces
 cut=door(rod((x,-.15,1.58),(x,.15,1.58),.247,black,N=64));cut.hide_render=True;cut.display_type='WIRE'
 md=leaf.modifiers.new('Port','BOOLEAN');md.object=cut
 door(rod((x,-.022,1.58),(x,.022,1.58),.246,glass,N=64))
 for sign in [-1,1]:
  door(ring((x,sign*.045,1.58),.249,.027,steel)).rotation_euler.x=pi/2
  door(ring((x,sign*.064,1.58),.249,.009,bronze)).rotation_euler.x=pi/2
  door(box((x,sign*.051,.214),(1.112,.015,.397),steel,.005))
  for dx in [-.51,.51]:
   for z in [.054,.374]:door(rod((x+dx,sign*.054,z),(x+dx,sign*.062,z),.009,bronze))
  for z in [.28,1.956]:door(box((-side*.059,sign*.05,z),(.106,.035,.189),bronze,.008))
 for j in range(-11,12):
  h=math.sqrt(.244**2-(.021*j)**2);door(rod((x+j*.021,-.027,1.58-h),(x+j*.021,-.027,1.58+h),.005,glass))
 for f,a in [(289,0),(321,57),(348,87),(360,88)]:
  base.rotation_euler.z=rad(-side*a);base.keyframe_insert('rotation_euler',frame=f)
box((-.33,3.708,1.279),(.246,.15,.394),bronze,.025,'Console')
box((-.33,3.623,1.279),(.2,.03,.34),ink,.012)
for i in [-1,1]:rod((-.33+i*.046,3.58,1.19),(-.33+i*.046,3.61,1.19),.029,red if i>0 else iv,N=32)
label((-.33,3.606,1.34),'III',.088,iv)
for x in [-2.35,2.62]:
 box((x,-7.22,1.62),(3,.2,3.24),wall)
 for i in range(4):
  box((x+(i-1.5)*.61,-7.097,1.42),(.58,.07,2.63),iv,.032)
  box((x+(i-1.5)*.61,-7.046,1.62),(.413,.044,1.8),jade,.02)
box((.135,-7.22,2.91),(2,.19,1),iv)
for x in [-.962,1.232]:box((x,-11,1.37),(.204,7.55,2.74),wall)
box((.13,-11,2.77),(2.33,8,.14),wall);box((.14,-14.66,1.3),(2.4,.1,2.6),sky)
box((.14,-12.2,-.064),(2.35,4.4,.128),fl)
for j in range(5):
 y=-7.89-1.43*j;ball((.134,y,2.45),(.133,.133,.157),white);cyl((.134,y,2.616),.098,.172,bronze)
 for x in [-.816,1.086]:box((x,y,1.15),(.128,.123,2.3),jade,.021)
active=group('04 • Seats')
for j in range(8):
 y=3.125-j*.73
 path=[(2.301,.416),(2.32,.444),(2.356,.456),(2.451,.444),(2.58,.427),(2.69,.43),(2.744,.44),(2.79,.47),(2.823,.51),(2.836,.56),(2.842,.64),(2.849,.728),(2.868,.811),(2.908,.872),(2.937,.89)]
 v=[]
 for i,(x,z) in enumerate(path):
  for k in range(13):
   u=(k-6)/6;v.append((x-u*u*.017*(i>6),y+u*(.255-(.032 if i in [0,14] else .009 if i in [1,13] else 0)),z+.022*u*u*(i<8)))
 chair=mesh('Bent shell',v,[(i,i+1,i+14,i+13) for i in range(len(v)-13) if i%13<12],pale,(0,0,0),smooth=True)
 chair.modifiers.new('Steam','SUBSURF').render_levels=2
 mod=chair.modifiers.new('Plywood','SOLIDIFY');mod.thickness=.024;mod.offset=1
 chair.data.materials.append(wood);mod.material_offset_rim=1
 mod=chair.modifiers.new('Soft edge','BEVEL');mod.width=.005;mod.segments=3
 for u in [-1,1]:
  t=y+u*.174
  tube([(2.792,t,.393),(2.439,t,.393)]+[(2.439-.081*sin(a*pi/20),t,.312+.081*cos(a*pi/20)) for a in range(1,11)]+[(2.358,t,.112)]+[(2.439-.081*cos(a*pi/20),t,.112-.081*sin(a*pi/20)) for a in range(1,11)]+[(2.799,t,.031),(2.818,t,.042),(2.818,t,.371),(2.792,t,.393)],.017,steel,'Sled')
  for x in [2.443,2.77]:
   cyl((x,t,.012),.029,.024,black,N=20);cyl((x,t,.406),.023,.036,bronze,N=20)
  rod((2.82,t,.566),(2.862,t,.566),.013,bronze,N=20)
 box((1.94,y,.0008),(.844,.017,.0016),gold)
 cyl((1.929,y,.002),.086,.003,gold);cyl((1.929,y,.004),.073,.002,bronze)
 label((1.929,y,.0055),str(j+1),.115,iv).rotation_euler.x=0
active=group('05 • Split flap')
housing=obj('Clock',None,(-.993,-2.516,2.036));housing.rotation_euler.z=.56
def mount(o):o.parent=housing;return o
mount(extrude((0,0,0),roundrect(1.054,.706,.235),.297,jade,'Case',.044,True))
mount(frame((0,-.151,0),.952,.622,.191,.008,rim));mount(frame((0,0,0),1.053,.706,.234,.003,bronze))
mount(extrude((0,.156,0),roundrect(.479,.31,.047),.025,ink,'Access',.012,True))
for i in [-1,1]:
 for j in [-1,1]:
  mount(rod((i*.348,-.16,j*.226),(i*.348,-.135,j*.226),.012,gold,N=20))
  mount(box((i*.348,-.161,j*.226),(.015,.002,.003),black))
  mount(rod((i*.208,.164,j*.123),(i*.208,.172,j*.123),.009,gold))
 for dx in [-.03,.03]:
  x=i*.223+dx
  mount(cyl((x,0,1.078),.015,1.495,steel,N=28));mount(cyl((x,0,.367),.028,.064,gold,N=24))
 x=.157*i
 mount(box((x,-.157,0),(.312,.032,.452),ink,.015))
 for u in [-1,1]:
  mount(box((x,-.178,u*.106),(.289,.016,.207),black,.007,'Leaf'))
  mount(rod((x+u*.133,-.19,0),(x+u*.154,-.19,0),.031,gold,N=32))
 # blank upper shutter rotates down to expose the lit pair
 flap=mount(obj('Shutter',None,(x,-.201,0)))
 o=box((0,0,.105),(.27,.006,.201),black,.002);o.parent=flap
 for f,a in [(120,0),(121,1.62),(123,pi)]:
  flap.rotation_euler.x=a;flap.keyframe_insert('rotation_euler',frame=f)
 for o in [flap.children[0]]:
  for f,h in [(122,False),(123,True)]:o.hide_render=h;o.keyframe_insert('hide_render',frame=f)
 o=mount(label((x,-.188,0),'1' if i<0 else '7',.487,call))
 for f,h in [(120,True),(121,False)]:o.hide_render=h;o.keyframe_insert('hide_render',frame=f)
 mount(box((x,-.191,0),(.27,.003,.005),ink))
for j in range(0):mount(box((-.119+.03*j,.17,0),(.01,.006,.103),bronze,.002))
active=group('06 • Counter')
cx=-1.875;cy=-1.467
def arc(r):return [(cx+r*cos(i*pi/112),cy+r*sin(i*pi/112)) for i in range(-56,35)]
def desk(r,h,d,m):
 pts=arc(r)+[(-1.46-.07*(r-1),-.60),(-1.46-.07*(r-1),-1.87+.1*(r-1)),(-3.535-.01*r,-1.87+.1*(r-1)),(-3.535-.01*r,cy-r)]
 return extrude((0,0,h),pts,d,m,'Reception',.009)
desk(1.036,.33,.646,wood);desk(1.08,.806,.314,iv);desk(1.091,.977,.039,jade);desk(1.06,.044,.08,bronze)
for h,r in [(.966,1.092),(.992,1.093),(.655,1.079)]:
 tube([(-3.535,cy-r,h)]+[(x,y,h) for x,y in arc(r)],.012,steel if h>.9 else gold)
oak=[mat('Slat',c,.37,grain=36) for c in ('b57946','945128','c58851','a96032')]
for i in range(73):
 a=-pi/2+i*.0347
 box((cx+1.04*cos(a),cy+1.04*sin(a),.363),(.038,.035,.565),random.choice(oak),.007,'Reed',a)
for i in range(1,46):box((cx-i*.036,cy-1.04,.363),(.035,.038,.565),random.choice(oak),.007,'Reed')
for j in range(115):
 a=random.uniform(-1.57,.6);z=.664+random.random()**5*.245
 ball((cx+1.08*cos(a),cy+1.08*sin(a),z),(.004,.008,.003),wood,'Chip')
for i in range(3):
 for j in range(4):
  x=-3.19+i*.562;z=.16+j*.213
  box((x,-1.859,z),(.553,.032,.207),iv,.011)
  rod((x-.078,-1.817,z+.02),(x+.078,-1.817,z+.02),.01,bronze)
  for u in [-1,1]:rod((x+u*.077,-1.817,z+.02),(x+u*.077,-1.849,z+.02),.009,bronze)
box((-1.919,-1.99,1.181),(1.478,.161,.367),iv,.056,'Ledger')
for i in range(10):
 for j in range(3):
  x=-2.539+i*.139;z=1.064+j*.105
  box((x,-2.071,z),(.132,.014,.099),wood,.005)
  box((x,-2.082,z),(.121,.01,.085),bronze)
  for k in range(random.randint(0,8)):
   box((x+random.uniform(-.006,.006),-2.096,z-.038+k*.006),(.105,.052,.0055),paper if j<2 else iv,az=random.uniform(-.07,.07))
for j in range(6):
 x=-2.491+j*.23
 box((x,-1.906,1.18),(.21,.021,.271),wood,.007)
 box((x,-1.894,1.233),(.137,.013,.049),bronze,.005)
 label((x,-1.885,1.233),str(j+11),.042,paper,pi)
active=group('07 • Register')
brown=mat('Bakelite','472625',.264,grain=53)
def till(x,y,z,angle):
 parent=obj('Adding machine',None,(x,y,z));parent.rotation_euler.z=angle
 def item(o):o.parent=parent;return o
 item(box((0,0,.044),(.426,.355,.084),brown,.02))
 item(box((0,.079,.138),(.412,.188,.195),brown,.026))
 item(box((0,-.079,.105),(.385,.219,.088),brown,.016)).rotation_euler.x=.396
 item(box((0,-.017,.204),(.281,.022,.045),gold,.007))
 item(box((0,-.031,.204),(.256,.008,.033),black,.002));item(label((0,-.037,.204),'0 0 4 8 6',.029,iv))
 for i in range(8):
  for j in range(4):
   p=(-.15+i*.043,-.156+j*.041,.096+j*.0171)
   item(cyl(p,.012,.058,black,N=12))
   item(cyl((p[0],p[1],p[2]+.032),.0165,.01,iv if i<7 else red,N=20))
 for i in [-1,1]:
  for j in range(7):item(box((.206*i,.018+j*.017,.148),(.006,.007,.109),black,.002))
 item(cyl((0,.082,.242),.063,.018,bronze))
till(-1.61,-2.287,.997,.77)
till(-1.917,-1.673,.997,pi)
box((-1.924,-1.688,.976),(.563,.392,.043),jade,.015)
x=-1.09;y=-2.065
for u in [-1,1]:
 box((x+.063*u,y,1.041),(.009,.03,.089),gold,.004)
rod((x-.088,y,1.079),(x+.087,y,1.079),.013,gold)
rod((x-.052,y,1.079),(x+.052,y,1.079),.061,paper,N=48)
for i in range(5):ring((x+.0524,y,1.079),.015+.01*i,.0005,wood,N=32).rotation_euler.y=pi/2
v=[];f=[]
for i in range(41):
 t=i/40;yy=y-.238*t;z=1.142-.128*(min(1,t*1.4)**2*(3-2*min(1,t*1.4)))-.056*max(0,t*7-6)**2
 for j,dx in enumerate([-.052,-.043,-.036,.036,.043,.052]):
  v.append((x+dx,yy,z));a=i*6+j
  if i and j and (j not in [2,4] or i%4<2):f.append((a-7,a-6,a,a-1))
o=mesh('Perforation',v,f,paper,(0,0,0),smooth=True);o.modifiers.new('Stock','SOLIDIFY').thickness=.001
lathe((-1.9,-2.424,.997),[(.053,.053,0),(.053,.053,.011),(.046,.046,.015),(.043,.043,.046),(.036,.036,.058),(.019,.019,.071),(.007,.007,.073),(.006,.006,.088),(.015,.015,.09),(.015,.015,.094)],gold)
active=group('08 • Sterile cart')
def trolley():
 cart=obj('Trolley',None)
 def part(o):o.parent=cart;return o
 for x in [-.27,.27]:
  for y in [.12,.76]:
   part(rod((x,y,.071),(x,y,.979),.014,steel))
   part(ring((x,y,.071),.052,.019,black,N=24)).rotation_euler.y=pi/2
   part(rod((x-.016,y,.071),(x+.016,y,.071),.044,steel,N=28))
   part(box((x+.023,y,.112),(.013,.062,.096),bronze,.006))
  part(rod((x,.12,.976),(x,0,1.046),.018,steel))
 part(rod((-.276,0,1.046),(.276,0,1.046),.009,black,'Handle'))
 for z in [.198,.53,.918]:
  part(box((0,.44,z),(.596,.736,.039),steel,.012))
  part(tube([(x,.44+y,z+.099) for x,y in roundrect(.569,.694,.04)],.009,bronze,loop=True))
  for i in [-1,1] if z<.9 else [0]:
   x=i*.123;w=.216 if i else .36
   part(box((x,.44,z+.113),(w,.465,.185),steel,.019))
   part(box((x,.44,z+.213),(w+.005,.473,.023),bronze,.008))
   for u in [-1,1]:
    part(box((x+u*w*.501,.44,z+.127),(.008,.09,.043),bronze,.003))
    part(box((x,.44+u*.235,z+.127),(.051,.011,.06),gold,.006))
 return cart
park=trolley();park.location=(-.641,2.968,0);park.rotation_euler.z=1.267
active=group('09 • Light')
for y in [-4.3,.36,2.4]:
 light((-3.593,y,2.339),(.76,y+.38,1.25),96,3.12,(1,.804,.642))
 light((.52,y,3.224),(.52,y,.1),24,2.26,(1,.738,.514))
light((1.38,-5.91,2.186),(-.9,-1.8,1.4),83,3.44,(.78,.86,1))
light((.1,-9.3,2.56),(.1,-6.42,.1),96,2,(1,.73,.52))
sunlight=D.lights.new('Dawn','SUN');sunlight.energy=22;sunlight.color=(1,.567,.312);sunlight.angle=.014
obj('Dawn',sunlight).rotation_euler=V((1,.655,-.405)).to_track_quat('-Z','Y').to_euler()
s.world=D.worlds.new('Mist');s.world.color=(.34,.423,.56)
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=4;s.cycles.use_denoising=True;s.cycles.sample_clamp_indirect=5
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.77
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
for n,x,y,z in [('empty',0,-6.12,1.49),('west',-.34,-6.05,1.49),('east',.34,-6.05,1.49),('low',0,-6,1.32),('blind',.085,-6.1,1.46),('edge',-.205,-6.1,1.42),('wide',0,-6.12,1.49)]:
 camera(n,(x,y,z),(0,.76,1.256),26.2)
camera('reverse',(1.283,3.452,1.57),(-.43,-2.65,1.352),24)
camera('register',(-.88,-3.34,1.385),(-1.384,-2.237,1.117),50)
camera('seats',(.57,-3.49,1.14),(2.63,-1.57,.69),42)
camera('sign',(-.28,-4.03,1.91),(-.934,-2.56,1.976),42)
light((3.635,-1.51,2.796),(3.345,-.939,1.7),48,2.19,(1,.788,.619))
light((1.06,2.199,2.835),(1.39,3.628,1.4),36,1.501,(1,.819,.625))
light((1.923,-1.877,2.691),(2.819,.36,1.124),41,2.306,(.81,.912,1))
box((-.302,4.13,2.967),(7.431,.064,.681),sky)
for x in [2.826,-1.226]:box((x,5.47,1.604),(.18,3.5,3.208),wall)
box((.823,7,1.514),(4,.19,3.028),wall)
box((1,5.62,-.067),(4.354,3.83,.134),iv)
s.camera=D.objects['empty']
active=group('10 • Ward')
exec(open('src/ward.py').read())
for o in active.objects:o.location.x+=1.796

active=group('11 • Entry')
for j in range(7):box((-.798+j*.303,-14.586,1.32),(.03,.037,2.58),bronze)
for z in [.77,1.542,2.293]:box((.132,-14.572,z),(2.1,.054,.041),bronze)
box((.109,-14.441,.337),(2.08,.137,.674),wall)
