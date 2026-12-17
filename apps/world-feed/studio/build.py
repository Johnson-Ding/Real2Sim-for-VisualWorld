"""Run from examples/voyage with blender -b --factory-startup -P studio/build.py -- garden."""
import bpy,sys,os,math,random,struct,gzip,json,base64
from mathutils import Vector,Matrix
from math import cos,sin,pi
from pathlib import Path
from collections import defaultdict
W=sys.argv[sys.argv.index('--')+1]
garden=W=='garden';market=W=='market';bank=W=='bank'
OUT=Path(os.environ['OUT']); E=Path('evidence/hd').resolve()
random.seed(5902); R=random.uniform; pick=random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.unit_settings.system='METRIC'
V=Vector
def pos(x,y,z):return V((x,-z,y))
def axis(a,ang):return Matrix.Rotation(ang,3,a)
layers=defaultdict(lambda:[[],[],[],[],[]])
section='Ground'
def part(vs,fs,c,smooth=False,uv=(1,1)):
    v,f,m,t,n=layers[section]; k=len(v);v.extend(vs)
    for j,face in enumerate(fs):
        f.append(tuple(i+k for i in face)); m.append(c);n.append(smooth)
        w,h=uv
        t.extend([(0,0),(w,0),(w,h),(0,h)][:len(face)])
def box(x,y,z,w,h,d,c,turn=0,slope=0,uv=(1,1),pitch=0):
    rot=axis('Z',turn)@axis('Y',-slope)@axis('X',pitch)
    ctr=pos(x,y,z)
    part([ctr+rot@pos(i*w/2,j*h/2,k*d/2) for k in (1,-1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
        [(0,1,2,3),(5,4,7,6),(1,5,6,2),(4,0,3,7),(3,2,6,7),(4,5,1,0)],c,uv=uv)
def blade(p,u,b,c):
    part([p-u,p+u,p+u+b,p-u+b],[(0,1,2,3)],c)
def rings(rows,n,c,rot=Matrix.Identity(3),p=V((0,0,0)),s=True):
    vs=[];fs=[]
    for j,(z,r) in enumerate(rows):
        for i in range(n):
            a=2*pi*i/n
            vs.append(p+rot@V((r*cos(a),r*sin(a),z)))
            k=j*n+i;l=j*n+(i+1)%n
            if j:fs.append((k-n,l-n,l,k))
    for i in range(1,n-1 if c!='594334' else 1):
        k=len(vs)-n;fs.extend([(0,i+1,i),(k,k+i,k+i+1)])
    part(vs,fs,c,s)
def pole(x,y,z,r,h,c,n=12):
    rings([(0,r),(h,r)],n,c,p=pos(x,y,z),s=False)
def rail(a,b,r,c,r2=None,n=8):
    p=pos(*a);d=pos(*b)-p
    rings([(0,r),(d.length,r2 or r)],n,c,d.to_track_quat('Z','Y').to_matrix(),p,False)
def orb(x,y,z,r,c,scale=1,n=10):
    rings([(r*sin(a)*scale,r*cos(a)) for a in [-1.42,-.98,-.55,0,.55,.98,1.42]],n,c,p=pos(x,y,z))
def board(x,y,z,w,h,c,ang=0):
    box(x,y,z,w+.055,h+.055,.071,brass,ang)
    blade(pos(x,y,z)+pos(.039*sin(ang),-h/2,.039*cos(ang)),pos(w/2*cos(ang),0,-w/2*sin(ang)),pos(0,h,0),c)
iron='183833' if market else '303632'; brass='b98b4e'; cream='eee3c7';lit='glow'; glass='glass'
def front(x,z,a,w,title,levels):
    global section
    section='Facade '+title+' '+str(x)
    def at(u,v):return x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v
    def wall(u,y,v,b,h,d,c,uv=(1,1)):
        X,Z=at(u,v);box(X,y,Z,b,h,d,c,a,uv=uv)
    tall=3.65*levels
    wall(0,tall/2,-2.25,w,tall,1.2,'stone' if garden else 'brick',(w/2.8,tall/2.8))
    for j in range(levels):
        y=j*3.65
        wall(0,y+3.51,-.45,w+.08,.26,3.94,'d3cbbb' if garden else '704334')
        wall(0,y+3.37,1.42,w+.05,.092,.15,iron)
        wall(0,y+3.21,.6,w-.22,.039,.064,lit)
        for i in range(int(w/1.5)):
            u=i*1.5-w/2+.75
            wall(u,y+1.695,0,1.49,3.38,.04,glass if j==0 or garden else pick(['48616b','415361','778887']))
            wall(u-.748,y+1.693,.054,.058,3.39,.109,iron)
            wall(u,y+2.72,.081,1.489,.043,.083,iron)
            if i%2==0:
                wall(u-.69,y+1.735,.76,.144 if garden else .37,3.42,1.14,'c8c1b2' if garden else 'brick',(1,2))
            if j:
                if garden:
                    wall(u,y+.51,.66,1.498,.966,.025,'729294')
                    wall(u,y+1.044,.662,1.499,.047,.055,iron)
                for l in range(random.randrange(3,10)):
                    wall(u,y+3.28-l*.104,-.213,1.432,.073,.093,'cab9a2')
            else:
                wall(u,y+1.4,-1.44,1.49,2.8,.3,'463226')
                for l in range(4):
                    wall(u,.35+l*.56,-1.16,1.46,.066,.415,'oak')
                    for b in range(9):
                        h=R(.26,.48)
                        wall(u-.64+b*.16,.38+l*.56+h/2,-1.125,.145,h,.3,pick(palette))
    wall(0,3.383,1.51,3.44,.139,.27,iron)
    X,Z=at(0,1.61)
    board(X,3.15,Z,3.54,.88,title,a)
palette=['b35b37','363d39','e6c28c','9d3024','526e6b','c89139','eee5d7']
box(6 if bank else 0,-.17,0,18.8 if bank else 38,.34,42,'setts' if market else 'pave',uv=(6 if bank else 10,11))
front(4.5 if bank else 0,-16.5,0,15 if bank else 24,'florist' if market else 'gallery' if bank else 'art',3 if not garden else 5)
front(7.9,-5,-pi/2,15,'coffee',3 if market else 4)
front(7.94,10.12,-pi/2,15,'atelier' if not bank else 'books',3)
if not bank:front(-9,1.262,pi/2,27,'produce' if market else 'gallery',3)
section='Coffee kiosk'
box(4.58,.84,-5,1.16,1.68,.14,'oak')
board(4.58,.865,-4.91,1.025,1.46,'menu')
for y in [.1,1.57]:box(4.59,y,-5.134,1.25,.12,.133,brass)
def tree(x,z,s):
    global section
    section='Plane tree '+str(z)
    pole(x,.0,z,1.13,.355,'ada594',36);pole(x,.349,z,1.05,.08,'516336',36)
    def P(u,y,v):return (x+u*s,y*s,z+v*s)
    bark='594334'
    rail(P(0,.28,0),P(.13,3.5,.12),.177*s,bark,.063*s,11)
    for i in range(16):
        a=2.4*i;d=R(.68,2.32);h=R(3.1,6.05)
        p=P(.06,R(1.3,3.33),.06)
        q=P(d*cos(a)*.63,h*.63,d*sin(a)*.57)
        top=P(d*cos(a),h,d*sin(a))
        rail(p,q,.073*s,bark,.048*s);rail(q,top,.049*s,bark,.018*s)
        for j in range(11):
            ang=R(0,2*pi);k=R(.4,.99)
            tip=tuple(b+R(-.88,.88)*s for b in top)
            rail(tuple(V(top).lerp(V(q),.0136*j)),tip,.016*s,bark,.006*s,5)
            for b in [ang,ang+1.57,ang+3.14]:
                blade(pos(*tip),pos(.72*k*s*cos(b),.09*k*s,.72*k*s*sin(b)),pos(-sin(b)*k*s,R(.23,1.17)*s,cos(b)*k*s),'spray')
    for i in range(36):
        a=i*2.4
        blade(pos(x+.69*sin(a),.4,z+.69*cos(a)),pos(.36*cos(a),0,-.36*sin(a)),pos(.27*sin(a),R(.32,.82),.27*cos(a)),'spray')
if not market:
    tree(5.17,10.84,1.24);tree(4.59,-10.58,1.13)
if garden:
    tree(-6.49,6.1,1.49);tree(-5.57,-4.43,1.22);tree(-4.65,-11.33,.9)
    section='Reflecting garden'
    box(-3.895,.047,2,4.66,.054,15.08,'water')
    for x in [-6.23,-1.56]:
        box(x,.062,2,.146,.135,15.29,'635f53')
        box(x,.134,2,.125,.018,15.245,'bcb4a6')
    pole(-3.85,.06,-.9,.945,.314,'cfc7b6',64);pole(-3.85,.37,-.9,.867,.063,'584f43',64)
    for j in range(2):
        vs=[];fs=[]
        for i in range(96):
            t=2*pi*i/96
            for k in range(16):
                a=k*pi/8;r=1.05+.124*cos(a)
                vs.append(pos(-3.85,1.587,-.9)+axis('Z',j*1.18-.12)@axis('X',.26)@pos(r*cos(t),r*sin(t),.125*sin(a)))
                u=i*16+k;v=i*16+(k+1)%16
                fs.append((u,(u+16)%1536,(v+16)%1536,v))
        part(vs,fs,'vermilion',True)
if market:
    section='Market trusses'
    for i in range(10):
        z=14-i*3.25-(1.6 if i==6 else 0)
        box(0,5.69,z,11.72,.115,.149,iron)
        for side in [-1,1]:
            x=side*5.81
            pole(x,.101,z,.135,5.64,iron)
            for y,r,h in [(0,.248,.54),(.54,.2,.08),(3.9,.17,.17),(5.43,.208,.195)]:
                pole(x,y+.007,z,r,h,brass if y==3.9 else '235043')
            rail((x,3.79,z),(side*3.26,5.7,z),.079,iron)
            rail((x,5.65,z),(0,8.54,z),.112,iron)
            for k in range(6):
                X=side*k*.96
                rail((X,8.54-k*.477,z+side*.028),(X+side*.96,5.69,z+side*.028),.037,iron)
                if k: rail((X,8.54-k*.477,z),(X,5.69,z),.038,iron)
            rail((side*3.64,5.67,z),(side*3.64,4.585,z),.024,iron)
            pole(side*3.64,4.61,z,.13,.134,brass)
            orb(side*3.64,4.46,z,.189,lit)
        rail((0,5.7,z),(0,8.57,z),.064,iron)
    for i in range(-8,9):
        x=i*.72
        box(x,8.55-abs(x)*.495,.12,.077,.093,31,iron)
    for side in [-1,1]:
        box(side*2.88,7.21,.12,6.46,.04,31,'skylight',slope=-side*.46)
    for x in [-2.23,2.23]:rail((x,5.68,-2.25),(x,4.44,-2.25),.025,brass)
    board(0,4.02,-2.24,5.93,1.48,'borough')
def stall(x,z,title,col):
    global section
    section='Stall '+str(z)
    for sign in [-1,1]:
        for edge in [-1,1]:
            pole(x+1.48*sign,-.012,z+edge*.966,.051,2.715,'704125')
        box(x,2.57,z+sign*1.06,3.422,.104,.184,'oak')
        box(x,2.835,z+sign*.62,3.52,.072,1.36,cream,pitch=sign*.416)
    for i in range(12):
        X=x-1.65+.3*i
        if i%2:
            for s in [-1,1]:box(X,2.871,z+s*.638,.289,.038,1.354,col,pitch=s*.416)
        box(X,2.426,z+1.265,.299,.316,.052,col if i%2 else cream)
        rail((X,2.272,z+1.23),(X,2.272,z+1.299),.148,col if i%2 else cream,n=18)
    board(x,2.51,z+1.346,2.23,.557,title)
    box(x,.406,z+.612,2.946,.812,.937,'oak')
    box(x,.844,z+.636,3.116,.098,1.12,'oak')
    for i in range(19):
        box(x-1.395+i*.155,.415,z+1.097,.148,.77,.061,'oak')
    for y in [.143,.695]:
        box(x,y,z+1.141,2.992,.069,.055,'572e1c')
        for i in range(6):orb(x-1.375+i*.55,y,z+1.172,.021,brass,n=7)
    for i in range(7):
        X=x-1.3+.43*i
        pole(X,1.986,z+.38,.011,.808,iron,6)
        orb(X,1.96,z+.38,.062,lit,1.24)
    if title=='orchard':
        for i,c in enumerate(['bd2922','f69b20','a4b635','d84823']):
            X=x-1.1+i*.727
            for s in [-1,1]:
                box(X+s*.345,1.009,z+.67,.039,.255,.872,'oak')
                box(X,1.028,z+.66+s*.43,.674,.129,.045,'oak')
            for j in range(5):
                for k in range(5):
                    Y=1.092+.045*(2-abs(2-j))+.046*k
                    X1=X-.26+j*.13+R(-.018,.018);Z=z+.986-k*.157
                    orb(X1,Y,Z,.086,c,R(.91,1.11),8)
                    rail((X1,Y+.059,Z),(X1+.025,Y+.115,Z),.007,'3b4924',n=5)
                    if k%2==0:blade(pos(X1,Y+.08,Z),pos(0,.032,.012),pos(-.102,.064,0),'4e7425')
            box(X,1.196,z+1.13,.268,.178,.024,'253633',pitch=-.19)
            pole(X,1.06,z+1.116,.018,.189,'4c3825')
            blade(pos(X,1.115,z+1.135),pos(.132,0,0),pos(0,.166,.032),'price'+str(i))
    elif title=='books':
        for j in range(10):
            h=R(.31,.47)
            box(x+.07+j*.123,.89+h/2,z+.737,.108,h,.303,pick(palette))
            box(x+.07+j*.123,.977,z+.891,.106,.018,.015,brass)
    elif title=='bakery':
        for j in range(6):
            X=x+.057+j*.214
            orb(X,.993,z+.75,.108,'b86226',1.1)
            for k in range(6):orb(X,1.0,z+.632-.078*k,.11,'de8f40',.93)
    else:
        for j in range(5):
            X=x+.11+j*.268;h=R(.27,.485)
            rings([(0,.081),(.124,.128),(.203,.11),(h-.058,.058),(h,.062)],20,pick(palette),p=pos(X,.886,z+.854))
stall(3.81,4,'bakery' if market else 'books' if bank else 'atelier','a13222' if market else '244556' if bank else 'd6c6a5')
if market:
    stall(-4,-1,'orchard','aa3225');stall(-4,6,'orchard','2b6244');stall(-4,-8,'orchard','b44526')
if bank:
    section='Thames'
    box(-26,-.354,0,45.4,.224,88,'water')
    box(-3.353,.025,.3,.27,.324,40.12,'a8977b')
    for i in range(-16,20):
        pole(-3.338,.177,i,.048,1.009,iron)
        pole(-3.338,.968,i,.061,.085,brass)
        if i%4==0:
            pole(-3.338,.182,i,.106,.194,iron)
            orb(-3.338,1.228,i,.087,brass)
    for y in [.41,.68,1.126]:box(-3.34,y,1.5,.092 if y>1 else .035,.077 if y>1 else .043,35.15,iron)
    section='Bridge'
    blue='167092';dark='254456'
    box(-26,2.58,-15,46,.391,3.77,dark)
    box(-26,2.87,-13.118,46,.226,.19,blue)
    box(-26,3.323,-13.105,46,.064,.115,cream)
    for i in range(100):box(-3.2-i*.45,3.106,-13.11,.048,.462,.05,'c7d9d7')
    for x in [-12.6,-36]:
        box(x,.68,-15,4.64,2.376,5.68,'stone',uv=(2,1))
        box(x,1.977,-15,4.82,.324,5.85,'6a6257')
        box(x,2.23,-15,4.48,.31,5.45,'stone')
        box(x,8.239,-15,3.978,4.799,4.57,'stone',uv=(2,2))
        for q in [-1,1]:
            X=x+1.594*q
            box(X,6.67,-15,.932,8.957,4.885,'stone',uv=(1,4))
            for k in [-1,1]:
                Z=-15+k*2.34
                pole(X,2.42,Z,.494,8.98,'dac9ab',8)
                pole(X,11.35,Z,.562,.271,'b69672',8)
                rings([(0,.557),(1.855,.046)],8,dark,p=pos(X,11.617,Z),s=False)
                orb(X,13.47,Z,.087,brass)
        for h in [6.146,8.978,10.558]:
            box(x,h,-15,4.43,.186,5.135,'aa8b67')
        for i in range(5):
            X=x-.897+i*.452
            for h in [7.514,9.731]:
                box(X,h,-12.686,.247,1.24 if h<9 else .827,.074,dark)
                box(X,h,-12.626,.041,1.268 if h<9 else .845,.048,cream)
        rings([(0,2.32),(2.88,.117)],4,dark,axis('Z',pi/4),pos(x,10.63,-15),False)
        pole(x,13.39,-15,.035,1.45,brass)
        box(x+.512,14.52,-15,1.016,.583,.045,'b83123')
    box(-24.3,9.19,-15,20.22,.391,1.72,blue)
    box(-24.3,9.92,-15,20.22,.21,1.748,dark)
    for i in range(38):
        X=-34.14+i*.531
        rail((X,9.356,-14.2),(X+.527,9.865,-14.2),.046,cream)
    for a,b,ha,hb in [(-48,-36,3,8.64),(-36,-12.6,8.64,8.64),(-12.6,-3,8.64,3)]:
        def cable(t):return (a+(b-a)*t,ha+(hb-ha)*t-(16 if ha==hb else 7)*t*(1-t),-12.94)
        for i in range(24):
            P=cable(i/24);Q=cable((i+1)/24)
            rail(P,Q,.122,blue)
            if i%2==0:rail(P,(P[0],2.884,-13.05),.042,cream)
    for x in [-12.6,-36]:
        for s in [-1,1]:
            for i in range(5):
                Z=-16.51+i*.754
                for h in [7.5,9.77]:
                    box(x+s*1.998,h,Z,.059,1.24 if h<9 else .827,.363,dark)
                    box(x+s*2.034,h,Z,.049,1.269 if h<9 else .854,.058,cream)
            for i in range(9):
                box(x+s*2.164,10.946,-16.86+i*.465,.27,.532,.262,'d8c399')
        for i in range(7):box(x-1.4+i*.466,10.851,-12.79,.23,.444,.24,'cdb995')
        for s in [-1,1]:
            rail((x+s*1.22,4.87,-12.713),(x,6.035,-12.713),.169,'bda77d')
    layers['Bridge'][0][:]=[v+pos(-3,0,-7) for v in layers['Bridge'][0]]
    section='Bridge landing'
    box(-3.625,1.093,-22,6.9,3.18,5.87,'stone',uv=(3,2))
    box(-3.625,2.753,-22,7.102,.253,6.034,'81634f')
    box(-5.73,2.912,-19.144,.75,.72,.771,'aca18c')
    box(-5.74,3.313,-19.144,.848,.128,.865,cream)
    box(-20.203,-.131,-40.47,55,.914,6.432,'stone',uv=(26,1))
    for j in range(11):
        X=-44.6+j*4.59
        h=[9,11,10,13,15,12,9,11,8,12,9][j]
        box(X,h/2,-40,4.56,h,4.987,'brick' if j%3 else 'stone',uv=(2.3,h/2))
        box(X,h+.079,-40,4.636,.263,5.257,'564742')
        box(X-1.232,h+.621,-40,.476,1.14,.605,'684434')
        for k in range((h-1)//2):
            for t in range(3):
                box(X+(t-1)*1.454,1.562+k*2,-37.49,.877,1.393,.135,'455668')
                box(X+(t-1)*1.454,.827+k*2,-37.477,.987,.136,.183,'d0b496')
    section='South bank warehouses'
    for j in range(12):
        Z=j*6-36;h=random.randint(3,6)
        box(-50,h*1.62-.424,Z,6.18,h*3.24,5.962,'brick',pi/2,uv=(3,h))
        box(-50,h*3.24-.318,Z,6.36,.316,6.119,'6c635b')
        for i in range(h):
            for q in range(4):
                box(-46.878,i*3.24+1.596,Z-2.185+q*1.464,.127,1.94,.95,pick(['48555a','344049','748a97']))
                box(-46.87,i*3.24+.614,Z-2.185+q*1.464,.252,.12,1.105,'dcc9af')
    section='River launch'
    for y,w,h,d,c in [(-.129,2.36,.638,6.14,dark),(.219,2.42,.148,6.21,cream),(.389,1.873,.258,4.74,'b43529'),(.822,1.847,.69,4.67,'48788c'),(1.23,2.029,.133,4.923,cream)]:
        box(-10.58,y,-5.332,w,h,d,c)
    for k in range(6):box(-9.638,.815,-7.532+.883*k,.074,.735,.062,cream)
materials={};textures={}
def mat(c):
    if c in materials:return materials[c]
    m=bpy.data.materials.new(c);materials[c]=m
    nt=m.node_tree
    bs=next(q for q in nt.nodes if q.type=='BSDF_PRINCIPLED')
    col={'glass':'91b9c3','water':'43787e','vermilion':'db3416','glow':'ffdd9b','skylight':'c7dfe4'}.get(c,c)
    if list(Path('studio/maps').glob(c+'.*')):
        path=next(Path('studio/maps').glob(c+'.*')).resolve()
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(path));tex.image.pack()
        textures[c]=path
        tex.location=(-445,285);nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        if c=='spray':nt.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
        if c in ['oak','brick','stone','setts','pave']:
            bump=nt.nodes.new('ShaderNodeBump');bump.location=(-246,-317)
            bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.014
            height=nt.nodes.new('ShaderNodeTexImage');height.image=tex.image.copy();height.image.colorspace_settings.name='Non-Color';height.location=(-545,-224)
            nt.links.new(height.outputs['Color'],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal'])
    else:
        m.diffuse_color=tuple((int(col[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        bs.inputs['Base Color'].default_value=m.diffuse_color
    if c in ('glass','water','skylight','vermilion',brass,iron,lit):
        bs.inputs['Roughness'].default_value=.063 if c in ('glass','water') else .249
        if c in ('glass','skylight'):
            bs.inputs['Alpha'].default_value=.245
            bs.inputs['Transmission Weight'].default_value=.68
        elif c==lit:
            bs.inputs['Emission Color'].default_value=m.diffuse_color;bs.inputs['Emission Strength'].default_value=2
        else:bs.inputs['Metallic'].default_value=.79 if c=='water' else .47
    return m
for name,(vs,fs,cs,uv,smooth) in layers.items():
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs)
    obj=bpy.data.objects.new(name,me);sc.collection.objects.link(obj)
    palette=list(dict.fromkeys(cs))
    for c in palette:me.materials.append(mat(c))
    me.polygons.foreach_set('material_index',[palette.index(c) for c in cs])
    me.polygons.foreach_set('use_smooth',smooth)
    me.uv_layers.new().data.foreach_set('uv',[a for pt in uv for a in pt]);me.update()
sc.world=bpy.data.worlds.new('Sky');sc.world.color=(.6,.77,.96)
bg=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.66,.82,1.,1);bg.inputs[1].default_value=1.16
sun=bpy.data.lights.new('Afternoon','SUN');sun.energy=3.38;sun.angle=.075;sun.color=(1,.86,.68)
ob=bpy.data.objects.new('Afternoon',sun);sc.collection.objects.link(ob)
ob.location=pos(-8,19,11);ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Harness');cam.sensor_fit='VERTICAL';cam.lens=cam.sensor_height/(2*math.tan(math.radians(37)))
sc.camera=bpy.data.objects.new('Harness',cam);sc.collection.objects.link(sc.camera)
if not bank:
    fill=bpy.data.lights.new('Courtyard bounce','AREA');fill.energy=530;fill.shape='DISK';fill.size=5
    fill.color=(1,.88,.73);o=bpy.data.objects.new('Courtyard bounce',fill);sc.collection.objects.link(o)
    o.location=pos(0,4,4);o.rotation_euler=(pos(-3.65,1,0)-o.location).to_track_quat('-Z','Y').to_euler()
sc.camera.location=pos(-.759,1.72,4.3)
sc.camera.rotation_euler=(pos(-3.3,1.05,0)-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.cycles.max_bounces=7;sc.cycles.transparent_max_bounces=18
sc.cycles.sample_clamp_indirect=6
sc.render.resolution_x=540;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='METAL';pref.refresh_devices()
for d in pref.devices:d.use=d.type=='METAL'
sc.cycles.device='GPU'
sc.render.filepath=str(E/(W+'-cycles.png'))
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(W+'.blend')))
sys.path.insert(0,str(Path.home()/'.agents/skills/blender-asset-qa/scripts'))
import qa_check

q=qa_check.run(objects=list(layers),eps=.0001,tol=.035,profile='game',uv=False)
(E/(W+'-qa.json')).write_text(json.dumps(q,indent=2))
print(W,len(q['errors']),q['errors'][:25],q['warnings'][:10],flush=True)
if 'review' in sys.argv:
    bpy.ops.render.render(write_still=True)
    import review_shots
    for mode in ['random','wire']:
        review_shots.run(objects=list(layers),out=str(E/(W+'-'+mode+'.png')),mode=mode,res=336)
