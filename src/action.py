from math import sqrt
Z=V((0,0,1));X=V((1,0,0));Y=V((0,1,0))
def rot(a,axis='Z'):return Matrix.Rotation(a,3,axis)
def T(p):return Matrix.Translation(p)
def tf(R,p):return T(p)@R.to_4x4()
def basis(a,b):
 d=a.normalized();n=d.cross(b).normalized();return Matrix((d,n.cross(d),n)).transposed()
def ik(a,b,c,A,C,pole):
 u=(b-a).length;v=(c-b).length;dr=(C-A).normalized();d=min(u+v-.0002,max(abs(u-v)+.001,(C-A).length))
 x=(d*d+u*u-v*v)/(2*d);B=A+dr*x+(pole-dr*dr.dot(pole)).normalized()*sqrt(max(0,u*u-x*x))
 C=A+dr*d
 return B,C
def mix(a,b,u):return a+(b-a)*u
def smooth(u):u=max(0,min(1,u));return u*u*(3-2*u)
def val(t,*k):
 for (a,p),(b,q) in zip(k,k[1:]):
  if t<=b:return mix(p,q,smooth((t-a)/(b-a)))
 return k[-1][1]
# world targets are steps, never interpolated floor-contact poses
paths={
'lin':[(0,-.29,-5.39,184,0),(.25,-.29,-5.39,184,0),(4.85,-.338,-3.064,226,8),(13.45,-.338,-3.064,226,0),(15.35,-.12,-1.872,175,4),(16.1,-.12,-1.872,175,0),(18.83,.855,.18,151,6),(21.28,.855,.18,151,0),(23.45,1.171,1.333,177,4),(24.66,1.171,1.333,177,0),(27.89,1.205,2.83,180,6),(30,1.205,2.83,180,0)],
'xu':[(0,-1.918,-1.126,5,0),(6.84,-1.918,-1.126,5,0),(8.14,-1.876,-1.072,41,2),(11.97,-1.876,-1.072,41,0),(15.2,-1.901,-.047,139,6),(22.7,-1.901,-.047,139,0),(25.4,-1.52,.57,129,4)],
'qiao':[(0,1.367,-5.53,180,0),(4.55,1.367,-2.88,180,8),(17.8,1.367,-2.88,180,0),(18.62,1.367,-2.88,255,2),(19.63,.32,-2.88,218,4),(22.84,-.304,3.106,180,12),(23.09,-.304,3.106,180,0),(24.49,-.25,3.066,38,4),(26,-.25,3.066,38,0),(27.65,-.258,3.066,112,4)]}
def steps(name,t):
 track=paths[name];_,x,y,a,_=track[0];yaw=rad(a)
 def targets(x,y,a):return [(V((x,y,0))+rot(a)@V((i*.112,0,0)),a,False) for i in [1,-1]]
 feet=targets(x,y,yaw);rootp=V((x,y,0));wave=shift=bob=0
 for (start,x,y,aa,_),(end,xx,yy,bb,n) in zip(track,track[1:]):
  if n:
   u=min(1,max(0,(t-start)/(end-start)));k=u*n;j=min(n-1,int(k));v=k-j
   at=lambda r: targets(mix(x,xx,r),mix(y,yy,r),rad(mix(aa,bb,r)))
   for h in range(j):feet[h%2]=at(min(1,(h+1)/(n-1)))[h%2]
   i=j%2;A,a,_=feet[i];B,c,_=at(min(1,(j+1)/(n-1)))[i]
   lift=sin(pi*v)**1.5 if 0<v<1 else 0
   feet[i]=(A.lerp(B,smooth(v))+Z*(.072*lift),mix(a,c,smooth(v)),lift>0)
   env=min(1,k,n-k)*min(1,math.hypot(xx-x,yy-y)*4/n+.18)
   wave=-cos(k*pi)*env;shift=-sin(k*pi)*env*.034;bob=env*(.024*cos(2*pi*v)-.025)
   ease=(k-.5*smooth(k)-.5*smooth(k-n+1))/(n-1) if n>1 else u
   ease=min(1,max(0,ease))
   rootp=V((mix(x,xx,ease),mix(y,yy,ease),0));yaw=rad(mix(aa,bb,ease))
  if t<=end:break
 return feet,rootp,yaw,wave,shift,bob
def key(o,p,R,f):
 q=R.to_quaternion()
 if q.dot(o.rotation_quaternion)<0:q.negate()
 o.rotation_mode='QUATERNION';o.location=p;o.rotation_quaternion=q
 for k in ['location','rotation_quaternion']:o.keyframe_insert(k,frame=f)
def prop(o,par):
 o.parent=par;return o
active=group('Props',cast)
cart=trolley();park.name='Parked';cart.name='Trolley';D.objects['Handle'].name='ParkGrip';D.objects['Handle.001'].name='Handle'
ticket=obj('Ticket',None)
prop(box((0,0,0),(.118,.0012,.103),paper,.001),ticket)
for sign in [1,-1]:
 a=0 if sign<0 else pi
 prop(label((0,.0009*sign,.001),'17',.067,ink,a),ticket)
 prop(txt((0,.0009*sign,.039),'潮线医院   /   留观',.012,jade,a),ticket)
 for j in range(22):prop(box((-.042+j*.004,.00086*sign,-.038),(.001+(j%3)*.0005,.0004,.009),ink),ticket)
for j in range(9):
 for sign in [-1,1]:
  prop(rod((sign*.052,-.0008,-.04+j*.01),(sign*.052,.0008,-.04+j*.01),.0022,wood,N=10),ticket)
badge=obj('ID',None)
prop(box((0,0,0),(.091,.007,.048),paper,.003),badge)
prop(box((0,-.004,.018),(.09,.003,.01),gold),badge)
prop(txt((.013,-.005,-.007),'许真',.021,ink),badge)
prop(box((-.029,-.004,-.007),(.023,.003,.031),jade),badge)
prop(box((0,0,.028),(.017,.014,.017),steel),badge)
# articulated performance
def act(name,rig):
 arm,J,P=rig
 inv={k:b.matrix_local.inverted() for k,b in arm.data.bones.items()}
 bones=arm.pose.bones
 cam=camera(name,(0,0,0),(0,1,0),23.5);cam.data.clip_start=.083;cam.data.lens=21.3
 for f in range(1,361):
  t=(f-1)/fps;feet,p,yaw,wave,shift,bob=steps(name,t);R=rot(yaw);angles={}
  breath=sin(2*t+len(name));p+=R@X*(shift+.006*breath)
  # pelvis height limited by extension of each chain
  ankle=[];down=-.018+bob*.31+.003*breath
  for i,side in enumerate(['.L','.R']):
   a=J['upperleg01'+side];c=J['foot'+side];e=J['lowerleg01'+side]
   F,ya,moving=feet[i];C=F+Z*c.z;A=p+R@a
   dist=(a-e).length+(e-c).length-.001
   down=min(down,C.z+sqrt(max(.01,dist**2-(C-A).xy.length**2))-A.z)
   ankle.append(C)
  base=tf(R,p+Z*down);angles['root']=base
  lean=.033+.009*breath
  if name=='lin':
   nod=val(t,(0,.466),(2.74,.331),(4.94,.012),(7.85,.026),(8.58,.072),(9.14,.021),(10.03,-.69),(10.94,-.692),(12.45,.028),(13.73,.12),(14.13,.017),(15.5,.036),(17,.012),(19,.083),(22,.014),(23.42,.035),(25,.12),(27,.1),(30,.219))
   turn=val(t,(0,-.219),(3,-.124),(5,-.082),(8.68,-.173),(10.01,.232),(10.76,.235),(11.71,-.091),(12.89,-.168),(14,-.3),(15,.103),(17,-.067),(19,.422),(20,.987),(21.63,.317),(23.45,.57),(24.14,.577),(25.72,-.014),(29,.014))
   raisehand=val(t,(0,.48),(3,.38),(5,.15),(9,0),(12.9,.09),(14.27,1),(16,.91),(18,.58),(21,.36),(22.9,.68),(25,.3),(28,.1))
  elif name=='xu':
   lean+=val(t,(0,.05),(5,.12),(7,.16),(8.3,0),(9.8,.04),(12,.1),(14,0),(20,.05))
   nod=val(t,(0,.28),(3,.09),(4,.14),(5.8,.41),(7.52,.32),(8.28,.01),(9.6,.06),(10.2,.216),(10.92,.03),(11.98,.27),(13.1,.13),(14.56,-.12),(18,.01),(22,.06),(25,-.05),(30,.04))
   turn=val(t,(0,.217),(3,.586),(4.8,.452),(5.98,-.04),(7.14,.037),(8.25,-.096),(9.54,-.048),(10.14,-.217),(11.37,-.225),(12.16,-.018),(14.69,.028),(16.28,-.14),(17.64,-.425),(19,-.73),(21,.07),(23,.17),(25,.103),(30,.12))
   stop=val(t,(0,0),(7.2,0),(8.25,1),(9.52,.95),(10.59,0),(13,.04),(14,.33),(16,0),(23,.14),(25,.5),(28,.03))
  else:
   lean+=val(t,(0,.07),(4.5,.06),(7,.14),(10,.1),(11.72,0),(17,.02),(18,.14),(22,.08),(22.74,0))
   turn=val(t,(0,.185),(3,.15),(4.83,.85),(6,.928),(7.45,.087),(8.7,.17),(9.4,.622),(10.32,1.354),(11.24,1.397),(12.61,.42),(13.38,.035),(15,1.371),(17.57,.43),(18.55,-.057),(19,.025),(20,-.199),(21.8,.069),(22.91,0),(23.6,-.18),(24.5,.037),(25.47,.198),(26.72,.342),(28,.529),(30,.644))
   nod=val(t,(0,.365),(2,.065),(5,.038),(7,.56),(9.98,-.22),(10.9,-.208),(11.65,-.142),(14,-.07),(16,.12),(18,.16),(20,.13),(21.4,.03),(22,.084),(22.88,.57),(24,.113),(27,-.09),(29,.02))
   stop=val(t,(0,0),(22.94,0),(23.34,.75),(23.79,.64),(24.48,1),(25.68,.96),(27,.3),(29,.04))
   key(cart,V((1.367,steps(name,min(t,4.55))[1].y+.447,0)),rot(0),f)
  twist=(.195 if name=='qiao' and t<17.4 else .363)*turn+.093*wave+.025*sin(3.1*t)+.013*breath
  waist=J['spine02'];neck=J['neck01']
  spine=base@T(waist)@rot(twist).to_4x4()@rot(lean,'X').to_4x4()@T(-waist)
  angles['spine02']=spine;key(widgets[name],spine.translation,spine.to_3x3(),f)
  nod+=.012*sin(t*3.25)+.004*sin(t*5.32)
  if name=='xu':nod-=.574*(smooth((t-9.56)/.59)-smooth((t-11.47)/.65))
  heading=R@rot(turn+.014*breath)@rot(nod,'X')
  head=tf(heading,spine@neck-heading@neck);angles['head']=head
  eye=head@((J['eye.L']+J['eye.R'])*.5)
  pitch=nod+.108
  if name=='lin':pitch+=val(t,(0,.003),(3,.01),(4.85,0),(12,.04),(14,-.062),(17,-.05),(26,.02),(29,.16))
  if name=='qiao':pitch+=val(t,(0,.545),(2,0),(5,.02),(7,.25),(9.98,0),(11.7,0),(18,.04),(20,.13),(22.74,0))
  if name=='xu':pitch+=val(t,(0,.22),(3,.04),(5,.674),(7,.71),(8,.09),(10,-.085),(11,.02),(14,0))
  if name=='qiao':pitch+=.113*(1-smooth((t-.55)/1.14))
  gaze=R@rot(turn+.014*breath)@rot(pitch,'X')
  # place lens outside the face; damp vertical gait and lateral shift
  key(cam,eye+heading@V((0,-.061,.005))-Z*(down+.019)*.79-R@X*shift*.78,(gaze@(-Y)).to_track_quat('-Z','Y').to_matrix(),f)
  for i,side in enumerate(['.L','.R']):
   sign=1-2*i
   k='eye'+side;angles[k]=tf(gaze,head@J[k]-gaze@J[k])
   a=J['upperleg01'+side];e=J['lowerleg01'+side];c=J['foot'+side]
   A=base@a;C=ankle[i];B,C=ik(a,e,c,A,C,R@V((.09*sign,-1,0)))
   for k,u,v,U,W in [('upperleg01',a,e,A,B),('lowerleg01',e,c,B,C)]:
    M=R@(R@(v-u)).rotation_difference(W-U).to_matrix() if False else (R@(v-u)).rotation_difference(W-U).to_matrix()@R
    angles[k+side]=tf(M,U-M@u)
   F=rot(feet[i][1]);angles['foot'+side]=tf(F,C-F@c)
   a=J['upperarm01'+side];e=J['lowerarm01'+side];c=J['wrist'+side]
   A=spine@a
   wrist=V((sign*.275,-.102+sign*.131*wave+.017*sin(t*2.44),.892+.04*abs(wave)+.016*breath))
   forward=V((0,-.27+sign*.43*wave,-1));thumb=-Y;curl=.32
   C=base@wrist
   if name=='lin' and i==1:
    wrist=V((-.162+.032*sin(t*1.97),-.38-.047*raisehand-.017*cos(t*3.14),1.102+.346*raisehand+.025*sin(2.78*t)+.014*breath))
    C=base@wrist;forward=V((.24,-1,.32+raisehand*.32));thumb=Z;curl=.51
   if name=='xu':
    tap=sin(18*t+2*i)*.009 if 5<t<7.5 else .003*breath
    amt=stop if i else 0
    C=V((-1.92+.085*sign+.032*sin(t*3+i),-1.403+sin(3.5*t+i)*.016,1.219+tap))
    C=C.lerp(base@V((.293*sign,-.321,1.47+.02*breath)),amt)
    C=C.lerp(base@V((.214*sign,-.273,1.142+.019*breath)),max(smooth((t-7.24)/.69),smooth((t-11.95)/.84))*(1-amt))
    forward=V((0,-1,-.255)).lerp(V((0,-.23,1)),amt);thumb=-sign*X;curl=.17*(1-amt)
    rest=smooth((t-7.2)/.68)*(1-amt)
    forward=forward.lerp(V((-.16*sign,-.46,-.76)),rest);thumb=thumb.lerp(-Y,rest);curl+=.168*rest
   if name=='qiao':
    hold=1-smooth((t-17.33+i*.11)/.54)
    C=C.lerp(V((1.367-.203*sign,steps(name,min(t,4.55))[1].y+.35975,1.0805)),hold)
    forward=forward.lerp(V((0,-1,-.02)),hold);thumb=thumb.lerp(-sign*X,hold);curl=mix(.3,.735,hold)
    if i==1:
     C=C.lerp(base@V((-.295,-.32,1.49)),stop);forward=forward.lerp(V((0,-.24,1)),stop);thumb=thumb.lerp(X,min(1,stop*1.4));curl*=1-stop
    elif t>20:
     reach=val(t,(21.64,0),(22.49,.13),(22.94,1),(23.1,1),(23.42,0))
     C=C.lerp(V((-.385,3.433,1.238)),reach);forward=forward.lerp(-Y-Z*.18,reach);thumb=thumb.lerp(-X,reach)
   B,C=ik(a,e,c,A,C,R@V((sign*.52,.48,-.94)))
   axis=(B-A).cross(C-B)
   for k,u,v,U,W in [('upperarm01',a,e,A,B),('lowerarm01',e,c,B,C)]:
    M=basis(W-U,axis)@basis(v-u,(e-a).cross(c-e)).transposed()
    angles[k+side]=tf(M,U-M@u)
   M=R@basis(forward,thumb)@basis(J['finger3-1'+side]-c,J['finger2-1'+side]-J['finger5-1'+side]).transposed()
   palm=tf(M,C-M@c);angles['wrist'+side]=palm
   for finger in range(1,6):
    chain=palm
    for j in range(1,4):
     k=f'finger{finger}-{j}'+side;origin=chain@J[k]
     ax=(R@basis(forward,thumb).col[1])*sign
     if finger==1:ax=-sign*(R@forward).normalized()
     chain=T(origin)@rot(-curl*([.62,1.13,.82][j-1] if finger!=1 else (.16 if name=='lin' and i else .33)),ax).to_4x4()@T(-origin)@chain
     angles[k]=chain
   if name=='lin' and i==1:
    tip=angles['finger2-2.R']@J['finger2-3.R']
    pr=R@rot(-.15+.049*sin(t*1.93))@rot(-.328+.206*raisehand,'X')
    key(ticket,tip+pr@V((.046,.0148,.036)),pr,f)
  if name=='xu':
   key(badge,spine@V((.083,-.146,1.247)),spine.to_3x3()@rot(.16)@rot(-.395,"X"),f)
  for k,pb in bones.items():
   rel=inv[k]@(angles[P[k]].inverted() if P[k] else Matrix.Identity(4))@angles[k]@pb.bone.matrix_local
   key(pb,rel.translation,rel.to_3x3(),f)
for name,person in [('lin',lin),('xu',xu),('qiao',qiao)]:act(name,person)
# Evaluate the final subdivided hand, then bring the paper face to the fingertip tangent.
s.view_layers[0].update()
metrics=[]
for f in range(1,361):
 s.frame_set(f);graph=b.context.evaluated_depsgraph_get()
 o=D.objects['lin_skin'].evaluated_get(graph)
 if f==1:
  ind=np.array([v.index for v in o.data.vertices if any(o.vertex_groups[g.group].name.startswith('finger2-') and o.vertex_groups[g.group].name.endswith('.R') for g in v.groups)])
  th=np.array([v.index for v in o.data.vertices if any(o.vertex_groups[g.group].name.startswith('finger1-') and o.vertex_groups[g.group].name.endswith('.R') for g in v.groups)])
 ar=np.empty(len(o.data.vertices)*3,'f');o.data.vertices.foreach_get('co',ar);M=np.array(ticket.matrix_world.inverted());v=ar.reshape(-1,3)@M[:3,:3].T+M[:3,3]
 def bounds(idx):
  a=v[idx];return a[(abs(a[:,0])<.060)&(abs(a[:,2])<.052)]
 lo=bounds(ind)[:,1].max();hi=bounds(th)[:,1].min()
 off=lo+.00076
 # Rotate thumb from the proximal joint about the cross axis; solve for the fingertip pad.
 pb=D.objects['lin_rig'].pose.bones['finger1-1.R']
 for iteration in range(3):
  pad=bounds(th);point=V(pad[pad[:,1].argmin()]);hi=point.y
  if abs(hi-off-.00086)<.00009:break
  tip=ticket.matrix_world@point
  base=pb.head.copy();d=tip-base;normal=ticket.rotation_quaternion@Y
  axis=d.cross(normal);a=max(-.39,min(.39,(off+.00086-hi)/max(.022,axis.length)))
  pb.matrix=T(base)@rot(a,axis.normalized()).to_4x4()@T(-base)@pb.matrix
  pb.keyframe_insert('rotation_quaternion',frame=f)
  b.context.view_layer.update()
  o=D.objects['lin_skin'].evaluated_get(graph);o.data.vertices.foreach_get('co',ar);v=ar.reshape(-1,3)@M[:3,:3].T+M[:3,3]
 hi=bounds(th)[:,1].min()
 ticket.location+=ticket.rotation_quaternion@V((0,off,0));ticket.keyframe_insert('location',frame=f)
 metrics.append([f,lo,hi,hi-lo-.00136])
np.savetxt('qa/grip.txt',metrics,fmt='%.6f')
camera('staff',(-.575,-2.697,1.657),(-1.84,-1.119,1.358),59)
camera('porter',(.103,-1.2,1.65),(1.367,-2.88,1.404),54)
camera('client',(-1.21,-1.63,1.565),(-.33,-3.064,1.344),51)
camera('palms',(.984,-1.761,1.36),(1.367,-2.431,1.05),55)
camera('grip',(-.833,-3.424,1.65),(-.471,-2.616,1.415),42)
s.camera=D.objects['wide'];s.frame_set(105)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'Tide4.blend'),compress=True)
