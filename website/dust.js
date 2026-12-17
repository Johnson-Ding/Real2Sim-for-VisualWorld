// A tilted ring of stars in perspective. Cache the fine grains by depth,
// then project the nearest embers individually as the viewer moves.
window.dust=function(root){
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 let seed=413;
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const gauss=()=>rand()+rand()+rand()-2*rand()*.5-1;
 let width,height,ratio,mobile,layers=[],sparks=[],active=false,frame,last=0,age=0;
 let mouseX=0,mouseY=0,dx=0,dy=0,drag=0,move=0;
 const halo=root.querySelector('.halo');
 const palette=['#fff2d1','#ffc089','#ffaa66','#ff7135','#ff4b1a','#ffebcb'];
 function project(angle,r,z,wave){
   const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
   const depth=.42*x-.32*y+z;
   const k=1/(1+.45*depth);
   const u=x*k,v=(y+.18*x+wave)*k;
   return mobile?[width*(.51+.58*u),height*(.31+.194*v),k]:
     [width*(.75+.262*u),height*(.454+.327*v),k];
 }
 function build(){
   width=root.clientWidth;height=root.clientHeight;
   mobile=(width<=760||width/innerHeight<=.8)&&!(width>innerHeight&&innerHeight<=570);
   ratio=Math.min(devicePixelRatio,1.6,2048/width);
   canvas.width=width*ratio;canvas.height=height*ratio;
   layers=[];sparks=[];seed=413;
   for(let layer=0;layer<3;layer++){
     const sheet=document.createElement('canvas');sheet.width=canvas.width;sheet.height=canvas.height;
     const c=sheet.getContext('2d');c.scale(ratio,ratio);
     const n=mobile?9900:21000;
     for(let j=0;j<n;j++){
       const a=rand()*6.283,stream=j%7,cloud=rand();
       const thickness=(.012+.18*cloud**3)*(.6+.38*Math.sin(4*a+layer));
       const z=.12*(1-layer)+gauss()*.07;
       const r=.83+stream*.047+.065*Math.sin(3*a+stream*.56)+gauss()*thickness;
       const [x,y,k]=project(a,r,z,.066*Math.cos(4*a+stream*.82));
       if(x<0||x>width||y<0||y>height)continue;
       const light=(.88+.45*Math.cos(a*3+1))*(.72+.28*Math.sin(a*9+stream));
       const size=(.46+rand()**4*1.32)*k*(mobile?.92:1);
       c.globalAlpha=Math.min(.96,(.09+rand()*.92)*light*(1-.4*cloud));
       c.fillStyle=palette[Math.floor(rand()*palette.length)];
       c.fillRect(x,y,size,size);
     }
     layers.push(sheet);
   }
   for(let j=0;j<(mobile?410:1150);j++){
     const z=rand()-.52;
     sparks.push({a:rand()*6.283,r:1+gauss()*.39,z,speed:(.008+rand()*.036),size:.35+rand()**8*2.1,color:palette[Math.floor(rand()*6)],phase:rand()*6.283});
   }
   draw();
 }
 function draw(){
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
   ctx.globalCompositeOperation='lighter';
   const burst=Math.exp(-age*1.8);
   layers.forEach((layer,i)=>{
     const zoom=1+.014*Math.sin(age*.37+i*3)+burst*(i+1)*.105+Math.abs(move)*.00032;
     const x=width*(mobile?.5:.73),y=height*(mobile?.31:.45);
     ctx.save();
     ctx.translate(x+(i+1)*dx+move*.7,y+(i+1)*dy);
     ctx.rotate(.021*Math.sin(age*.35+i*2)+burst*(i-1)*.21);
     ctx.scale(zoom,zoom);ctx.globalAlpha=.98;
     ctx.drawImage(layer,-x,-y,width,height);ctx.restore();
   });
   for(const point of sparks){
     const a=point.a+age*point.speed;
     let [x,y,k]=project(a,point.r+burst*.18,point.z,.04*Math.sin(3*a+age*.22));
     x+=k*(dx*3+move);y+=k*dy*3;
     if(x<0||y<0||x>width||y>height)continue;
     const size=point.size*k*(mobile?.68:1);
     const intensity=.32+.25*Math.cos(point.phase+age*.75);
     ctx.fillStyle=point.color;
     if(size>1.6){
       ctx.globalAlpha=intensity*.1;
       ctx.beginPath();ctx.arc(x,y,size*2.6,0,Math.PI*2);ctx.fill();
       ctx.globalAlpha=intensity*.27;
       ctx.beginPath();ctx.arc(x,y,size*1.35,0,Math.PI*2);ctx.fill();
     }
     ctx.globalAlpha=intensity;ctx.beginPath();ctx.arc(x,y,size*.53,0,Math.PI*2);ctx.fill();
   }
 }
 function tick(now){
   if(!active)return;
   frame=requestAnimationFrame(tick);
   if(now-last<25)return;
   age+=Math.min((now-last)/1000,.05);last=now;
   dx+=(mouseX-dx)*.13;dy+=(mouseY-dy)*.13;move+=(drag-move)*.2;
   draw();
 }
 root.addEventListener('pointermove',e=>{
   if(!active)return;
   const rect=root.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   mouseX=(x/width-.5)*8;mouseY=(y/height-.5)*7;
   halo.style.setProperty('--x',x+'px');halo.style.setProperty('--y',y+'px');
 });
 root.addEventListener('pointerleave',()=>{mouseX=mouseY=0});
 new ResizeObserver(()=>{if(width!==root.clientWidth||height!==root.clientHeight)build()}).observe(root);
 return {drag(x){drag=x},run(value){
   if(active===value)return;
   active=value;
   if(active)frame=requestAnimationFrame(tick);else cancelAnimationFrame(frame);
 }};
};
