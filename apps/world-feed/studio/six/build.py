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
conf=json.loads(Path('src/six/worlds.json').read_text())[W]
E=Path('evidence/six').resolve()
b=box; p=pole; o=orb; l=rail
dark='20212a'; ebony='422521';tan='cf8b42';chalk='fff1d8'; gold='ffb527'
def pt(x,y,z,r,a):return (x+r*cos(a),y,z+r*sin(a))
def taper(x,y,z,r,t,h,c,n=12):
    rings([(0,r),(h,t)],n,c,p=pos(x,y,z),s=False)
def band(x,y,z,r,h,c):
    rings([(0,r*.94),(.08*h,r),(.92*h,r),(h,r*.94)],24,c,p=pos(x,y,z))
def leaf(a,d,w,c):
    A=pos(*a);B=pos(*d);u=(B-A).cross(V((0,0,1))).normalized()*w;M=(A+B)/2
    part([A,M+u,B,M-u],[(0,1,2,3),(3,2,1,0)][:1],c)
def palm(x,z,h):
    l((x,0,z),(x+.53,h+.16,z),.16,'805136',.107)
    for i in range(14):
        a=i*2.4;d=R(1.3,3.3);k=R(.38,1.88)
        for j in range(8):
            def q(t):return pt(x+.53,h+.012*i+t*k*2-t*t*(k+1.33),z,t*d,a)
            l(q(j/8),q((j+1)/8),.025,'657637',n=5)
            for side in [-1,1]:
                for f in [0,.5]:
                    A=q((j+f)/8);B=pt(*q((j+f+1.9)/8),(.5-j*.044)*side,a+pi/2)
                    leaf(A,(B[0],B[1]-.43,B[2]),.074,pick(['3c6335','72993a','436934','90ac43']))
def bluff(x,y,z,r,h,d,col,n=15):
    global bluffNo
    bluffNo=globals().get('bluffNo',0)+1
    vs=[];fs=[];skew=R(-.22,.22);mod=[R(.87,1.13) for j in range(n)]
    rows=[(0,1.13),(.21,.91),(.31,.89),(.34,.97),(.62,.86),(.71,.82),(.76,.85),(.93,.75),(1,.51)]
    for j,(t,m) in enumerate(rows):
        for i in range(n):
            a=i*2*pi/n;k=j*n+i;u=j*n+(i+1)%n;s=m*mod[i]*R(.97,1.03)
            vs.append(pos(x+r*(skew*t+s*cos(a)),(-.55-bluffNo*.031 if W=='ipanema' and j==0 else y-.033*bluffNo if W=="tabletop" and j==0 else y+h*(t+.013*sin(a*3+t))-(.04*abs(x)+.037*abs(z))*(j==0)),z-s*d*sin(a)))
            if j:fs.append((k-n,u-n,u,k))
    top=len(vs)-n
    for i in range(1,n-1):fs.extend([(0,i+1,i),(top,top+i,top+i+1)])
    part(vs,fs,col,False)
def canopy(x,y,z,r,c,alt,n=20):
    p(x,0,z,.029,y+.075,'rope')
    for i in range(n):
        a=i*2*pi/n;A=a+2*pi/n
        def q(t,a):return pt(x,y-r*(.22*t+.22*t*t),z,t*r,a)
        for j in range(3):
            t=.032+j*.33;T=t+.33
            part([pos(*q(t,a)),pos(*q(t,A)),pos(*q(T,A)),pos(*q(T,a))],[(0,1,2,3)],alt if i%2 else c)
        l((x,y-.007,z),q(.99,a),.008,tan,n=5)
    o(x,y+.02,z,.047,ebony)
def tin(x,y,z,r,c):
    band(x,y,z,r,1.5*r,c);p(x,y+r*1.48,z,r*.92,.04,brass);p(x,y+r*1.5+.032,z,r*.82,.005,c)
def ipanema():
    global section
    b(9,-.41,0,29,.82,73,'dune',uv=(9,18))
    b(-28,-.245,0,45,.3,100,'water')
    for i in range(500):
        def coast(t,u):
            z=t*.125-35
            return pos(-5.49-(.8+.27*sin(z*1.19)+.21*sin(z*.61)+.062*cos(z*3.2))*u,-.002-u*.082,z)
        for a,d,c in [(0,.58,'d5a777'),(.58,.91,'c29873'),(.91,1.04,'fff4dc')]:
            part([coast(i,a),coast(i+1,a),coast(i+1,d),coast(i,d)],[(0,1,2,3)],c)
    for j in range(225):
        z=R(-35,26);x=-5.44+sin(z)*.18-R(.05,3.65)
        b(x,R(-.102,-.094),z,R(.015,.11),.015,R(.12,.73),pick(['e6fff5','9dddd1','cbeeee']),R(-.16,.16))
    for j in range(650):
        x=R(-5,9);z=R(-9,13)
        b(x,R(-.002,.003),z,R(.018,.066),.009,R(.01,.036),pick(['f5d9a5','d7a872','ffe4af']),R(-3,3))
    section='Dois Irmaos'
    random.seed(345)
    for x,z,h,r in [(-5,-41,11,5),(1,-39,8,5),(5,-37,5,9),(13,-41,8,11)]:
        bluff(x,R(-1.2,-.66),z,r,h,r*.86,'2b4840',22)
        for j in range(14):
            bluff(x+R(-r,r),R(-1.3,-.8),z+R(1,4),r*R(.21,.42),R(.25,.77)*h,r*.51,pick(['295844','3b5b3c','2d543e','325645']),9)
    for i in range(110):
        x=R(-2,11);z=R(-32,-28);h=R(.45,3.1)
        b(x,h/2-.23*R(.3,.9)-i*.011,z,R(.5,1.8),h,R(1,2),pick(['c38f6a','dad7ba','838f86']))
    for z in range(-25,25,5):
        h=R(7,16)
        b(17,h/2,z,6,h,4.93,'stone',uv=(3,h/2))
        for j in range(int(h)):b(13.98,j+.4,z,.22,.5,4.66,'436177')
    palm(2.96,4.41,4.25)
    for z in [-18,-10,-6,1,7,14]:palm(R(6,9),z,R(4.7,7.4))
    section='Practice net'
    for x in [-2.6,2.6]:
        p(x,-.1,-4,.071,2.42,'fc6221')
        l((x,2.2,-4),(x,.01,-5.37),.036,cream)
    b(0,2.315,-4,5.36,.135,.136,'fc6221')
    for i in range(35):
        x=-2.58+i*.152
        l((x,2.27,-4.026),(x,0,-5.31),.0085,chalk,n=4)
    for i in range(16):
        y=.15*i;z=-5.3+y*.567
        b(0,y,z,5.22,.013,.012,cream)
    for x in [-3.4,3.4]:b(x,.007,2,.051,.011,18,'f9f3dc')
    section='Parasol row'
    for j in range(13):
        z=-20+j*3.9;x=R(4.42,6.4)
        canopy(x,R(2,2.38),z,1.25,pick(['fb5c3b','00877f','ffd22f','2569ad']),chalk,12)
        b(x-.3,.018,z+.27,.86,.023,1.72,'rug',.21)
    for x in [3.87,5.17]:p(x,0,-5,.046,2.8,ebony)
    board(4.52,2.5,-4.93,2.1,.432,'posto')
def rumsky():
    global section
    b(0,-.22,0,90,.44,80,'sienna',uv=(20,18))
    for i in range(36):
        x=R(-12,12);z=R(-31,-23)
        bluff(x,R(-1,-.6),z,R(1.6,3.6),R(2.1,7.67),R(1.82,4),'ae5d46',10)
    for j in range(350):
        a=R(-9,9);z=R(-8,11);r=R(.022,.18)
        o(a,.007,z,r,pick(['7a3923','cd734a','ab5732']),.61,6)
    section='Layered escarpments'
    random.seed(781)
    for s in [-1,1]:
        for j in range(14):
            x=s*R(9,15);z=10-3.42*j;h=R(7,18)
            bluff(x,-1,z,R(3.1,5.8),h,R(3.1,5.9),pick(['a84a2d','ba5f43','ab5635','944327']))
            bluff(x*.72,-.45,z,2.2,h*.36,2.75,'b75636')
        bluff(s*3,-.8,-37,9,7,6,'9d4531')
    section='Observation kit'
    b(0,.06,1.26,3.9,.06,2.71,'rug',.07)
    for i in range(3):b(-1.59,.205,.44+i*.83,.51,.249,.81,'rug',.08)
    for a in range(3):l(pt(1.35,0,0,.6,a*2.094),(1.35,1.21,0),.029,brass)
    p(1.35,1.2,0,.077,.29,dark)
    def t(u):return (1.35-u*.25,1.51+u*.53,-u*.81)
    for a,d,r,c in [(-.68,-.48,.06,brass),(-.49,.47,.145,chalk),(.43,.56,.159,dark),(.55,.58,.123,'39487a'),(-.24,-.14,.15,ebony)]:
        l(t(a),t(d),r,c,n=24)
    for x,z in [(-1,1),(.93,2)]:
        p(x,.08,z,.165,.071,brass);p(x,.14,z,.121,.256,'glow');taper(x,.389,z,.18,.058,.113,brass)
        for a in range(6):p(*pt(x,.135,z,.129,a*pi/3),.012,.27,ebony,n=6)
def matatu():
    global section
    violet='4a237e';pink='fb285b';teal='008e93';yellow='ffb311';black='111523';white='ddd9ca'
    b(0,-.18,0,31,.36,36,'slab',uv=(10,12))
    section='Garage'
    b(0,4,-8,23,8,.25,'brick',uv=(8,3))
    b(2,4.92,-7.844,9,1.58,.103,'garage')
    for d in [-1,1]:
        for i in range(5):
            z=-7.5+i*4
            b(d*6.75,3.4,z,.27,6.8,.25,dark)
            l((d*6.75,6.7,z),(0,8.65,z),.132,dark)
            l((d*6.75,5.8,z),(0,5.8,z),.073,dark)
            b(d*5.37,5.97,z,1.66,.072,.21,'glow')
            for j in range(4):
                x=d*(j*1.54+.64)
                l((x,5.8,z),(x+d*1.05,8.54-abs(x+d*1.05)*.273,z),.046,tan)
        for j in range(12):
            x=d*(.31+j*.566)
            if j not in [3,4,7]:b(x,8.7-.286*abs(x),0,.557,.052,17.6,'30404f',slope=-d*.28)
        b(d*2.26,.01,0,.072,.014,15,yellow)
        for i in range(3):
            x=d*5.86;z=-4+i*3.8
            b(x,1.03,z,.77,2.06,2.58,'274448')
            for j in range(7):b(x-d*.397,.22+j*.264,z,.049,.213,2.52,pink if i==0 else '128b88')
    section='Coach shell'
    b(0,.745,0,2.41,.21,7.6,black)
    b(0,3.054,0,2.54,.15,7.86,violet)
    b(0,2.971,0,2.38,.027,7.59,'jua')
    b(0,1.92,-3.756,2.47,2.32,.18,black)
    b(0,1.03,3.762,2.48,1.11,.268,'jua')
    b(0,1.625,3.814,2.51,.086,.21,teal)
    b(0,2.16,3.822,2.34,1.11,.036,'glass')
    b(0,2.835,3.845,2.496,.423,.151,'route')
    b(0,3.111,3.91,2.71,.104,.411,yellow)
    b(0,.436,3.915,2.64,.186,.291,pink)
    b(0,.306,3.992,2.53,.084,.243,black)
    b(0,.817,3.925,1.27,.573,.088,black)
    for j in range(5):b(0,.606+.098*j,3.978,1.217,.027,.037,'a5b5bc')
    b(0,.492,4.034,.61,.155,.028,yellow)
    for d in [-1,1]:
        x=d*1.212
        b(x,1.12,-.013,.139,1.138,7.51,teal)
        b(x,2.067,3.8,.126,1.241,.153,black)
        b(d*1.289,1.121,0,7.446,1.057,.027,'jua',d*pi/2)
        for j in range(7):
            z=-3.17+j*1.06
            b(x,2.237,z,.031,1.085,1.03,'glass')
            b(x,2.258,z+.513,.108,1.29,.068,black)
        for y,c in [(1.689,black),(2.532,teal),(2.861,pink),(3.113,yellow)]:
            b(x,y,0,.153,.13 if c==pink else .075,7.59,c)
        for z in [-2.22,2.34]:
            for a,dia,r,c in [(.88,1.347,.548,'181522'),(1.34,1.378,.347,'ceccd3'),(1.374,1.4,.282,violet),(1.391,1.439,.139,yellow)]:
                l((d*a,.544,z),(d*dia,.544,z),r,c,n=32)
            for i in range(10):
                Y=.544+.22*cos(i*pi/5);Z=z+.22*sin(i*pi/5)
                l((d*1.385,Y,Z),(d*1.413,Y,Z),.029,'dbdbdb')
        for i in range(2):
            X=(.81+i*.28)*d
            l((X,.9,3.886),(X,.9,4),.136,black,n=24)
            l((X,.9,3.99),(X,.9,4.017),.112,'glow',n=24)
        l((d*1.18,2.823,3.87),(d*1.58,2.716,4.11),.049,black)
        b(d*1.56,2.495,4.121,.23,.5,.127,teal)
        b(d*1.56,2.495,4.188,.182,.39,.021,black)
        l((d*1.19,2.572,3.83),(d*1.55,2.382,4.112),.028,black)
        for j in range(5):
            b(d*(.137+j*.212),3.19,4.02,.122,.055,.062,'glow')
        for j in range(10):
            b(d*1.296,.579,-3.23+j*.71,.038,.052,.221,'glow')
        l((d*.08,1.659,3.872),(d*1,1.86,3.874),.016,dark)
    section='Cabin'
    for d in [-1,1]:
        b(d*.93,2.849,.01,.27,.168,7.47,black)
        b(d*.92,2.751,.01,.052,.053,7.45,'glow')
        for j in range(5):
            z=-2.55+j*1.15;X=d*.716
            b(X,1.1,z,.13,.56,.156,black)
            b(X,1.326,z,.807,.169,.781,violet)
            b(X,1.63,z-.331,.826,.84,.172,black)
            b(X,1.669,z-.236,.723,.693,.062,'jua')
            b(X,2.104,z-.347,.423,.243,.157,teal)
            b(X,2.04,z-.34,.845,.056,.2,pink)
        for y in [1.34,2.269]:
            l((d*.562,y,-3.7),(d*.562,y,-3.49),.422,violet,n=32)
            l((d*.562,y,-3.51),(d*.562,y,-3.441),.372,black,.27,n=32)
            o(d*.562,y,-3.47,.168,yellow)
    b(0,1.515,3.446,2.31,.225,.44,black)
    b(0,1.739,3.35,.64,.29,.066,'route')
    section='Paint tray'
    for i in range(12):
        x=-2.08-.24*(i%3);z=-.04-(i//3)*.26
        tin(x,0,z,.108,pick([yellow,pink,teal,violet]))
        p(x,.188,z,.067,.074,cream)
        p(x,.255,z,.031,.044,dark)
    for i in range(9):
        tin(-2.14+.38*(i%3),.003,4.1+.35*(i//3),.139,pick([yellow,pink,teal,violet]))
def bosang():
    global section
    red='e33725';jade='008a80';colors=[red,jade,'ff9633','ef5574','edd091','94b952','872540']
    b(0,-.18,-1,30,.36,32,'pave',uv=(9,9))
    section='Courtyard'
    for x in [-6,0,6]:
        z=0 if x else -10
        b(x,2,z-1.99,5.94,4,.24,'cedar',uv=(4,3))
        for j in [-1,1]:
            X=x+2.77*j
            p(X,0,z+2,.107,3.9,ebony)
            b(x,4.33,z+j*1.32,6.12,.175,3.16,'cedar',pitch=j*.39)
            for i in range(20):
                X=x-2.92+i*.31
                l((X,4.999,z),(X,3.827,z+j*2.829),.065,'bb5136')
        b(x,3.79,z+2,5.97,.159,.15,ebony)
    for i in range(22):
        x=R(-10,10);z=R(-14,-10)
        p(x,-.026*i,z,.13,5+.05*i,'cedar')
        for k in range(11):
            a=k*2.4; A=pt(x,R(3.56,6.6),z,R(.8,2.68),a)
            l((x,3.2,z),A,.083,ebony,.032,n=6)
            for j in range(5):
                u=a+j*1.257;blade(pos(*A),pos(1.55*cos(u),.11,1.55*sin(u)),pos(-1.44*sin(u),R(.8,2.13),1.44*cos(u)),'spray')
    for j in range(3):
        for i in range(6):
            x=-4.9+i*1.83+.35*(j%2);z=-3.76-j*2.23
            c=pick(colors)
            canopy(x,R(2.68,4.09),z,.907,c,c,20)
    section='Painting table'
    for i in range(7):b(0,.788,-.54+i*.18,2.98,.112,.177,'oak',uv=(2,1))
    for x in [-1.32,1.32]:
        for z in [-.44,.44]:p(x,0,z,.078,.81,ebony)
    for i in range(5):tin(-1.18+i*.231,.85,.421,.094,[jade,red,gold,chalk,dark][i])
    p(1,.84,.15,.127,.255,'cedar')
    for i in range(12):
        a=(1+R(-.09,.09),.93,.15+R(-.085,.085));d=(1+R(-.16,.16),R(1.37,1.61),.15+R(-.18,.18))
        l(a,d,.012,tan);l(d,tuple(V(d).lerp(V(a),-.13)),.021,pick(colors),.005)
    section='Paper and bamboo ribs'
    def Q(u,v,h=0):return pos(u,1.61+v*.9-h*.43,.34-v*.43-h*.9)
    def D(t,a,h=0):return Q(.843*t*cos(a),.843*t*sin(a),.393*t+h)
    def xyz(v):return v.x,v.z,-v.y
    l(xyz(Q(0,0)),xyz(Q(0,0,1.07)),.031,ebony)
    p0=xyz(Q(0,0,.571));o(*p0,.066,tan)
    for i in range(32):
        a=i*pi/16;A=(i+1)*pi/16
        part([D(.023,a),D(1,a),D(1,A),D(.023,A)],[(0,1,2,3)],'paper')
        layers[section][3][-4:]=[(.5+.5*r*cos(v),.5+.5*r*sin(v)) for r,v in [(.023,a),(1,a),(1,A),(.023,A)]]
        l(xyz(D(.05,a,.017)),xyz(D(1,a,.017)),.008,tan,n=5)
        l(xyz(D(.046,a,.55)),xyz(D(.571,a,.016)),.007,tan,n=5)
        l(xyz(D(1,a)),xyz(D(1,A)),.012,red)
    o(0,1.61,.36,.067,ebony)
def suryard():
    global section
    b(0,-.41,5,47,.82,33,'dune',uv=(12,8))
    b(0,-.38,-36,86,.24,49,'water')
    section='Lagoon'
    b(0,-.54,-39,90,1.25,11,'dune',uv=(21,3))
    for i in range(19):
        x=i*3.96-36;h=R(2,6);z=-36
        b(x,h/2,z,3.88,h,3.16,pick([cream,'dda977','f1dbbb']))
        for j in range(4):
            for k in range(int(h/1.5)):
                b(x+j*.91-1.38,.85+k*1.43,z+1.6,.48,.82,.13,'326063')
        b(x,h,z,3.93,.167,3.23,'e1c099')
    x=9;z=-32.55
    taper(x,-.44,z,1.87,.85,9.5,cream,32)
    for y,r,h,c in [(9,1.34,.23,ebony),(9.16,.85,1.21,'345869'),(10.35,1.03,.115,ebony)]:p(x,y,z,r,h,c,32)
    taper(x,10.43,z,1.11,.13,.83,'873a29')
    for j in range(12):p(*pt(x,9.2,z,1.23,j*pi/6),.023,.73,ebony)
    for j in range(6):bluff(R(-9,16),-.78,-48,7,R(8,14),6,'996758')
    for x in [-10,-7.9,12,16]:palm(x,-9,R(5,7.7))
    section='Dhow frames'
    def H(u,t,d,off=0):
        width=(1-u*u)*2.24
        return ((width*(1-(1-t)**2.8)+.067+off)*d,.61+t*(2.59+1.48*u**4)+.28*u*u,u*(5.16+t*1.62))
    def plank(u,v,t,T,d,c,off=.071):
        vs=[pos(*H(U,V,d,O)) for O in (off,off+.077) for U,V in [(u,t),(v,t),(v,T),(u,T)]]
        fs=[(0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)]
        part(vs,[tuple(reversed(f)) if d<0 else f for f in fs],c)
    b(0,.517,0,.283,.27,10.42,'cedar',uv=(1,5))
    for d in [-1,1]:
        l((0,.58,5.02*d),(0,5.29,6.86*d),.227,'cedar',.19)
        l((0,4.86,6.699*d),(0,5.36,6.89*d),.209,'16404a')
        for j in range(25):
            u=j/12-1
            if j>0 and j<24:
                for k in range(8):l(H(u,k/8,d),H(u,(k+1)/8,d),.083,'884121',n=7)
            if j<24:
                for k in range(15):
                    if (k<8 or k>=13 or (d>0 or u>.57)) and not (u<-.66 and k in [11,12]):
                        plank(u,u+1/12,k/15,(k+.959)/15,d,'rope' if k==13 else 'cedar')
                l(H(u,1,d),H(u+1/12,1,d),.087,'5f321e')
                for k in [.18,.39,.91]:
                    X,Y,Z=H(u+.039,k,d,.152)
                    o(X,Y,Z,.025,brass,n=6)
        for v in [-4,-2,0,2,4]:
            b(0,.204,v,2.68,.405,.335,'cedar') if d==1 else None
            l((3.06*d,0,v),H(v/6,.496,d),.085,tan)
            b(3.06*d,.07,v,.49,.14,.5,'cedar')
    section='Lumber'
    for x in [-5.45,5.81]:
        for i in range(13):
            b(x+(i%3)*.24,.082+int(i/3)*.16,-1+R(-.8,.8),.237,.156,6.33,'cedar',uv=(1,3))
    for j in range(170):
        b(R(-5,6),R(-.004,.006),R(-8,7),R(.03,.09),.014,R(.11,.34),pick(['dfa069','b8814b','9f7247']),R(0,6))
    for x in [4,6]:p(x,0,-6,.065,2.41,ebony)
    board(5,2,-5.97,2.51,.484,'surport')
def tabletop():
    global section
    b(0,-7.61,9,21,15.22,19.6,'granite',uv=(10,9))
    b(0,-24.52,-64,181,1,137,'water')
    section='Coast'
    for i in range(14):
        x=-20+i*5
        b(x,-23.3-i*.055,-17,5.03,2.1,-sin(.41*i)*7+40,'797965')
        for j in range(11):
            for k in range(4):
                z=-28.3+2.55*j
                h=R(1.1,4.6)
                b(x-1.71+1.2*k,-23+h*.5,z,.98,h,1.94,pick(['e8d1b1','869497','ba7858','f2ebe9']))
    for j in range(6):
        bluff(9+j,-24,-14,5-j*.5,12+j*1.3,7,'52694c')
    for i in range(13):
        bluff(-14+R(-6,3),-24,-15-1.5*i,5,20-i*.88,5,'4a5c4a')
    for j in range(6):bluff(j*6,-24,-80,14,R(6,12),12,'557791')
    for j in range(20):
        bluff(-10+j,-16,-1,1.68,R(9,15.55),R(.91,1.93),'706053',9)
    section='Upper station'
    for d in [-1,1]:
        x=1.5+d*2.53
        b(x,2.32,-.6,.523,4.65,.55,'stone',uv=(1,3))
        b(x,4.51,-1.11,.46,.51,4.56,dark)
        l((x,2.18,-.51),(x,4.42,-3.23),.145,dark)
        l((1.5+d*.24,4.55,1),(1.5+d*.24,-19.63,-57),.041,dark)
    b(1.5,4.72,-.91,5.61,.64,3.56,'stone',uv=(2,1))
    b(1.5,5.14,-1.11,6.33,.25,4.22,'374147')
    b(1.5,5.39,-1.11,6.43,.25,4.35,cream)
    for x in [-10,-9,-8,-7,-6,-5,-4,-3,-2,5,6,7,8,9,10]:
        p(x,0,-.63,.053,1.06,'323638')
        if x not in [-2,10]:
            for y in [.45,1.037]:b(x+.5,y,-.63,.998,.061,.061,'393636')
    for j in range(100):
        d=pick([-1,1]);x=d*R(5.6,9.5);z=R(.13,10)
        bluff(x,-.25,z,R(.22,.94),R(.45,1.18),R(.41,.88),pick(['85817b','998d83','786960']),7)
        for i in range(9):
            a=i*2.4;A=pt(x,.01,z,.65,a)
            leaf(A,pt(x,R(.3,1.19),z,.97,a),.121,pick(['716b36','667044','a3a551']))
            if i%4==0:
                D=pt(x,R(.61,1.22),z,.83,a);l(A,D,.014,'55613b');o(*D,.08,'e94c28',1.62,n=7)
    section='Rotating cabin'
    x,z=1.5,-5
    def F(t,a,r):return pt(x,t,z,r,a)
    l((1.5,1.81,z),(1.5,2.12,z),.14,dark)
    b(1.5,2.058,z,.84,.24,.76,'2c373a',pitch=.394)
    for y,r,h,c in [(-1.047,1.85,.37,'272a30'),(-.69,1.965,.47,'c33626'),(-.235,1.97,.083,cream),(1.346,1.98,.149,'222d35'),(1.481,2.021,.16,'e13d27'),(1.633,1.92,.21,'eee1c6')]:
        band(x,y,z,r,h,c)
    for i in range(20):
        a=i*pi/10;A=a+pi/10
        p(*F(-.24,a,1.923),.041,1.605,dark)
        part([pos(*F(t,q,1.917)) for t,q in [(-.18,a),(-.18,A),(1.37,A),(1.37,a)]],[(0,1,2,3)],'glass')
        l(F(.16,a,1.81),F(.16,A,1.81),.031,brass)
        l(F(.16,a,1.81),F(.16,a,1.93),.019,dark)
