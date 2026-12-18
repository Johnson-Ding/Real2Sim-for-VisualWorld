const $=(sel,base=document)=>base.querySelector(sel);
const all=(sel,base=document)=>Array.from(base.querySelectorAll(sel));
const svg=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const n2=n=>String(n).padStart(2,'0');
const tri=n=>(n+3)%3;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const dialog=$('dialog'), theater=$('.theater');
const sections=[], players=new Set();
let english=true, expanded=null;
const text=pair=>pair[english?1:0];
const stories=[
 {title:['巴黎 · 1832','Paris · 1832'],files:['street','boy','sky'],views:[['沙威','Javert'],['伽弗洛什','Gavroche'],['屋顶','Rooftop']],next:'#feed',nextName:['进入 World Feed','World Feed']},
 {title:['潮线医院 · 十七号','Tideline · No. 17'],files:['lin','xu','qiao'],views:[['艾琳','Erin'],['莱拉','Layla'],['乔岸','Qiao An']],sync:true,next:'#harness',nextName:['世界创作','World Build']}
];
const places=[
 {id:'ipanema',title:['里约 · 伊帕内玛','Rio · Ipanema'],city:['里约','Rio'],views:[['球门','Goal'],['沙滩','Beach'],['海浪','Surf']]},
 {id:'rumsky',title:['约旦 · 瓦迪拉姆','Jordan · Wadi Rum'],city:['瓦迪拉姆','Wadi Rum'],views:[['观星','Stars'],['峡谷','Canyon'],['望远镜','Telescope']]},
 {id:'matatu',title:['内罗毕 · 彩绘小巴','Nairobi · Matatu'],city:['内罗毕','Nairobi'],views:[['驾驶台','Cab'],['车头','Mural'],['音响','Speakers']]},
 {id:'bosang',title:['清迈 · 博桑纸伞','Chiang Mai · Bo Sang'],city:['清迈','Chiang Mai'],views:[['落笔','Brush'],['伞面','Canopy'],['庭院','Yard']]},
 {id:'suryard',title:['苏尔 · 木船坞','Sur · Dhow yard'],city:['苏尔','Sur'],views:[['拼接','Joint'],['船艏','Bow'],['肋骨','Ribs']]},
 {id:'market',title:['伦敦 · 博罗市场','London · Borough Market'],views:[['寻花','Flowers'],['喝咖啡','Coffee'],['逛市集','Market']]},
 {id:'tabletop',title:['开普敦 · 桌山','Cape Town · Table Mountain'],city:['开普敦','Cape Town'],views:[['观景台','Lookout'],['上站','Station'],['缆车','Cable car']]},
 {id:'garden',title:['杭州 · 天目里','Hangzhou · OōEli'],views:[['慢看展','Art'],['喝咖啡','Coffee'],['逛市集','Market']]},
 {id:'bank',title:['伦敦 · 泰晤士河岸','London · Thames'],views:[['看画','Art'],['喝咖啡','Coffee'],['逛书摊','Books']]}
];
for(const p of places)p.files=[0,1,2].map(i=>p.id+'-'+i);

function drag(target,player){
 let start=null,last,velocity=0;
 const finish=(e,cancel=false)=>{
   if(!start||start.pointerId!==e.pointerId)return;
   const x=e.clientX-start.clientX,y=e.clientY-start.clientY;
   if(e.timeStamp-last.timeStamp>100)velocity=0;
   const impulse=x+Math.max(-60,Math.min(60,velocity*85));
   const horizontal=Math.abs(x)>Math.abs(y)*1.12;
   start=null;
   if(!cancel && horizontal && Math.abs(x)>12 && Math.abs(impulse)>Math.min(86,target.clientWidth*.13)){
     player.show(tri(player.index+(x<0?1:-1)));
   }else if(!cancel && player.full && player.feed && !horizontal && Math.abs(y)>42){
     changePlace(player.place+(y<0?1:-1));
   }
   player.shift(0);
 };
 target.addEventListener('pointerdown',e=>{
   if(start||!e.isPrimary||e.button!==0||e.target.closest('button,a,input'))return;
   start=last=e;velocity=0;
   target.setPointerCapture(e.pointerId);
 });
 target.addEventListener('pointermove',e=>{
   if(!start||start.pointerId!==e.pointerId)return;
   let dx=e.clientX-start.clientX;
   if(Math.abs(dx)>Math.abs(e.clientY-start.clientY)){
     velocity=.5*velocity+.5*(e.clientX-last.clientX)/Math.max(1,e.timeStamp-last.timeStamp);
     player.shift(85*Math.tanh(dx/230));
   }
   last=e;
 });
 target.addEventListener('pointerup',e=>finish(e));
 for(const key of ['pointercancel','lostpointercapture'])target.addEventListener(key,e=>finish(e,true));
}
class Player{
 constructor(root,story,full=false,index=0,start=0){
   this.root=root;this.story=story;this.full=full;this.feed=!!story.id;
   this.visible=full;this.paused=motion.matches;this.index=index;
   this.place=places.indexOf(story);
   this.screen=$('.screen',root);this.switches=$('.switches',root);
   this.pause=$('.pause',root);this.note=$('.note',root);
   this.shots=[];this.fail=false;
   this.pause.onclick=()=>{
     if(this.fail){this.active.remove();this.shots[this.index]=null;this.paused=false;this.show(this.index);return}
     this.paused=!this.paused;this.refresh();
   };
   this.switches?.addEventListener('click',this.choose=e=>{
     const button=e.target.closest('.view');if(button)this.show(Number(button.dataset.i));
   });
   
   drag(this.full?this.screen:this.root,this);
   if(!this.full){
     this.observer=new IntersectionObserver(([entry])=>{this.visible=entry.isIntersecting;this.refresh()},{threshold:0});
     this.observer.observe(root);
     if(!this.feed)this.dust=window.dust?.(root);
   }
   if(full&&!this.feed){
     const slider=$('input',root);
     slider.oninput=()=>{if(this.video.readyState)this.video.currentTime=+slider.value};
   }
   players.add(this);this.show(index,start);
 }
 shift(px){
   if(motion.matches)return;
   this.screen.style.transition=px?'none':'transform .62s cubic-bezier(.16,.86,.23,1)';
   this.screen.style.transform=px?`translateX(${px}px) scale(1.06)`:'';
   this.dust?.drag(px);
 }
 make(i){
   const file=this.story.files[i],wrap=document.createElement('div');
   wrap.className='shot';
   wrap.innerHTML=`<img src="${this.feed?'app/images/shot-':'media/'}${file}.jpg" alt=""><video playsinline muted loop preload="none" aria-hidden="true"></video>`;
   this.screen.append(wrap);
   const v=$('video',wrap);v.muted=true;
   v.playbackRate=this.feed||this.story.sync?1:.62;
   v.onloadedmetadata=()=>{
     if(v.jump!=null)v.currentTime=Math.min(v.jump,v.duration-.05);
     v.jump=null;
   };
   v.onloadeddata=()=>{wrap.classList.add('ready');if(wrap===this.active)this.clock()};
   v.ontimeupdate=()=>{if(wrap===this.active)this.clock()};
   v.onerror=()=>{wrap.classList.remove('ready');if(wrap===this.active){this.fail=true;this.refresh()}};
   v.src=(this.feed?'app/video/':'media/')+file+'.mp4';
   return wrap;
 }
 show(i,start){
   if(this.active)this.root.classList.remove('cover');
   const time=start??(this.story.sync?this.video?.currentTime:0)??0;
   if(this.active&&i!==this.index){
     this.video.pause();
     const old=this.active;
     old.classList.remove('on');
     if(!motion.matches){
       old.classList.add('leaving');
       clearTimeout(old.fade);
       old.fade=setTimeout(()=>old.classList.remove('leaving'),460);
     }
   }
   this.index=i;
   const shot=this.shots[i]??=this.make(i);
   this.active=shot;this.video=$('video',shot);
   if(time||this.story.sync){
     if(this.video.readyState)this.video.currentTime=time;
     else this.video.jump=time;
   }
   this.fail=!!this.video.error;
   if(!shot.classList.contains('on')){
     shot.classList.remove('leaving');
     void shot.offsetWidth;
     shot.classList.add('on');
   }
   if(this.paused && time && !this.video.readyState)this.video.preload='auto';
   this.labels();this.refresh();
 }
 labels(){
   const story=this.story;
   if(this.switches){
     if(this.switches.dataset.set!==story.files[0]){
       this.switches.dataset.set=story.files[0];
       this.switches.innerHTML=story.files.map((file,i)=>`<button class="view" data-i="${i}">${this.feed?'':`<img src="media/${file}.jpg" alt="">`}<span><b class="number">${n2(i+1)}</b><span class="name"></span></span></button>`).join('');
     }
     all('.view',this.switches).forEach((b,i)=>{
       b.setAttribute('aria-pressed',i===this.index);
       $('.name',b).textContent=text(story.views[i]);
     });
   }
   if(this.full){
     $('.now',this.root).textContent=text(story.title);
     if(!this.feed)$('input',this.root).ariaLabel=text(['播放进度','Seek']);
   }else if(!this.feed){
     $('.next span:last-child',this.root).textContent=text(story.nextName);
   }
   this.status();
 }
 clock(){
   if(!this.full||this.feed)return;
   const v=this.video,d=v.duration||0,slider=$('input',this.root);
   slider.disabled=!d;slider.max=d;slider.value=v.currentTime;
   $('.time',this.root).textContent=`${n2(Math.floor(v.currentTime))} / ${n2(Math.ceil(d))} s`;
 }
 status(){
   let label=text(this.fail?['重试加载','Retry video']:this.paused?['播放','Play']:['暂停','Pause']);
   this.pause.ariaLabel=label;this.pause.title=label;
   this.pause.hidden=this.root.classList.contains('cover');
   this.pause.innerHTML=this.fail?'↻':svg(this.paused?'play':'pause');
   this.note.textContent=this.fail?text(['视频加载失败，已显示静帧','Video unavailable · Still frame']):'';
   this.note.hidden=!this.fail;
   this.clock();
 }
 refresh(){
   const run=this.visible&&!document.hidden&&(this.full||!dialog.open)&&!this.paused&&!this.fail;
   const v=this.video;
   if(run&&!this.root.classList.contains("cover")){
     v.play().catch(err=>{
       if(v===this.video&&err.name==='NotAllowedError'){this.paused=true;this.status();this.dust?.run(false)}
     });
   }else v.pause();
   this.dust?.run(run&&!motion.matches&&!this.root.classList.contains('cover'));this.status();
 }
 setPlace(i){
   if(i===this.place)return;
   this.clear();this.place=i;this.story=places[i];this.show(0);
 }
 clear(){
   for(const s of this.shots)if(s){
     const v=$('video',s);v.onerror=v.onloadedmetadata=v.onloadeddata=v.ontimeupdate=null;
     v.pause();v.removeAttribute('src');v.load();s.remove();
   }
   this.shots=[];this.video=this.active=null;
 }
}
const screen='<div class="screen"></div>';
const pause='<button class="pause circle"></button>';
const note='<span role="status" class="note" hidden></span>';
const views='<div class="switches"></div>';
const hint=`<span class="hint">${svg('both')}<span data-en="Drag to switch views">横拖切换视角</span></span>`;
for(const root of all('.stage')){
 const story=root.id==='tide'?stories[1]:stories[0];
 root.insertAdjacentHTML('afterbegin',screen+'<canvas aria-hidden="true"></canvas><div class="halo"></div>');
 $('.copy',root).insertAdjacentHTML('beforeend',`<div class="actions"><button class="primary">${svg('play')}<span data-en="Enter world">进入世界</span></button>${hint}</div>${note}`);
 root.insertAdjacentHTML('beforeend',`<div class="controls"><a class="next" href="${story.next}"><span class="circle">${svg('down')}</span><span></span></a><div class="rail">${views}${pause}</div></div>`);
 const p=new Player(root,story);
 $('.primary',root).onclick=()=>openPlayer(p);
 sections.push(p);
}
const feed=createGallery();
sections.push(feed);
function changePlace(i){
 feed.setPlace(i);
 if(expanded?.feed)expanded.setPlace(feed.place);
}
function openPlayer(p,index=p.index,start=p.video.currentTime){
 const isFeed=p.feed;
 theater.classList.toggle('feedPlayer',isFeed);
 theater.innerHTML=isFeed?
  `<div class="pager"><button class="prev circle" aria-label="上一站" data-label="Previous place">${svg('down')}</button><span class="now"></span><button class="after circle" aria-label="下一站" data-label="Next place">${svg('down')}</button></div>${screen}${pause}${views}<small data-en="Swipe sideways for views · Up or down for places">左右换机位 · 上下换地点</small>${note}`:
  `<h3 class="now"></h3>${screen}<div class="scrub">${pause}<input type="range" min="0" step=".01" value="0"><span class="time"></span></div>${views}${note}`;
 dialog.showModal();sections.forEach(item=>item.refresh());
 expanded=new Player(theater,p.story,true,index,start);
 expanded.origin=p;
 if(isFeed){
   $('.prev',theater).onclick=()=>changePlace(feed.place-1);
   $('.after',theater).onclick=()=>changePlace(feed.place+1);
 }
 translate();
}
$('.close').onclick=()=>dialog.close();
dialog.onclose=()=>{
 const p=expanded;
 if(!p)return;
 const t=p.video.currentTime;
 players.delete(p);p.clear();p.switches.removeEventListener('click',p.choose);
 expanded=null;theater.innerHTML='';
 p.origin.show(p.index,t);sections.forEach(item=>item.refresh());
};
const hospital=sections[0];
const memories=[
 ['父亲留下的十七号纸条还在我手里。','I still have my father’s ticket, number 17.'],
 ['昨晚，我把一个作废的号码排回了队里。','Last night I put a cancelled number back in the queue.'],
 ['维修终端显示，十七号门早已断电。','My terminal says door 17 has no power.']
];
const runtime=createRuntime(hospital.story,motion,dialog);
let role=0;
function selectRole(i){
 role=i;
 all('#roles button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('#recall').textContent=text(memories[i]);
 $('#observer').textContent=text(hospital.story.views[i]);
 runtime.select(i,english);
}
hospital.story.views.forEach(([cn,en],i)=>{
 const pick=document.createElement('button');

 pick.textContent=cn;pick.dataset.en=en;
 pick.onclick=()=>selectRole(i);
 $('#roles').append(pick);
});

function translate(){
 document.documentElement.lang=english?'en':'zh-CN';
 document.title='Open World — '+text(['同一个世界，你想从哪里看？','One world. Whose eyes?']);
 all('[data-en]').forEach(el=>{el.dataset.zh??=el.innerHTML;el.innerHTML=english?el.dataset.en:el.dataset.zh});
 all('[data-label]').forEach(el=>{el.dataset.cn??=el.getAttribute('aria-label');el.setAttribute('aria-label',english?el.dataset.label:el.dataset.cn)});
 all('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.lang===document.documentElement.lang));
 selectRole(role);feed.labels();players.forEach(p=>p.labels());
}
all('[data-lang]').forEach(b=>b.onclick=()=>{english=b.dataset.lang==='en';translate()});
const menu=$('.hamburger');
function toggleMenu(on){$('header').classList.toggle('open',on);menu.setAttribute('aria-expanded',on)}
menu.onclick=()=>toggleMenu(!$('header').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')toggleMenu(false);
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 const p=expanded||($('.gallery').contains(e.target)?feed:null)||sections.find(item=>{
   const r=item.root.getBoundingClientRect();return r.top<innerHeight*.5&&r.bottom>innerHeight*.5;
 });
 if(!p)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();
   const delta=e.key==='ArrowLeft'?-1:1;
   if(p===feed)changePlace(feed.place+delta);
   else p.show(tri(p.index+delta));
 }
 if(expanded?.feed&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();changePlace(feed.place+(e.key==='ArrowUp'?-1:1));
 }
});
document.addEventListener('visibilitychange',()=>players.forEach(p=>p.refresh()));
motion.addEventListener('change',()=>players.forEach(p=>{p.paused=motion.matches;p.refresh()}));
translate();

const kitURL='https://johnson-ding.github.io/Real2Sim-for-VisualWorld/world-harness.zip';
$('#copyAgent').onclick=async()=>{
 const prompt=text([
  `请使用 Open World Harness。下载 ${kitURL} 并解压到新目录。若无法下载，请使用我提供的解压文件夹。阅读 world-harness/skills/open-world/SKILL.md 并检查脚本，在 world-harness 根目录执行 python3 skills/open-world/scripts/preflight.py pack.json。保留示例，用我的剧本另建三视角时间线，列出公共事件和每人私有记忆。没有剧本就先展示示例的三条轨道。先不要启动渲染或付费服务。`,
  `Use Open World Harness. Download ${kitURL} into a fresh directory and extract it, or use the extracted folder I provide. Read world-harness/skills/open-world/SKILL.md and inspect the scripts. From world-harness run python3 skills/open-world/scripts/preflight.py pack.json. Preserve the example. Turn my story into a separate timeline with three viewpoints, shared events and private memories. If I have not supplied a story, show me the three example tracks. Do not start rendering or paid services yet.`
 ]);
 const manual=$('#manual');
 manual.hidden=true;
 try{
   await navigator.clipboard.writeText(prompt);
   $('#copied').textContent=text(['已复制，粘贴到你的 Agent 即可。','Copied. Paste into your agent.']);
 }catch{
   manual.value=prompt;manual.hidden=false;manual.select();
   $('#copied').textContent=text(['请复制下方指令。','Copy the selected prompt below.']);
 }
};

// The landing carousel moves between destinations. Inside the viewer,
// horizontal gestures change camera and vertical gestures change place.
function createGallery(){
 const root=$('.fan'), atlas=$('.atlas'), path=$('path',atlas);
 const coords={ipanema:[-43.2,-23],rumsky:[35.4,29.6],matatu:[36.8,-1.3],bosang:[99,18.8],
   suryard:[59.5,22.6],tabletop:[18.4,-34],garden:[120.1,30.3],market:[-.09,51.5],bank:[-.1,51.5]};
 const points=places.map(p=>{const [x,y]=coords[p.id];return [360+2*x,168-2*y]});
 const count=places.length,wrap=i=>(i%count+count)%count;
 let place=0,visible=false,paused=motion.matches,dragging=null,lastWheel=0;
 const offset=i=>wrap(i-place+4)-4;
 const cards=places.map((p,i)=>{
   const b=document.createElement('button');
   b.innerHTML='<video muted playsinline loop preload="none" poster="app/images/shot-'+p.id+'-0.jpg"></video>'+svg('play');
   const video=$('video',b);video.muted=true;
   b.onclick=e=>{
     if(e.detail&&performance.now()<ignoreUntil)return;
     if(i===place)openPlayer(gallery);
     else changePlace(i);
   };
   root.append(b);
   const pin=document.createElement('i'),[x,y]=points[i];
   pin.style.left=x/7.2+'%';pin.style.top=y/2.94+'%';atlas.append(pin);
   return {b,video,pin};
 });
 function layout(shift=0){
   cards.forEach(({b},i)=>{
     const d=offset(i)+shift,a=Math.abs(d),side=Math.sign(d);
     b.style.transform='translateX('+(side*(Math.min(a,1)*77+Math.max(0,a-1)*51))+'%) rotateY('+(-side*Math.min(a,1)*34)+'deg) rotateZ('+(d*3)+'deg) scale('+Math.max(.45,1-a*.16)+')';
     b.style.zIndex=String(Math.round(100-a*20));
     b.style.opacity=Math.max(0,Math.min(1,3-a));
     b.style.filter='brightness('+Math.max(.36,1-a*.27)+')';
     b.inert=Math.abs(offset(i))>2;
   });
 }
 function labels(){
   $('.destination').textContent=text(places[place].title);
   cards.forEach(({b,pin},i)=>{
     b.ariaLabel=text(places[i].title);
     b.setAttribute('aria-current',i===place);
     pin.classList.toggle('current',i===place);
   });
   $('.freeze').innerHTML=svg(paused?'play':'pause');
   $('.freeze').ariaLabel=text(paused?['播放预览','Play previews']:['暂停预览','Pause previews']);
 }
 function refresh(){
   const run=visible&&!document.hidden&&!dialog.open&&!paused;
   cards.forEach(({video},i)=>{
     if(!run||Math.abs(offset(i))>2){video.pause();return}
     if(!video.hasAttribute('src'))video.src='app/video/'+places[i].files[0]+'.mp4';
     video.play().catch(()=>{}); // Posters stay visible under autoplay restrictions.
   });
   atlas.classList.toggle('running',run);
 }
 const gallery={root,feed:true,index:0,labels,refresh,
   get place(){return place},get story(){return places[place]},get video(){return cards[place].video},
   setPlace(i){
     const [x,y]=points[place];place=wrap(i);
     const [u,v]=points[place];
     path.setAttribute('d','M'+x+' '+y+' Q'+(x+u)/2+' '+Math.max(5,Math.min(y,v)-Math.abs(x-u)*.35-25)+' '+u+' '+v);
     if(!motion.matches&&!paused)path.animate([{strokeDashoffset:720,opacity:1},{strokeDashoffset:0,opacity:.9},{strokeDashoffset:0,opacity:0}],{duration:1600});
     layout();labels();refresh();
   },
   show(index,t){if(index===0&&this.video.readyState)this.video.currentTime=t}
 };
 let ignoreUntil=0;
 root.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   dragging={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 root.onpointermove=e=>{
   if(dragging?.id!==e.pointerId)return;
   const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
   if(!dragging.locked&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){
     dragging.locked=true;root.setPointerCapture(e.pointerId);root.classList.add('pull');
   }
   if(dragging.locked)layout(Math.max(-1,Math.min(1,dx/(root.clientWidth*.29))));
 };
 function finish(e){
   if(dragging?.id!==e.pointerId)return;
   const dx=e.clientX-dragging.x,locked=dragging.locked;
   dragging=null;root.classList.remove('pull');
   if(!locked)return;
   ignoreUntil=performance.now()+200;
   if(e.type==='pointerup'&&Math.abs(dx)>25)changePlace(place-Math.sign(dx));
   else layout();
 }
 root.onpointerup=root.onpointercancel=finish;
 root.onlostpointercapture=e=>{if(e.target===root)finish(e)};
 root.addEventListener('wheel',e=>{
   if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||e.ctrlKey)return;
   e.preventDefault();
   if(e.timeStamp-lastWheel>320&&Math.abs(e.deltaX)>4){changePlace(place+Math.sign(e.deltaX));lastWheel=e.timeStamp}
 },{passive:false});
 $('.back').onclick=()=>changePlace(place-1);
 $('.forward').onclick=()=>changePlace(place+1);
 $('.freeze').onclick=()=>{paused=!paused;labels();refresh()};
 motion.addEventListener('change',()=>{paused=motion.matches;refresh();labels()});
 document.addEventListener('visibilitychange',refresh);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(root);
 layout();labels();
 return gallery;
}
