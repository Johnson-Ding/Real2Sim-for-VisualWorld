import * as T from 'three'
// Furniture is part of the courtyard's instanced geometry. The display is a live canvas texture.
export function buildDesk({box,tube,ball,rod,flowers,tex,V}){
 const x=-.83,z=7.9,dark='#313638',wood='#d29960',cream='#f7eed6'
 const plank=(u,y,v,w,h,d,color,...a)=>box(x+u,y,z+v,w,h,d,color,...a)
 const round=(u,y,v,d,h,color)=>tube(x+u,y,z+v,d,h,d,color)
 for(let i of [-1,1])for(let j of [-1,1]){
  round(i*.59,.357,j*.29,.045,.716,dark)
  round(i*.2,.215,.78+j*.18,.03,.43,dark)
 }
 plank(0,.435,.78,.48,.05,.45,'#435349')
 plank(0,.72,1.01,.47,.32,.035,'#435349')
 for(const i of [-1,1])round(i*.2,.57,1.01,.024,.33,dark)
 plank(0,.725,0,1.38,.05,.78,'#815238')
 for(let i=0;i<8;i++)plank(0,.758,-.35+i*.1,1.39,.022,.099,['#ddaf7c','#e0b785','#e1b783'][i%3])
 flowers(x-.33,.77,z-.18,.28)
 for(let i=0;i<3;i++)plank(-.445,.789+.035*i,.07,.22,.034,.31,['#964635',cream,'#39584d'][i],0,i*.13)
 // Ceramic cup, handle, coffee.
 round(.16,.777,-.03,.17,.014,cream)
 round(.16,.837,-.03,.098,.11,cream)
 round(.16,.893,-.03,.087,.002,'#573323')
 for(let i=0;i<13;i++)ball(x+.208+.033*Math.sin(i*Math.PI/12),.839+.03*Math.cos(i*Math.PI/12),z-.03,.011,.012,.014,cream)
 plank(.24,.779,.211,.16,.018,.222,'#375549')
 plank(.24,.791,.211,.151,.008,.209,cream)
 for(let i=0;i<11;i++)plank(.24,.7955,.15+i*.012,.111,.0006,.0009,'#998d7d')
 rod(V(x+.276,.803,z+.152),V(x+.292,.803,z+.279),.008,dark)
 // Laptop, keyboard, touchpad and hinge.
 const u=-.095
 plank(u,.778,.103,.368,.019,.25,'#a5a7a1')
 plank(u,.788,.182,.132,.002,.069,'#878c89')
 for(let j=0;j<5;j++)for(let i=0;i<14;i++)plank(u-.15+.023*i,.79,.012+j*.025,.021,.004,.022,dark)
 plank(u,.907,-.049,.373,.243,.014,dark,-.22)
 const map=tex(800,500,()=>{})
 const panel=new T.MeshBasicMaterial({map})
 plank(u,.907,-.04,.353,.223,.002,panel,-.22)
 return text=>{
  const g=map.image.getContext('2d')
  g.fillStyle='#203d39';g.fillRect(0,0,800,500)
  g.fillStyle='#f3c886';g.font='bold 30px Georgia';g.fillText('Happy Cookie    /    01',52,71)
  g.fillRect(52,105,690,2)
  g.fillStyle='#f1eddd';g.font='40px sans-serif'
  const chars=Array.from(text||'窗外的树，水里的光。')
  let x=52,y=183
  for(const ch of chars){
   const w=g.measureText(ch).width
   if(ch==='\n'||x+w>749){x=52;y+=60}
   if(ch==='\n')continue
   if(y>455)break
   g.fillText(ch,x,y);x+=w
  }
  map.needsUpdate=true
 }
}
