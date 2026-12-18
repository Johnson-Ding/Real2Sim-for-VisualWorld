// Schematic floor plan and actor paths. All output clips share a 30 s clock.
function createRuntime(story,motion,dialog){
 const canvas=document.querySelector('#simulation'),g=canvas.getContext('2d');
 const output=document.querySelector('.output'),toggle=document.querySelector('#toggleRun');
 const time=document.querySelector('.readout time'),event=document.querySelector('#event'),bar=document.querySelector('.track i');
 const clips=[],events=[['候诊中','Waiting'],['十七号亮起','No. 17 lights up'],['留观区开门','Door opens']];
 let role=0,en=true,visible=false,paused=motion.matches,t=0,last=0,frame=0,active=null;
 g.scale(2,2);
 function line(points,color,width=1,fill){
   g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 function dot([x,y],radius,color){
   g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fillStyle=color;g.fill();
 }
 const point=(x,y,z=0)=>[300+25*x-22*y,152+8*x+9*y-z];
 function box(x,y,w,d,h,c='#dca4819c'){
   const floor=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(a=>point(...a));
   const roof=floor.map(([a,b])=>[a,b-h]);
   line(floor,c,.8,'#1b120d');floor.forEach((p,i)=>line([p,roof[i]],c,.8));
   line(roof,c,1,'#38241b');
 }
 function draw(){
   const stage=t<10?0:t<24?1:2;
   const clock='00:'+String(Math.floor(t)).padStart(2,'0')+'.'+Math.floor(t*10)%10;
   if(time.textContent!==clock)time.textContent=clock;
   if(event.textContent!==events[stage][+en])event.textContent=events[stage][+en];
   bar.style.transform='scaleX('+t/30+')';
   g.clearRect(0,0,600,290);
   for(const z of [-27,-14,0]){
     const corners=[[-6,-5],[6,-5],[6,5],[-6,5]].map(a=>point(...a,z));
     line(corners,z?'#ff946748':'#ffa56bbf',1.2,z?'#321b1433':'#241710e6');
     for(let i=0;i<4;i++){
       const a=corners[i],b=corners[(i+1)%4],p=(t*.32+i*.27-z*.03)%1;
       dot(a.map((v,j)=>v+(b[j]-v)*p),2,'#ff9865');
     }
   }
   for(let x=-5;x<=5;x++)line([point(x,-5),point(x,5)],'#ffac812d');
   for(let y=-4;y<=4;y++)line([point(-6,y),point(6,y)],'#ffac812d');
   const sweep=t*3%12-6;
   line([point(sweep,-5),point(sweep,5)],'#ffb58b88',1.6);
   // Back wall, sliding doors, reception desk and seats
   box(-6,-5,4.8,.15,31);box(1.2,-5,4.8,.15,31);
   const gap=Math.min(1,Math.max(0,t-24)*.6);
   for(const x of [-1.2-gap,gap])box(x,-5,1.2,.1,26,'#ffb389');
   box(-6,-5,.1,10,31);
   for(let i=0;i<5;i++)box(-5.96,-4.8+i*2,.03,1.7,23,'#f9d4bb77');
   box(-4.9,-.4,3.5,.9,14);box(-4.9,.5,.75,2.2,14);
   box(-4.2,-.25,.8,.45,19);
   for(let i=0;i<6;i++){
     box(4,-3.9+i*1.35,.95,1.1,7);
     box(4.85,-3.9+i*1.35,.1,1.1,17);
   }
   const progress=Math.max(0,Math.min(1,(t-12)/12));
   const anchors=[[-1+progress,3-6*progress],[-3+3.8*progress,-1-1.5*progress],[2.3-1.2*progress,1-5*progress]];
   const focus=point(...anchors[role],16);
   anchors.forEach((a,i)=>{
     const p=point(...a),head=point(...a,16),color=i===role?'#ff8952':'#f4dfd0';
     line([p,head],color,1.8);dot(head,i===role?5:3,color);
     if(i===role){g.beginPath();g.ellipse(...p,13+5*Math.sin(t*4),5,0,0,Math.PI*2);g.strokeStyle=color;g.stroke()}
   });
   const beam=g.createLinearGradient(0,0,0,focus[1]);
   beam.addColorStop(0,'#ff97400a');beam.addColorStop(1,'#ff79354d');
   line([[56,0],focus,[544,0]],'#ff996446',1,beam);
   for(let i=0;i<55;i++){
     const p=(t*.62+i*.618)%1,x=55+(i*137%490);
     dot([focus[0]*(1-p)+x*p,focus[1]*(1-p)],1+i%3*.32,'#ffbc85bd');
   }
   if(stage){
     g.fillStyle='#ffb078';g.font='bold 16px Menlo';g.fillText('17',...point(-4.6,0,35));
   }
 }
 // The world clock advances independently, even while a new camera buffers.
 let epoch=null;
 function clock(now=performance.now()){
   return epoch===null?t:((now-epoch)/1000)%30;
 }
 function load(i){
   if(clips[i])return clips[i];
   const video=document.createElement('video');
   video.muted=true;video.playsInline=true;video.loop=true;video.preload='auto';
   video.src='media/'+story.files[i]+'.mp4';
   video.onloadedmetadata=()=>{video.currentTime=clock()};
   video.onseeked=video.onloadeddata=()=>{if(i===role)refresh()};
   video.onerror=()=>{if(i===role){paused=true;refresh()}};
   output.insertBefore(video,toggle);clips[i]=video;return video;
 }
 function tick(now){
   if(now-last>33){
     t=clock();
     if(active?.readyState>=2&&!active.seeking&&Math.abs(t-active.currentTime)>.35)
       active.currentTime=t;
     draw();last=now;
   }
   frame=requestAnimationFrame(tick);
 }
 function refresh(){
   cancelAnimationFrame(frame);
   t=clock();
   if(paused)epoch=null;
   else if(visible&&epoch===null)epoch=performance.now()-t*1000;
   const open=visible&&!document.hidden&&!dialog.open;
   const current=open?load(role):clips[role];
   if(current&&active!==current){
     active?.pause();active=current;
     if(current.readyState)current.currentTime=t;
   }
   if(current?.readyState>=2)clips.forEach(v=>v.classList.toggle('active',v===current));
   toggle.innerHTML='<svg><use href="#'+(paused?'play':'pause')+'"/></svg>';
   toggle.ariaLabel=paused?(en?'Play simulation':'播放演示'):(en?'Pause simulation':'暂停演示');
   if(open&&!paused){
     current.play().catch(e=>{if(current===active&&e.name==='NotAllowedError'){paused=true;refresh()}});
     frame=requestAnimationFrame(tick);
   }else active?.pause();
   draw();
 }
 toggle.onclick=()=>{
   if(active?.error){active.load();paused=true}
   paused=!paused;refresh();
 };
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(output);
 new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',refresh);
 motion.addEventListener('change',()=>{paused=motion.matches;refresh()});
 return {select(i,english){role=i;en=english;refresh()}};
}
