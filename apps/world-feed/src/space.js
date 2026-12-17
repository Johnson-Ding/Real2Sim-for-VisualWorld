import {buildDesk} from './desk'
import {places} from './activities'
import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
const V=(...a)=>new T.Vector3(...a)
const lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp
export function courtyard(el,world,control,labels,update){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})
 const canvas=renderer.domElement; el.prepend(canvas)
 // Reconstruct each route's first target from its validated entry-view anchor and depth.
 const entry=new T.PerspectiveCamera(74,390/844,.08,150)
 entry.position.set(.25,4.67,17.3);entry.lookAt(.04,1.35,-3.7);entry.updateMatrixWorld()
 const points=world.points.map(a=>V(...a))
 for(const tr of world.tracks){
  const [x,y]=tr.anchor,i=tr.steps[0].i
  const ray=V(2*x-1,1-2*y,.5).unproject(entry).sub(entry.position)
  points[i]=entry.position.clone().addScaledVector(ray,(points[i].z-entry.position.z)/ray.z)
 }
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(74,1,.08,150)
 const market=world.id==='market',bank=world.id==='bank'
 scene.background=new T.Color(market?0xffefd3:0xd0e5ef)
 scene.fog=new T.FogExp2(0xffefdc,bank?.020:.016)
 const sun=new T.DirectionalLight(0xffe4b4,2.35)
 sun.position.set(-7,18,11);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.4,far:60})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;sun.shadow.bias=-.00023
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd6ac,1.75))
 let seed=1938
 function r(){seed=seed*16807%2147483647;return seed/2147483647}
 const pick=a=>a[Math.floor(r()*a.length)]
 const geos={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,12,8),leaf:new T.IcosahedronGeometry(.5,0),tube:new T.CylinderGeometry(.5,.5,1,12),shade:new T.CylinderGeometry(.26,.5,1,28),dome:new T.SphereGeometry(.5,32,10,0,Math.PI*2,0,Math.PI/2)}
 const batches={},dummy=new T.Object3D(),iron=market?'#175249':'#41433c',oak='#b58253',linen='#ffefd0'
 function add(key,x,y,z,w,h,d,c,a=0,b=0,f=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(a,b,f)
  if(a?.isQuaternion)dummy.quaternion.copy(a)
  dummy.updateMatrix()
  const id=key+(c.isMaterial?c.uuid:'')
  const batch=batches[id] ||= {geo:geos[key],mat:c.isMaterial?c:new T.MeshLambertMaterial(),items:[]}
  batch.items.push([dummy.matrix.clone(),new T.Color(c.isMaterial?0xffffff:c)])
 }
 const box=(...a)=>add('box',...a),tube=(...a)=>add('tube',...a),ball=(...a)=>add('ball',...a)
 function rod(a,b,d,c){let v=b.clone().sub(a);tube(...a.clone().lerp(b,.5).toArray(),d,v.length(),d,c,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))}
 function tex(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'))
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 function sign(text,x,y,z,w,h,bg='#f9efd9',ink='#2d332b',angle=0){
  let map=tex(1024,256,g=>{g.fillStyle=bg;g.fillRect(0,0,1024,256);g.fillStyle=ink;g.font='bold 135px Georgia, Songti SC';g.textAlign='center';g.fillText(text,512,177,927)})
  box(x,y,z,w,h,.065,new T.MeshLambertMaterial({map}),0,angle)
 }
 const paving=tex(1024,1024,g=>{
  g.fillStyle='#9e9586';g.fillRect(0,0,1024,1024)
  for(let i=0;i<12;i++)for(let j=-1;j<6;j++){
   const v=market?124+r()*29:182+r()*22
   g.fillStyle='rgb('+v+','+(v-6)+','+(v-14)+')';g.fillRect((j+(i%2)/2)*1024/6,i*1024/12,169.5,84)
  }
  for(let i=0;i<170000;i++){g.fillStyle=r()>.5?'#fff2':'#0001';g.fillRect(r()*1024,r()*1024,1.4,1.4)}
 })
 paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(9,9)
 box(0,-.14,0,55,.26,55,new T.MeshLambertMaterial({map:paving}))
 const glass=new T.MeshPhongMaterial({color:0x9dbcc5,transparent:true,opacity:.26,depthWrite:false,shininess:80})
 const lit=new T.MeshBasicMaterial({color:0xffe4ac})
 const books=['#98402e','#e4ba71','#daded2','#514c44','#407070','#b4936c']
 function flowers(x,y,z,s=1){
  add('shade',x,y+.2*s,z,.5*s,.43*s,.5*s,'#bf6e47',Math.PI)
  for(let i=0;i<14;i++)add('leaf',x+(r()-.5)*.5*s,y+.58*s,z+(r()-.5)*.5*s,.17*s,(.45+r()*.55)*s,.16*s,pick(['#68804a','#3f6136','#909539']),r(),r(),r()-.8)
 }
 function facade(x,z,ang,width,floors,title){
  const cos=Math.cos(ang),sn=Math.sin(ang)
  const place=(u,v)=>[x+u*cos+v*sn,z-u*sn+v*cos]
  function wall(u,y,v,w,h,d,color){let [a,b]=place(u,v);box(a,y,b,w,h,d,color,0,ang)}
  const concrete=market||bank?'#ad6040':'#cbc5b8'
  wall(0,floors*1.85,-3,width,3.7*floors,.45,concrete)
  for(let level=0;level<floors;level++){
   const y=3.7*level
   wall(0,y+3.52,-1,width+.5,.33,4.8,concrete)
   wall(0,y+3.3,.95,width+.46,.095,.33,iron)
   wall(0,y+3.21,0,width,.07,.09,lit)
   for(let i=-width/2;i<width/2;i+=1.5){
    wall(i,y+1.7,.12,.069,3.45,.15,iron)
    if(level){
     wall(i+.75,y+1.72,-.15,1.46,3.32,.13,pick(['#758b91','#657778','#879692','#989b8f','#505a5b']))
     wall(i+.75,y+2.8,.04,1.48,.047,.13,iron)
     if(r()<.46)for(let l=0;l<9;l++)wall(i+.73,y+3.23-l*.096,.01,1.39,.05,.08,'#b6bab3')
     if(i%3===0)wall(i,y+1.8,.64,.18,3.5,1.18,concrete)
    }else{
     wall(i+.75,1.58,0,1.45,3.18,.04,glass)
     wall(i+.75,2.73,0,1.5,.06,.16,iron)
     if(i%3===0){
      wall(i,1.65,.81,.31,3.4,.33,concrete)
      for(let j=0;j<4;j++){
       wall(i+1.35,.33+j*.54,-1.81,2.65,.09,.51,oak)
       for(let k=0;k<17;k++){
        let h=.22+r()*.26
        wall(i+.14+k*.148,.378+j*.54+h/2,-1.75,.13,h,.23,pick(books))
       }
      }
     }
    }
   }
  }
  let [a,b]=place(0,1.27);sign(title,a,3.14,b,4,.85,iron,linen,ang)
 }
 facade(0,-15.4,0,24,market?2:4,market?'FLORIST':bank?'RIVER GALLERY':'Oō  ART BOOKS')
 facade(7,-4,-Math.PI/2,12,market?2:4,'CAFÉ    03')
 facade(7,8,-Math.PI/2,12,market?2:3,'ATELIER')
 if(!bank)facade(-9,0,Math.PI/2,30,market?2:3,market?'PRODUCE':'BY  ART   01')
 function tree(x,z,s){
  const bark='#675747'
  tube(x,s*1.38,z,.26*s,2.78*s,.27*s,bark)
  for(let i=0;i<15;i++){
   const a=i*2.4,rad=(.55+r()*1.7)*s,cy=(3.15+r()*2.7)*s
   const p=V(x+rad*Math.cos(a),cy,z+rad*Math.sin(a))
   const elbow=V(x,1.5*s,z).lerp(p,.55)
   rod(V(x,(1+r()*1.4)*s,z),elbow,.125*s,bark)
   rod(elbow,p,.07*s,bark)
   for(let j=0;j<145;j++){
    const u=r()*2-1,v=r()*2-1,w=r()*2-1
    if(u*u+v*v+w*w>1)continue
    const col=pick(v>.25?['#9caa45','#c2b94e','#9bb241','#839838']:['#485e27','#586e2e','#738b36','#8a9836'])
    add('leaf',p.x+u*1.55*s,p.y+v*1.1*s,p.z+w*1.55*s,(.18+r()*.59)*s,.17*s,.51*s,col,r()*2-1,r()*3,r())
   }
  }
 }
 if(!market){
  for(const [x,z,s] of [[-6,6,1.45],[-5,-4,1.25],[4,-10,1.13],[5,10,1.4],[-5,-12,1]]){
   if(bank&&x<0)continue
   tube(x,.18,z,2.65,.36,2.65,'#aba48c');tube(x,.38,z,2.5,.1,2.5,'#596333');tree(x,z,s)
   for(let j=0;j<15;j++)add('leaf',x+Math.sin(j)*.86,.51,z+Math.cos(j)*.86,.79,.55,.87,pick(['#697b35','#7a9139','#4c692d']))
  }
  let water=new Reflector(new T.PlaneGeometry(bank?36:4.6,bank?42:15),{textureWidth:384,textureHeight:576,color:0x92b6b5,clipBias:.005})
  water.position.set(bank?-21.4:-3.89,.055,bank?0:2)
  water.rotateX(-Math.PI/2);scene.add(water)
  water.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('texture2DProj( tDiffuse, vUv )','texture2DProj( tDiffuse, vUv + vec4(sin(vUv.y*172.)*0.016,cos(vUv.x*63.+vUv.y*104.)*.017,0.,0.))')}
  for(let i=0;i<220;i++)box(-(bank?3.55:1.7)-r()*4.18,.058,r()*14.7-5.4,r()*.28,.001,.009,'#eee8cd')
  box(bank?-3.42:-1.59,.048,2,.15,.14,bank?40:15.2,'#aaa593')
  if(bank){
   for(let j=-17;j<17;j++)tube(-3.32,.55,j,.08,1.1,.08,iron)
   box(-3.32,1.11,0,.11,.09,34,iron)
   for(let j=-31;j<31;j+=3){let h=4+r()*8;box(-28,h/2,j,5,h,3,pick(books));for(let i=1;i<h;i++)box(-25.45,i,j,.11,.5,2.4,'#8ea6b0')}
   box(-12,.45,2,2.6,.85,7,'#243f50');box(-12,1.3,2,2.5,1,5,linen);box(-12,1.51,2,2.57,.51,4.8,'#6a929e')
  }else{
   tube(-3.85,.18,-.9,1.9,.38,1.9,'#c6c1b5')
   for(let j=0;j<2;j++){
    const sculpt=new T.Mesh(new T.TorusGeometry(1,.16,16,52),new T.MeshPhongMaterial({color:0xc23c1c,shininess:60}))
    sculpt.position.set(-3.85,1.51,-.9);sculpt.rotation.set(.24,j*1.25,.2);scene.add(sculpt)
   }
  }
 }else{
  sign('BOROUGH   MARKET',0,4.08,-5,6.1,1.14,'#185745',linen)
  for(let j=-15;j<=15;j+=3){
   for(let side of [-1,1]){
    tube(side*5.8,3,j,.18,6,.18,iron)
    rod(V(side*6,5.1,j),V(0,8.5,j),.22,iron)
    rod(V(side*5.8,3.4,j),V(side*2.8,5.7,j),.12,iron)
    box(side*3,6.9,j,6.93,.09,3,glass,0,0,side*-.51)
    tube(side*1.6,5.16,j,.028,1.0,.028,iron);ball(side*1.6,4.68,j,.31,.35,.31,lit)
   }
   box(0,5.6,j,12,.13,.13,iron)
  }
 }
 function stall(x,z,fruit=false){
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)tube(x+i*1.39,1.29,z+j*.99,.058,2.56,.058,oak)
  for(let i=0;i<12;i++){
   let xx=x-1.54+.28*i,c=market&&i%2?'#aa4536':i%2?'#f6e5bf':linen
   for(let j of [-1,1])box(xx,2.76,z+j*.62,.286,.06,1.42,c,j*.47)
   box(xx,2.28,z+1.248,.282,.35,.05,c);ball(xx,2.12,z+1.25,.28,.22,.06,c)
  }
  box(x,.39,z+.69,2.84,.78,.81,oak)
  for(let i=0;i<23;i++)box(x-1.32+i*.12,.41,z+1.11,.107,.81,.06,i%3?'#d6ab73':'#cda06b')
  box(x,.84,z+.66,3,.1,1.05,linen)
  sign(fruit?'FRESH':'STUDIO    07',x,2.32,z+1.3,1.65,.395,linen)
  for(let i=0;i<9;i++){
   let xx=x-1.21+.3*i
   if(fruit)for(let j=0;j<11;j++)ball(xx+r()*.17,.96+r()*.12,z+.51+r()*.5,.16,.16,.16,i<4?'#da4732':'#f19f19')
   else if(i>3){
    let h=.15+r()*.26
    ball(xx,.9+h*.42,z+.88,.25,h,.25,pick(['#957652','#efebe1','#9c452e']))
    tube(xx,.9+h,z+.88,.092,.12,.092,linen)
   }
  }
  flowers(x+1.18,.93,z+.54,.91)
  sign('07  /  MARKET',x,.47,z+1.2,1.17,.32,linen,iron)
  if(market&&!fruit){
   for(let j=0;j<7;j++)ball(x+.1+j*.14,.98,z+.45,.21,.19,.55,'#c98333')
  }
  if(bank)for(let j=0;j<6;j++)box(x+.26,.91+j*.06,z+.57,.52,.058,.33,pick(books),0,.1*j)
  for(let j=0;j<6;j++){let xx=x-1.15+.47*j;tube(xx,2.17,z+.25,.013,.56,.013,iron);ball(xx,1.87,z+.25,.09,.115,.09,lit)}
 }
 stall(3.81,4)
 if(market){stall(-4,-1,true);stall(-4,6,true);stall(3.91,-9,true)}
 // Mushroom reading lamp, the same silhouette as the placement cutout.
 tube(3.2,.93,5,.39,.08,.39,'#73301b');tube(3.2,1.19,5,.095,.52,.095,'#a84221')
 add('dome',3.2,1.42,5,.77,.58,.77,'#e45624');tube(3.2,1.415,5,.755,.025,.755,lit)
 for(let j=0;j<3;j++){
  const z=-3-j*2.35
  tube(4.17,.39,z,.085,.78,.085,iron);tube(4.17,.8,z,1.23,.09,1.23,oak);flowers(4.17,.87,z,.5)
  for(let s of [-1,1]){
   tube(4.17,.24,z+s*.85,.09,.48,.09,iron);tube(4.17,.49,z+s*.85,.53,.085,.53,'#943b24')
   box(4.17,.72,z+s*1.1,.49,.43,.059,'#943b24')
  }
 }
 box(4.5,.79,-5,1.1,1.6,.22,iron)
 sign('COFFEE',4.5,1.25,-4.86,1,.35,iron,linen)
 for(let j=0;j<5;j++)box(4.5,.94-j*.11,-4.86,.52+r()*.28,.018,.015,linen)
 for(let i=0;i<18;i++)flowers((i%2?1:-1)*(2.1+r()*3.6),0,-13.3+r(),.7+r()*.74)
 if(market){
  for(let j=0;j<54;j++)ball((j%2?1:-1)*(2.1+r()*3),.62+r()*.27,-12.9+r(),.16,.17,.16,pick(['#ce622c','#fe9992','#f5e3ad']))
 }else{
  for(let x of [-2.05,2.05]){
   box(x,1.38,-13.48,1.31,2.76,.14,'#e6dcc6')
   box(x,1.48,-13.39,1.11,1.77,.08,'#902f19')
   ball(x,1.51,-13.3,.91,1.26,.064,'#e89d52')
   sign('A R T    03',x,.44,-13.3,1,.3,linen,iron)
  }
 }
 const seat=places[world.id].desk
 const screen=seat&&buildDesk({box,tube,ball,rod,flowers,tex,V})
 let lastText=null,standing=[...(control.standing||[0,0])]
 if(!control.seated)control.standing=[0,0]
 let transition
 for(let batch of Object.values(batches)){
  const m=new T.InstancedMesh(batch.geo,batch.mat,batch.items.length)
  batch.items.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)})
  m.receiveShadow=true;m.castShadow=!m.material.transparent;scene.add(m)
 }
 const resize=new ResizeObserver(()=>{
  cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(el.clientWidth,el.clientHeight);dirty=true
 });resize.observe(el)
 let dirty=true,frame,last=0,from,to,pan=0,tilt=0,grab,blend
 function pose(k){
  if(k===undefined)return [V(.25,4.67,cam.aspect>1?13.5:17.3),V(.04,1.35,-3.7)]
  const p=points[k].clone();return [V(p.x*.23,1.72,p.z+4.3),p]
 }
 function at(t){
  const {order,seconds}=control;let j=Math.min(Math.floor(t/seconds),order.length-1),v=t/seconds-j
  let a=pose(order[j-1]),b=pose(order[j]),f=v<.79?.5-.5*Math.cos(v/.79*Math.PI):1
  a[0].lerp(b[0],f);a[1].lerp(b[1],f)
  a[0].x+=Math.sin(v*Math.PI)*.11
  return a
 }
 canvas.onpointerdown=e=>{grab=[e.clientX,e.clientY,pan,tilt];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(grab){pan=clamp(grab[2]+(e.clientX-grab[0])*.005,-1.4,1.4);tilt=clamp(grab[3]+(e.clientY-grab[1])*.004,-.58,.58);dirty=true}}
 canvas.onpointerup=canvas.onpointercancel=()=>grab=null
 if(control.initialPan){[pan,tilt]=control.initialPan;control.initialPan=null}
 const look=V()
 function draw(now){
  frame=requestAnimationFrame(draw)
  const c=control
  if(screen&&lastText!==c.screen){lastText=c.screen;screen(c.screen);dirty=true}
  if(c.sitChange){
   if(c.seated){standing=[pan,tilt];c.standing=standing}
   transition={start:now,pos:cam.position.clone(),rotation:cam.quaternion.clone()}
   ;[pan,tilt]=c.seated?[0,0]:standing
   blend=null;c.sitChange=false;dirty=true
  }
  if(c.play){c.t=Math.min(c.t+Math.min(.1,(now-last)/1000),c.order.length*c.seconds);if(c.t>=c.order.length*c.seconds)c.play=false;dirty=true}
  last=now
  if(c.seek){if(c.seek===2)blend={at:now-12,pos:cam.position.clone(),look:look.clone()};else blend=null
   pan=tilt=0;c.seek=0;dirty=true}
  if(!dirty&&!blend&&!transition)return
  dirty=false
  const [p,q]=c.seated?[V(...seat.eye),V(...seat.look)]:at(c.t)
  if(blend){
    let f=clamp((now-blend.at)/700,0,1)
    if(f===1)blend=null
    else{p.lerp(blend.pos,(1-f)**2);q.lerp(blend.look,(1-f)**2)}
  }
  cam.position.copy(p);look.copy(q);cam.lookAt(q);cam.rotateY(pan);cam.rotateX(tilt)
  if(transition){
   const t=clamp((now-transition.start)/1050,0,1),f=t*t*(3-2*t)
   cam.position.lerp(transition.pos,1-f)
   cam.position.y+=Math.sin(Math.PI*t)*.65
   cam.quaternion.slerp(transition.rotation,1-f)
   if(t===1)transition=null
  }
  c.pan=[pan,tilt]
  canvas.dataset.direction=cam.quaternion.toArray().map(v=>v.toFixed(4)).join(',')
  renderer.render(scene,cam)
  renderer.shadowMap.autoUpdate=false
  const used=[]
  const w=el.clientWidth,h=el.clientHeight
  labels.forEach((label,i)=>{
   const pt=points[i].clone();pt.y+=i===0?.4:.8
   const v=pt.project(cam),x=(v.x+1)*w/2,y=(1-v.y)*h/2
   const visible=!c.seated&&!transition&&v.z<1&&v.z>0&&x>0&&x<w&&y>85&&y<h-152&&!used.some(([u,t])=>Math.abs(u-x)<96&&Math.abs(t-y)<48)
   label.hidden=!visible
   if(visible){used.push([x,y]);label.style.left=clamp(x,52,w-52)+'px';label.style.top=y+'px'}
  })
  update(c.t,c.play)
  if(c.changed){
   const then=c.changed
   canvas.dataset.latency=(performance.now()-then).toFixed(2)
   requestAnimationFrame(()=>canvas.dataset.nextRaf=(performance.now()-then).toFixed(2))
   c.changed=0
  }
  canvas.dataset.eye=cam.position.toArray().map(n=>n.toFixed(2)).join(',')
  canvas.dataset.frame=String(+canvas.dataset.frame+1||1)
 }
 draw(performance.now())
 return ()=>{cancelAnimationFrame(frame);resize.disconnect();scene.traverse(m=>{m.material?.map?.dispose();m.material?.dispose();m.geometry?.dispose();if(m.isInstancedMesh||m.isReflector)m.dispose()});sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()}
}
