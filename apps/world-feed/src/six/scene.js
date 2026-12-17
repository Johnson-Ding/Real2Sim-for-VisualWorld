import * as T from 'three'
import worlds from './worlds.json'
const V=(...a)=>new T.Vector3(...a)
export function sixPose(id,c){
 const {views}=worlds[id]
 if(c.active){
   let v=views[id==='ipanema'?1:id==='matatu'?2:0]
   const k=Math.min(1,c.active/1350)
   if(id==='rumsky')v=[0,1.24,2,0.8,3+k*5,-2]
   if(id==='tabletop')v=[-1.9,1.76,-.16,-4.4,-4-k*5,-13]
   if(id==='suryard')v=[-4.33,2.15,.53,-2.4,2.14,0]
   return [V(...v),V(...v.slice(3))]
 }
 const s=c.t/c.seconds,j=Math.min(c.order.length-1,Math.floor(s)),f=s-j
 const v=views[c.order[j]],prev=views[c.order[j-1]]
 const a=f*2*Math.PI, eye=V(...v),look=V(...v.slice(3))
 if(id==='tabletop'&&c.order[j]===2){
  const dz=-1.38*(1+Math.cos(a))
  eye.z+=dz;eye.y+=dz*.417;look.z+=dz;look.y+=dz*.417
 }
 const side=look.clone().sub(eye);side.y=0;side.normalize()
 const orbit=side.clone().cross(V(0,1,0)).multiplyScalar(v[6]*Math.sin(a))
 eye.add(orbit).addScaledVector(side,.5*v[7]*(1-Math.cos(a)))
 eye.y+=.092*Math.sin(a)*v[7];look.addScaledVector(orbit,.22)
 if(id==='rumsky'&&c.order[j]===1)look.y+=1.4*(1-Math.cos(a))
 if(id==='tabletop'&&c.order[j]===1)eye.y+=.68*(1-Math.cos(a))
 if(prev&&f<.46){
   const w=.5+.5*Math.cos(f/.46*Math.PI)
   if(['bosang','tabletop','suryard'].includes(id)||id==='matatu' && [0,2].includes(c.order[j])!==[0,2].includes(c.order[j-1])){
    if(w>.5)return [V(...prev),V(...prev.slice(3))]
   }else{eye.lerp(V(...prev),w);look.lerp(V(...prev.slice(3)),w)}
 }
 return [eye,look]
}
export function setup(id,scene,sun,cam,renderer){
 const w=worlds[id],night=id==='rumsky'
 const C=s=>new T.Color('#'+s)
 cam.fov=68;cam.far=260;cam.near=.028
 scene.remove(scene.children[0])
 const sky=new T.Mesh(new T.SphereGeometry(144,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,fog:false,
 uniforms:{above:{value:C(w.sky[1])},below:{value:C(w.sky[0])}},
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 above,below;
 float rand(vec2 v){return fract(sin(dot(v,vec2(123.5,413.1)))*3423.312);}
 float noise(vec2 v){vec2 a=floor(v),b=smoothstep(0.,1.,fract(v));
 return mix(mix(rand(a),rand(a+vec2(1,0)),b.x),mix(rand(a+vec2(0,1)),rand(a+vec2(1)),b.x),b.y);}
 void main(){
 vec3 d=normalize(v-cameraPosition);
 vec3 col=mix(below,above,pow(smoothstep(-.03,${night?'.55':'.87'},d.y),.51));
 vec2 st=d.xy/max(.1,abs(d.z));vec2 u=st*vec2(3.,13.);
 float f=noise(u)*.53+noise(u*2.15)*.27+noise(u*5.)*.16+noise(u*10.)*.09;
 if(${night}){
  float band=abs(st.x+.34*st.y-.21+.06*sin(st.y*6.));
  col+=vec3(.135,.14,.29)*exp(-band*10.)*f*f;
 }else{
  col=mix(col,vec3(1.,.92,.85),smoothstep(.5,.91,f)*.55);
  if(${id==='ipanema'}){
   float r=length(d-normalize(vec3(-.245,.145,-1.)));
   col+=vec3(1.,.53,.19)*exp(-r*11.)+vec3(1.,.89,.56)*(1.-smoothstep(.033,.036,r));
  }
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky);scene.fog=new T.FogExp2(night?0x432745:C(w.sky[0]),w.fog)
 sun.position.set(...w.sun);sun.intensity=w.sun[3];sun.color.set(night?0x8b9bff:0xffe0b5)
 const fill=scene.children.find(m=>m.isHemisphereLight)
 fill.intensity=night?.92:1.78;fill.color.set(night?0x989fdc:0xe6f4ff);fill.groundColor.set(night?0xb14c3b:0xfcc58a)
 sun.shadow.mapSize.set(3072,3072)
 renderer.shadowMap.type=T.PCFShadowMap
 const add=(geo,col,x,y,z,mat)=>{let m=new T.Mesh(geo,mat||new T.MeshLambertMaterial({color:col}));m.position.set(x,y,z);scene.add(m);m.castShadow=true;return m}
 function light(x,y,z,c,i){const m=new T.PointLight(c,i,13);m.position.set(x,y,z);scene.add(m);return m}
 let seed=6142;const r=()=> (seed=seed*16807%2147483647)/2147483647
 let animate=()=>{}
 if(night){
  for(let i=0;i<4;i++){
   const xyz=[],g=new T.BufferGeometry()
   for(let j=0;j<[19000,2400,680,180][i];j++){
    let a=r()*6.28,t=r(),v=V(Math.cos(a)*Math.sqrt(1-t*t),t,Math.sin(a)*Math.sqrt(1-t*t))
    if(j<12000&&i===0)v=V((r()+r()+r()-1.5)*.27+.15-.36*t,t,-1+t*.65).normalize()
    xyz.push(...v.multiplyScalar(104).toArray())
   }
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   scene.add(new T.Points(g,new T.PointsMaterial({color:[0xada7e8,0xffffff,0xfee6af,0xfffffb][i],size:[.153,.225,.33,.52][i],transparent:true,opacity:[.27,.69,.97,1][i],fog:false,depthWrite:false,blending:T.AdditiveBlending})))
  }
  light(-1,.58,1,0xff842c,7);light(.93,.58,2,0xff8822,6);light(-4,1,-4,0xff7733,94);light(5,1,-7,0xff7935,135)
 }
 if(id==='ipanema'){
  const ball=add(new T.DodecahedronGeometry(.249,2),0xfff7de,0,.249,2)
  ball.castShadow=false
  const contact=add(new T.CircleGeometry(.227,24),0,0,.021,0,new T.MeshBasicMaterial({color:0x642711,transparent:true,opacity:.43}))
  contact.rotation.x=-Math.PI/2;contact.castShadow=false
  for(const v of new T.IcosahedronGeometry(1,0).attributes.position.array.reduce((a,n,i)=>{if(i%3===0)a.push([]);a.at(-1).push(n);return a},[])){
   const q=V(...v)
   if(ball.children.some(m=>m.position.dot(q)>.2))continue
   const patch=new T.Mesh(new T.CircleGeometry(.083,5),new T.MeshLambertMaterial({color:0x0b2c63,side:T.DoubleSide}))
   patch.position.copy(q).multiplyScalar(.248);patch.lookAt(q);ball.add(patch)
  }
  animate=(f,active)=>{let t=active?Math.min(1,active/1300):.5-.5*Math.cos(f*Math.PI*2)
   ball.position.set(-.6-.76*t,.252+Math.sin(Math.PI*t)*1.29,2.63-t*7.02);ball.rotation.x=-11*t;contact.position.x=ball.position.x;contact.position.z=ball.position.z;contact.material.opacity=.55/Math.max(1,4*ball.position.y)}
 }
 if(id==='matatu'){light(-3.6,3.1,4.9,0xffdfac,23);const a=light(0,2.47,-1,0xff3399,1.8),d=light(0,2.48,2,0x24faff,1.9);animate=(f,active)=>a.intensity=d.intensity=active?7:1.65}
 if(id==='tabletop'){
  const cabins=scene.children.filter(m=>m.name.startsWith('cabin_'))
  animate=f=>{const dz=-1.38*(1+Math.cos(f*2*Math.PI));for(const m of cabins){m.position.set(0,dz*.417,dz);m.castShadow=false}}
 }
 if(id==='bosang'){
   const paper=scene.getObjectByName('paper'),map=paper.material.map
   const cv=document.createElement('canvas');cv.width=cv.height=1024
   const g=cv.getContext('2d'),ink=new T.CanvasTexture(cv);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=8
   let last=0
   animate=(f,active)=>{
     const n=Math.min(12,Math.ceil((active||0)/127))
     if(last===n)return
     last=n
     if(!n){paper.material.map=map;return}
     g.drawImage(map.image,0,0);g.save();g.translate(498,348)
     for(let i=0;i<n;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-25,-41,-9,-66,0,-64);g.bezierCurveTo(19,-62,18,-33,0,0);g.fillStyle=i%2?'#0f8194':'#185678';g.fill();g.fillStyle='#efb345';g.fillRect(-2,-43,4,41)}
     g.restore();ink.needsUpdate=true;paper.material.map=ink
   }
   scene.addEventListener('cleanup',()=>{map.dispose();ink.dispose()})
 }
 if(id==='suryard'){
   const planks=[]
   for(let i=0;i<5;i++){
     const t=(8.47+i)/15, m=add(new T.BoxGeometry(.101,.16,2.43),i%2?0xd48540:0xb6612b,-2.24*(1-(1-t)**2.8)-.17,.61+2.59*t,0)
     m.castShadow=false;m.visible=false;planks.push(m)
   }
   animate=(f,active)=>planks.forEach((m,i)=>{m.visible=!!active&&active>i*248;m.position.x=-2.24*(1-(1-(8.47+i)/15)**2.8)-.17-(active?Math.max(0,1-(active-i*248)/235):0)})
 }
 return animate
}
